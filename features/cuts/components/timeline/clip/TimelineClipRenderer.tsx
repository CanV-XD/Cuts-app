import React from "react";
import { View, StyleSheet, Text } from "react-native";

import { CutsAsset, CutsClip } from "../../../engine/types";
import { editorConfig, timeToPx } from "../../../engine/editorConfig";

import TimelineClip from "./TimelineClip";
import AudioTimelineClip from "./AudioTimelineClip";
import TextTimelineClip from "./TextTimelineClip";

type Props = {
  clip: CutsClip;
  assets: CutsAsset[];
  isSelected: boolean;
  playhead?: number;
  currentTrackId: string;
  widthBefore0s: number;
  minStart: number;
  maxStart: number;
  onSelect: (id: string|null) => void;
  onMove: (
    clipId: string,
    newStart: number,
    deltaY: number,
    currentTrackId: string
  ) => void;
  onTrim: (
    id: string,
    newStart: number,
    newEnd: number,
    isLeftHandle: boolean
  ) => void;
  onDelete: (id: string) => void;
  onEditText: (clipId:string)=>void;

};

export default function TimelineClipRenderer({
  clip,
  assets,
  currentTrackId,
  widthBefore0s,
  minStart,
  maxStart,
  ...props
}: Props) {
  //console.log("RENDER CLIP", clip.type, clip.id);
  // TimelineClipRenderer is the single source of truth for a clip's base position on the timeline
  // TimelineClip only applies temporary gesture offsets (dragging, trimming, animations).
  const left = timeToPx(clip.timelineStart) + widthBefore0s;
  const width = timeToPx(clip.timelineEnd - clip.timelineStart);
  // console.log("assets =", assets); debug

    switch (clip.type) {
      case "video":
        const asset = assets.find(item => item.id === clip.assetId); //avoid text clip get asset
        return (
          <View style={[styles.clipFrame, {left, width}]}>
          <TimelineClip
            clip={clip}
            asset={asset} 
            width={width}
            minStart={minStart}
            maxStart={maxStart}
            {...props}
            onMove={(id, start, deltaY) =>
              props.onMove(
                id,
                start,
                deltaY,
                currentTrackId
              )
            }
            onTrim={props.onTrim}
            onEditText={props.onEditText}
          />
          </View>
        );
      
      case "audio":
        const assetaud = assets.find(a => a.id === clip.assetId);
        return (
          
          <View style={[styles.clipFrame, {left, width}]}>
            
            <AudioTimelineClip
              clip={clip}
              asset={assetaud}
              width={width}
              minStart={minStart}
              maxStart={maxStart}
              isSelected={props.isSelected}
              onSelect={props.onSelect}
              onDelete={props.onDelete}
              onMove={(id,start,deltaY)=>
                props.onMove(id, start, deltaY, currentTrackId)
              }
              onTrim={props.onTrim}
            />
          </View>
        );
      
      case "text":
        return (
          
          <View style={[styles.clipFrame, {left, width},]}>
            <TextTimelineClip
            
            clip={clip}
            width={width}
            minStart={minStart}
            maxStart={maxStart}
            isSelected={props.isSelected}
            onSelect={props.onSelect}
            onDelete={props.onDelete}
            onMove={(id,start,deltaY)=>props.onMove(id, start, deltaY, currentTrackId)}
            onTrim={(props.onTrim)}
            onEditText={props.onEditText}
            />
            
          </View>
          
        );

      default:
        return null;
    }
}

const styles = StyleSheet.create({
  clipFrame: {
    position: "absolute",
    top: 0,
    height: editorConfig.trackHeight,
    justifyContent: "center",
  },
});