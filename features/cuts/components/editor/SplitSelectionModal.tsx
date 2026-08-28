import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, } from "react-native";

import { CutsAsset, CutsClip } from "../../engine/types";
import ModalButton from "../ui/ModalButton";
import ModalCard from "../ui/ModalCard";
import { modalStyles } from "../ui/modalStyles";

type Props = {
  visible: boolean;
  clips: CutsClip[];
  assets: CutsAsset[];
  selectedClipIds: string[];
  onToggleClip: (clipId: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
};


export default function SplitSelectionModal({
  visible,
  clips,
  assets,
  selectedClipIds,
  onToggleClip,
  onConfirm,
  onCancel,
}: Props) {

  if (!visible) {
    return null;
  }

  const isSelected = (clipId: string) =>
    selectedClipIds.includes(clipId);

  const getClipName = (clip: CutsClip) => {

  if (
    clip.type === "video" ||
    clip.type === "audio"
  ) {

    const asset = assets.find(
      a => a.id === clip.assetId
    );

    return asset?.fileName ??
      (clip.type === "video"
        ? "Video"
        : "Audio");
  }

  return clip.content.length > 25
    ? `${clip.content.substring(0, 25)}...`
    : clip.content;

};

  return (
    <ModalCard
    visible={visible}
    title="Select clips to split"
    subtitle="Choose one or more clips."
    >
        {
          clips.map((clip, index) => {
            const selected = isSelected(clip.id);
            return (
              <TouchableOpacity
                key={clip.id}
                style={[
                  styles.item,
                  selected && styles.selectedItem,
                ]}

                onPress={() =>
                  onToggleClip(clip.id)
                }
              >

                <View style={styles.row}>
                  <Text style={styles.checkbox}>
                    {
                      selected
                        ? "☑"
                        : "☐"
                    }
                  </Text>
                  <View style={styles.info}>
                    <Text style={styles.text}>

                      {clip.type === "video"
                        ? `🎬 ${getClipName(clip)}`
                        : clip.type === "text"
                        ? `📝 ${getClipName(clip)}`
                        : `🎵 ${getClipName(clip)}`
                      }
                    </Text>


                    <Text style={styles.type}>
                      {clip.type}
                    </Text>

                    <Text style={styles.time}>

                      {clip.timelineStart.toFixed(1)}
                      s
                      {"  →  "}
                      {clip.timelineEnd.toFixed(1)}
                      s
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        }

        <View style={modalStyles.row}>
          <ModalButton
            title="Cancel"
            color="#555"
            onPress={onCancel}
          />

          <ModalButton
            title={`Split (${selectedClipIds.length})`}
            disabled={selectedClipIds.length === 0}
            onPress={onConfirm}
          />
        </View>
      </ModalCard>
  );
}



const styles = StyleSheet.create({
  item:{
    backgroundColor:"#333",
    padding:14,
    borderRadius:10,
    marginBottom:10,
    borderWidth:2,
    borderColor:"transparent",
  },

  selectedItem:{
    backgroundColor:"#24476D",
    borderColor:"#4DA3FF",
  },

  row:{
    flexDirection:"row",
    alignItems:"center",
  },

  checkbox:{
    fontSize:22,
    marginRight:12,
    color:"white",
  },

  info:{
    flex:1,
  },

  text:{
    color:"white",
    fontWeight:"700",
    fontSize:15,
  },

  type:{
    color:"#BFD8FF",
    marginTop:2,
    fontSize:13,
    textTransform:"capitalize",
  },

  time:{
    color:"#AAA",
    marginTop:4,
    fontSize:12,
  },

});