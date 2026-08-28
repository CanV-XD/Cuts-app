import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import {
  CutsAsset,
  CutsVideoClip,
} from "../../../engine/types";

type Props = {
  width: number;
  icon: string;
  iconBackgroundColor: string;
  title: string;
  duration?: number;
};

export default function TimelineClipInfo({
  width,
  icon,
  iconBackgroundColor,
  title,
  duration
}: Props) {
  

  return (
  <View style={styles.container}>

    {/* Thumbnail */}
    <View
      style={[
        styles.thumbnail,
        {
          backgroundColor: iconBackgroundColor,
        },
      ]}
    >
      <Text style={styles.thumbnailIcon}>
        {icon}
      </Text>
    </View>

    {width >= 45 && (
      <View style={styles.info}>

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={styles.title}
        >
          {title}
        </Text>

        {duration !== undefined && width >= 150 && (
          <Text style={styles.duration}>
            {duration.toFixed(1)} s
          </Text>
        )}

      </View>
    )}

  </View>
);
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    //paddingHorizontal: 8,
    overflow: "hidden",
    paddingLeft: 1,
  },

  thumbnail: {
    width: 34,
    height: 34,
    borderRadius: 6,

    justifyContent: "center",
    alignItems: "center",

    marginRight: 6,
  },

  thumbnailIcon: {
    fontSize: 18,
  },

  info: {
    flex: 1,
    justifyContent: "center",
  },

  title: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "700",
  },

  duration: {
    marginTop: 2,
    color: "#D0D0D0",
    fontSize: 10,
  },

});