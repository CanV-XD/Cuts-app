import React from "react";

import {CutsProject,} from "../types";
import { splitVideoClip, splitTextClip, splitAudioClip } from "./splitClipCore";

const FRAME_RATE = 30;
const MIN_DURATION = 0.1;

function snapToFrame(time: number) {
  return Math.round(time * FRAME_RATE) / FRAME_RATE;
}

export function createSplitClip(
  setProject: React.Dispatch<
    React.SetStateAction<CutsProject>
  >
) {
  return (
    clipId: string,
    splitTime: number
  ) => {

    setProject(prev => {

      const tracks = prev.tracks.map(track => {
        const clips = track.clips.flatMap(clip => {

        if (clip.id !== clipId) {return [clip];}
        if(clip.type === "video"){
          const result = splitVideoClip(clip, splitTime);
          return result ?? [clip];
        }
        if(clip.type === "text"){
          const result = splitTextClip(clip, splitTime);
          return result ?? [clip];
        }
        if(clip.type === "audio"){
          const result = splitAudioClip(clip, splitTime);
          return result ?? [clip];
        }
        return [clip];
        

      });

        return {
            ...track,
            clips,
        };
    });

    const duration = Math.max(
    0,
    ...tracks.flatMap(track =>track.clips.map(c => c.timelineEnd)));

    return {
        ...prev,
        tracks,
        duration,
    };

    });

  };
}