import React from "react";

import { TextInput, StyleSheet,} from "react-native";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  style?: any;
};

export default function ModalTextInput({
  value,
  onChangeText,
  placeholder,
  multiline,
  numberOfLines,
  style,
}: Props) {

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#888"
      multiline={multiline}
      numberOfLines={numberOfLines}
      style={[styles.input, multiline && styles.multilineInput, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: "#333",
    color: "white",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 220,
    textAlignVertical: "top",
    paddingTop: 14,
  },
});