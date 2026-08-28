import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { View } from "react-native";

import TextPNGRenderer from "./TextPNGRenderer";
import { renderTextPNG } from "../../engine/export/renderTextPNG";

export type TextPNGData = {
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

export type TextPNGExportHandle = {
  generatePNG: (
    text: TextPNGData,
    size: { width: number; height: number },
  ) => Promise<string>;
};

const TextPNGExportHost = forwardRef<TextPNGExportHandle>(({}, ref) => {
  const viewRef = useRef<View>(null);

  const [text, setText] = useState<TextPNGData | null>(null);

  const [size, setSize] = useState({
    width: 1280,
    height: 720,
  });

  useImperativeHandle(ref, () => ({
    generatePNG: async (
      newText,
      newSize,
    ) => {
      setText(newText);
      setSize(newSize);
/*
      console.log(
        "📥 TEXT PNG DATA:",
        JSON.stringify(newText, null, 2)
      );
*/
      await new Promise((resolve) =>
        setTimeout(resolve, 300)
      );

      return await renderTextPNG(
        viewRef,
        newSize.width,
        newSize.height
      );
    },
  }));

  return (
    <View
      ref={viewRef}
      collapsable={false}
      style={{
        width: size.width,
        height: size.height,
        position: "absolute",
        left: -5000,
        top: -5000,
      }}
    >
      {text && (
        <TextPNGRenderer
          text={text}
          width={size.width}
          height={size.height}
        />
      )}
    </View>
  );
});

export default TextPNGExportHost;