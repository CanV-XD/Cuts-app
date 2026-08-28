import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { editorConfig, timeToPx } from "../../engine/editorConfig";

type Props = {
  duration: number;
  onSeek: (time: number) => void;
  widthBefore0s: number; // Added to offset timeline ruler starting point
};

export default function TimelineHeader({ duration, onSeek, widthBefore0s}: Props) {
  const ticks = [];

  for (let s = 0; s <= duration; s += 1) {
    const major = s % editorConfig.majorTickEvery === 0;

    ticks.push(
      <View
        key={s}
        style={[
          styles.tick,
          { left: timeToPx(s) + widthBefore0s }, // Offset ticks to start at playhead position
        ]}
      >
        <View style={[styles.line, major && styles.majorLine]} />
        {major && <Text style={styles.label}>{s}s</Text>}
      </View>
    );
  }

  return (
    <Pressable
      style={styles.container}
      onPress={(e) => {
        const x = e.nativeEvent.locationX - widthBefore0s; // Subtract offset when translating taps

        const time = Math.max(
          0,
          (x + 5) / editorConfig.zoom
        );

        onSeek(time);
      }}
    >
      {ticks}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    height: editorConfig.rulerHeight,
    position: "relative",
  },
  tick: {
    position: "absolute",
  },
  line: {
    width: 1,
    height: 8,
    backgroundColor: "#777",
  },
  majorLine: {
    height: 15,
    backgroundColor: "#FFF",
  },
  label: {
    fontSize: 10,
    color: "#AAA",
  },
});