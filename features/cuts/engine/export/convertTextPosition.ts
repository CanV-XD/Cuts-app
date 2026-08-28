export function convertTextPosition(
  x: number,
  y: number,
  previewWidth: number,
  previewHeight: number,
  videoWidth: number,
  videoHeight: number
) {
  const videoAspect = videoWidth / videoHeight;
  const previewAspect = previewWidth / previewHeight;

  let renderWidth = previewWidth;
  let renderHeight = previewHeight;
  let offsetX = 0;
  let offsetY = 0;

  // Calculate the actual video rectangle inside the preview canvas.
  if (previewAspect > videoAspect) {
    // Video is narrower than the preview.
    renderWidth = previewHeight * videoAspect;
    offsetX = (previewWidth - renderWidth) / 2;
  } else {
    // Video is wider than the preview.
    renderHeight = previewWidth / videoAspect;
    offsetY = (previewHeight - renderHeight) / 2;
  }

  // Convert canvas coordinates -> coordinates relative to the video.
  const relativeX = x - offsetX;
  const relativeY = y - offsetY;

  // Convert video-relative coordinates into 0..1.
  const xRatio = relativeX / renderWidth;
  const yRatio = relativeY / renderHeight;

  const outputX = xRatio * videoWidth;
  const outputY = yRatio * videoHeight;

  console.log("TEXT POSITION CONVERSION", {
    inputX: x,
    inputY: y,

    previewWidth,
    previewHeight,

    videoWidth,
    videoHeight,

    offsetX,
    offsetY,

    renderWidth,
    renderHeight,

    relativeX,
    relativeY,

    xRatio,
    yRatio,

    outputX,
    outputY,
  });

  return {
    x: outputX,
    y: outputY,

    // Scale based on the actual rendered video width,
    // not the entire preview canvas.
    scale: videoWidth / renderWidth,
  };
}