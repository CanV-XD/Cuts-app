// features/cuts/screens/RecordScreen.tsx
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useRef,
  useState,
  useEffect,
  useMemo,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from "react-native";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Snackbar } from "react-native-paper";

import {
  CameraView,
  CameraType,
  useCameraPermissions,
  useMicrophonePermissions,
} from "expo-camera";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import { File } from "expo-file-system";

import ModalCard from "../components/ui/ModalCard";

import { saveRecording } from "../engine/record/recordingStorage";

import {
  getVideoDuration,
  getAudioDuration,
} from "../services/MediaMetadata";

import {
  setPendingRecordedMedia,
} from "../engine/record/recordingResult";

import {
  consumePendingTeleprompterScript,
} from "../ai/pendingScript";

import {
  useAudioRecord,
} from "../components/recording/useAudioRecord";

import Teleprompter from "../components/recording/Teleprompter";

import {
  consumePendingRecordScript,
} from "../ai/recordScript";

import {
  getRecordingContent,
  setRecordingContent,
  RecordingTimelineItem,
} from "../ai/recordingContent";

import {
  consumePendingRecordingTask,
} from "../ai/pendingRecordingTask";

import { CutsProject } from "../engine/types";

import { loadProject } from "../storage/projectStorage";

import PreviewCanvas from "../components/PreviewCanvas";

import {
  getTimelineDuration,
} from "../engine/utils/projectDuration";

type RecordMode = "video" | "audio";

type Props = {
  projectId: string;
  onRecordingFinished: () => void;
  onCancel?: () => void;
  initialMode?: RecordMode;
};

type RecordingPreviewProps = {
  uri: string;
};

function RecordingPreview({
  uri,
}: RecordingPreviewProps) {
  const player = useVideoPlayer(
    uri,
    (player) => {
      player.loop = true;
      player.play();
    }
  );

  return (
    <View
      style={
        styles.recordingPreviewContainer
      }
    >
      <VideoView
        player={player}
        style={styles.recordingPreview}
        contentFit="contain"
        nativeControls={false}
      />
    </View>
  );
}

