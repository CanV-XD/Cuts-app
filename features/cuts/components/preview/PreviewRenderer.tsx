import React from "react";

import {
  CutsProject,
  CutsTextClip,
} from "../../engine/types";

import TextOverlay from "./TextOverlay";
import AudioPlayback from "../AudioPlayback";


type Props = {
  project: CutsProject;
  currentTime: number;
  isPlaying: boolean;

  canvasWidth: number;
  canvasHeight: number;

  onMoveTextClip: (
    clipId: string,
    x: number,
    y: number
  ) => void;

  selectedClipId: string | null;

  onSelectClip: (
    id: string | null
  ) => void;

  registerMediaResetHandler:(handler: (time: number)=>void)=>()=>void;
};



export default function PreviewRenderer({
  project,
  currentTime,
  isPlaying,
  onMoveTextClip,
  selectedClipId,
  onSelectClip,
  registerMediaResetHandler,
  canvasWidth,
  canvasHeight,
}: Props) {


  /*
    =========================
    TEXT RENDER
    =========================
  */

  const activeTexts =
    project.tracks
      .filter(track => track.type === "text")
      .flatMap(track =>
        track.clips.filter(
          (clip): clip is CutsTextClip =>
            clip.type === "text" &&
            currentTime >= clip.timelineStart &&
            currentTime <= clip.timelineEnd
        )
      );
      


  /*
    =========================
    AUDIO RENDER
    =========================
  */

  const audioPlayers =
    project.tracks
      .filter(track => track.type === "audio")
      .flatMap(track => track.clips)
      .filter(
        clip => clip.type === "audio"
      )
      .map(clip => {

        const asset = project.assets.find(
          asset => asset.id === clip.assetId
        );

        if (!asset) {
          return null;
        }

        return (
          <AudioPlayback
            key={clip.id}
            clip={clip}
            asset={asset}
            currentTime={currentTime}
            isPlaying={isPlaying}
            registerMediaResetHandler={registerMediaResetHandler}
          />
        );
      });

      //console.log( "⏱️ PREVIEW", currentTime, activeTexts.length, activeTexts.map(t => ({ start: t.timelineStart, end: t.timelineEnd, })) );

  return (
    <>
      {/* AUDIO */}
      {audioPlayers}


      {/* TEXT OVERLAY */}
      {
        activeTexts.map(clip => (
          <TextOverlay
            key={clip.id}
            clip={clip}

            onMove={onMoveTextClip}

            selected={selectedClipId === clip.id}

            onSelect={onSelectClip}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            videoHeight={project.resolution?.height ?? 1920}
            videoWidth={project.resolution?.width ?? 1080}
          />
        ))
      }
    </>
  );
}