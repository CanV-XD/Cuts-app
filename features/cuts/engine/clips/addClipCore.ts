// features/cuts/engine/clips/addClipCore.ts

import {
  CutsAsset,
  CutsProject,
  CutsVideoClip,
  CutsAudioClip,
  CutsTextClip,
  CutsClip,
} from "../types";

import {
  createClipId,
  createAssetId,
} from "../track/trackEngine";

// ============================================================
// ADD CLIP INPUT
// ============================================================

type AddClipData =
  | {
      type: "video";
      asset: any;
      activeTrackId: string | null;
    }
  | {
      type: "text";
      content: string;
      currentTime: number;
      activeTrackId: string | null;
    }
  | {
      type: "audio";
      asset: any;
      activeTrackId: string | null;
    };

// ============================================================
// MAIN ENTRY
// ============================================================

export function addClipCore(
  project: CutsProject,
  data: AddClipData
): CutsProject {

  switch (data.type) {

    case "video":
      return addVideoClipCore(
        project,
        data.asset,
        data.activeTrackId
      );

    case "text":
      return addTextClipCore(
        project,
        data.activeTrackId,
        data.content,
        data.currentTime
      );

    case "audio":
      return addAudioClipCore(
        project,
        data.asset,
        data.activeTrackId
      );
  }
}

// ============================================================
// VIDEO
// ============================================================

function addVideoClipCore(
  project: CutsProject,
  asset: any,
  activeTrackId: string | null
): CutsProject {

  const videoTrack = project.tracks.find(
    t =>
      t.id === activeTrackId &&
      t.type === "video"
  );

  if (!videoTrack) {
    return project;
  }

  const lastClip = videoTrack.clips.at(-1);

  const timelineStart =
    lastClip?.timelineEnd ?? 0;

  const duration = Number(asset.duration);

  if (
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    console.warn(
      "Invalid video duration",
      asset.duration
    );

    return project;
  }

  const assetId = createAssetId();

  const newAsset: CutsAsset = {
    id: assetId,
    type: "video",
    uri: asset.uri ?? "",
    fileName: asset.fileName,
    duration,
    width: asset.width,
    height: asset.height,
    size: asset.size ?? asset.fileSize,
    mimeType: asset.mimeType ?? asset.type,
    source: asset.source ?? "imported",
  };

  const newClip: CutsVideoClip = {
    id: createClipId(),
    type: "video",
    assetId,
    clipIndex: 1,

    start: 0,
    end: duration,

    timelineStart,
    timelineEnd:
      timelineStart + duration,

    minStart: 0,
    maxEnd: duration,
  };

  const updated = addClipToTrack(
    project,
    videoTrack.id,
    newClip
  );

  console.log(
    "VIDEO ADD ASSET",
    asset
  );

  const hasExistingVideo =
    project.assets.some(
      a => a.type === "video"
    );

  const nextResolution =
    !hasExistingVideo &&
    Number(asset.width) > 0 &&
    Number(asset.height) > 0
      ? {
          width: asset.width,
          height: asset.height,
        }
      : project.resolution;

  console.log(
    "PROJECT RESOLUTION AFTER ADD VIDEO",
    {
      previousResolution:
        project.resolution,

      hasExistingVideo,

      assetSize: {
        width: asset.width,
        height: asset.height,
      },

      nextResolution,
    }
  );

  return {
    ...updated,

    resolution:
      nextResolution,

    assets: [
      ...updated.assets,
      newAsset,
    ],
  };
}

// ============================================================
// TEXT
// ============================================================

export function addTextClipCore(
  project: CutsProject,
  activeTrackId: string | null,
  content: string,
  currentTime: number
): CutsProject {

  const textTrack = project.tracks.find(
    t =>
      t.id === activeTrackId &&
      t.type === "text"
  );

  if (!textTrack) {
    return project;
  }

  function findTextInsertTime(
    clips: CutsTextClip[],
    currentTime: number,
    duration: number
  ) {

    let start = currentTime;

    const sorted = [...clips].sort(
      (a, b) =>
        a.timelineStart -
        b.timelineStart
    );

    for (const clip of sorted) {

      const overlap =
        start < clip.timelineEnd &&
        start + duration >
          clip.timelineStart;

      if (overlap) {
        start = clip.timelineEnd;
      }
    }

    return start;
  }

  const textDuration = 4;

  const timelineStart =
    findTextInsertTime(
      textTrack.clips as CutsTextClip[],
      currentTime,
      textDuration
    );

  const clipIndex =
    textTrack.clips.length + 1;

  const newClip: CutsTextClip = {
    id: createClipId(),
    type: "text",
    content,
    clipIndex,

    timelineStart,

    timelineEnd:
      timelineStart + 4,

    clipbgColor: "#7B4DFF",

    style: {
      fontFamily: "System",
      fontSize: 16,
      fontWeight: "600",
      color: "#FFFFFF",
      align: "center",
      backgroundColor: undefined,
      shadow: true,
    },

    position: {
      x: 120,
      y: 80,
    },
  };

  console.log(
    "TEXT CLIP CREATED",
    newClip
  );

  return {
    ...project,

    tracks:
      project.tracks.map(
        track =>
          track.id === textTrack.id
            ? {
                ...track,

                clips: [
                  ...track.clips,
                  newClip,
                ],
              }
            : track
      ),
  };
}


