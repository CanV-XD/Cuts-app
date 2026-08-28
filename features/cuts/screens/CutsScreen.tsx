import React, { useMemo, useState, useEffect, useRef } from "react";
import { GestureHandlerRootView, TouchableOpacity } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Provider as PaperProvider, MD3DarkTheme, Snackbar } from "react-native-paper";

import EditorScreen from "./EditorScreen";
import { createNewProject } from "../engine/createProject";
import { CutsClip, CutsTextClip, ExportTextClip } from "../engine/types";

import { pickVideo } from "../services/VideoPicker";
import { pickAudio } from "../services/AudioPicker";
import AddTextModal, {EditTextModal} from "../components/editor/TextEditorModal";

import { usePlaybackEngine } from "../engine/playback/playbackEngine";
import { clipEngineFactory, } from "../engine/clips/clipEngine";
import { useHistory } from "../engine/history/useHistory";
import { getTimelineDuration } from "../engine/utils/projectDuration";
import { getAudioDuration } from "../services/MediaMetadata";

import { saveProject, loadProject, getNextUntitledProjectName } from "../storage/projectStorage";
import * as Sharing from "expo-sharing";
import { exportVideo } from "../engine/export/exportVideo";
import TextPNGExportHost, { TextPNGExportHandle} from "../components/export/TextPNGExportHost";
import { View, Text, StyleSheet } from "react-native";
import { FFmpegKit } from "@wokcito/ffmpeg-kit-react-native";
import { router, useFocusEffect } from "expo-router";
import { consumePendingRecordedVideo, consumePendingRecordedMedia } from "../engine/record/recordingResult";
import { consumePendingSnackbar } from "../storage/useRecordingMsg";
import { setPendingTeleprompterScript } from "../ai/pendingScript";
import {makePersistentUri} from "../engine/utils/persistAsset"
import ResolutionModal from "../components/editor/ExportResolutionModal";
import { ExportResolution } from "../engine/export/exportBuilder";
import AIAssistScreen from "./AIScreen";



type Props = {
  projectId?: string;
  projectName?: string;
}

export default function CutsScreen({
  projectId,
  projectName,
}: Props) {
  const emptyProject = useMemo(
    () => createNewProject(),
    []
  );
  const { project, setProject, undo, redo, canUndo, canRedo } = useHistory(emptyProject);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const pngHost = useRef<TextPNGExportHandle>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  const [showAIAssist, setShowAIAssist] = useState(false);

  // load project
  useEffect(()=>{
  async function init(){
    try{
      setLoadingProject(true);
      if(projectId){
        console.log("Loading project:", projectId);
        const saved = await loadProject(projectId);

        if(!saved){
          throw new Error(`Project "${projectId}" could not be loaded.`);
        }
        console.log("Loaded:", saved.name);
        setProject(saved);
      }else{
        console.log("Creating new project");
        setProject(createNewProject(projectName ?? "Untitled Project"));
      }
    }
    catch (error){
      console.log("Failed to initialize Cuts project:", error);
      const fallbackName = await getNextUntitledProjectName();
      const fallbackProject = createNewProject(fallbackName);
      setProject(fallbackProject);
    }finally{
      setLoadingProject(false);
    }
  }
  init();
},[projectId, projectName]);

useEffect(() => {

  const videoTrack =
    project.tracks.find(
      t => t.type === "video"
    );

  if(videoTrack){
    setActiveTrackId(videoTrack.id);
  }

}, [project]);

// auto-save
useEffect(() => {
  if (loadingProject) return;

  saveProject({
    ...project,
    updatedAt: Date.now(),
  });
}, [project, loadingProject]);

  const theme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        surface: "#242424",
        background: "#181818",
    },
};

  const handleRecord = () => {
  if (!project.projectId) return;

  router.push({
    pathname: "/cuts/record",
    params: {
      projectId: project.projectId,
    },
  });
};

  useFocusEffect( 
    React.useCallback(() => { 
      const message = consumePendingSnackbar(); 
      if (message) { 
        setSnackbarMessage(message); 
        setSnackbarVisible(true); 
      } 
    }, []) 
  );

  
  // own selected clip (for func like split)
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  //Rename project name - for editor header
  const renameProject = (newName: string) => {
    setProject(prev => ({
        ...prev,
        name: newName,
    }));
  };

  // Text clip modal (edit text content)
  const [editTextModalVisible, setEditTextModalVisible] = useState(false);
  const [editingTextClipId, setEditingTextClipId] = useState<string | null>(null);
  const editingTextClip = useMemo(() => {
    return project.tracks
    .flatMap(track => track.clips)
    .find((clip): clip is CutsTextClip =>
        clip.id === selectedClipId &&
        clip.type === "text"
    );
  }, [project, selectedClipId]);
  const handleEditText = (clipId:string)=>{
    console.log("HANDLE EDIT TEXT", clipId);
    setEditingTextClipId(clipId);
    setEditTextModalVisible(true);
  };
  

  // -----------------------------
  // Playback Engine
  // -----------------------------
  const projectDuration = getTimelineDuration(project);

  const timelineDuration = Math.max(
    60,
    projectDuration + 5
  );
  const playback = usePlaybackEngine({
    duration: projectDuration,
  });
  
  const {
    isPlaying,
    currentTime,
    stop,
    seek,
    toggle,
    registerMediaResetHandler,
  } = playback;

  // -----------------------------
  // Clip Engine useMemo to avoid recreating func (memory allocate)
  // -----------------------------
  const clipEngine = useMemo(
    () =>
      clipEngineFactory(
        setProject,
        activeTrackId
      ),
    [
      setProject,
      activeTrackId
    ]
  );

