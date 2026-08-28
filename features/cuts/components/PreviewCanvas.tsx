// PreviewCanvas.tsx
import React, { useEffect, useRef, useMemo, useState } from "react";
import { View, StyleSheet, StatusBar, LayoutChangeEvent } from "react-native";
import Video, { VideoRef } from "react-native-video";

import { CutsProject } from "../engine/types";
import { getActiveRenderClip } from "../engine/render/renderEngine";
import PreviewRenderer from "./preview/PreviewRenderer";

type Props = {
  project: CutsProject;
  playheadPosition: number;
  isPlaying: boolean;
  registerMediaResetHandler: (handler: (time: number) => void) => () => void;
  onMoveTextClip: (clipId: string, x: number, y: number) => void;
  selectedClipId: string | null;
  onSelectClip: (clipId: string | null) => void;
  onPreviewSizeChange: (size: { width: number; height: number }) => void;
};

// Force portrait 9:16
const PORTRAIT_ASPECT = 9 / 16; // width / height

export default function PreviewCanvas({
  project,
  playheadPosition,
  isPlaying,
  onMoveTextClip,
  selectedClipId,
  onSelectClip,
  registerMediaResetHandler,
  onPreviewSizeChange,
}: Props) {
  const videoRef = useRef<VideoRef>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });

  const activeClipIdRef = useRef<string | null>(null);
  const lastSourceTimeRef = useRef(0);
  const isSeekingRef = useRef(false);

  const currentFrame = useMemo(
    () => getActiveRenderClip(project, playheadPosition),
    [project.tracks, project.assets, playheadPosition]
  );

  // ---------- Force portrait frame inside the available container ----------
  const onContainerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });

    // Calculate the largest 9:16 rectangle that fits
    let previewW = width;
    let previewH = width / PORTRAIT_ASPECT;

    if (previewH > height) {
      previewH = height;
      previewW = height * PORTRAIT_ASPECT;
    }

    const size = { width: previewW, height: previewH };
    setPreviewSize(size);
    onPreviewSizeChange(size);

    // console.log("Preview forced to portrait:", size);
  };

  // ---------- Seek helpers (unchanged) ----------
  const handleSeek = (time: number, force = false) => {
    if (isSeekingRef.current && !force) return;
    if (!force && Math.abs(lastSourceTimeRef.current - time) < 0.05) return;

    isSeekingRef.current = true;
    videoRef.current?.seek(time);
    lastSourceTimeRef.current = time;

    setTimeout(() => {
      isSeekingRef.current = false;
    }, 100);
  };

  useEffect(() => {
    const cleanup = registerMediaResetHandler((time: number) => {
      // console.log("🎬 VIDEO RESET", time);
      handleSeek(time, true);
    });
    return cleanup;
  }, []);

  useEffect(() => {
    if (!currentFrame) {
      activeClipIdRef.current = null;
      return;
    }

    const { clip, sourceTime } = currentFrame;
    const isNewClip = activeClipIdRef.current !== clip.id;

    if (isNewClip) {
      console.log("🎬 NEW VIDEO CLIP", { id: clip.id, sourceTime });
      activeClipIdRef.current = clip.id;
      handleSeek(sourceTime, true);
      return;
    }

    if (!isPlaying) {
      const diff = Math.abs(sourceTime - lastSourceTimeRef.current);
      if (diff > 0.08) handleSeek(sourceTime);
    } else {
      lastSourceTimeRef.current = sourceTime;
    }
  }, [currentFrame, isPlaying]);

  useEffect(() => {
    if (!isPlaying && currentFrame) {
      videoRef.current?.pause?.();
    }
  }, [currentFrame, isPlaying]);

  // Force project resolution to portrait so TextOverlay math stays consistent
  const forcedProject = {
    ...project,
    resolution: {
      width: 1080,
      height: 1920,
    },
  };

  return (
    <View style={styles.container} onLayout={onContainerLayout}>
      {/* Black letterbox background */}
      <View style={styles.letterbox} />

      {/* Forced portrait frame – centered */}
      <View
        style={[
          styles.previewFrame,
          {
            width: previewSize.width,
            height: previewSize.height,
          },
        ]}
      >
        {currentFrame ? (
          <Video
            ref={videoRef}
            source={{ uri: currentFrame.asset.uri }}
            style={styles.video}
            paused={!isPlaying}
            volume={currentFrame.clip.volume ?? 1}
            resizeMode="contain" // still contain inside the forced frame
            onSeek={() => {
              isSeekingRef.current = false;
            }}
            onLoad={() => {
              console.log("🎬 VIDEO LOADED");
              handleSeek(currentFrame.sourceTime, true);
            }}
            onEnd={() => console.log("🎬 VIDEO END")}
            onError={(e) => console.log("🎬 VIDEO ERROR", e)}
          />
        ) : (
          <View style={styles.emptyCanvas} />
        )}

        <PreviewRenderer
          project={forcedProject}
          currentTime={playheadPosition}
          isPlaying={isPlaying}
          onMoveTextClip={onMoveTextClip}
          selectedClipId={selectedClipId}
          onSelectClip={onSelectClip}
          registerMediaResetHandler={registerMediaResetHandler}
          canvasWidth={previewSize.width}
          canvasHeight={previewSize.height}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  letterbox: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },

  previewFrame: {
    backgroundColor: "#000",
    overflow: "hidden",
    position: "relative",
  },

  video: {
    width: "100%",
    height: "100%",
  },

  emptyCanvas: {
    flex: 1,
    backgroundColor: "#000",
  },
});