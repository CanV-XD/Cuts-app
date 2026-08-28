// engine/export/types.ts

export type RenderVideo = {
  uri: string;

  // mark the start & end on timeline
  timelineStart: number; 
  timelineEnd: number;

  // mark the start & end on source video (could be trim/split)
  sourceStart: number;
  sourceEnd: number;

  volume: number;
  // For later mute video feature
  //includeOriginalAudio: boolean;
};

export type RenderAudio = {
  uri: string;

  // similar case with video
  timelineStart: number;
  timelineEnd: number;

  sourceStart: number;
  sourceEnd: number;

  volume: number;
  // For later mute video feature
  //includeOriginalAudio: boolean;
};

export type RenderText = {
  content: string;
  pngUri?: string;

  timelineStart: number;
  timelineEnd: number;

  x: number;
  y: number;

  fontSize: number;
  fontColor: string;
  fontFamily: string;
  fontWeight?: string | number;

  backgroundColor?: string;
  align?: "left" | "center" | "right";
  shadow?: boolean;

  scale?: number;
};

export type RenderTimeline = {
  duration: number;

  videos: RenderVideo[];
  audios: RenderAudio[];
  texts: RenderText[];
  videoWidth: number;
  videoHeight: number;
  fitMode: "fit" | "fill";
};