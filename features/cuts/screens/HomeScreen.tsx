import React, { useEffect, useState, useCallback } from "react";
import {View, Text, StyleSheet, FlatList, TouchableOpacity,} from "react-native";
import { useFocusEffect } from "expo-router";
import { listProjectInfo, deleteProject, } from "../storage/projectStorage";
import DeleteProjectModal from "../components/editor/DeleteProjectModal";


type Props = {
  onCreateProject: () => void;
  onOpenProject: (projectId: string) => void;
};

function formatDuration(seconds: number) {

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatUpdatedAt(timestamp: number) {

  const date = new Date(timestamp);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  }) +
  " • " +
  date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function HomeScreen({
  onCreateProject,
  onOpenProject,
}: Props) {

 const [projects, setProjects] = useState<{
  id: string;
  name: string;
  updatedAt: number;
  duration: number;
  clipCount: number;
  recordingMode: "free" | "guided";
}[]>([]);

 const [deleteVisible, setDeleteVisible] =
  useState(false);


const [selectedProject, setSelectedProject] =
  useState<{
    id:string;
    name:string;
  } | null>(null);

 

//refresh for up-to-date info
  async function refreshProjects() {
    const list = await listProjectInfo();
    setProjects(list);
  }

  useFocusEffect(
    useCallback(() => {
        refreshProjects();
    }, [])
  )

  // delete project button
  async function handleDeleteProject(){

  if(!selectedProject){
    return;
  }


  await deleteProject(
    selectedProject.id
  );


  setDeleteVisible(false);

  setSelectedProject(null);


  await refreshProjects();

}

  return (
    <View style={styles.container}>

      <View style={styles.header}>
      <Text style={styles.title}>
        Cuts
      </Text>
      <Text style={styles.description}>
        Create property tours in minutes.
      </Text>
      <Text style={styles.description}>
        數分鐘內輕鬆建立看房導覽
      </Text>
      </View>

      {projects.length === 0 ? (

        <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>
            🎬
            </Text>

        <Text style={styles.emptyTitle}>
            Welcome to Cuts
        </Text>

        <Text style={styles.emptyText}>
            Create your first property video{"\n"}
            to start editing.
        </Text>
        </View>

      ) : (

        <FlatList
  data={projects}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => (
    <TouchableOpacity style={styles.projectCard}
    onPress={() => onOpenProject(item.id)}>

      {/* Header */}
      <View style={styles.cardHeader}>

        <View style={styles.projectInfo}>
  <View style={styles.projectNameRow}>
    <Text
      style={styles.projectName}
      numberOfLines={1}
    >
      {item.name}
    </Text>

    <View
      style={[
        styles.modeBadge,
        item.recordingMode === "guided"
          ? styles.guidedBadge
          : styles.freeBadge,
      ]}
    >
      <Text style={styles.modeBadgeText}>
        {item.recordingMode === "guided"
          ? "Guided"
          : "Free"}
      </Text>
    </View>
  </View>
</View>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => {
            setSelectedProject({
              id: item.id,
              name: item.name,
            });
            setDeleteVisible(true);
          }}
        >
          <Text style={styles.deleteText}>
            🗑️
          </Text>
        </TouchableOpacity>

      </View>

      {/* Last edited */}
      <Text style={styles.updatedLabel}>
        Last edited
      </Text>

      <Text style={styles.updatedText}>
        {formatUpdatedAt(item.updatedAt)}
      </Text>

      {/* Bottom info */}
      <View style={styles.infoRow}>

        <Text style={styles.infoText}>
          🎬 {item.clipCount} {item.clipCount === 1 ? "Clip" : "Clips"}
        </Text>

        <Text style={styles.infoText}>
          ⏱ {formatDuration(item.duration)}
        </Text>

      </View>

    </TouchableOpacity>
  )}
/>

      )}

      <TouchableOpacity
        style={styles.newButton}
        onPress={onCreateProject}
      >
        <Text style={styles.newButtonText}>
          + Create Project
        </Text>
      </TouchableOpacity>

      <DeleteProjectModal

  visible={deleteVisible}

  projectName={
    selectedProject?.name ?? ""
  }

  onCancel={()=>{
    setDeleteVisible(false);
    setSelectedProject(null);
  }}

  onDelete={
    handleDeleteProject
  }

/>

    </View>

    
  );
}

const styles = StyleSheet.create({

  container:{
    flex:1,
    backgroundColor:"#181818",
    padding:20,
  },

  title:{
    color:"white",
    fontSize:32,
    fontWeight:"bold",
    marginBottom:6,
  },

  header:{
    marginBottom: 30,
  },

  description:{
    color: "#999",
    fontSize: 15,
    marginTop: 6,
  },

  emptyContainer: {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: 32,
},

emptyIcon: {
  fontSize: 64,
  marginBottom: 18,
},

emptyTitle: {
  color: "white",
  fontSize: 24,
  fontWeight: "700",
  marginBottom: 12,
},

emptyText: {
  color: "#9E9E9E",
  fontSize: 16,
  textAlign: "center",
  lineHeight: 24,
},

cardHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 12,
},

projectInfo: {
  flex: 1,
},

projectCard: {
  backgroundColor: "#2B2B2B",
  borderRadius: 14,
  padding: 18,
  marginBottom: 14,
},

projectName: {
  color: "white",
  fontSize: 20,
  fontWeight: "700",
},

updatedLabel: {
  color: "#8A8A8A",
  fontSize: 12,
},

updatedText: {
  color: "#DDDDDD",
  fontSize: 14,
  marginTop: 2,
  marginBottom: 14,
},

infoRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
},

infoText: {
  color: "#BBBBBB",
  fontSize: 14,
},

  newButton:{
    backgroundColor:"#7B4DFF",
    padding:18,
    borderRadius:14,
    alignItems:"center",
    marginBottom:30,
  },

  newButtonText:{
    color:"white",
    fontWeight:"700",
    fontSize:18,
    },

  deleteButton:{
    marginTop:12,
    paddingVertical:10,
    paddingHorizontal: 20,
    borderRadius:8,
    backgroundColor:"#8B0000",
    alignItems:"center",
  },

  deleteText:{
    color:"white",
    fontWeight:"700",
    fontSize: 18,
  },
  projectNameRow: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
},

modeBadge: {
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 6,
},

guidedBadge: {
  backgroundColor: "#4A357A",
},

freeBadge: {
  backgroundColor: "#04d63998",
},

modeBadgeText: {
  color: "#FFFFFF",
  fontSize: 11,
  fontWeight: "600",
},

});