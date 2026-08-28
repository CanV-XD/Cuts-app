import React, { useState, useEffect } from "react";
import {View, Text, TouchableOpacity, Switch, } from "react-native";
import { CutsTextClip } from "../../engine/types";
import { modalStyles } from "../ui/modalStyles";
import ModalButton from "../ui/ModalButton";
import ModalCard from "../ui/ModalCard";
import ModalTextInput from "../ui/ModalTextInput";


type AddTextModalProps = {
  visible: boolean;
  initialText?: string;
  title?: string;
  confirmText?: string;
  onConfirm: (
    content: string,
  ) => void;
  onCancel: () => void;
};

type EditTextModalProps = {
  visible: boolean;

  initialText?: string;

  initialStyle?: CutsTextClip["style"];

  onConfirm: (
    content: string,
    style: {
      fontFamily?: string;
      fontSize: number;
      fontWeight: "normal" | "bold";
      color: string;
      align: "left" | "center" | "right";
      backgroundColor?: string;
      shadow?: boolean;
    }
  ) => void;

  onCancel: () => void;
};

export default function AddTextModal({
  visible,
  onConfirm,
  onCancel,
  initialText="",
  title = "Add text",
  confirmText="Add",
}: AddTextModalProps) {

  const [text, setText] = useState(initialText);
  useEffect(() => {
    if(visible){
      setText(initialText);
    }
  }, [visible, initialText]);

  const handleConfirm = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    onConfirm(trimmed);
    setText("");
  };

  return (
    <ModalCard
    visible={visible}
    title={title}
    subtitle="Enter subtitle content"
>

    <ModalTextInput
        value={text}
        onChangeText={setText}
        placeholder="e.g. Living Room"
        multiline
        numberOfLines={12}
        style={{ minHeight: 220 }}
    />

    <View style={modalStyles.row}>

        <ModalButton
            title="Cancel"
            color="#555"
            onPress={() => {
                setText("");
                onCancel();}}
        />

        <ModalButton
            title={confirmText}
            onPress={handleConfirm}
        />

    </View>

</ModalCard>
  );
}

