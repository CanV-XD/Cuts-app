import React, {useEffect} from "react";
import { View, Text, StyleSheet, TouchableOpacity} from "react-native";

import { CutsAsset, CutsAudioClip } from "../../../engine/types";
import {Gesture, GestureDetector,} from "react-native-gesture-handler";
import Animated, {useSharedValue, useAnimatedStyle, withSpring, runOnJS,} from "react-native-reanimated";
import {editorConfig, timeToPx,} from "../../../engine/editorConfig";
import TimelineClipInfo from "./TimelineClipInfo";

type Props = {
  clip: CutsAudioClip;
  asset?: CutsAsset;
  width: number;
  isSelected: boolean;
  minStart: number;
  maxStart: number;
  onSelect:(id: string|null) => void;
  onDelete: (id: string) => void;
  onMove:(id: string, newTimelineStart: number, deltaY: number) => void;
  onTrim: (id: string, newStart: number, newEnd: number, isLeftHandle: boolean) => void;
  
};

export default function AudioTimelineClip({
  clip,
  asset,
  width,
  isSelected,
  minStart,
  maxStart,
  onDelete,
  onSelect,
  onMove,
  onTrim,
}: Props) {
    const dragOffsetX = useSharedValue(0);
    const leftTrimOffset = useSharedValue(0);
    const rightTrimOffset = useSharedValue(0);
    const clipWidthPx = timeToPx(clip.timelineEnd - clip.timelineStart);
    // MOVE CLIP
    useEffect(()=>{dragOffsetX.value = 0;}, [clip.timelineStart])
    const moveGesture = Gesture.Pan()
      .onUpdate((e) => {
        const deltaSeconds = e.translationX / editorConfig.zoom;
        const requestedStart = clip.timelineStart + deltaSeconds;
        const clampedStart = Math.min(maxStart, Math.max(minStart, requestedStart));
        dragOffsetX.value = (clampedStart - clip.timelineStart) * editorConfig.zoom;
      })

    .onEnd(() => {
      const finalStart = clip.timelineStart + dragOffsetX.value / editorConfig.zoom;
      //dragOffsetX.value = 0;

      runOnJS(onMove)(clip.id, finalStart, 0);});

    // LEFT TRIM
    const leftTrimGesture = Gesture.Pan()
      .onUpdate((e) => {
        const delta = e.translationX / editorConfig.zoom;
        let start = clip.timelineStart + delta;
        start = Math.max(0, Math.min(start, clip.timelineEnd - editorConfig.minClipDuration));

        leftTrimOffset.value = (start - clip.timelineStart) * editorConfig.zoom;})

      .onEnd(() => {
        const delta = leftTrimOffset.value / editorConfig.zoom;
        const start = Math.max(0, Math.min(clip.timelineStart + delta, clip.timelineEnd - editorConfig.minClipDuration));
        leftTrimOffset.value = withSpring(0);

      runOnJS(onTrim)(clip.id, start, clip.timelineEnd, true);
      
      });

    // RIGHT TRIM
    const rightTrimGesture = Gesture.Pan()
      .onUpdate((e) => {
        const delta = e.translationX / editorConfig.zoom;
        let end = clip.timelineEnd + delta;
        end = Math.max(clip.timelineStart + editorConfig.minClipDuration, end);

        rightTrimOffset.value = (end - clip.timelineEnd) * editorConfig.zoom;})

      .onEnd(() => {
        const delta = rightTrimOffset.value / editorConfig.zoom;
        const end = Math.max(
          clip.timelineStart + editorConfig.minClipDuration,
          clip.timelineEnd + delta
        );
        rightTrimOffset.value = withSpring(0);
        console.log("TRIM AUDIO", clip.timelineStart, end);

        runOnJS(onTrim)(clip.id, clip.timelineStart, end, false);
      });
    const animatedStyle = useAnimatedStyle(() => {
      return {
        transform: [{ translateX: dragOffsetX.value },],

        left: leftTrimOffset.value,

        width: clipWidthPx + rightTrimOffset.value - leftTrimOffset.value,
      };
    });
    

  return (
    <GestureDetector gesture={moveGesture}>
  <Animated.View
    style={[
      styles.clip,
      isSelected && styles.selectedClip,
      animatedStyle,
    ]}
  >
     <TouchableOpacity
  style={{flex:1}}
  activeOpacity={0.8}
  onPress={() => onSelect(clip.id)}
>

  <TimelineClipInfo
  icon="🎵"
  iconBackgroundColor="#068637"
  title={asset?.fileName ?? `Audio ${clip.clipIndex}`}
  duration={
    clip.timelineEnd - clip.timelineStart
  }
  width={width}
  />

</TouchableOpacity>
    
    
    {/* floating buttons & trim */}
    {isSelected && (
        <>
          <GestureDetector gesture={leftTrimGesture}>
            <View style={[styles.trimHandle, { left: -8 },]}/>
          </GestureDetector>

          <GestureDetector gesture={rightTrimGesture}>
            <View style={[styles.trimHandle, { right: -8 },]}/>
          </GestureDetector>

          <TouchableOpacity
            style={styles.delete}
            onPress={() => {
              onDelete(clip.id);}}
          >
            <Text style={styles.deleteText}>×</Text>
          </TouchableOpacity>

        </>
      )}

    
    </Animated.View>
    </GestureDetector>
    
    
    );
}

const styles = StyleSheet.create({
  container:{
    flex: 1,
    justifyContent:"center",
  },
  clip:{
  position:"absolute",
  height:editorConfig.clipHeight,
  backgroundColor:"#1da518",
  borderRadius:10,
  borderWidth:1,
  borderColor:"#0dc049",
  justifyContent:"center",
  paddingHorizontal:10,
},

selectedClip:{
  borderWidth:3,
  borderColor:"#93C5FD",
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
    left: -12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#F44336",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 50,
  },

  deleteText:{
    color:"white",
    fontSize:16,
    fontWeight:"700",
  }
});