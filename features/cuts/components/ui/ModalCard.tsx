import React from "react";
import { Modal, View, Text,} from "react-native";
import { modalStyles } from "./modalStyles";

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export default function ModalCard({
  visible,
  title,
  subtitle,
  children,
}: Props) {

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
    >
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          <Text style={modalStyles.title}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={modalStyles.subtitle}>
              {subtitle}
            </Text>
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}