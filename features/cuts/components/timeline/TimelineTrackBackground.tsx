import React from "react";
import { View, StyleSheet } from "react-native";

import {
  editorConfig,
  timeToPx,
} from "../../engine/editorConfig";

type Props = {
  duration: number;
  widthBefore0s: number;
};

export default function TimelineTrackBackground({
  duration,
  widthBefore0s,
}: Props) {
  const lines = [];

  for (let s = 0; s <= duration; s++) {
    const major =
      s % editorConfig.majorTickEvery === 0;

    lines.push(
      <View
        key={s}
        style={[
          styles.line,
          {
            left: timeToPx(s) + widthBefore0s,
            backgroundColor: major
              ? "#353535"
              : "#252525",
          },
        ]}
      />
    );
  }

  return (
    <View style={styles.container}>
      {lines}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },

  line: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
  },
});