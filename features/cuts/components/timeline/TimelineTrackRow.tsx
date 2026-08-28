import React from "react";
import { View, Text, StyleSheet } from "react-native";

import { editorConfig } from "../../engine/editorConfig";
import { CutsAsset, CutsTrack } from "../../engine/types";

import TimelineTrack from "./TimelineTrack";
import Playhead from "./Playhead";

type Props = {
  track: CutsTrack;
  assets: CutsAsset[];
  isActive: boolean;
  duration: number;

  onSelectTrack: (trackId: string) => void;

  onTrim: (
    clipId: string,
    newTimelineStart: number,
    newTimelineEnd: number,
    isLeftHandle: boolean
  ) => void;

  onSelectClip: (clipId: string | null) => void;
  selectedClipId: string | null;

  onMoveClip: (
    clipId: string,
    newTimelineStart: number,
    deltaY: number,
    currentTrackId: string
  ) => void;

  onDeleteClip: (
    clipId: string
  ) => void;
  onEditText: (id: string) => void;
  timelineDurationWidth: number;
  widthBefore0s: number;
  playheadPosition: number;
};

export default function TimelineTrackRow({
  track,
  isActive,
  assets,
  duration,
  onSelectTrack,
  onTrim,
  onSelectClip,
  selectedClipId,
  onMoveClip,
  onDeleteClip,
  onEditText,
  timelineDurationWidth,
  widthBefore0s,
  playheadPosition,
}: Props) {
  const icon =
    track.type === "video"
      ? "🎬"
      : track.type === "audio"
      ? "🎵"
      : "T";

  return (
    <View style={[styles.row,
        //isActive && styles.activeTrack,
    ]}>
      <View
        style={[
          styles.iconContainer,
        ]}
      >
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.trackLabel}>
            {track.type === "video"
                ? "Video"
                : track.type === "audio"
                ? "Audio"
                : "Text"}
        </Text>
      </View>

       
      <TimelineTrack
        track={track}
        isActive={isActive}
        assets={assets}
        duration={duration}
        playheadPosition={playheadPosition}
        onSelectTrack={onSelectTrack}
        onTrim={onTrim}
        onSelectClip={onSelectClip}
        selectedClipId={selectedClipId}
        onMoveClip={onMoveClip}
        onDeleteClip={onDeleteClip}
        timelineDurationWidth={timelineDurationWidth}
        widthBefore0s={widthBefore0s}
        onEditText={onEditText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    //overflow: "hidden",
    marginBottom:12,
  },

  iconContainer: {
    width: editorConfig.trackLabelWidth,
    height: editorConfig.trackHeight,

    justifyContent: "center",
    alignItems: "center",

    backgroundColor: "#1B1B1B",
    borderRightWidth: 1,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    borderColor: "#2C2C2C",
  },

  activeTrack: {
    borderWidth: 1.5,
    borderColor: "#4A90E2",
    //backgroundColor: "#252525",
  },

  icon: {
    color: "#FFF",
    fontSize: 20,
  },
  iconContent: {
    alignItems: "center",
  },

  trackLabel: {
    color: "#B0B0B0",
    fontSize: 12,
    marginTop: 4,
    fontWeight: "600",
    justifyContent:"center",
  },
});