
import { TextStyle } from "react-native";
import { RecordingTimelineItem } from "../ai/recordingContent";

export type CutsProject = {
  version: string;
  projectId: string;
  name: string;
  fps: number;
  //currentTime: number;

  resolution: {
    width?: number;
    height?: number;
  };

  tracks: CutsTrack[];
  activeVideoTrackId?: string;
  assets: CutsAsset[];
  createdAt:number;
  updatedAt:number;
  
  recordingMode?: "free" | "guided";
  guidedPlan?:{
    timeline: RecordingTimelineItem[];
    script: string;
    language: string;
    template: string;
    propertyInfo: string;
    projectVoiceover?: {
      clipId: string;
      assetId: string;
      fileName: string;
      completedAt: number;
    };

    completedShots?: {
      [timelineItemId: string]: {
        // keep old fields for backward compatibility
        clipId?: string;
        assetId?: string;
        fileName?: string;
        completedAt?: number;

        // new optional per-medium info
        video?: {
          clipId: string;
          assetId: string;
          fileName?: string;
          completedAt: number;
        };
        audio?: {
          clipId: string;
          assetId: string;
          fileName?: string;
          completedAt: number;
        };
      };
    };
  }
};

export type TrackType = "video" | "audio" | "text";

export type CutsTrack = {
  id: string;
  type: TrackType;
  name: string;
  trackNumber: number; 
  zIndex: number;
  clips: CutsClip[];
};

export type CutsClip =
  | CutsVideoClip
  | CutsTextClip
  | CutsAudioClip;

export type CutsBaseClip = {
  id: string;

  timelineStart: number;
  timelineEnd: number;
  //clipIndex?: number;

  //selected?: boolean;
  locked?: boolean;
  hidden?: boolean;
};

export type CutsAssetClip = CutsBaseClip & {
    assetId: string;
    clipIndex: number;
    displayName?: string; //optional if user rename clip
};

export type CutsVideoClip = CutsAssetClip & {
  type: "video";
  start: number;
  end: number;

  width?: number;
  height?: number;
  // for trim
  minStart?: number;
  maxEnd?: number;

  speed?: number;
  volume?: number;

  transform?: {
    x: number;
    y: number;
    scale: number;
    rotation: number;
  };

  effects?: string[];
};

export type CutsTextClip = CutsBaseClip & {
  type: "text";

  content: string;

  style:{
    fontFamily:string;
    fontSize:number;
    fontWeight: TextStyle["fontWeight"];
    color:string;
    align: TextStyle["textAlign"];
    backgroundColor?: string;
    shadow?: boolean;
    //scale: number;
  }

  position: {
    x: number;
    y: number;
  };
  clipbgColor?: string;
  clipIndex?: number;
  pngUri?: string; // generated PNG URI for export
};

export type CutsAudioClip = CutsBaseClip & {
  type: "audio";

  assetId: string;

  volume: number;
  start: number;
  end: number;
  // for trim
  minStart?: number;
  maxEnd?: number;
  
  fadeIn?: number;
  fadeOut?: number;

  clipIndex?: number;
};

export type CutsAsset = {
  id: string;
  type: "video" | "audio" | "image";
  uri: string;
  assetPath?: string;
  fileName?: string;
  displayName?: string;
  duration?: number;
  width?: number;
  height?: number;
  size?: number;
  mimeType?: string;
  source?: "imported" | "recorded";
};

// for storage & export
export type CutsEditorState = {
  currentTime:number;
  selectedClipId?:string;
  isPlaying:boolean;
};

type ProjectIndex = {
  projectId: string;
  name: string;
  updatedAt: number;
};

// for render (seems useless)
export type RenderFrame = {
  clip: CutsVideoClip;
  asset: CutsAsset;

  // timeline position
  timelineTime: number;

  // actual timestamp inside the source video
  sourceTime: number;

  playbackRate: number;

  opacity: number;
};

// somewhere near the top of CutsScreen or in types
export type ExportTextClip = CutsTextClip & {
  scale?: number;
};