export default function RecordScreen({
  projectId,
  onRecordingFinished,
  onCancel,
  initialMode = "video",
}: Props) {
  const cameraRef =
    useRef<CameraView>(null);

  const params =
    useLocalSearchParams<{
      source?: string;
    }>();

  const isAISuggestShots =
    params.source === "ai_suggest_shots";

  // --------------------------------------------------
  // Mode
  // --------------------------------------------------

  const [mode, setMode] =
    useState<RecordMode>(initialMode);

  // --------------------------------------------------
  // Feedback
  // --------------------------------------------------

  const [snackbarVisible, setSnackbarVisible] =
    useState(false);

  const [snackbarMessage, setSnackbarMessage] =
    useState("");

  // --------------------------------------------------
  // Permissions
  // --------------------------------------------------

  const [
    cameraPermission,
    requestCameraPermission,
  ] = useCameraPermissions();

  const [
    microphonePermission,
    requestMicrophonePermission,
  ] = useMicrophonePermissions();

  // --------------------------------------------------
  // Camera
  // --------------------------------------------------

  const [facing, setFacing] =
    useState<CameraType>("back");

  const [recording, setRecording] =
    useState(false);

  const [recordingDuration, setRecordingDuration] =
    useState(0);

  const recordingTimerRef =
    useRef<number | null>(null);

  // --------------------------------------------------
  // Audio recorder
  // --------------------------------------------------

  const {
    isRecording: isAudioRecording,
    start: startAudioRecording,
    stop: stopAudioRecording,
  } = useAudioRecord();

  // --------------------------------------------------
  // Recorded media
  // --------------------------------------------------

  const [recordedMedia, setRecordedMedia] =
    useState<{
      uri: string;
      duration: number;
      width?: number;
      height?: number;
      type: "video" | "audio";
    } | null>(null);

    useEffect(() => {console.log("🔄 recordedMedia changed:", recordedMedia);}, [recordedMedia]);

  // --------------------------------------------------
  // Guided recording task
  // --------------------------------------------------

  const [recordingTask] =
    useState(() => {
      return consumePendingRecordingTask();
    });

  // --------------------------------------------------
  // Project preview (audio mode)
  // --------------------------------------------------

  const [project, setProject] =
    useState<CutsProject | null>(null);

  useEffect(() => {
    loadProject(projectId).then(setProject);
  }, [projectId]);

  const [previewTime, setPreviewTime] =
    useState(0);

  const [isPreviewPlaying, setIsPreviewPlaying] =
    useState(false);

  const recordStartTimeRef =
    useRef(0);

  const mutedProject = useMemo(() => {
    if (!project) return null;

    return {
      ...project,
      tracks: project.tracks
        .filter(
          (track) => track.type !== "text"
        )
        .map((track) => ({
          ...track,
          clips: track.clips.map((clip) => ({
            ...clip,
            volume: 0,
          })),
        })),
    };
  }, [project]);

  const previewDuration = useMemo(
    () =>
      project
        ? Math.max(
            getTimelineDuration(project),
            1
          )
        : 1,
    [project]
  );

  // Advance playhead while preview is playing
  useEffect(() => {
    if (
      !isPreviewPlaying ||
      mode !== "audio"
    ) {
      return;
    }

    const startedAt = Date.now();
    const baseTime = previewTime;

    const id = setInterval(() => {
      const elapsed =
        (Date.now() - startedAt) / 1000;

      const next = Math.min(
        baseTime + elapsed,
        previewDuration
      );

      setPreviewTime(next);

      if (
        next >= previewDuration
      ) {
        setIsPreviewPlaying(false);
      }
    }, 50);

    return () => clearInterval(id);
  }, [
    isPreviewPlaying,
    mode,
    previewDuration,
  ]);

  // --------------------------------------------------
  // Recording content
  // --------------------------------------------------

  const DEFAULT_TELEPROMPTER =
    "Type or paste your script here.\n\nIt will scroll automatically while you record.";

  const initialRecordingContent = (() => {
    const content =
      getRecordingContent(projectId);

    const pendingTeleprompter =
      consumePendingTeleprompterScript(
        projectId
      );

    const pendingRecordScript =
      consumePendingRecordScript(
        projectId
      );

    return {
      teleprompterScript:
        recordingTask?.teleprompter?.trim() ||
        pendingTeleprompter ||
        content.teleprompterScript ||
        DEFAULT_TELEPROMPTER,

      recordScript:
        pendingRecordScript ??
        content.recordScript ??
        null,

      timeline:
        content.timeline ?? [],
    };
  })();

  const [
    teleprompterScript,
    setTeleprompterScript,
  ] = useState(
    initialRecordingContent.teleprompterScript
  );

  const [
    recordScript,
    setRecordScript,
  ] = useState<string | null>(
    initialRecordingContent.recordScript
  );

  const [
    recordingTimeline,
    setRecordingTimeline,
  ] = useState<RecordingTimelineItem[]>(
    initialRecordingContent.timeline
  );

  // --------------------------------------------------
  // Persist teleprompter change
  // --------------------------------------------------

  const updateTeleprompterScript = (
    script: string
  ) => {
    setTeleprompterScript(script);

    const current =
      getRecordingContent(projectId);

    setRecordingContent(
      projectId,
      script,
      current.recordScript ?? "",
      current.timeline ?? []
    );
  };

  // --------------------------------------------------
  // Persist record-script changes
  // --------------------------------------------------

  const updateRecordScript = (
    script: string
  ) => {
    setRecordScript(script);

    const current =
      getRecordingContent(projectId);

    setRecordingContent(
      projectId,
      current.teleprompterScript ?? "",
      script,
      current.timeline ?? []
    );
  };

  // --------------------------------------------------
  // Keep timeline available from project content
  // --------------------------------------------------

  useEffect(() => {
    const content =
      getRecordingContent(projectId);

    setRecordingTimeline(
      content.timeline ?? []
    );
  }, [projectId]);

  // --------------------------------------------------
  // Video teleprompter overlay
  // --------------------------------------------------

  const [
    videoScriptMinimized,
    setVideoScriptMinimized,
  ] = useState(false);

  const [
    videoScriptMaximized,
    setVideoScriptMaximized,
  ] = useState(false);

  // --------------------------------------------------
  // Timeline visibility
  // --------------------------------------------------

  const [
    timelineVisible,
    setTimelineVisible,
  ] = useState(true);

  void timelineVisible;
  void setTimelineVisible;
  void recordingTimeline;

  // --------------------------------------------------
  // Reset overlay when leaving video mode
  // --------------------------------------------------

  useEffect(() => {
    if (mode !== "video") {
      setVideoScriptMinimized(false);
      setVideoScriptMaximized(false);
    }
  }, [mode]);

  // --------------------------------------------------
  // Pause preview when leaving audio mode
  // --------------------------------------------------

  useEffect(() => {
    if (mode !== "audio") {
      setIsPreviewPlaying(false);
    }
  }, [mode]);

  // --------------------------------------------------
  // Script overlay size controls
  // --------------------------------------------------

  const minimizeVideoScript = () => {
    setVideoScriptMaximized(false);
    setVideoScriptMinimized(true);
  };

  const expandVideoScript = () => {
    setVideoScriptMinimized(false);
    setVideoScriptMaximized(false);
  };

  const toggleVideoScriptMaximize = () => {
    setVideoScriptMinimized(false);
    setVideoScriptMaximized(
      (prev) => !prev
    );
  };

  // --------------------------------------------------
  // Timer
  // --------------------------------------------------

  useEffect(() => {
    const isActive =
      mode === "video"
        ? recording
        : isAudioRecording;

    if (!isActive) {
      return;
    }

    recordingTimerRef.current =
      Date.now();

    setRecordingDuration(0);

    const interval =
      setInterval(() => {
        if (
          recordingTimerRef.current !== null
        ) {
          const elapsed =
            (Date.now() -
              recordingTimerRef.current) /
            1000;

          setRecordingDuration(
            elapsed
          );
        }
      }, 100);

    return () => {
      clearInterval(interval);
    };
  }, [
    recording,
    isAudioRecording,
    mode,
  ]);

  const formatRecordingTime = (
    seconds: number
  ) => {
    const totalSeconds =
      Math.floor(seconds);

    const minutes =
      Math.floor(
        totalSeconds / 60
      );

    const remainingSeconds =
      totalSeconds % 60;

    return `${minutes}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  };

  // --------------------------------------------------
  // Video recording
  // --------------------------------------------------

const startVideoRecording = async () => {
  if (!cameraRef.current || recording) {
    console.warn(
      "⚠️ Cannot start recording: camera not ready or already recording"
    );
    return;
  }

  try {
    console.log(
      "🎬 startVideoRecording: setting recording = true"
    );

    setRecording(true);

    console.log(
      "🎬 startVideoRecording: calling recordAsync()..."
    );

    const result =
      await cameraRef.current.recordAsync();

    console.log(
      "🎬 startVideoRecording: recordAsync() returned:",
      result
    );

    if (!result?.uri) {
      console.warn(
        "❌ Recording failed: no URI returned",
        result
      );

      return;
    }

    console.log(
      "✅ Recording success, URI:",
      result.uri
    );

    // --------------------------------------------------
    // IMPORTANT:
    // Show the result screen immediately.
    // Do NOT wait for metadata extraction first.
    // --------------------------------------------------

    setRecordedMedia({
      uri: result.uri,
      duration: 5,
      width: 1080,
      height: 1920,
      type: "video",
    });

    console.log(
      "🎬 recordedMedia state set immediately"
    );

    // --------------------------------------------------
    // Try to get the real duration in the background.
    // If this hangs/fails, the result screen still works.
    // --------------------------------------------------

    try {
      const duration =
        await Promise.race([
          getVideoDuration(result.uri),
          new Promise<number>((_, reject) =>
            setTimeout(
              () =>
                reject(
                  new Error(
                    "Timed out getting video duration"
                  )
                ),
              3000
            )
          ),
        ]);

      console.log(
        "✅ Recording duration:",
        duration
      );

      setRecordedMedia((current) => {
        if (
          !current ||
          current.uri !== result.uri
        ) {
          return current;
        }

        return {
          ...current,
          duration,
        };
      });
    } catch (durationError) {
      console.warn(
        "⚠️ Could not determine video duration. Keeping fallback duration.",
        durationError
      );
    }
  } catch (error) {
    const err = error as Error;

    console.error(
      "❌ Recording error:",
      error
    );

    setSnackbarMessage(
      "Failed to record video: " +
        (err.message || "unknown error")
    );

    setSnackbarVisible(true);
  } finally {
    console.log(
      "🎬 startVideoRecording: setting recording = false"
    );

    setRecording(false);
  }
};
  const stopVideoRecording = () => {
    if (
      !cameraRef.current ||
      !recording
    ) {
      return;
    }

    cameraRef.current.stopRecording();
  };

  // --------------------------------------------------
  // Audio recording
  // --------------------------------------------------

  const startAudio = async () => {
    try {
      recordStartTimeRef.current =
        previewTime;

      setIsPreviewPlaying(true);

      await startAudioRecording();
    } catch (error) {
      setIsPreviewPlaying(false);

      console.error(
        "Failed to start audio recording:",
        error
      );

      setSnackbarMessage(
        "Failed to start audio recording"
      );

      setSnackbarVisible(true);
    }
  };

  const stopAudio = async () => {
    try {
      setIsPreviewPlaying(false);

      const uri =
        await stopAudioRecording();

      if (!uri) {
        return;
      }

      const duration =
        await getAudioDuration(uri);

      setRecordedMedia({
        uri,
        duration,
        type: "audio",
      });
    } catch (error) {
      console.error(
        "Failed to stop audio recording:",
        error
      );
    }
  };

  // --------------------------------------------------
  // Recording state
  // --------------------------------------------------

  const isCurrentlyRecording =
    mode === "video"
      ? recording
      : isAudioRecording;

  const handleRecordPress = () => {
    if (isCurrentlyRecording) {
      if (mode === "video") {
        stopVideoRecording();
      } else {
        stopAudio();
      }
    } else {
      if (mode === "video") {
        startVideoRecording();
      } else {
        startAudio();
      }
    }
  };

  // --------------------------------------------------
  // Confirm recording
  // --------------------------------------------------

  const handleUseRecording =
    async () => {
      if (!recordedMedia) return;

      try {
        const extension =
          recordedMedia.type === "audio"
            ? "m4a"
            : "mp4";

        const savedUri =
          await saveRecording(
            recordedMedia.uri,
            extension,
            recordingTask?.fileName
          );

        const tempFile =
          new File(recordedMedia.uri);

        if (tempFile.exists) {
          tempFile.delete();
        }

        if (
          recordedMedia.type === "video"
        ) {
          setPendingRecordedMedia({
            uri: savedUri,
            duration:
              recordedMedia.duration,
            width:
              recordedMedia.width ??
              1080,
            height:
              recordedMedia.height ??
              1920,
            type: "video",
            timelineItemId:
              recordingTask?.timelineItemId,
            fileName:
              recordingTask?.fileName,
          });
        } else {
          setPendingRecordedMedia({
            uri: savedUri,
            duration:
              recordedMedia.duration,
            type: "audio",
            timelineItemId:
              recordingTask?.timelineItemId,
            fileName:
              recordingTask?.fileName,
          });
        }

        setRecordedMedia(null);

        if (
          recordingTask?.timelineItemId &&
          projectId
        ) {
          router.back();
          return;
        }

        onRecordingFinished();
      } catch (error) {
        console.error(
          "Failed to use recording:",
          error
        );
      }
    };

  // --------------------------------------------------
  // Retake
  // --------------------------------------------------

  const handleDeleteRecording = () => {
    if (!recordedMedia) {
      return;
    }

    try {
      const file =
        new File(recordedMedia.uri);

      if (file.exists) {
        file.delete();
      }

      setRecordedMedia(null);

      setRecordingDuration(0);
      recordingTimerRef.current = null;

      setSnackbarMessage(
        "Ready to retake"
      );

      setSnackbarVisible(true);
    } catch (error) {
      console.error(
        "Failed to discard recording for retake:",
        error
      );

      setSnackbarMessage(
        "Failed to prepare retake"
      );

      setSnackbarVisible(true);
    }
  };

  // --------------------------------------------------
  // Permissions UI
  // --------------------------------------------------

  if (
    !cameraPermission ||
    !microphonePermission
  ) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          Checking permissions...
        </Text>
      </View>
    );
  }

  const hasCameraPermission =
    cameraPermission.granted;

  const hasMicrophonePermission =
    microphonePermission.granted;

  const needsCamera =
    mode === "video";

  if (
    (needsCamera &&
      !hasCameraPermission) ||
    !hasMicrophonePermission
  ) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionIcon}>
          {mode === "video"
            ? "🎥"
            : "🎙️"}
        </Text>

        <Text style={styles.title}>
          {mode === "video"
            ? "Camera & Microphone Access"
            : "Microphone Access"}
        </Text>

        <Text style={styles.message}>
          {mode === "video"
            ? "Cuts needs access to your camera and microphone to record videos."
            : "Cuts needs access to your microphone to record audio."}
        </Text>

        <TouchableOpacity
          style={
            styles.permissionButton
          }
          onPress={async () => {
            if (
              needsCamera &&
              !hasCameraPermission
            ) {
              await requestCameraPermission();
            }

            if (
              !hasMicrophonePermission
            ) {
              await requestMicrophonePermission();
            }
          }}
        >
          <Text
            style={
              styles.permissionButtonText
            }
          >
            {mode === "video"
              ? "Allow Camera & Microphone"
              : "Allow Microphone"}
          </Text>
        </TouchableOpacity>

        {onCancel && (
          <TouchableOpacity
            style={
              styles.cancelPermissionButton
            }
            onPress={onCancel}
          >
            <Text
              style={
                styles.cancelPermissionText
              }
            >
              Cancel
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  // --------------------------------------------------
  // Main UI
  // --------------------------------------------------

  return (
    <GestureHandlerRootView
      style={styles.container}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor="#000"
      />

      {/* ------------------------------------------------ */}
      {/* Background */}
      {/* ------------------------------------------------ */}

      {mode === "video" ? (
        <View
          style={styles.videoContainer}
        >
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing={facing}
            mode="video"
          />
        </View>
      ) : (
        <View
          style={styles.audioContainer}
        >
          {/* Project preview */}

          <View
            style={styles.previewSection}
          >
            {mutedProject ? (
              <View
                style={styles.previewFrame}
              >
                <PreviewCanvas
                  project={mutedProject}
                  playheadPosition={previewTime}
                  isPlaying={
                    isPreviewPlaying
                  }
                  registerMediaResetHandler={() =>
                    () => {}
                  }
                  onMoveTextClip={() => {}}
                  selectedClipId={null}
                  onSelectClip={() => {}}
                  onPreviewSizeChange={() => {}}
                />
              </View>
            ) : (
              <View
                style={
                  styles.previewPlaceholder
                }
              >
                <Text
                  style={
                    styles.previewPlaceholderText
                  }
                >
                  Loading project preview…
                </Text>
              </View>
            )}

            <View
              style={styles.previewTransport}
            >
              <TouchableOpacity
                style={
                  styles.previewPlayButton
                }
                onPress={() =>
                  setIsPreviewPlaying(
                    (p) => !p
                  )
                }
              >
                <Text
                  style={
                    styles.previewPlayButtonText
                  }
                >
                  {isPreviewPlaying
                    ? "Pause"
                    : "Play"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={
                  styles.previewPlayButton
                }
                onPress={() => {
                  setIsPreviewPlaying(false);
                  setPreviewTime(0);
                }}
              >
                <Text
                  style={
                    styles.previewPlayButtonText
                  }
                >
                  Reset
                </Text>
              </TouchableOpacity>

              <Text
                style={
                  styles.previewTimeText
                }
              >
                {formatRecordingTime(
                  previewTime
                )}
                {" / "}
                {formatRecordingTime(
                  previewDuration
                )}
              </Text>
            </View>

            <Text
              style={styles.previewHint}
            >
              Use Play and Reset to line up
              the preview, then press Record
              when you're ready. Preview does
              not start by itself — start
              playback and recording yourself.
            </Text>
          </View>

          {/* Teleprompter */}

          <View
            style={
              styles.teleprompterSection
            }
          >
            <Teleprompter
              isRecording={
                isAudioRecording
              }
              initialScript={
                teleprompterScript
              }
              onScriptChange={
                updateTeleprompterScript
              }
              recordScript={
                recordScript
              }
              onRecordScriptChange={
                updateRecordScript
              }
            />
          </View>
        </View>
      )}

      {/* ------------------------------------------------ */}
      {/* Video Teleprompter Overlay */}
      {/* ------------------------------------------------ */}

      {mode === "video" &&
        (videoScriptMinimized ? (
          <TouchableOpacity
            style={
              styles.teleprompterChip
            }
            onPress={
              expandVideoScript
            }
            activeOpacity={0.85}
          >
            <Text
              style={
                styles.teleprompterChipText
              }
            >
              📜 scripts
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.videoTeleprompterBase,
              videoScriptMaximized
                ? styles.videoTeleprompterMaximized
                : styles.videoTeleprompterDefault,
            ]}
          >
            <View
              style={
                styles.teleprompterHeader
              }
            >
              <Text
                style={
                  styles.teleprompterHeaderTitle
                }
              >
                Scripts
              </Text>

              <View
                style={
                  styles.teleprompterHeaderButtons
                }
              >
                <TouchableOpacity
                  style={
                    styles.sizeButton
                  }
                  onPress={
                    minimizeVideoScript
                  }
                  hitSlop={{
                    top: 10,
                    bottom: 10,
                    left: 10,
                    right: 10,
                  }}
                >
                  <Text
                    style={
                      styles.sizeButtonText
                    }
                  >
                    ➖
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={
                    styles.sizeButton
                  }
                  onPress={
                    toggleVideoScriptMaximize
                  }
                  hitSlop={{
                    top: 10,
                    bottom: 10,
                    left: 10,
                    right: 10,
                  }}
                >
                  <Text
                    style={
                      styles.sizeButtonText
                    }
                  >
                    {videoScriptMaximized
                      ? "❐"
                      : "□"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View
              style={styles.scriptContent}
            >
              <Teleprompter
                isRecording={
                  recording
                }
                initialScript={
                  teleprompterScript
                }
                onScriptChange={
                  updateTeleprompterScript
                }
                recordScript={
                  recordScript
                }
                onRecordScriptChange={
                  updateRecordScript
                }
                initialView={
                  isAISuggestShots &&
                  recordScript
                    ? "recordScript"
                    : "teleprompter"
                }
              />
            </View>
          </View>
        ))}

      {/* ------------------------------------------------ */}
      {/* Top Bar */}
      {/* ------------------------------------------------ */}

      <View style={styles.topBar}>
        {onCancel ? (
          <TouchableOpacity
            style={styles.topButton}
            onPress={onCancel}
            disabled={
              isCurrentlyRecording ||
              !!recordedMedia
            }
          >
            <Text
              style={styles.topButtonText}
            >
              ✕
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={
              styles.topButtonPlaceholder
            }
          />
        )}

        <View
          style={styles.modeSwitch}
        >
          <TouchableOpacity
            style={[
              styles.modeButton,
              mode === "video" &&
                styles.modeButtonActive,
            ]}
            onPress={() =>
              !isCurrentlyRecording &&
              !recordedMedia &&
              setMode("video")
            }
            disabled={
              isCurrentlyRecording ||
              !!recordedMedia
            }
          >
            <Text
              style={
                styles.modeButtonText
              }
            >
              Video
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeButton,
              mode === "audio" &&
                styles.modeButtonActive,
            ]}
            onPress={() =>
              !isCurrentlyRecording &&
              !recordedMedia &&
              setMode("audio")
            }
            disabled={
              isCurrentlyRecording ||
              !!recordedMedia
            }
          >
            <Text
              style={
                styles.modeButtonText
              }
            >
              Audio
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={
            styles.topButtonPlaceholder
          }
        />
      </View>

      {/* ------------------------------------------------ */}
      {/* Recording Indicator */}
      {/* ------------------------------------------------ */}

      {isCurrentlyRecording && (
        <View
          style={
            styles.recordingIndicator
          }
        >
          <View
            style={styles.recordingDot}
          />

          <Text
            style={styles.recordingText}
          >
            REC
          </Text>

          <Text
            style={styles.recordingTimer}
          >
            {formatRecordingTime(
              recordingDuration
            )}
          </Text>
        </View>
      )}

      {/* ------------------------------------------------ */}
      {/* Bottom Controls */}
      {/* ------------------------------------------------ */}

      <View style={styles.controls}>
        {mode === "video" ? (
          <TouchableOpacity
            style={styles.sideButton}
            onPress={() =>
              setFacing(
                (current) =>
                  current === "back"
                    ? "front"
                    : "back"
              )
            }
            disabled={
              isCurrentlyRecording ||
              !!recordedMedia
            }
          >
            <Text
              style={
                styles.sideButtonText
              }
            >
              🔄
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={
              styles.sideButtonPlaceholder
            }
          />
        )}

        <TouchableOpacity
          style={[
            styles.recordButton,
            isCurrentlyRecording &&
              styles.stopButton,
          ]}
          onPress={
            handleRecordPress
          }
          activeOpacity={0.8}
          disabled={!!recordedMedia}
        >
          <View
            style={[
              styles.recordInner,
              isCurrentlyRecording &&
                styles.stopInner,
            ]}
          />
        </TouchableOpacity>

        <View
          style={
            styles.sideButtonPlaceholder
          }
        />
      </View>

      {/* ------------------------------------------------ */}
      {/* Full Screen Recording Review */}
      {/* ------------------------------------------------ */}

      {recordedMedia && (
        <View
          style={
            styles.recordingResultOverlay
          }
        >
          <View
            style={
              styles.recordingResultCard
            }
          >
            <Text
              style={
                styles.recordingResultTitle
              }
            >
              Recording Finished
            </Text>

            <Text
              style={
                styles.recordingResultSubtitle
              }
            >
              {recordingTask
                ? `Shot: ${recordingTask.title}`
                : "Review your recording before continuing."}
            </Text>

            {recordedMedia.type ===
            "video" ? (
              <RecordingPreview
                uri={recordedMedia.uri}
              />
            ) : (
              <View
                style={
                  styles.audioRecordingPreview
                }
              >
                <Text
                  style={
                    styles.audioRecordingIcon
                  }
                >
                  🎙
                </Text>

                <Text
                  style={
                    styles.recordingResultType
                  }
                >
                  Audio Recording
                </Text>

                <Text
                  style={
                    styles.recordingResultDuration
                  }
                >
                  {formatRecordingTime(
                    recordedMedia.duration
                  )}
                </Text>
              </View>
            )}

            <View
              style={
                styles.recordingModalButtons
              }
            >
              <TouchableOpacity
                style={[
                  styles.recordingModalButton,
                  styles.useRecordingButton,
                ]}
                onPress={
                  handleUseRecording
                }
              >
                <Text
                  style={
                    styles.recordingModalButtonText
                  }
                >
                  Confirm Recording
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.recordingModalButton,
                  styles.deleteRecordingButton,
                ]}
                onPress={
                  handleDeleteRecording
                }
              >
                <Text
                  style={
                    styles.recordingModalButtonText
                  }
                >
                  Retake
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ------------------------------------------------ */}
      {/* Snackbar */}
      {/* ------------------------------------------------ */}

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() =>
          setSnackbarVisible(false)
        }
        duration={2500}
        style={styles.snackbar}
      >
        {snackbarMessage}
      </Snackbar>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  camera: {
    ...StyleSheet.absoluteFillObject,
  },

  videoContainer: {
    flex: 1,
    backgroundColor: "#000",
  },

  videoTeleprompterBase: {
    position: "absolute",
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor:
      "rgba(0,0,0,0.78)",
    zIndex: 50,
    elevation: 50,
  },

  videoTeleprompterDefault: {
    left: 16,
    right: 16,
    bottom: 140,
    height: 320,
  },

  videoTeleprompterMaximized: {
    top: 80,
    left: 10,
    right: 10,
    bottom: 110,
  },

  teleprompterHeader: {
    minHeight: 42,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth:
      StyleSheet.hairlineWidth,
    borderBottomColor:
      "rgba(255,255,255,0.15)",
    backgroundColor:
      "rgba(0,0,0,0.35)",
  },

  teleprompterHeaderTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },

  teleprompterHeaderButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  timelineButton: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor:
      "rgba(77,163,255,0.25)",
  },

  timelineButtonText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },

  sizeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor:
      "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },

  sizeButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },

  scriptContent: {
    flex: 1,
  },

  teleprompterChip: {
    position: "absolute",
    right: 16,
    bottom: 140,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor:
      "rgba(0,0,0,0.7)",
    zIndex: 50,
    elevation: 50,
  },

  teleprompterChipText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },

  /* ======================================================= */
  /* AUDIO */
  /* ======================================================= */

  audioContainer: {
    flex: 1,
    backgroundColor: "#111",
    paddingTop: 70,
    paddingBottom: 62,
  },

  previewSection: {
    flex: 0.5,
    paddingHorizontal: 16,
    justifyContent: "center",
  },

  previewFrame: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
    minHeight: 160,
  },

  previewPlaceholder: {
    flex: 1,
    minHeight: 160,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    justifyContent: "center",
    alignItems: "center",
  },

  previewPlaceholderText: {
    color: "#888",
    fontSize: 14,
  },

  previewTransport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingTop: 10,
    paddingBottom: 4,
  },

  previewPlayButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor:
      "rgba(77,163,255,0.35)",
  },

  previewPlayButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
  },

  previewTimeText: {
    color:
      "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },

  previewHint: {
    color:
      "rgba(255,255,255,0.5)",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "left",
    paddingHorizontal: 12,
    marginTop: 6,
    marginBottom: 4,
  },

  teleprompterSection: {
    flex: 0.4,
    borderTopWidth: 1,
    borderTopColor:
      "rgba(255,255,255,0.12)",
    overflow: "hidden",
  },

  /* ======================================================= */
  /* PERMISSIONS */
  /* ======================================================= */

  center: {
    flex: 1,
    backgroundColor: "#181818",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },

  permissionIcon: {
    fontSize: 64,
    marginBottom: 20,
  },

  title: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },

  message: {
    color: "#AAA",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },

  permissionButton: {
    marginTop: 24,
    backgroundColor: "#7B4DFF",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },

  permissionButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },

  cancelPermissionButton: {
    marginTop: 20,
    paddingVertical: 12,
  },

  cancelPermissionText: {
    color: "#AAA",
    fontSize: 15,
  },

  /* ======================================================= */
  /* TOP BAR */
  /* ======================================================= */

  topBar: {
    position: "absolute",
    top: 15,
    left: 0,
    right: 0,
    paddingTop: 18,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 100,
  },

  topButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor:
      "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },

  topButtonText: {
    color: "#FFF",
    fontSize: 22,
  },

  topButtonPlaceholder: {
    width: 44,
    height: 44,
  },

  modeSwitch: {
    flexDirection: "row",
    backgroundColor:
      "rgba(0,0,0,0.55)",
    borderRadius: 12,
    padding: 3,
  },

  modeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },

  modeButtonActive: {
    backgroundColor: "#4DA3FF",
  },

  modeButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },

  /* ======================================================= */
  /* RECORDING INDICATOR */
  /* ======================================================= */

  recordingIndicator: {
    position: "absolute",
    top: 76,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor:
      "rgba(0,0,0,0.65)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    zIndex: 100,
  },

  recordingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#FF3B30",
    marginRight: 7,
  },

  recordingText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "700",
  },

  recordingTimer: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 8,
    fontVariant: ["tabular-nums"],
  },

  /* ======================================================= */
  /* BOTTOM CONTROLS */
  /* ======================================================= */

  controls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 32,
    zIndex: 100,
  },

  sideButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor:
      "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    bottom: 20,
  },

  sideButtonText: {
    fontSize: 24,
  },

  sideButtonPlaceholder: {
    width: 52,
    height: 52,
  },

  recordButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    bottom: 20,
  },

  recordInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#FF3B30",
  },

  stopButton: {
    backgroundColor: "#FFF",
  },

  stopInner: {
    width: 28,
    height: 28,
    borderRadius: 5,
    backgroundColor: "#FF3B30",
  },

  /* ======================================================= */
  /* RECORDING RESULT */
  /* ======================================================= */

  recordingResultOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
    zIndex: 200,
    elevation: 200,
  },

  recordingResultCard: {
    width: "100%",
    maxWidth: 500,
    alignItems: "stretch",
  },

  recordingResultTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },

  recordingResultSubtitle: {
    color: "#AAAAAA",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 18,
  },

  recordingPreviewContainer: {
    width: "100%",
    aspectRatio: 9 / 16,
    maxHeight: 480,
    borderRadius: 16,
    alignSelf: "center",
    overflow: "hidden",
    backgroundColor: "#111",
    marginBottom: 20,
  },

  recordingPreview: {
    width: "100%",
    height: "100%",
  },

  audioRecordingPreview: {
    width: "100%",
    minHeight: 180,
    borderRadius: 16,
    backgroundColor: "#181818",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },

  audioRecordingIcon: {
    fontSize: 48,
    marginBottom: 12,
  },

  recordingResultType: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 6,
  },

  recordingResultDuration: {
    color: "#888888",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },

  recordingModalButtons: {
    gap: 12,
  },

  recordingModalButton: {
    width: "100%",
    minHeight: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  recordingModalButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  useRecordingButton: {
    backgroundColor: "#4DA3FF",
  },

  deleteRecordingButton: {
    backgroundColor: "#D9534F",
  },

  /* ======================================================= */
  /* SNACKBAR */
  /* ======================================================= */

  snackbar: {
    backgroundColor: "#3400c2",
    zIndex: 300,
  },
});