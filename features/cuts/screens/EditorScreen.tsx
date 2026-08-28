import React from "react";
import { StatusBar, StyleSheet, View, } from "react-native";
import { SafeAreaView,  } from "react-native-safe-area-context";

import Timeline from "../components/timeline/Timeline";
import VideoPreviewPlayer from "../components/PreviewCanvas";
import { CutsProject, CutsClip, CutsAsset, CutsAudioClip } from "../engine/types";
import EditorHeader from "../components/editor/EditorHeader";
import PlaybackBar from "../components/editor/PlaybackBar";
import BottomToolbar from "../components/editor/BottomToolbar";
import SplitSelectionModal from "../components/editor/SplitSelectionModal";

type Props = {
  project: CutsProject; 
  assets: CutsAsset[];
  onRenameProject: (newName: string) => void;
  playheadPosition: number;
  projectDuration: number;
  timelineDuration: number;
  isPlaying: boolean;
  registerMediaResetHandler: (handler: (time: number) => void) => () => void;

  togglePlayPause: () => void;
  handleStop: () => void;
  onSeek: (time: number) => void;

  onTrim: (clipId: string, start: number, end: number, isLeftHandle: boolean) => void;
  onSplitClipSelectedClip: () => void;

  onAddClip: () => void;
  onAddText: () => void;
  onAddAudio: () => void;
  onSelectTrack: (trackId: string) => void;
  activeTrackId: string | null;

  onSelectClip: (clipId: string | null) => void;
  selectedClipId: string | null;
  onMoveClip: (clipId: string, newStart: number, deltaY: number, currentTrackId: string) => void;
  onMoveTextClip: (clipId:string, x:number, y:number)=>void;
  onEditText: (id: string) => void;
  onDeleteClip: (clipId: string) => void;
  splitCandidates: CutsClip[];
  selectedSplitClipIds: string[];
  onToggleSplitClip: (clipId:string)=>void;
  onConfirmSplit: () => void;
  onCloseSplitSelection: ()=>void;

  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  OnTestExport: () => void;
  onPreviewSizeChange:(size:{
    width: number;
    height: number;
  })=>void;
  onRecord: () => void;
  recordingMode?: "free" | "guided";
  selectedClip: CutsClip | null;
  onToggleMute: () => void;
  onOpenAI: () => void;
};

export default function EditorScreen({
  project,
  assets,
  onRenameProject,
  playheadPosition,
  projectDuration,
  timelineDuration,
  isPlaying,
  registerMediaResetHandler,
  togglePlayPause,
  handleStop,
  onSeek,
  onTrim,
  onSplitClipSelectedClip,
  onAddClip,
  onAddText,
  onEditText,
  onAddAudio,
  onSelectClip,
  selectedClipId,
  activeTrackId,
  onSelectTrack,
  onMoveClip,
  onMoveTextClip,
  onDeleteClip,
  splitCandidates,
  onCloseSplitSelection,
  selectedSplitClipIds,
  onConfirmSplit,
  onToggleSplitClip,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  OnTestExport,
  onPreviewSizeChange,
  onRecord,
  recordingMode,
  selectedClip,
  onToggleMute,
  onOpenAI,
}: Props) {
  return (
    <SafeAreaView style={styles.container}  edges={["top"]}>
      <StatusBar barStyle="default" />

      {/* Header Bar UI details in EditorHeader.tsx */}
      <EditorHeader projectName={project.name} 
      onRenameProject={onRenameProject} 
      onExport={OnTestExport}
      />
    

      {/* Preview */}
      <View style={styles.preview}>
        <VideoPreviewPlayer
          project={project}
          playheadPosition={playheadPosition}
          isPlaying={isPlaying}
          onMoveTextClip={onMoveTextClip}
          selectedClipId={selectedClipId}
          onSelectClip={onSelectClip}
          registerMediaResetHandler={registerMediaResetHandler}
          onPreviewSizeChange={onPreviewSizeChange}
        />
      </View>

      {/* PlaybackBar */}
      <PlaybackBar
        isPlaying={isPlaying}
        currentTime={playheadPosition}
        duration={projectDuration}
        togglePlayPause={togglePlayPause}
        handleStop={handleStop}
        onUndo={onUndo}
        onRedo={onRedo}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      {/* Timeline */}
      <View style={styles.timelineContainer}>
        <Timeline
          project={project}
          duration={timelineDuration}
          playheadPosition={playheadPosition}
          onSeek={onSeek}
          isPlaying={isPlaying}
          onTrim={onTrim}
          activeTrackId={activeTrackId}
          onSelectTrack={onSelectTrack}
          onSelectClip={onSelectClip}
          onMoveClip={onMoveClip}
          onEditText={onEditText}
          onDeleteClip={onDeleteClip}
          selectedClipId={selectedClipId}
        />
      </View>

      {/* BottomToolbar */}
      <BottomToolbar 
      onAddClip={onAddClip}
      onAddAudio={onAddAudio}
      onAddText={onAddText}
      onSplitClip={onSplitClipSelectedClip}
      onRecord={onRecord}
      recordingMode={recordingMode}
      onOpenAI={onOpenAI}
      selectedClip={selectedClip}
      onToggleMute={onToggleMute}
      />

      <SplitSelectionModal
        visible={splitCandidates.length > 0}
        clips={splitCandidates}
        assets={assets}
        selectedClipIds={selectedSplitClipIds}
        onToggleClip={onToggleSplitClip}
        onConfirm={onConfirmSplit}
        onCancel={onCloseSplitSelection}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#111" },
  preview: { flex: 8 },
  toolbar: {
    height: 60,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  timelineContainer: { flex: 5, backgroundColor: "#222", overflow: "hidden" },
  // overflow: hidden to remove anything outside the timeline container (section)
});