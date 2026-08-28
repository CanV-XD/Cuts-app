import { CutsVideoClip, CutsTextClip, CutsAudioClip } from "../types";

const FRAME_RATE = 30;
const MIN_DURATION = 0.1;

function snapToFrame(time: number) {
  return Math.round(time * FRAME_RATE) / FRAME_RATE;
}

export function splitVideoClip(
  clip: CutsVideoClip,
  splitTime: number
): [CutsVideoClip, CutsVideoClip] | null {

  let split = snapToFrame(splitTime);

  split = Math.max(
    clip.timelineStart + MIN_DURATION,
    Math.min(
      split,
      clip.timelineEnd - MIN_DURATION
    )
  );

  if (
    split <= clip.timelineStart ||
    split >= clip.timelineEnd
  ) {
    return null;
  }

  const offset = split - clip.timelineStart;
  const currentIndex = clip.clipIndex ?? 1;

  const left: CutsVideoClip = {
    ...clip,
    id: `${clip.id}_L_${Date.now()}`,
    clipIndex: currentIndex,
    end: clip.start + offset,
    timelineEnd: split,
    // for trim
    minStart: clip.minStart ?? clip.start,
    maxEnd: clip.start + offset,
  };

  const right: CutsVideoClip = {
    ...clip,
    id: `${clip.id}_R_${Date.now()}`,
    clipIndex: currentIndex + 1,
    start: clip.start + offset,
    timelineStart: split,
    //for trim
    minStart: clip.start + offset,
    maxEnd: clip.maxEnd ?? clip.end,
    selected: false,
  };
  console.log("SPLIT RESULT:", clip.type, { //fix mystery empty space after split func
  left: {
    id: left.id,
    clipIndex: left.clipIndex,
    timelineStart: left.timelineStart,
    timelineEnd: left.timelineEnd,
  },
  right: {
    id: right.id,
    clipIndex: right.clipIndex,
    timelineStart: right.timelineStart,
    timelineEnd: right.timelineEnd,
  },
  gap:
    right.timelineStart - left.timelineEnd,
});
console.log("INDEX CHECK", {
  original: clip.clipIndex,
  left: left.clipIndex,
  right: right.clipIndex,
});

  return [left, right];
}



export function splitTextClip(
  clip: CutsTextClip,
  splitTime: number
): [CutsTextClip, CutsTextClip] | null {

  let split = snapToFrame(splitTime);

  split = Math.max(
    clip.timelineStart + MIN_DURATION,
    Math.min(
      split,
      clip.timelineEnd - MIN_DURATION
    )
  );

  if (
    split <= clip.timelineStart ||
    split >= clip.timelineEnd
  ) {
    return null;
  }


  const left: CutsTextClip = {
    ...clip,
    id: `${clip.id}_L_${Date.now()}`,
    timelineEnd: split,
  };


  const right: CutsTextClip = {
    ...clip,
    id: `${clip.id}_R_${Date.now()}`,
    timelineStart: split,
  };
  console.log("SPLIT RESULT:", clip.type, { //fix mystery empty space after split func
  left: {
    id: left.id,
    clipIndex: left.clipIndex,
    timelineStart: left.timelineStart,
    timelineEnd: left.timelineEnd,
  },
  right: {
    id: right.id,
    clipIndex: right.clipIndex,
    timelineStart: right.timelineStart,
    timelineEnd: right.timelineEnd,
  },
  gap:
    right.timelineStart - left.timelineEnd,
});
// Index no need for text clip


  return [left, right];
}



export function splitAudioClip(
  clip: CutsAudioClip,
  splitTime: number
): [CutsAudioClip, CutsAudioClip] | null {

  let split = snapToFrame(splitTime);

  split = Math.max(
    clip.timelineStart + MIN_DURATION,
    Math.min(
      split,
      clip.timelineEnd - MIN_DURATION
    )
  );

  if (split <= clip.timelineStart || split >= clip.timelineEnd) return null;

  const offset = split - clip.timelineStart;

  const currentIndex = clip.clipIndex ?? 1;


  const left: CutsAudioClip = {
    ...clip,
    id:`${clip.id}_L_${Date.now()}`,
    clipIndex: currentIndex,
    timelineEnd: split,
    end: clip.start + offset,
    minStart: clip.minStart ?? clip.start,
    maxEnd: clip.start + offset,
  };


  const right: CutsAudioClip = {
    ...clip,
    id:`${clip.id}_R_${Date.now()}`,
    clipIndex: currentIndex + 1,
    timelineStart: split,
    start: clip.start + offset,
    minStart: clip.start + (split - clip.timelineStart),
    maxEnd: clip.maxEnd ?? clip.end,
    selected:false,
  };


  console.log("AUDIO SPLIT RESULT", {
    left:{
      timelineStart:left.timelineStart,
      timelineEnd:left.timelineEnd,
      start:left.start,
      end:left.end,
    },
    right:{
      timelineStart:right.timelineStart,
      timelineEnd:right.timelineEnd,
      start:right.start,
      end:right.end,
    }
  });

  return [
    left,
    right,
  ];
}