// add recorded video + audio clips to current project
// Free / non-guided only. Guided shots are ingested by ProjectPlanScreen.
useFocusEffect(
  React.useCallback(() => {
    // Wait until project is loaded
    if (loadingProject) return;
    const recordedMedia = consumePendingRecordedMedia();
    if (!recordedMedia) return;

    // Guided projects: Plan owns shot recordings
    const isGuidedShot = !!(recordedMedia as any).timelineItemId;
    if (project.recordingMode === "guided" && isGuidedShot) {
      console.log("⏭️ CutsScreen skip ingest (guided plan shot)");
      return;
    }

    // free-record (the record button) - in both free and guided project
    // ---------- VIDEO ----------
    if (recordedMedia.type === "video") {
      console.log("📹 Adding recorded video to project:", recordedMedia);
      (async () => {
        const persistentUri = await makePersistentUri(
          recordedMedia.uri,
          "video"
        );

        clipEngine.addRecordedVideo(
          {
            id: `recorded_${Date.now()}`,
            uri: persistentUri,
            duration: recordedMedia.duration,
            width: recordedMedia.width,
            height: recordedMedia.height,
            fileName:
              (recordedMedia as any).fileName ??
              `recording_${Date.now()}.mp4`,
          },
          activeTrackId
        );
      })();
    }

    // ---------- AUDIO ----------
    if (recordedMedia.type === "audio") {
      console.log("🎙️ Adding recorded audio to project:", recordedMedia);

      (async () => {
        const persistentUri = await makePersistentUri(
          recordedMedia.uri,
          "audio"
        );

        clipEngine.addAudioClip(
          {
            uri: persistentUri,
            duration: recordedMedia.duration,
            fileName:
              (recordedMedia as any).fileName ??
              `recording_${Date.now()}.m4a`,
            mimeType: "audio/m4a",
          },
          activeTrackId
        );
      })();
    }
  }, [
    loadingProject,
    project.recordingMode,
    clipEngine,
    activeTrackId,
  ])
);


  // -----------------------------
  // UI Action
  // -----------------------------
  // add video clip (import)
  const handleAddClip = async () => {
    const asset = await pickVideo();
    if (!asset) return;
    const persistenUri = await makePersistentUri(asset.uri, "video");

    clipEngine.addClip(
      { ...asset, uri: persistenUri }, activeTrackId);
  };

  // UI for text clip
  const [showTextModal, setShowTextModal] = useState(false);
  const handleAddText = () => {
    setShowTextModal(true);
  };

  // add audio clip (import)
const handleAddAudio = async () => {
  const audio = await pickAudio();
  if(!audio){return;}

  const persistentUri = await makePersistentUri(audio.uri, "audio");
  const duration = await getAudioDuration(audio.uri);
  console.log("FINAL AUDIO",{...audio, duration});

  clipEngine.addAudioClip({...audio, uri: persistentUri, duration,}, activeTrackId);
};

  const createTextClip = (
    content:string
  ) => {
    console.log("CREATE TEXT CURRENT TIME", currentTime);
    const textTrack = project.tracks.find(
      t => t.type === "text"
    );
    if (!textTrack) {
      return;
    }
    clipEngine.addTextClip(
      textTrack.id,
      content,
      currentTime,
    );
    setShowTextModal(false);
  };


  const handleMoveText = (
  clipId:string,
  x:number,
  y:number
)=>{
  console.log("Text movement in preview", clipId, x, y);
  setProject(prev=>({
    ...prev,
    tracks:
      prev.tracks.map(track=>({
        ...track,
        clips:
          track.clips.map(clip=>{

            if(
              clip.id !== clipId
            ){
              return clip;
            }
            return {
              ...clip,
              position:{
                x,
                y,
              }
            };
          })
      }))
  }));
};

