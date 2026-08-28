import { captureRef } from "react-native-view-shot";
import { RefObject } from "react";
import { View } from "react-native";

export async function renderTextPNG(
  ref: RefObject<View | null>,
  width:number,
  height:number
){
  return await captureRef(
    ref,
    {
      format:"png",
      quality:1,
      result:"tmpfile",
      width,
      height,
    }
  );
}