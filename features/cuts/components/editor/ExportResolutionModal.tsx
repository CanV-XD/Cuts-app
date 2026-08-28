// ExportResolutionModal.tsx
import React, { useState } from "react";
import { View, Text, TouchableOpacity, Switch, StyleSheet } from "react-native";

import ModalCard from "../ui/ModalCard"; 
import ModalButton from "../ui/ModalButton";
import { modalStyles } from "../ui/modalStyles";
import { ExportResolution } from "../../engine/export/exportBuilder"; 

const RESOLUTIONS = [
  { id: "portrait",  label: "Portrait 9:16 (default)",  width: 1080, height: 1920 },
  { id: "landscape", label: "Landscape 16:9", width: 1920, height: 1080 },
  { id: "square",    label: "Square 1:1",     width: 1080, height: 1080 },
  { id: "story",     label: "Story 4:5",      width: 1080, height: 1350 },
];

type Props = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: (resolution: ExportResolution) => void;
};

export default function ExportResolutionModal({
  visible,
  onCancel,
  onConfirm,
}: Props) {
  const [selectedId, setSelectedId] = useState("portrait");
  const [fillMode, setFillMode] = useState(false); // false = fit (letterbox)

  const selected = RESOLUTIONS.find((r) => r.id === selectedId)!;

  return (
    <ModalCard
      visible={visible}
      title="Export Resolution"
      subtitle="Choose the final video size. Note: text might disappear if using non-default resolution, adjust text position accordingly"
    >
      {/* Resolution options */}
      {RESOLUTIONS.map((res) => {
        const isSelected = selectedId === res.id;

        return (
          <TouchableOpacity
            key={res.id}
            style={[
              styles.option,
              isSelected && styles.optionSelected,
            ]}
            onPress={() => setSelectedId(res.id)}
            activeOpacity={0.75}
          >
            <Text style={styles.optionLabel}>{res.label}</Text>
            <Text style={styles.optionSize}>
              {res.width} × {res.height}
            </Text>
          </TouchableOpacity>
        );
      })}

      {/* Fit / Fill switch */}
      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchLabel}>Crop to fill full frame</Text>
          <Text style={styles.switchHint}>
            On = crop to fill | Off = pillars appear
          </Text>
        </View>

        <Switch
          value={fillMode}
          onValueChange={setFillMode}
          trackColor={{ false: "#555", true: "#4DA3FF" }}
          thumbColor="#fff"
        />
      </View>

      {/* Buttons */}
      <View style={modalStyles.buttonRow}>
        <ModalButton
          title="Cancel"
          color="#444"
          onPress={onCancel}
        />
        <ModalButton
          title="Export"
          color="#4DA3FF"
          onPress={() =>
            onConfirm({
              width: selected.width,
              height: selected.height,
              mode: fillMode ? "fill" : "fit",
            })
          }
        />
      </View>
    </ModalCard>
  );
}

const styles = StyleSheet.create({
  option: {
    backgroundColor: "#2a2a2a",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  optionSelected: {
    backgroundColor: "#4DA3FF",
  },
  optionLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  optionSize: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    marginTop: 2,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 8,
    gap: 12,
  },
  switchLabel: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  switchHint: {
    color: "#888",
    fontSize: 12,
    marginTop: 2,
  },
});