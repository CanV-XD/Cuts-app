import React, { useEffect, useMemo } from "react";
import { Text, StyleSheet, TouchableOpacity, View } from "react-native";

import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS,} from "react-native-reanimated";

import { CutsAsset, CutsVideoClip } from "../../../engine/types";
import { editorConfig, timeToPx, } from "../../../engine/editorConfig";
import TimelineClipInfo from "./TimelineClipInfo";

type Props = {
  clip: CutsVideoClip;
  asset?: CutsAsset;
  isSelected: boolean;
  playhead?: number;
  width: number;
  minStart: number;
  maxStart: number;

  onSelect: (id: string) => void;
  onMove: (id: string, newTimelineStart: number, deltaY: number) => void;
  onTrim: (id: string, newStart: number, newEnd: number, isLeftHandle: boolean) => void;
  onDelete: (id: string) => void;
  onEditText: (id: string) => void;
};



/* ---------------------------
   Physics helpers (worklet-safe)
---------------------------- */
const FRAME_RATE = 30;
const snapToFrameWorklet = (time: number): number => {
  "worklet";

  return Math.round(time * FRAME_RATE) / FRAME_RATE;
};

function magneticSnap(value: number, points: number[]) {
  "worklet";

  for (const p of points) {
    if (Math.abs(value - p) < editorConfig.snapThreshold) {
      return p;
    }
  }

  return value;
}

function elasticClamp(value: number, min: number, max: number) {
  "worklet";

  if (value < min) {
    const d = value - min;
    return min + d * editorConfig.elasticResistance;
  }

  if (value > max) {
    const d = value - max;
    return max + d * editorConfig.elasticResistance;
  }

  return value;
}

/* ---------------------------
   Component
---------------------------- */

