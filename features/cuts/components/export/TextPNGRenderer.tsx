import React from "react";
import { View, Text } from "react-native";

type Props = {
  text: {
    content: string;
    x: number;
    y: number;
    fontSize: number;
    fontFamily: string;
    fontWeight: string;
    fontColor: string;
    backgroundColor?: string;
    align?: "left" | "center" | "right";
    shadow?: boolean;
    scale?: number;
  };
  width: number;
  height: number;
};

export default function TextPNGRenderer({
  text,
  width,
  height,
}: Props) {

  const scale = text.scale ?? 1;

  console.log("EXPORT TEXT POSITION", {
    x: text.x,
    y: text.y,
    fontSize: text.fontSize,
    scale,
    width,
    height,
  });

  return (
    <View
      style={{
        width,
        height,
        backgroundColor: "transparent",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: text.x,
          top: text.y,

          ...(text.backgroundColor
            ? {
                backgroundColor: text.backgroundColor,
                paddingHorizontal: 12 * scale,
                paddingVertical: 6 * scale,
                borderRadius: 8 * scale,
              }
            : {}),

          maxWidth: Math.max(
            80 * scale,
            width - 24 * scale
          ),
        }}
      >
        <Text
          style={{
            color: text.fontColor,
            fontSize: text.fontSize,
            fontWeight: text.fontWeight as any,
            fontFamily: text.fontFamily,
            textAlign: text.align,
            flexWrap: "wrap",

            textShadowColor: text.shadow
              ? "#000"
              : "transparent",

            textShadowOffset: {
              width: 0,
              height: 1 * scale,
            },

            textShadowRadius: text.shadow
              ? 3 * scale
              : 0,
          }}
        >
          {text.content}
        </Text>
      </View>
    </View>
  );
}