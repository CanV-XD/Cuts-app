import React, { useEffect, useState } from "react";
import { Text, StyleSheet, LayoutChangeEvent } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { CutsTextClip } from "../../engine/types";

type Props = {
  clip: CutsTextClip;
  canvasWidth: number;
  canvasHeight: number;

  // IMPORTANT:
  // This must be the actual exported video dimensions.
  videoWidth: number;
  videoHeight: number;

  onMove: (clipId: string, x: number, y: number) => void;
  selected: boolean;
  onSelect: (clipId: string) => void;
};

const PADDING = 12;

export default function TextOverlay({
  clip,
  canvasWidth,
  canvasHeight,
  videoWidth,
  videoHeight,
  onMove,
  selected,
  onSelect,
}: Props) {
  /*
   * =========================
   * ACTUAL VIDEO RECTANGLE
   * =========================
   *
   * The preview canvas may be a different aspect ratio
   * from the actual video.
   *
   * Example:
   *
   * canvas  = 392.7 × 332.4
   * video   = 1080 × 1920
   *
   * Actual video inside canvas:
   * x = 102.9
   * width = 187.0
   */

  const videoAspect = videoWidth / videoHeight;
  const canvasAspect = canvasWidth / canvasHeight;

  let renderWidth = canvasWidth;
  let renderHeight = canvasHeight;

  let videoOffsetX = 0;
  let videoOffsetY = 0;

  if (canvasAspect > videoAspect) {
    // Canvas is wider than video.
    renderWidth = canvasHeight * videoAspect;

    videoOffsetX =
      (canvasWidth - renderWidth) / 2;
  } else {
    // Canvas is taller than video.
    renderHeight = canvasWidth / videoAspect;

    videoOffsetY =
      (canvasHeight - renderHeight) / 2;
  }

  const videoLeft = videoOffsetX;
  const videoTop = videoOffsetY;

  const videoRight =
    videoLeft + renderWidth;

  const videoBottom =
    videoTop + renderHeight;


  /*
   * =========================
   * INITIAL POSITION
   * =========================
   */

  const initialX =
    Number(clip.position?.x ?? videoLeft + 20);

  const initialY =
    Number(clip.position?.y ?? videoTop + 20);

  const translateX =
    useSharedValue(initialX);

  const translateY =
    useSharedValue(initialY);

  const startX =
    useSharedValue(initialX);

  const startY =
    useSharedValue(initialY);


  /*
   * =========================
   * TEXT BOX SIZE
   * =========================
   */

  const [boxW, setBoxW] =
    useState(0);

  const [boxH, setBoxH] =
    useState(0);


  /*
   * =========================
   * CLAMP
   * =========================
   */

  const clamp = (
    x: number,
    y: number,
    width: number,
    height: number
  ) => {

    const minX =
      videoLeft + PADDING;

    const minY =
      videoTop + PADDING;

    const maxX =
      Math.max(
        minX,
        videoRight - width - PADDING
      );

    const maxY =
      Math.max(
        minY,
        videoBottom - height - PADDING
      );

    return {
      x: Math.min(
        Math.max(x, minX),
        maxX
      ),

      y: Math.min(
        Math.max(y, minY),
        maxY
      ),
    };
  };


  /*
   * =========================
   * LAYOUT
   * =========================
   */

  const onLayout = (
    e: LayoutChangeEvent
  ) => {

    const {
      width,
      height,
    } = e.nativeEvent.layout;

    setBoxW(width);
    setBoxH(height);
  };


  /*
   * =========================
   * SYNC POSITION
   * =========================
   */

  useEffect(() => {

    if (
      boxW === 0 ||
      boxH === 0
    ) {
      return;
    }

    const rawX =
      Number(
        clip.position?.x ??
        videoLeft + 20
      );

    const rawY =
      Number(
        clip.position?.y ??
        videoTop + 20
      );

    const pos =
      clamp(
        rawX,
        rawY,
        boxW,
        boxH
      );

    translateX.value =
      pos.x;

    translateY.value =
      pos.y;

    startX.value =
      pos.x;

    startY.value =
      pos.y;

    console.log(
      "📝 TEXT SYNC",
      clip.id,
      pos,
      {
        boxW,
        boxH,

        canvasWidth,
        canvasHeight,

        videoLeft,
        videoTop,

        videoWidth: renderWidth,
        videoHeight: renderHeight,
      }
    );

  }, [
    clip.position?.x,
    clip.position?.y,
    boxW,
    boxH,

    canvasWidth,
    canvasHeight,

    videoWidth,
    videoHeight,
  ]);


  /*
   * =========================
   * DRAG
   * =========================
   */

  const panGesture =
    Gesture.Pan()

      .onBegin(() => {

        startX.value =
          translateX.value;

        startY.value =
          translateY.value;

        runOnJS(onSelect)(
          clip.id
        );
      })

      .onUpdate((event) => {

        if (
          boxW === 0 ||
          boxH === 0
        ) {
          return;
        }

        const nextX =
          startX.value +
          event.translationX;

        const nextY =
          startY.value +
          event.translationY;

        const minX =
          videoLeft + PADDING;

        const minY =
          videoTop + PADDING;

        const maxX =
          Math.max(
            minX,
            videoRight -
              boxW -
              PADDING
          );

        const maxY =
          Math.max(
            minY,
            videoBottom -
              boxH -
              PADDING
          );

        translateX.value =
          Math.min(
            Math.max(
              nextX,
              minX
            ),
            maxX
          );

        translateY.value =
          Math.min(
            Math.max(
              nextY,
              minY
            ),
            maxY
          );
      })

      .onEnd(() => {

        console.log(
          "SAVE TEXT POS",
          clip.id,
          translateX.value,
          translateY.value
        );

        runOnJS(onMove)(
          clip.id,
          translateX.value,
          translateY.value
        );
      });


  /*
   * =========================
   * ANIMATION
   * =========================
   */

  const animatedStyle =
    useAnimatedStyle(
      () => ({
        transform: [
          {
            translateX:
              translateX.value,
          },
          {
            translateY:
              translateY.value,
          },
        ],
      })
    );


  /*
   * =========================
   * RENDER
   * =========================
   */

  return (
    <GestureDetector
      gesture={panGesture}
    >
      <Animated.View
        onLayout={onLayout}
        style={[
          styles.container,
          animatedStyle,

          {
            maxWidth: Math.max(
              80,
              renderWidth -
                PADDING * 2
            ),
          },

          clip.style.backgroundColor && {
            backgroundColor:
              clip.style.backgroundColor,

            paddingHorizontal: 12,
            paddingVertical: 6,

            borderRadius: 8,
          },

          selected &&
            styles.selected,
        ]}
      >
        <Text
          style={{
            color:
              clip.style.color,

            fontSize:
              clip.style.fontSize,

            fontWeight:
              clip.style.fontWeight as any,

            fontFamily:
              clip.style.fontFamily,

            textAlign:
              clip.style.align,

            flexWrap:
              "wrap",

            textShadowColor:
              clip.style.shadow
                ? "#000"
                : "transparent",

            textShadowOffset: {
              width: 0,
              height: 1,
            },

            textShadowRadius:
              clip.style.shadow
                ? 3
                : 0,
          }}
        >
          {clip.content}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}


const styles =
  StyleSheet.create({

    container: {
      position: "absolute",
      left: 0,
      top: 0,
    },

    selected: {
      borderWidth: 2,
      borderColor: "#2196F3",
      borderRadius: 8,
    },

  });