export default function TimelineClip({
  clip,
  isSelected,
  asset,
  playhead,
  width,
  minStart,
  maxStart,
  onSelect,
  onMove,
  onTrim,
  onDelete,
  onEditText,
}: Props) {
  const dragOffsetX = useSharedValue(0);
  const leftTrimOffset = useSharedValue(0);
  const rightTrimOffset = useSharedValue(0);

  const clipWidthPx = timeToPx(clip.timelineEnd - clip.timelineStart);

  const isDragging = useSharedValue(false);

  /* ---------------- MOVE ---------------- */
  useEffect(()=>{dragOffsetX.value = 0;}, [clip.timelineStart]);

  const moveGesture = useMemo(
  () =>
    Gesture.Pan()
      .onBegin(() => {
        isDragging.value = true;
      })

      .onUpdate((e) => {
        const deltaSeconds = e.translationX / editorConfig.zoom;

        const requestedStart = clip.timelineStart + deltaSeconds;

        const clampedStart = Math.min(maxStart, Math.max(minStart, requestedStart));

        dragOffsetX.value = (clampedStart - clip.timelineStart) * editorConfig.zoom;})

      .onEnd(() => {

        const finalStart = clip.timelineStart + dragOffsetX.value / editorConfig.zoom;

        //dragOffsetX.value = 0;
        isDragging.value = false;

        runOnJS(onMove)(
          clip.id,
          finalStart,
          0
        );
      }),

  [
    clip.timelineStart,
    clip.id,
    onMove,
    minStart,
    maxStart,
  ]
);

  /* ---------------- LEFT TRIM ---------------- */
  const leftTrimGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((e) => {
          const delta = e.translationX / editorConfig.zoom;

          let raw = clip.timelineStart + delta;

          const min = 0;
          const max = clip.timelineEnd - editorConfig.minClipDuration;

          const elastic = elasticClamp(raw, min, max);

          leftTrimOffset.value = (elastic - clip.timelineStart) * editorConfig.zoom;
        })
        .onEnd(() => {
          const delta = leftTrimOffset.value / editorConfig.zoom;

          let start = clip.timelineStart + delta;
          start = Math.max(0, Math.min(start, clip.timelineEnd - editorConfig.minClipDuration));

          start = magneticSnap(start, [0, clip.timelineStart]);

          

          const snapped = snapToFrameWorklet(start);

          leftTrimOffset.value = withSpring(0);

          runOnJS(onTrim)(clip.id, snapped, clip.timelineEnd, true);
        }),
    [clip.timelineStart, clip.timelineEnd, clip.id, onTrim]
  );

  /* ---------------- RIGHT TRIM ---------------- */
  const rightTrimGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((e) => {
          const delta = e.translationX / editorConfig.zoom;

          let raw = clip.timelineEnd + delta;

          const min = clip.timelineStart + editorConfig.minClipDuration;
          const max = clip.timelineEnd + 5; // soft boundary

          const elastic = elasticClamp(raw, min, max);

          rightTrimOffset.value = (elastic - clip.timelineEnd) * editorConfig.zoom;
        })
        .onEnd(() => {
          const delta = rightTrimOffset.value / editorConfig.zoom;

          let end = clip.timelineEnd + delta;

          end = Math.max(clip.timelineStart + editorConfig.minClipDuration, end);

          end = magneticSnap(end, [
            clip.timelineEnd,
            clip.timelineStart + editorConfig.minClipDuration,
          ]);

          const snapped = snapToFrameWorklet(end);

          rightTrimOffset.value = withSpring(0);

          runOnJS(onTrim)(clip.id, clip.timelineStart, snapped, false);
        }),
    [clip.timelineStart, clip.timelineEnd, clip.id, onTrim]
  );

  /* ---------------- STYLE ---------------- */
  const animatedStyle = useAnimatedStyle(() => {
    const left = leftTrimOffset.value;
    const width = clipWidthPx + rightTrimOffset.value - leftTrimOffset.value;
    // TimelineClipRenderer is responsible for the clip's base position.
    // TimelineClip only applies temporary gesture offsets.

    return {
      transform: [{ translateX: dragOffsetX.value }],
      left,
      width,
      zIndex: isDragging.value ? 999 : 1,
      elevation: isDragging.value ? 999 : 1,
    };
  });
  const duration = clip.timelineEnd - clip.timelineStart;

          const fileName = asset?.fileName
            ? clip.clipIndex && clip.clipIndex > 1
            ? `${asset.fileName} (${clip.clipIndex})`
            : asset.fileName
            : "Video";

  return (
    <GestureDetector gesture={moveGesture}>
      <Animated.View style={[styles.clip, 
        isSelected && styles.selectedClip,
        animatedStyle]}>

        <TouchableOpacity
          style={{ flex: 1 }}
          onPress={() => onSelect(clip.id)}
        >
          
          <TimelineClipInfo
            icon="🎬"
            iconBackgroundColor="#2F5E9E"
            title={fileName}
            duration={duration}
            width={width}
          />
        </TouchableOpacity>

        {isSelected && (
          <>
            <GestureDetector gesture={leftTrimGesture}>
              <View style={[styles.trimHandle, { left: -8 }]} />
            </GestureDetector>

            <GestureDetector gesture={rightTrimGesture}>
              <View style={[styles.trimHandle, { right: -8 }]} />
            </GestureDetector>

            <TouchableOpacity
              style={styles.delete}
              onPress={() => onDelete(clip.id)}
            >
              <Text style={styles.deleteText}>×</Text>
            </TouchableOpacity>
          </>
        )}

      </Animated.View>
    </GestureDetector>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  clip: {
    position: "absolute",
    height: editorConfig.clipHeight,
    backgroundColor: "#3B82F6",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#60A5FA",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  infoContainer:{
  justifyContent:"center",
},
  title:{
    color:"white",
    fontSize:12,
    fontWeight:"700",
  },

  duration:{
    color:"#D0D0D0",
    fontSize:10,
    marginTop:2,
  },
  selectedClip:{
    borderWidth: 3,
    borderColor: "#93C5FD",
  },

  text: {
    color: "white",
    fontWeight: "bold",
  },

  trimHandle: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 18,
    backgroundColor: "#FF9800",
    borderRadius: 4,
    zIndex: 10,
  },

  delete: {
    position: "absolute",
    top: -12,
    left: -8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F44336",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 50,
  },

  deleteText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});