// special add text for guided project
export function addGuidedTextOverlay(
  project: CutsProject,
  params: {
    content: string;
    timelineStart: number;
    timelineEnd: number;
  }
): CutsProject {
  const textTrack =
    project.tracks.find((t) => t.type === "text") ??
    // optionally create a text track if none exists
    null;

  if (!textTrack) {
    console.warn("No text track – cannot add guided overlay");
    return project;
  }

  const duration = Math.max(0.5, params.timelineEnd - params.timelineStart);

  const newClip: CutsTextClip = {
    id: createClipId(), // same helper you already use
    type: "text",
    content: params.content,
    clipIndex: textTrack.clips.length + 1,
    timelineStart: params.timelineStart,
    timelineEnd: params.timelineStart + duration,
    clipbgColor: "#7B4DFF",
    style: {
      fontFamily: "System",
      fontSize: 16,
      fontWeight: "600",
      color: "#FFFFFF",
      align: "center",
      backgroundColor: undefined,
      shadow: true,
    },
    position: {
      x: 120,
      y: 80, // bottom-ish; tweak later if you want
    },
  };

  return {
    ...project,
    tracks: project.tracks.map((track) =>
      track.id === textTrack.id
        ? { ...track, clips: [...track.clips, newClip] }
        : track
    ),
  };
}

// ============================================================
// AUDIO
// ============================================================

export function addAudioClipCore(
  project: CutsProject,
  asset: any,
  trackId: string | null
): CutsProject {

  console.log(
    "ADD AUDIO CORE",
    project.name
  );

  const audioTrack =
    project.tracks.find(
      t =>
        t.id === trackId &&
        t.type === "audio"
    )
    ??
    project.tracks.find(
      t => t.type === "audio"
    );

  if (!audioTrack) {

    console.log(
      "NO AUDIO TRACK"
    );

    return project;
  }

  const duration =
    Number(asset.duration);

  if (
    !Number.isFinite(duration) ||
    duration <= 0
  ) {

    console.warn(
      "Invalid audio duration:",
      asset.duration
    );

    return project;
  }

  // ----------------------------------------------------------
  // Place audio after the last audio clip
  // ----------------------------------------------------------

  const timelineStart =
    audioTrack.clips.reduce(
      (latestEnd, clip) => {

        if (clip.type !== "audio") {
          return latestEnd;
        }

        return Math.max(
          latestEnd,
          clip.timelineEnd
        );
      },
      0
    );

  const timelineEnd =
    timelineStart + duration;

  // ----------------------------------------------------------
  // Create audio asset
  // ----------------------------------------------------------

  const assetId =
    `asset_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}`;

  const newAsset = {
    id: assetId,

    type: "audio" as const,

    uri: asset.uri,

    fileName:
      asset.fileName,

    duration,

    size:
      asset.size,

    mimeType:
      asset.mimeType,

    source:
      asset.source ?? "imported",
  };

  // ----------------------------------------------------------
  // Create audio clip
  // ----------------------------------------------------------

  const clip: CutsAudioClip = {

    id:
      `clip_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2)}`,

    type: "audio",

    assetId,

    clipIndex:
      audioTrack.clips.filter(
        c => c.type === "audio"
      ).length + 1,

    timelineStart,

    timelineEnd,

    start: 0,

    end: duration,

    minStart: 0,

    maxEnd: duration,

    volume: 1,
  };

  console.log(
    "AUDIO CLIP CREATED",
    {
      clip,
      timelineStart,
      timelineEnd,
    }
  );

  return {
    ...project,

    assets: [
      ...project.assets,
      newAsset,
    ],

    tracks:
      project.tracks.map(
        track =>
          track.id === audioTrack.id
            ? {
                ...track,

                clips: [
                  ...track.clips,
                  clip,
                ],
              }
            : track
      ),
  };
}

// ============================================================
// GENERIC TRACK INSERT
// ============================================================

function addClipToTrack(
  project: CutsProject,
  trackId: string,
  clip: CutsClip
): CutsProject {

  return {
    ...project,

    tracks:
      project.tracks.map(
        track =>
          track.id === trackId
            ? {
                ...track,

                clips: [
                  ...track.clips,
                  clip,
                ],
              }
            : track
      ),
  };
}