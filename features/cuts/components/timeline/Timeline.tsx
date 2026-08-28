import React, { useRef, useEffect } from "react";
import {
  View,
  Pressable,
  ScrollView,
  StyleSheet,
  Dimensions,
} from "react-native";

import { CutsProject } from "../../engine/types";
import {
  editorConfig,
  timeToPx,
} from "../../engine/editorConfig";

import TimelineHeader from "./TimelineHeader";
import TimelineTrackRow from "./TimelineTrackRow";
import Playhead from "./Playhead";

type Props = {
  project: CutsProject;
  playheadPosition: number;
  duration: number;
  onSeek: (time: number) => void;
  isPlaying: boolean;

  onTrim: (
    clipId: string,
    newTimelineStart: number,
    newTimelineEnd: number,
    isLeftHandle: boolean
  ) => void;

  activeTrackId: string | null;
  onSelectTrack: (trackId: string) => void;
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
  onEditText: (id: string)=>void;

};

const SCREEN_WIDTH = Dimensions.get("window").width;

// widthBefore0s is calculated relative to the remaining scrollable workspace width
const TIMELINE_VIEWPOINT_WIDTH = SCREEN_WIDTH - editorConfig.trackLabelWidth;
const widthBefore0s = TIMELINE_VIEWPOINT_WIDTH * 0.35;
const endPaddingWidth = 200; // for track end padding

// The absolute coordinate on the screen layout where the playhead line will be drawn
const PLAYHEAD_SCREEN_X = widthBefore0s + editorConfig.trackLabelWidth;

export default function Timeline({
  project,
  playheadPosition,
  duration,
  onSeek,
  isPlaying,
  onTrim,
  activeTrackId,
  onSelectTrack,
  onSelectClip,
  selectedClipId,
  onMoveClip,
  onDeleteClip,
  onEditText,
}: Props) {

  const horizontalScrollRef = useRef<ScrollView>(null);
  const isDragging = useRef(false);

  // Timeline geometry
  const timelineDuration = duration;
  const timelineDurationWidth = timeToPx(timelineDuration);
  const contentWidth = timelineDurationWidth + widthBefore0s;

  const canvasWidth = contentWidth + endPaddingWidth;
  const TRACK_SPACING = 12;
  const totalHeight =
    editorConfig.rulerHeight +
    project.tracks.length * (editorConfig.trackHeight + TRACK_SPACING);

  const typeOrder = {
    video: 0,
    text: 1,
    audio: 2,
  };

  const sortedTracks = [...project.tracks].sort((a, b) => {
    const typeDiff = typeOrder[a.type] - typeOrder[b.type];
    if (typeDiff !== 0) return typeDiff;
    return a.zIndex - b.zIndex;
  });

  /* Playback auto scrolling */
  useEffect(() => {
    if (!isDragging.current && horizontalScrollRef.current) {
      const targetX = timeToPx(playheadPosition);
      horizontalScrollRef.current.scrollTo({
        x: targetX,
        animated: false,
      });
    }
  }, [playheadPosition]);

  /* User manually drags timeline */
  const handleScroll = (event: any) => {
    if(isPlaying){return;}
    if (isDragging.current) {
      const x = event.nativeEvent.contentOffset.x;
      // Since 0s starts at widthBefore0s on the canvas, 'x' directly maps to time elapsed
      const pixelsPerSecond = timelineDurationWidth / timelineDuration;

      const seconds = x / pixelsPerSecond;
      onSeek(Math.max(0, Math.min(timelineDuration, seconds)));
    }

  };
    // event handler for dragging
    const beginDragging = () => { 
      if(isPlaying){return;}
      isDragging.current = true; };
    const endDragging = () => { isDragging.current = false; };
  return (
  <View style={styles.container}>

    {/* Background click area for deselect */}
    <Pressable
      style={StyleSheet.absoluteFill}
      disabled={isPlaying}
      onPress={() => {
        console.log("BACKGROUND");
        onSelectClip(null);
      }}
    />

    {/* Timeline content */}
    <View style={styles.timelineRow}>

      {/* Horizontal timeline scrolling */}
      <ScrollView
        ref={horizontalScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollBeginDrag={beginDragging}
        onScrollEndDrag={endDragging}
        onMomentumScrollEnd={endDragging}
        contentContainerStyle={{
          paddingRight: widthBefore0s,
        }}
      >

        <View
          style={[
            styles.timelineContent,
            {
              width: canvasWidth,
            },
          ]}
        >

          {/* Header */}
          <View style={{ flexDirection: "row" }}>

            <View
              style={{
                width: editorConfig.trackLabelWidth,
              }}
            />

            <TimelineHeader
              duration={timelineDuration}
              onSeek={onSeek}
              widthBefore0s={widthBefore0s}
            />

          </View>


          {/* Tracks */}
          <View style={[
            styles.trackArea,
            isPlaying && styles.trackAreaDisabled,
            ]}
            pointerEvents={isPlaying ? "none" : "auto"}
          >
            <ScrollView
              style={{
                flex: 1,
              }}
              contentContainerStyle={{
                paddingBottom: 20,
              }}
              showsVerticalScrollIndicator
            >

              {sortedTracks.map(track => (
                <TimelineTrackRow
                  key={track.id}
                  track={track}
                  assets={project.assets}
                  duration={timelineDuration}
                  playheadPosition={playheadPosition}
                  isActive={activeTrackId === track.id}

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
              ))}

            </ScrollView>

          </View>

        </View>

      </ScrollView>

    </View>


    {/* Fixed playhead */}
    <View
      pointerEvents="none"
      style={[
        styles.playheadContainer,
        {
          left: PLAYHEAD_SCREEN_X,
        },
      ]}
    >
      <Playhead height={totalHeight} />
    </View>

  </View>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
    backgroundColor: "#111",
  },
  timelineRow: {
    flex: 1,
    flexDirection: "row",
  },
  timelineContent: {
    position: "relative",
  },
  playheadContainer: {
    position: "absolute",
    top: 0,
    width: 2,
    zIndex: 999,
  },
  trackScroll: {
    flexGrow: 0,
  },
  trackArea:{
    flex: 1,
    //bottom: 5,
    position: "relative",
  },
  trackAreaDisabled:{
    opacity: 0.4,
  }
});

{/*
| Name                   | Meaning                                                   | Owner          |
| ---------------------- | --------------------------------------------------------- | -------------- |
| `trackLabelWidth`       | Fixed width of the icon column                            | `editorConfig` |
| `widthBefore0s` | Empty space before 0s so the playhead sits over the start | `Timeline.tsx` |
| `timelineDurationWidth`        | Width from 0s to the end of the visible timeline          | `Timeline.tsx` |
| `endPaddingWidth`   | Extra space so you can scroll the playhead to the end     | `Timeline.tsx` |
| `canvasWidth`          | Entire horizontal scrollable width                        | `Timeline.tsx` |
 */}