export function EditTextModal({
  visible,
  initialText = "",
  initialStyle,
  onConfirm,
  onCancel,
}: EditTextModalProps) {

  const [text, setText] = useState(initialText);

  const [fontSize, setFontSize] = useState(24);
  const [fontColor, setFontColor] = useState("#FFFFFF");
  const [bold, setBold] = useState(true);
  const [shadow, setShadow] = useState(true);
  const [backgroundColor, setBackgroundColor] = useState<string | undefined>(undefined);
  const [textAlign, setTextAlign] = useState<"left" | "center" | "right">("center");

  useEffect(() => {
    if (visible) {
      setText(initialText);

      setFontSize(initialStyle?.fontSize ?? 24);
      setFontColor(initialStyle?.color ?? "#FFFFFF");
      setBold(initialStyle?.fontWeight === "bold");
      setShadow(initialStyle?.shadow ?? true);
      setBackgroundColor(initialStyle?.backgroundColor);
      setTextAlign(
        initialStyle?.align === "left" ||
        initialStyle?.align === "right"
        ? initialStyle.align
        : "center"
      );
    }
  }, [visible, initialText]);

  const handleConfirm = () => {
    const trimmed = text.trim();

    if (!trimmed) {
      return;
    }

    onConfirm(trimmed, {
      fontFamily: "System",
      fontSize,
      fontWeight: bold ? "bold" : "normal",
      color: fontColor,
      align: textAlign,
      backgroundColor: backgroundColor,
      shadow,
    });
  };

  return (
  <ModalCard
    visible={visible}
    title="Edit text"
    subtitle="Change subtitle content"
  >
    <ModalTextInput
      value={text}
      onChangeText={setText}
      placeholder="Enter text"
    />

    {/* Font Size */}
    <Text
      style={{
        color: "#FFF",
        marginTop: 20,
        marginBottom: 8,
        fontWeight: "bold",
      }}
    >
      Font Size
    </Text>

    <View
      style={{
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
      }}
    >
      <TouchableOpacity
        onPress={() =>
          setFontSize((value) =>
            Math.max(14, value - 2)
          )
        }
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#555",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            color: "#FFF",
            fontSize: 20,
            fontWeight: "bold",
          }}
        >
          -
        </Text>
      </TouchableOpacity>

      <Text
        style={{
          color: "#FFF",
          fontSize: 20,
          fontWeight: "bold",
          minWidth: 50,
          textAlign: "center",
        }}
      >
        {fontSize}
      </Text>

      <TouchableOpacity
        onPress={() =>
          setFontSize((value) =>
            Math.min(48, value + 2)
          )
        }
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: "#555",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            color: "#FFF",
            fontSize: 20,
            fontWeight: "bold",
          }}
        >
          +
        </Text>
      </TouchableOpacity>
    </View>

    {/* Font Colour */}
    <Text
      style={{
        color: "#FFF",
        marginTop: 20,
        marginBottom: 8,
        fontWeight: "bold",
      }}
    >
      Font Colour
    </Text>

    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
      }}
    >
      {[
        "#FFFFFF",
        "#000000",
        "#FF0000",
        "#FFD700",
        "#2196F3",
      ].map((color) => (
        <TouchableOpacity
          key={color}
          onPress={() => setFontColor(color)}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: color,
            borderWidth:
              fontColor === color ? 3 : 1,
            borderColor:
              fontColor === color
                ? "#4CAF50"
                : "#999",
          }}
        />
      ))}
    </View>

    {/* Bold */}
    <View
      style={{
        marginTop: 20,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#FFF" }}>
        Bold
      </Text>

      <Switch
        value={bold}
        onValueChange={setBold}
      />
    </View>

    {/* Shadow */}
    <View
      style={{
        marginTop: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#FFF" }}>
        Shadow
      </Text>

      <Switch
        value={shadow}
        onValueChange={setShadow}
      />
    </View>

    {/* Background */}
    <Text
      style={{
        color: "#FFF",
        marginTop: 20,
        marginBottom: 8,
        fontWeight: "bold",
      }}
    >
      Background
    </Text>

    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
      }}
    >
      {[
        { name: "None", value: undefined },
        { name: "Black", value: "#00000088" },
        { name: "White", value: "#FFFFFF88" },
      ].map((item) => (
        <TouchableOpacity
          key={item.name}
          onPress={() =>
            setBackgroundColor(item.value)
          }
          style={{
            width: 70,
            height: 32,
            borderRadius: 16,
            backgroundColor:
              item.value ?? "#444",
            justifyContent: "center",
            alignItems: "center",
            borderWidth:
              backgroundColor === item.value
                ? 3
                : 1,
            borderColor:
              backgroundColor === item.value
                ? "#4CAF50"
                : "#999",
          }}
        >
          <Text
            style={{
              color:
                item.name === "White"
                  ? "#000"
                  : "#FFF",
              fontSize: 12,
            }}
          >
            {item.name}
          </Text>
        </TouchableOpacity>
      ))}
    </View>

    {/* Alignment */}
    <Text
      style={{
        color: "#FFF",
        marginTop: 20,
        marginBottom: 8,
        fontWeight: "bold",
      }}
    >
      Alignment
    </Text>

    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-around",
      }}
    >
      {[
        {
          label: "Left",
          value: "left",
        },
        {
          label: "Center",
          value: "center",
        },
        {
          label: "Right",
          value: "right",
        },
      ].map((item) => (
        <TouchableOpacity
          key={item.value}
          onPress={() =>
            setTextAlign(
              item.value as
                | "left"
                | "center"
                | "right"
            )
          }
          style={{
            paddingHorizontal: 15,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor:
              textAlign === item.value
                ? "#2196F3"
                : "#555",
          }}
        >
          <Text
            style={{
              color: "#FFF",
            }}
          >
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>

    <View style={modalStyles.row}>
      <ModalButton
        title="Cancel"
        color="#555"
        onPress={onCancel}
      />

      <ModalButton
        title="Save"
        onPress={handleConfirm}
      />
    </View>
  </ModalCard>
);
}