import React from "react";

import { TouchableOpacity, Text, StyleSheet,} from "react-native";

type Props = {
  title: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
};

export default function ModalButton({
  title,
  onPress,
  color = "#4DA3FF",
  disabled = false,
}: Props) {

  return (
    <TouchableOpacity
      disabled={disabled}
      style={[
        styles.button,
        {
          backgroundColor: color,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
      onPress={onPress}
    >

      <Text style={styles.text}>
        {title}
      </Text>

    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  text: {
    color: "white",
    fontWeight: "700",
    fontSize: 15,
    textAlign: "center",
  },
});