// mute feature (only for video clip)
const selectedClip = useMemo(() => {
  if (!selectedClipId) return null;
  return project.tracks
    .flatMap(t => t.clips)
    .find(c => c.id === selectedClipId) ?? null;
}, [project, selectedClipId]);

const handleToggleMute = () => {
  if (!selectedClip || selectedClip.type !== "video") return;

  const currentVolume = selectedClip.volume ?? 1;
  const nextVolume = currentVolume === 0 ? 1 : 0;
  console.log("TOGGLE MUTE", {
    clipId: selectedClip.id,
    from: currentVolume,
    to: nextVolume,
  });

  clipEngine.setClipVolume(selectedClip.id, nextVolume);
};

  //Select logic
  const handleSelectClip = (clipId: string | null) => {
    setSelectedClipId(prev => {
      const next =
        prev === clipId
          ? null
          : clipId;
      console.log("SELECT FROM", prev, "TO", next);
      return next;
    });
  };
  const [splitCandidates, setSplitCandidates] = useState<CutsClip[]>([]);
  const [selectedSplitClipIds, setSelectedSplitClipIds] = useState<string[]>([]);

  const findClipsAtTime = (
    time: number
  ): CutsClip[] => {
    return project.tracks.flatMap(track =>
      track.clips.filter(clip =>
        time >= clip.timelineStart &&
        time < clip.timelineEnd
      )
    );
  };

  const handleSplit = () => {
  const clips = findClipsAtTime(currentTime);

  if(clips.length === 0){
    console.log("No clip to split");
    return;
  }

  if(clips.length === 1){

    clipEngine.splitClip(
      clips[0].id,
      currentTime
    );
    return;
  }
  // multiple clips
  setSplitCandidates(clips);
  setSelectedSplitClipIds(clips.map(clip => clip.id));
};

  const handleCloseSplitSelection = ()=>{
    setSplitCandidates([]);
  };
  const handleToggleSplitClip = (clipId: string) => {
    setSelectedSplitClipIds(prev => {
      if (prev.includes(clipId)) {
        return prev.filter(id => id !== clipId);}
      return [...prev, clipId];
    });
  };

  const handleConfirmSplit = () => {
    selectedSplitClipIds.forEach(id => {
      clipEngine.splitClip(id, currentTime);
    });
    setSelectedSplitClipIds([]);
    setSplitCandidates([]);
  };

const [exporting, setExporting] = useState(false);
const [exportProgress, setExportProgress] = useState(0);
const exportCancelledRef = useRef(false); // for cancel export
const [previewSize, setPreviewSize] = useState({ width: 0, height: 0, }); // to fix text position

// At the top with your other state
const [showResolutionModal, setShowResolutionModal] = useState(false);
const [pendingExport, setPendingExport] = useState(false); // just to know we came from Export button

// Replace the old handleTest / Export button handler with this:
const handleExportPress = () => { setShowResolutionModal(true);};

// Real export function (receives the chosen resolution)
const startExport = async (resolution: ExportResolution) => {
  exportCancelledRef.current = false;

  try {
    setExporting(true);
    setExportProgress(0);
    setShowResolutionModal(false);

    const result = await exportVideo(
      project,
      async (text, size) => {
        if (!pngHost.current) {
          throw new Error("PNG host not ready");
        }
        return pngHost.current.generatePNG(
          {
            content: text.content,
            x: text.x,
            y: text.y,
            fontSize: text.fontSize,
            fontFamily: text.fontFamily,
            fontWeight: (text.fontWeight ?? "normal") as any,
            fontColor: text.fontColor,
            backgroundColor: text.backgroundColor,
            align: text.align ?? "center",
            shadow: text.shadow ?? false,
            scale: text.scale,
          },
          size
        );
      },
      (progress) => {
        if (!exportCancelledRef.current) {
          setExportProgress(progress);
        }
      },
      previewSize,
      resolution,               
    );

    if (exportCancelledRef.current) return;

    if (result.success && result.path) {
      setExportProgress(1);
      await new Promise((r) => setTimeout(r, 250));
      await Sharing.shareAsync(result.path);
    }
  } catch (error) {
    if (!exportCancelledRef.current) {
      console.error("Export failed:", error);
    }
  } finally {
    setExporting(false);
  }
};

