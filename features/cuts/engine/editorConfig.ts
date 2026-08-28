export const editorConfig = {
    zoom: 40,
    mintimelineDurationWidth: 60,
    trackHeight: 60,
    clipHeight: 40,
    rulerHeight: 40,
    secondsPerTick: 1,
    majorTickEvery: 5,
    trackLabelWidth: 55,
    minClipDuration: 0.3,
    snapThreshold: 0.12,
    elasticResistance: 0.35,
};

export function timeToPx(seconds:number){
    return seconds * editorConfig.zoom;
}

export function pxToTime(px:number){
    return px / editorConfig.zoom;
}

export const FRAME_RATE = 30;

export function snapToFrame(time: number) {
  const frame = Math.round(time * FRAME_RATE);
  return frame / FRAME_RATE;
}