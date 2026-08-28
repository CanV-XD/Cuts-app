import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { CutsAsset, CutsTrack } from "../../engine/types";
import { editorConfig } from "../../engine/editorConfig";
import TimelineClipRenderer from "./clip/TimelineClipRenderer";
import TimelineTrackBackground from "./TimelineTrackBackground";

type Props = {
  track: CutsTrack;
  assets: CutsAsset[];
  duration: number;
  onSelectClip: (clipId: string | null) => void;
  selectedClipId: string | null;
  onSelectTrack: (trackId: string) => void;
  isActive: boolean;
  onMoveClip: (
    clipId: string,
    newTimelineStart: number,
    deltaY: number,
    currentTrackId: string
  ) => void;
  onTrim: (
    clipId: string,
    newTimelineStart: number,
    newTimelineEnd: number,
    isLeftHandle: boolean
  ) => void;
  onDeleteClip: (clipId: string) => void;
  onEditText: (id: string) => void;
  timelineDurationWidth: number;
  widthBefore0s: number;
  playheadPosition: number;
};

export default function TimelineTrack({
  track,
  isActive,
  duration,
  assets,
  onSelectTrack,
  onSelectClip,
  selectedClipId,
  onMoveClip,
  onTrim,
  onDeleteClip,
  onEditText,
  timelineDurationWidth,
  widthBefore0s,
  playheadPosition,
}: Props) {
  return (
      <TouchableOpacity
        style={[styles.container,]}
        activeOpacity={0.9}
        onPress={() => {
          console.log("TRACK");
          onSelectTrack(track.id);
          //onSelectClip(null);
      }}
      >
        <View style={styles.trackRow}>
          {/* continuous track background lane */}
          <View style={[styles.trackLane, isActive && styles.activeLane, { width: timelineDurationWidth + widthBefore0s}]}>
            <TimelineTrackBackground 
            duration={duration}
            widthBefore0s={widthBefore0s} />
            {/* Offset the timeline so 0s aligns with the fixed playhead */}
            <View style={[styles.timelineContent]}>
              {track.clips.map((clip) => {
                const sortedClips = [...track.clips].sort(
                  (a, b) => a.timelineStart - b.timelineStart
                );
                const index = sortedClips.findIndex(c => c.id === clip.id);
                const previousClip = index > 0 ? sortedClips[index - 1] : null;
                const nextClip = index < sortedClips.length - 1 ? sortedClips[index + 1] : null;
                const clipDuration = clip.timelineEnd - clip.timelineStart;
                const minStart = previousClip ? previousClip.timelineEnd : 0;
                const maxStart = nextClip ? nextClip.timelineStart - clipDuration : Number.MAX_SAFE_INTEGER;

                return (
                  <TimelineClipRenderer
                  key={clip.id}
                  clip={clip}
                  assets={assets}
                  widthBefore0s={widthBefore0s}
                  playhead={playheadPosition}
                  currentTrackId={track.id}
                  isSelected={selectedClipId === clip.id}
                  onSelect={onSelectClip}
                  onMove={onMoveClip}
                  onTrim={onTrim}
                  onDelete={onDeleteClip}
                  onEditText={onEditText}

                  // NEW
                  minStart={minStart}
                  maxStart={maxStart}
                />
              );
            })}
            </View>
          </View>
        </View>
      </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    //marginVertical: 4,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  trackName: {
    color: "#FFF",
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 4,
  },
  trackLane: {
    height: editorConfig.trackHeight,
    backgroundColor: "transparent",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    justifyContent: "center",
},
  timelineContent:{
    height: editorConfig.trackHeight,
    position: "relative",
    zIndex: 1,
  },
  activeLane:{
    borderColor: "#4A90E2",
  }
});