const handleCancelExport = async () => {
  exportCancelledRef.current = true;
  try {
    await FFmpegKit.cancel(); // cancels all sessions; fine for a single export
  } catch (e) {
    console.warn("Cancel failed:", e);
  }
  setExporting(false);
  setExportProgress(0);
};


  // -----------------------------
  // Render
  // -----------------------------
  return (
    <PaperProvider theme={theme}>
    <SafeAreaProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      {exporting && (
        <View style={styles.exportOverlay} pointerEvents="auto">
          <View style={styles.exportCard}>
            <Text style={styles.exportTitle}>Exporting</Text>
              <Text style={styles.exportPercent}>
                {Math.round(exportProgress * 100)}%
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(exportProgress * 100, 100)}%` },
                  ]}
                />
              </View>
            <Text style={styles.exportHint}>It might take a while.{"\n"} Please wait…</Text>
            {/* Cancel button */}
            <TouchableOpacity
              style={styles.cancelExportButton}
              onPress={handleCancelExport}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelExportText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <TextPNGExportHost ref={pngHost} />
      
      <EditorScreen
        project={project}
        assets={project.assets}
        onRenameProject={renameProject}
        playheadPosition={currentTime}
        projectDuration={projectDuration}
        timelineDuration={timelineDuration}
        isPlaying={isPlaying}
        togglePlayPause={toggle}
        handleStop={stop}
        onSeek={seek}
        activeTrackId={activeTrackId}
        onSelectTrack={setActiveTrackId}
        onTrim={clipEngine.trimClip}
        onSplitClipSelectedClip={handleSplit}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}

        onAddClip={handleAddClip}    
        onAddText={handleAddText}
        onAddAudio={handleAddAudio}

        splitCandidates={splitCandidates}
        onCloseSplitSelection={handleCloseSplitSelection}
        onConfirmSplit={handleConfirmSplit}
        onToggleSplitClip={handleToggleSplitClip}
        selectedSplitClipIds={selectedSplitClipIds}
        selectedClipId={selectedClipId}
        onSelectClip={handleSelectClip}
        onMoveClip={clipEngine.moveClip}
        onMoveTextClip={handleMoveText}
        onEditText={handleEditText}
        onDeleteClip={(clipId)=>{
          clipEngine.deleteClip(clipId);
          if(selectedClipId === clipId){setSelectedClipId(null);}
        }}
        registerMediaResetHandler={registerMediaResetHandler}
        OnTestExport={handleExportPress}
        onPreviewSizeChange={setPreviewSize}
        onRecord={handleRecord}
        recordingMode={project.recordingMode}
        selectedClip={selectedClip}
        onToggleMute={handleToggleMute}
        onOpenAI={()=>setShowAIAssist(true)}
      />
      {showAIAssist && (
        <View style={StyleSheet.absoluteFill}>
          {projectId && (
            <AIAssistScreen
              projectId={projectId}
              onClose={() => setShowAIAssist(false)}
              onUseScript={(script) => {
                //console.log("AI script:", script);
                console.log("📹 Opening RecordScreen with AI content");
                //setPendingTeleprompterScript(script);
                setShowAIAssist(false);
                router.push({
                  pathname: "/cuts/record",
                  params:{ projectId: projectId, },
                });
              }}
            />
          )}
        </View>
      )}

      <AddTextModal
      visible={showTextModal}
      onConfirm={createTextClip}
      onCancel={()=>{
        setShowTextModal(false);
      }}
    />

    <EditTextModal
      visible={editTextModalVisible}
      initialText={editingTextClip?.content ?? ""}
      initialStyle={editingTextClip?.style}
      onConfirm={(content, style)=>{
        if(editingTextClipId){
          clipEngine.updateTextClip(editingTextClipId, content, style);
        }
        setEditTextModalVisible(false);
        setEditingTextClipId(null);
      }}
      onCancel={()=>{
        setEditTextModalVisible(false);
        setEditingTextClipId(null);
      }}
    />
    <Snackbar 
        style={styles.snackbar}
        visible={snackbarVisible} 
        onDismiss={() => setSnackbarVisible(false)} 
        duration={2500} 
        theme={{ colors: { inverseOnSurface: "#FFFFFF" } }}> 
          {snackbarMessage} 
    </Snackbar>
    <ResolutionModal
      visible={showResolutionModal}
      onCancel={()=>setShowResolutionModal(false)}
      onConfirm={startExport}
    />
    
    </GestureHandlerRootView>
    </SafeAreaProvider>
    </PaperProvider>
    
  );
}

const styles = StyleSheet.create({
  exportOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },

  exportCard: {
    width: 220,
    paddingVertical: 28,
    paddingHorizontal: 24,
    backgroundColor: "#1C1C1E",
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },

  exportTitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.3,
  },

  exportPercent: {
    color: "#4A90E2",
    fontSize: 40,
    fontWeight: "700",
    marginTop: 10,
    fontVariant: ["tabular-nums"],
  },

  progressTrack: {
    width: "100%",
    height: 4,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 2,
    marginTop: 16,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#4A90E2",
    borderRadius: 2,
  },

  exportHint: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 13,
    marginTop: 8,
    fontWeight: "500",
  },

  cancelExportButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
  },

  cancelExportText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 14,
    fontWeight: "600",
  },

  snackbar:{
    backgroundColor: "#3400c2",
    zIndex: 100,
  }
});