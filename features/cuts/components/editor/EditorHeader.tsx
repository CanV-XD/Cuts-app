import React, { useState, } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput } from "react-native";
import { Menu } from "react-native-paper";
import MenuItem from "react-native-paper/lib/typescript/components/Menu/MenuItem";

type Props = {
  projectName: string;
  onRenameProject: (name: string) => void;
  onExport: () => void;
};

export default function EditorHeader({
  projectName,
  onRenameProject,
  onExport,
}: Props) { 
  const [renameVisible, setRenameVisible] = useState(false);
  const [tempName, setTempName] = useState(projectName);
  const [menuVisible, setMenuVisible] = useState(false);

  // projectName is linked to project.name in EdotrScreen.tsx
  return (
    <View style={styles.container}>

      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableOpacity onPress={() => setMenuVisible(true)}>
          <Text style={styles.title}>
            {projectName} ▼
          </Text>
        </TouchableOpacity>
        }
      >
        <Menu.Item
          title="Rename Project"
          titleStyle={styles.menuTitle}
          onPress={() => {
            setMenuVisible(false);
            setTempName(projectName);
            setRenameVisible(true);
          }}
        />
        <Menu.Item title="Placeholder 1" titleStyle={styles.menuTitle} />

      </Menu>

      <TouchableOpacity>
        <Text 
        style={styles.export}
        onPress={onExport}
        > 
          Export
        </Text>
      </TouchableOpacity>
      

          <Modal
            visible={renameVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setRenameVisible(false)}
          >
            <View style={styles.modalBackground}>
              <View style={styles.modalBox}>
                <Text style={styles.modalTitle}>
                  Rename Project
                </Text>

                <TextInput
                  value={tempName}
                  onChangeText={setTempName}
                  style={styles.input}
                  autoFocus
                  selectTextOnFocus
                  maxLength={40}
                />

                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={() => {
                    const newName = tempName.trim();
                    if (!newName) return;
                      onRenameProject(newName);
                      setRenameVisible(false);
                  }}
                >
                <Text style={styles.buttonText}>
                  Confirm
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setRenameVisible(false)}
              >
              <Text style={styles.buttonText}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  ); 
}


const styles = StyleSheet.create({
  container:{
    height:50,
    backgroundColor:"#181818",
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    paddingHorizontal:16,
  },
  menu: {
    borderRadius: 15,
    
  },
  menuTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    justifyContent: "center",
  },

  title:{
    color:"#fff",
    fontSize:16,
    fontWeight:"600",
  },

  export:{
    color:"#4A90E2",
    fontWeight:"bold",
  },
  modalBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  modalBox: {
    width: 300,
    padding: 20,
    backgroundColor: "#333",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset:{
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#2A2A3A",
    color: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderRadius: 10,
  },
  confirmButton: {
    backgroundColor: "#4A90E2",
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 8,
  },
  cancelButton: {
    backgroundColor: "#444455",
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});