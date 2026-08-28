// features/cuts/engine/clips/clipEngine.ts

import React from "react";

import {
  CutsClip,
  CutsProject,
  CutsVideoClip,
} from "../types";

import {
  addTrack,
  removeTrack,
  renameTrack,
} from "../track/trackEngine";

import { createSplitClip } from "./createSplitClip";

import {
  moveVideoClip,
  moveTextClip,
  moveAudioClip,
} from "./moveClipCore";

import { updateTextClipCore } from "./updateTextClipCore";

import {
  trimVideoClip,
  trimTextClip,
  trimAudioClip,
} from "./trimClipCore";

import { deleteClip as deleteClipCore } from "./deleteClipCore";

import {
  addClipCore,
  addAudioClipCore,
} from "./addClipCore";

import { editorConfig } from "../editorConfig";


// ============================================================
// CLIP ENGINE
// ============================================================

export function clipEngineFactory(
  setProject: React.Dispatch<
    React.SetStateAction<CutsProject>
  >,
  activeTrackId: string | null
) {

  // ==========================================================
  // FIND CLIP
  // ==========================================================

  const findClip = (
    project: CutsProject,
    clipId: string
  ): CutsClip | null => {

    for (const track of project.tracks) {

      const clip =
        track.clips.find(
          c => c.id === clipId
        );

      if (clip) {
        return clip;
      }
    }

    return null;
  };


  // ==========================================================
  // ADD VIDEO CLIP
  // ==========================================================

  /**
   * Add an imported video clip.
   */
  const addClip = (
    asset: any,
    activeTrackId: string | null
  ) => {

    setProject(prev =>
      addClipCore(prev, {
        type: "video",

        asset: {
          ...asset,
          source: "imported",
        },

        activeTrackId,
      })
    );
  };


  // ==========================================================
  // ADD RECORDED VIDEO
  // ==========================================================

  /**
   * Add a video that was recorded inside Cuts.
   */
  const addRecordedVideo = (
    asset: any,
    activeTrackId: string | null
  ) => {

    setProject(prev =>
      addClipCore(prev, {
        type: "video",

        asset: {
          ...asset,
          source: "recorded",
        },

        activeTrackId,
      })
    );
  };


  // ==========================================================
  // ADD TEXT CLIP
  // ==========================================================

  const addTextClip = (
    activeTrackId: string | null,
    content: string,
    currentTime: number
  ) => {

    console.log(
      "addTextClip",
      activeTrackId
    );

    console.log(
      "ADD TEXT TIME",
      currentTime
    );

    setProject(prev =>
      addClipCore(prev, {
        type: "text",
        activeTrackId,
        content,
        currentTime,
      })
    );
  };


  // ==========================================================
  // ADD AUDIO CLIP
  // ==========================================================

  /**
   * Add an audio asset to the project.
   *
   * IMPORTANT:
   *
   * addAudioClipCore() expects the COMPLETE asset object,
   * NOT an assetId.
   *
   * Therefore this function intentionally receives `asset`.
   */
  const addAudioClip = (
    asset: any,
    activeTrackId: string | null
  ) => {

    console.log(
      "ENGINE ADD AUDIO",
      asset
    );

    setProject(prev =>
      addAudioClipCore(
        prev,
        asset,
        activeTrackId
      )
    );
  };


  // ==========================================================
  // TRACK MANAGEMENT
  // ==========================================================

  const addVideoTrack = () => {

    setProject(
      prev =>
        addTrack(
          prev,
          "video"
        )
    );
  };


  const addAudioTrack = () => {

    setProject(
      prev =>
        addTrack(
          prev,
          "audio"
        )
    );
  };


  const addTextTrack = () => {

    setProject(
      prev =>
        addTrack(
          prev,
          "text"
        )
    );
  };


  // ==========================================================
  // DELETE TRACK
  // ==========================================================

  const deleteTrack = (
    trackId: string,
    setActiveTrackId: (
      id: string | null
    ) => void
  ) => {

    setProject(prev => {

      const next =
        removeTrack(
          prev,
          trackId
        );

      // Deletion blocked
      if (!next) {
        return prev;
      }

      const remaining =
        next.tracks;

      const nextTrack =
        remaining.find(
          t => t.type === "video"
        )
        ??
        remaining[0]
        ??
        null;

      setActiveTrackId(
        nextTrack?.id ?? null
      );

      return next;
    });
  };


  // ==========================================================
  // RENAME TRACK
  // ==========================================================

  const renameTrackName = (
    trackId: string,
    newName: string
  ) => {

    setProject(prev =>
      renameTrack(
        prev,
        trackId,
        newName
      )
    );
  };


  // ==========================================================
  // UPDATE TEXT CLIP
  // ==========================================================

  const updateTextClip = (
    clipId: string,
    content: string,
    style: {
      fontFamily?: string;
      fontSize: number;
      fontWeight:
        | "normal"
        | "bold";
      color: string;
      align:
        | "left"
        | "center"
        | "right";
      backgroundColor?: string;
      shadow?: boolean;
    }
  ) => {

    setProject(prev =>
      updateTextClipCore(
        prev,
        clipId,
        content,
        style
      )
    );
  };


  // ==========================================================
  // SET CLIP VOLUME
  // ==========================================================

  const setClipVolume = (
    clipId: string,
    volume: number
  ) => {

    setProject(prev => {

      return {
        ...prev,

        tracks:
          prev.tracks.map(
            track => ({
              ...track,

              clips:
                track.clips.map(
                  clip => {

                    if (
                      clip.id !== clipId
                    ) {
                      return clip;
                    }

                    // Only video/audio
                    // clips have volume.
                    if (
                      clip.type ===
                        "video"
                      ||
                      clip.type ===
                        "audio"
                    ) {

                      return {
                        ...clip,

                        volume:
                          Math.max(
                            0,
                            Math.min(
                              1,
                              volume
                            )
                          ),
                      };
                    }

                    return clip;
                  }
                ),
            })
          ),
      };
    });
  };


  // ==========================================================
  // MOVE CLIP
  // ==========================================================

  const moveClip = (
    clipId: string,
    newStart: number,
    deltaY: number,
    currentTrackId: string
  ) => {

    setProject(prev => {

      const TRACK_HEIGHT =
        editorConfig.trackHeight +
        30 +
        12;

      const sortedTracks =
        [...prev.tracks].sort(
          (a, b) => {

            const typeOrder = {
              video: 0,
              text: 1,
              audio: 2,
            };

            const typeDiff =
              typeOrder[a.type] -
              typeOrder[b.type];

            if (
              typeDiff !== 0
            ) {
              return typeDiff;
            }

            return (
              a.zIndex -
              b.zIndex
            );
          }
        );

      const currentIndex =
        sortedTracks.findIndex(
          t =>
            t.id ===
            currentTrackId
        );

      if (
        currentIndex === -1
      ) {
        return prev;
      }

      const trackOffset =
        Math.round(
          deltaY /
            TRACK_HEIGHT
        );

      const targetIndex =
        currentIndex +
        trackOffset;

      // Outside timeline
      if (
        targetIndex < 0 ||
        targetIndex >=
          sortedTracks.length
      ) {
        return prev;
      }

      const targetTrack =
        sortedTracks[
          targetIndex
        ];

      const sourceTrack =
        sortedTracks[
          currentIndex
        ];

      console.log(
        "move request",
        {
          from:
            sourceTrack.name,

          to:
            targetTrack.name,
        }
      );

      const clip =
        findClip(
          prev,
          clipId
        );

      if (!clip) {
        return prev;
      }


      // ------------------------------------------------------
      // TEXT
      // ------------------------------------------------------

      if (
        clip.type ===
        "text"
      ) {

        return moveTextClip(
          prev,
          clip,
          newStart
        );
      }


      // ------------------------------------------------------
      // VIDEO
      // ------------------------------------------------------

      if (
        clip.type ===
        "video"
      ) {

        if (
          sourceTrack.id ===
          targetTrack.id
        ) {

          return moveVideoClip(
            prev,
            clip as CutsVideoClip,
            newStart
          );
        }
      }


      // ------------------------------------------------------
      // AUDIO
      // ------------------------------------------------------

      if (
        clip.type ===
        "audio"
      ) {

        return moveAudioClip(
          prev,
          clip,
          newStart
        );
      }


      return prev;
    });
  };


  // ==========================================================
  // TRIM CLIP
  // ==========================================================

  const trimClip = (
    clipId: string,
    newStart: number,
    newEnd: number,
    isLeftHandle: boolean
  ) => {

    setProject(prev => {

      const clip =
        findClip(
          prev,
          clipId
        );

      if (!clip) {
        return prev;
      }

      switch (
        clip.type
      ) {

        case "video":

          return trimVideoClip(
            prev,
            clip,
            newStart,
            newEnd,
            isLeftHandle
          );


        case "text":

          return trimTextClip(
            prev,
            clip,
            newStart,
            newEnd
          );


        case "audio":

          return trimAudioClip(
            prev,
            clip,
            newStart,
            newEnd,
            isLeftHandle
          );


        default:

          return prev;
      }
    });
  };


  // ==========================================================
  // SPLIT CLIP
  // ==========================================================

  const splitClip =
    createSplitClip(
      setProject
    );


  // ==========================================================
  // DELETE CLIP
  // ==========================================================

  const deleteClip = (
    clipId: string
  ) => {

    setProject(prev =>
      deleteClipCore(
        prev,
        clipId
      )
    );
  };


  // ==========================================================
  // RETURN ENGINE API
  // ==========================================================

  return {

    addClip,

    addRecordedVideo,

    addTextClip,

    addAudioClip,

    moveClip,

    updateTextClip,

    trimClip,

    splitClip,

    deleteClip,

    addVideoTrack,

    addAudioTrack,

    addTextTrack,

    deleteTrack,

    renameTrackName,

    setClipVolume,
  };
}