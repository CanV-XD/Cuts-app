// ProjectPlanScreen.tsx
// features/cuts/screens/ProjectPlanScreen.tsx

import React, { useEffect, useState, useMemo } from "react";
import {
  Alert,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Dimensions,
  Pressable,
} from "react-native";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  consumePendingProjectPlan,
  PendingProjectPlan,
} from "../ai/pendingProjectPlan";

import { setPendingRecordScript } from "../ai/recordScript";
import { setPendingTeleprompterScript } from "../ai/pendingScript";
import { setRecordingContent } from "../ai/recordingContent";

import {
  setPendingRecordingTask,
  consumePendingRecordingTask,
} from "../ai/pendingRecordingTask";

import { createNewProject } from "../engine/createProject";

import {
  consumePendingRecordedMedia,
} from "../engine/record/recordingResult";

import {
  addClipCore,
  addGuidedTextOverlay,
} from "../engine/clips/addClipCore";

import { CutsProject } from "../engine/types";

import {
  saveProject,
  loadProject,
  getNextUntitledProjectName,
} from "../storage/projectStorage";

import {
  layoutGuidedVideoClips,
  reconcileCompletedShots,
} from "../engine/utils/planScreenHelper";

import {
  RecordingTimelineItem,
} from "../ai/recordingContent";

import ModalCard from "../components/ui/ModalCard";
import ModalButton from "../components/ui/ModalButton";
import ModalTextInput from "../components/ui/ModalTextInput";
import { modalStyles } from "../components/ui/modalStyles";

import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from "react-native-draggable-flatlist";

import { GestureHandlerRootView } from "react-native-gesture-handler";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

const PROJECT_VO_FILENAME = "Project-VO.m4a";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

/* ============================================================
   Helpers
   ============================================================ */

function makeShotId(
  projectId: string,
  indexHint?: number
): string {
  return `${projectId}-shot_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}${
    indexHint !== undefined ? `_${indexHint}` : ""
  }`;
}

function ensureUniqueTimelineIds(
  projectId: string,
  timeline: RecordingTimelineItem[],
  completedShots?: Record<string, any>
): {
  timeline: RecordingTimelineItem[];
  completedShots: Record<string, any>;
} {
  const seen = new Set<string>();

  const idMap: Record<string, string> = {};

  const nextTimeline = timeline.map((item, idx) => {
    let id = item.id;

    if (!id || seen.has(id)) {
      const newId = makeShotId(projectId, idx);

      if (id) {
        idMap[id] = newId;
      }

      id = newId;
    }

    seen.add(id);

    return {
      ...item,
      id,
      shotNumber: item.shotNumber ?? idx + 1,
    };
  });

  const nextCompleted: Record<string, any> = {};

  if (completedShots) {
    for (const [oldId, value] of Object.entries(
      completedShots
    )) {
      const newId = idMap[oldId] ?? oldId;
      nextCompleted[newId] = value;
    }
  }

  return {
    timeline: nextTimeline,
    completedShots: nextCompleted,
  };
}

/* ============================================================
   Small Video Preview
   ============================================================ */

type ShotVideoPreviewProps = {
  uri: string;
  onPress?: () => void;
};

function ShotVideoPreview({
  uri,
  onPress,
}: ShotVideoPreviewProps) {
  const player = useVideoPlayer(
    uri,
    (player) => {
      player.loop = false;
      player.muted = true;

      // IMPORTANT:
      // Do NOT autoplay.
      player.pause();
    }
  );

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.shotPreviewTouchable}
    >
      <View
        style={
          styles.shotPreviewContainer
        }
      >
        <VideoView
          player={player}
          style={styles.shotPreviewVideo}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
        />

        {/* Play button */}

        <View
          style={
            styles.shotPreviewPlayBadge
          }
        >
          <Text
            style={
              styles.shotPreviewPlayText
            }
          >
            ▶
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ============================================================
   Full Video Preview
   ============================================================ */

type FullVideoPreviewProps = {
  uri: string;
};

function FullVideoPreview({
  uri,
}: FullVideoPreviewProps) {
  const player = useVideoPlayer(
    uri,
    (player) => {
      player.loop = false;
      player.muted = false;

      // User must press Play.
      player.pause();
    }
  );

  return (
    <View
      style={
        styles.fullPreviewVideoContainer
      }
    >
      <VideoView
        player={player}
        style={
          styles.fullPreviewVideo
        }
        contentFit="contain"
        nativeControls
      />
    </View>
  );
}

/* ============================================================
   Screen
   ============================================================ */

export default function ProjectPlanScreen() {
  const insets = useSafeAreaInsets();

  const params =
    useLocalSearchParams<{
      projectId?: string;
      mode?: string;
    }>();

  const existingProjectId =
    typeof params.projectId === "string"
      ? params.projectId
      : undefined;
  
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);

  const [plan, setPlan] =
    useState<PendingProjectPlan | null>(null);

  const [projectId, setProjectId] =
    useState<string | null>(null);

  const [projectState, setProjectState] =
    useState<CutsProject | null>(null);

  const [ready, setReady] =
    useState(false);

  const [addShotModalVisible, setAddShotModalVisible] =
    useState(false);

  const [newShotText, setNewShotText] =
    useState("");

  // Currently opened full-screen preview.
  const [previewUri, setPreviewUri] =
    useState<string | null>(null);

  /* ============================================================
     Initialization
     ============================================================ */

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        /* --------------------------------------------------------
           Existing guided project
           -------------------------------------------------------- */

        if (existingProjectId) {
          const project =
            await loadProject(existingProjectId);

          if (cancelled) {
            return;
          }

          if (!project) {
            console.error(
              "Could not find guided project:",
              existingProjectId
            );

            router.replace("/cuts/plan");
            return;
          }

          if (project.recordingMode !== "guided") {
            console.warn(
              "Project opened in Plan screen but is not guided:",
              project.projectId
            );

            router.replace({
              pathname: "/cuts/editor",
              params: {
                projectId: project.projectId,
              },
            });

            return;
          }

          if (!project.guidedPlan) {
            console.error(
              "Guided project has no saved guidedPlan:",
              project.projectId
            );

            router.replace("/cuts/editor");
            return;
          }

          const {
            timeline: timelineWithIds,
            completedShots: migratedCompleted,
          } = ensureUniqueTimelineIds(
            project.projectId,
            project.guidedPlan.timeline,
            project.guidedPlan.completedShots
          );

          const savedPlan: PendingProjectPlan = {
            timeline: timelineWithIds,
            script: project.guidedPlan.script,
            language:
              project.guidedPlan.language as any,
            template:
              project.guidedPlan.template as any,
            propertyInfo:
              project.guidedPlan.propertyInfo,
          };

          project.guidedPlan = {
            ...project.guidedPlan,
            timeline: timelineWithIds,
            completedShots: migratedCompleted,
          };

          await saveProject(project);

   
          setRecordingContent(
            project.projectId,
            savedPlan.script,
            "",
            savedPlan.timeline
          );

          setProjectState(project);
          setPlan(savedPlan);
          setProjectId(project.projectId);
          setReady(true);

          return;
        }

        /* --------------------------------------------------------
           New project from AI-generated plan
           -------------------------------------------------------- */

        const pending =
          consumePendingProjectPlan();

        if (!pending) {
          console.warn(
            "No pending project plan (likely HMR remount). Staying or going back."
          );

          if (!existingProjectId) {
            router.replace("/cuts/editor");
          }

          return;
        }

        const name =
          await getNextUntitledProjectName();

        const project =
          createNewProject(name);

        project.recordingMode = "guided";

        const {
          timeline: timelineWithIds,
        } = ensureUniqueTimelineIds(
          project.projectId,
          pending.timeline
        );

        project.guidedPlan = {
          timeline: timelineWithIds,
          script: pending.script,
          language: pending.language,
          template: pending.template,
          propertyInfo: pending.propertyInfo,
          completedShots: {},
        };

        await saveProject(project);

        if (cancelled) {
          return;
        }

        const teleprompter =
          pending.script;

        const recordScript =
          timelineWithIds
            .map(
              (item) =>
                item.script ?? item.shot
            )
            .join("\n\n");

        setPendingTeleprompterScript(
          project.projectId,
          teleprompter
        );

        setPendingRecordScript(
          project.projectId,
          recordScript
        );

        setRecordingContent(
          project.projectId,
          teleprompter,
          recordScript,
          timelineWithIds
        );

        setProjectState(project);

        setPlan({
          ...pending,
          timeline: timelineWithIds,
        });

        setProjectId(
          project.projectId
        );

        setReady(true);
      } catch (e) {
        console.error(
          "Failed to initialize Project Plan:",
          e
        );

        if (!cancelled) {
          router.replace("/cuts/editor");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [existingProjectId]);

  /* ============================================================
     Refresh / ingest recordings whenever Plan regains focus
     ============================================================ */

  useFocusEffect(
    React.useCallback(() => {
      if (!projectId) {
        console.log(
          "🟢 Plan FOCUS skipped (no projectId yet)"
        );

        return;
      }

      console.log("🟢 Plan FOCUS", {
        projectId,
      });

      let cancelled = false;

      const onFocus = async () => {
        try {
          const latest =
            await loadProject(projectId);

          if (cancelled || !latest) {
            console.log(
              "🟢 Plan: no project loaded"
            );

            return;
          }

          let project =
            reconcileCompletedShots(latest);

          if (project !== latest) {
            console.log(
              "🟢 Plan: reconciled completedShots after editor changes"
            );

            await saveProject(project);
          }

          /* ------------------------------------------------------
             Clear project voiceover if editor deleted its clip
             ------------------------------------------------------ */

          const vo =
            (project.guidedPlan as any)
              ?.projectVoiceover as
              | {
                  clipId: string;
                  assetId: string;
                  fileName: string;
                }
              | undefined;

          if (
            vo &&
            project.guidedPlan
          ) {
            const stillHasClip =
              project.tracks.some((t) =>
                t.clips.some(
                  (c) => c.id === vo.clipId
                )
              );

            if (!stillHasClip) {
              project = {
                ...project,
                guidedPlan: {
                  ...project.guidedPlan,
                  projectVoiceover:
                    undefined,
                },
              };

              await saveProject(project);
            }
          }

          setProjectState(project);

          if (project.guidedPlan) {
            setPlan({
              timeline:
                project.guidedPlan.timeline,
              script:
                project.guidedPlan.script,
              language:
                project.guidedPlan.language as any,
              template:
                project.guidedPlan.template as any,
              propertyInfo:
                project.guidedPlan.propertyInfo,
            });
          }

          /* ------------------------------------------------------
             Check whether RecordScreen returned a recording
             ------------------------------------------------------ */

          const recordedMedia =
            consumePendingRecordedMedia();

          console.log(
            "🟢 Plan pending media:",
            recordedMedia
          );

          if (!recordedMedia) {
            return;
          }

          const task =
            consumePendingRecordingTask();

          const timelineItemId =
            task?.timelineItemId ??
            (recordedMedia as any)
              .timelineItemId ??
            null;

          const preferredFileName =
            task?.fileName ??
            (recordedMedia as any)
              .fileName ??
            `recording_${Date.now()}.${
              recordedMedia.type === "video"
                ? "mp4"
                : "m4a"
            }`;

          console.log(
            "🟢 Plan ingest",
            {
              timelineItemId,
              preferredFileName,
              type: recordedMedia.type,
            }
          );

          const persistentUri =
            recordedMedia.uri;

          const videoTrackId =
            project.activeVideoTrackId ??
            project.tracks.find(
              (t) => t.type === "video"
            )?.id ??
            null;

          const audioTrackId =
            project.tracks.find(
              (t) => t.type === "audio"
            )?.id ??
            null;

          let baseProject: CutsProject =
            project;

          /* ------------------------------------------------------
             Project-level voiceover retake
             ------------------------------------------------------ */

          const isProjectVoiceover =
            recordedMedia.type === "audio" &&
            !timelineItemId;

          if (isProjectVoiceover) {
            const prevVo =
              (baseProject.guidedPlan as any)
                ?.projectVoiceover as
                | {
                    clipId: string;
                    assetId: string;
                    fileName: string;
                  }
                | undefined;

            const assetIdsToRemove =
              new Set<string>();

            if (prevVo?.assetId) {
              assetIdsToRemove.add(
                prevVo.assetId
              );
            }

            for (const asset of
              baseProject.assets) {
              if (
                asset.fileName ===
                  preferredFileName ||
                asset.fileName ===
                  PROJECT_VO_FILENAME
              ) {
                assetIdsToRemove.add(
                  asset.id
                );
              }
            }

            if (
              prevVo ||
              assetIdsToRemove.size > 0
            ) {
              console.log(
                "♻️ Project VO retake — removing old VO",
                {
                  prevVo,
                  assetIdsToRemove: [
                    ...assetIdsToRemove,
                  ],
                }
              );

              baseProject = {
                ...baseProject,

                tracks:
                  baseProject.tracks.map(
                    (track) => ({
                      ...track,

                      clips:
                        track.clips.filter(
                          (clip) => {
                            if (
                              prevVo &&
                              clip.id ===
                                prevVo.clipId
                            ) {
                              return false;
                            }

                            if (
                              "assetId" in
                                clip &&
                              clip.assetId &&
                              assetIdsToRemove.has(
                                clip.assetId
                              )
                            ) {
                              return false;
                            }

                            return true;
                          }
                        ),
                    })
                  ),

                assets:
                  baseProject.assets.filter(
                    (asset) =>
                      !assetIdsToRemove.has(
                        asset.id
                      )
                  ),

                guidedPlan:
                  baseProject.guidedPlan
                    ? ({
                        ...baseProject.guidedPlan,
                        projectVoiceover:
                          undefined,
                      } as any)
                    : baseProject.guidedPlan,
              };
            }
          }

          /* ------------------------------------------------------
             Per-shot retake
             ------------------------------------------------------ */

          const previous =
            timelineItemId
              ? project.guidedPlan
                  ?.completedShots?.[
                  timelineItemId
                ]
              : undefined;

          const previousMedia =
            recordedMedia.type === "video"
              ? previous?.video
              : previous?.audio;

          if (!isProjectVoiceover) {
            const assetIdsToRemove =
              new Set<string>();

            if (previousMedia?.assetId) {
              assetIdsToRemove.add(
                previousMedia.assetId
              );
            }

            for (const asset of
              baseProject.assets) {
              if (
                asset.fileName ===
                preferredFileName
              ) {
                assetIdsToRemove.add(
                  asset.id
                );
              }
            }

            if (
              previousMedia ||
              assetIdsToRemove.size > 0
            ) {
              console.log(
                "♻️ Shot retake — removing old clip(s)",
                {
                  previousMedia,
                  assetIdsToRemove: [
                    ...assetIdsToRemove,
                  ],
                }
              );

              baseProject = {
                ...baseProject,

                tracks:
                  baseProject.tracks.map(
                    (track) => ({
                      ...track,

                      clips:
                        track.clips.filter(
                          (clip) => {
                            if (
                              previousMedia &&
                              clip.id ===
                                previousMedia.clipId
                            ) {
                              return false;
                            }

                            if (
                              "assetId" in
                                clip &&
                              clip.assetId &&
                              assetIdsToRemove.has(
                                clip.assetId
                              )
                            ) {
                              return false;
                            }

                            return true;
                          }
                        ),
                    })
                  ),

                assets:
                  baseProject.assets.filter(
                    (asset) =>
                      !assetIdsToRemove.has(
                        asset.id
                      )
                  ),
              };

              if (
                timelineItemId &&
                baseProject.guidedPlan
                  ?.completedShots
              ) {
                const nextCompleted = {
                  ...baseProject.guidedPlan
                    .completedShots,
                };

                const entry = {
                  ...(
                    nextCompleted[
                      timelineItemId
                    ] ?? {}
                  ),
                };

                if (
                  recordedMedia.type ===
                  "video"
                ) {
                  delete entry.video;

                  if (!entry.audio) {
                    delete entry.clipId;
                    delete entry.assetId;
                    delete entry.fileName;
                    delete entry.completedAt;
                  }
                } else {
                  delete entry.audio;

                  if (!entry.video) {
                    delete entry.clipId;
                    delete entry.assetId;
                    delete entry.fileName;
                    delete entry.completedAt;
                  }
                }

                if (
                  entry.video ||
                  entry.audio
                ) {
                  nextCompleted[
                    timelineItemId
                  ] = entry;
                } else {
                  delete nextCompleted[
                    timelineItemId
                  ];
                }

                baseProject = {
                  ...baseProject,

                  guidedPlan: {
                    ...baseProject.guidedPlan,
                    completedShots:
                      nextCompleted,
                  },
                };
              }
            }
          }

          /* ------------------------------------------------------
             Add new recording to project
             ------------------------------------------------------ */

          let updatedProject: CutsProject;

          if (
            recordedMedia.type === "video"
          ) {
            console.log(
              "📹 Adding recorded video to guided project"
            );

            updatedProject = addClipCore(
              baseProject,
              {
                type: "video",

                asset: {
                  id: `recorded_${Date.now()}`,
                  uri: persistentUri,
                  duration:
                    recordedMedia.duration,
                  width:
                    recordedMedia.width,
                  height:
                    recordedMedia.height,
                  fileName:
                    preferredFileName,
                  source: "recorded",
                },

                activeTrackId:
                  videoTrackId,
              }
            );
          } else if (
            recordedMedia.type === "audio"
          ) {
            console.log(
              "🎙️ Adding recorded audio to guided project"
            );

            updatedProject = addClipCore(
              baseProject,
              {
                type: "audio",

                asset: {
                  id: `recorded_audio_${Date.now()}`,
                  uri: persistentUri,
                  duration:
                    recordedMedia.duration,
                  fileName:
                    preferredFileName,
                  mimeType: "audio/m4a",
                  source: "recorded",
                },

                activeTrackId:
                  audioTrackId,
              }
            );
          } else {
            console.warn(
              "🟢 Plan: unknown media type",
              recordedMedia
            );

            return;
          }

          /* ------------------------------------------------------
             Save per-shot completion
             ------------------------------------------------------ */

          if (
            timelineItemId &&
            updatedProject.guidedPlan
          ) {
            const videoTrack =
              updatedProject.tracks.find(
                (t) => t.type === "video"
              );

            const lastVideoClip =
              videoTrack?.clips[
                videoTrack.clips.length - 1
              ] ?? null;

            const lastAsset =
              updatedProject.assets[
                updatedProject.assets.length - 1
              ] ?? null;

            const prev =
              updatedProject.guidedPlan
                .completedShots?.[
                timelineItemId
              ] ?? {};

            const nextEntry: any = {
              ...prev,
            };

            if (
              recordedMedia.type === "video" &&
              lastVideoClip &&
              lastAsset
            ) {
              nextEntry.video = {
                clipId:
                  lastVideoClip.id,
                assetId:
                  lastAsset.id,
                fileName:
                  preferredFileName,
                completedAt:
                  Date.now(),
              };

              nextEntry.clipId =
                lastVideoClip.id;

              nextEntry.assetId =
                lastAsset.id;

              nextEntry.fileName =
                preferredFileName;

              nextEntry.completedAt =
                Date.now();
            }

            updatedProject = {
              ...updatedProject,

              guidedPlan: {
                ...updatedProject.guidedPlan,

                completedShots: {
                  ...(
                    updatedProject.guidedPlan
                      .completedShots ?? {}
                  ),

                  [timelineItemId]:
                    nextEntry,
                },
              },
            };
          }

          /* ------------------------------------------------------
             Project voiceover flag
             ------------------------------------------------------ */

          if (
            isProjectVoiceover &&
            updatedProject.guidedPlan
          ) {
            const audioTrack =
              updatedProject.tracks.find(
                (t) => t.type === "audio"
              );

            const lastAudioClip =
              audioTrack?.clips[
                audioTrack.clips.length - 1
              ] ?? null;

            const lastAsset =
              updatedProject.assets[
                updatedProject.assets.length - 1
              ] ?? null;

            if (
              lastAudioClip &&
              lastAsset
            ) {
              updatedProject = {
                ...updatedProject,

                guidedPlan: {
                  ...updatedProject.guidedPlan,

                  projectVoiceover: {
                    clipId:
                      lastAudioClip.id,
                    assetId:
                      lastAsset.id,
                    fileName:
                      preferredFileName,
                    completedAt:
                      Date.now(),
                  },
                } as any,
              };
            }
          }

          /* ------------------------------------------------------
             Re-layout guided video clips
             ------------------------------------------------------ */

          updatedProject =
            layoutGuidedVideoClips(
              updatedProject
            );

          if (cancelled) {
            return;
          }

          setProjectState(
            updatedProject
          );

          await saveProject(
            updatedProject
          );

          console.log(
            "💾 Guided project saved after recording",
            {
              projectId:
                updatedProject.projectId,

              videoClips:
                updatedProject.tracks
                  .filter(
                    (t) =>
                      t.type === "video"
                  )
                  .reduce(
                    (n, t) =>
                      n + t.clips.length,
                    0
                  ),

              completedShots:
                Object.keys(
                  updatedProject
                    .guidedPlan
                    ?.completedShots ??
                    {}
                ),

              projectVoiceover:
                (
                  updatedProject.guidedPlan as any
                )?.projectVoiceover,
            }
          );
        } catch (e) {
          console.error(
            "❌ Plan failed to ingest recording:",
            e
          );
        }
      };

      onFocus();

      return () => {
        cancelled = true;
      };
    }, [projectId])
  );

  /* ============================================================
     Add Shot
     ============================================================ */

  const handleAddShot = () => {
    setNewShotText("");
    setAddShotModalVisible(true);
  };

  const handleConfirmAddShot =
    async () => {
      if (
        !projectId ||
        !projectState?.guidedPlan
      ) {
        return;
      }

      const shotText =
        newShotText.trim();

      if (!shotText) {
        return;
      }

      const guidedPlan =
        projectState.guidedPlan;

      const nextIndex =
        guidedPlan.timeline.length;

      const newShot:
        RecordingTimelineItem = {
        id: makeShotId(
          projectId,
          nextIndex
        ),

        shot: shotText,

        script: shotText,

        suggestedDurationSec: 5,

        shotNumber:
          nextIndex + 1,

        isManual: true,
      };

      const updatedTimeline = [
        ...guidedPlan.timeline,
        newShot,
      ];

      let updatedProject:
        CutsProject = {
        ...projectState,

        guidedPlan: {
          ...guidedPlan,
          timeline:
            updatedTimeline,
        },
      };

      updatedProject =
        layoutGuidedVideoClips(
          updatedProject
        );

      await saveProject(
        updatedProject
      );

      setProjectState(
        updatedProject
      );

      setPlan({
        timeline:
          updatedTimeline,

        script:
          guidedPlan.script,

        language:
          guidedPlan.language as any,

        template:
          guidedPlan.template as any,

        propertyInfo:
          guidedPlan.propertyInfo,
      });

      setAddShotModalVisible(false);
      setNewShotText("");
    };

  /* ============================================================
     Add subtitles
     ============================================================ */

  const handleAddAllTextOverlays =
    async () => {
      if (
        !projectState?.guidedPlan
      ) {
        return;
      }

      let project =
        projectState;

      const guidedPlan =
        project.guidedPlan!;

      const completed =
        guidedPlan.completedShots ??
        {};

      const videoTrack =
        project.tracks.find(
          (t) => t.type === "video"
        );

      if (!videoTrack) {
        return;
      }

      const clipsById =
        new Map(
          videoTrack.clips.map(
            (c) => [c.id, c]
          )
        );

      for (
        const item of
          guidedPlan.timeline
      ) {
        const info =
          completed[item.id];

        if (!info) {
          continue;
        }

        const videoClipId =
          info.video?.clipId ??
          info.clipId;

        if (!videoClipId) {
          continue;
        }

        const videoClip =
          clipsById.get(
            videoClipId
          );

        if (!videoClip) {
          continue;
        }

        const content =
          (
            item.script ??
            item.shot ??
            ""
          ).trim();

        if (!content) {
          continue;
        }

        project =
          addGuidedTextOverlay(
            project,
            {
              content,

              timelineStart:
                videoClip.timelineStart,

              timelineEnd:
                videoClip.timelineEnd,
            }
          );
      }

      await saveProject(
        project
      );

      setProjectState(
        project
      );

      Alert.alert(
        "Text overlays added",
        "You can move their position and edit the text in the editor if needed.",
        [
          {
            text: "OK",
          },
        ]
      );
    };

  /* ============================================================
     Delete Shot
     ============================================================ */

  const handleDeleteShot =
    async (
      item: RecordingTimelineItem
    ) => {
      if (
        !projectId ||
        !projectState?.guidedPlan
      ) {
        return;
      }

      const guidedPlan =
        projectState.guidedPlan;

      const timelineItemId =
        item.id;

      let updatedProject:
        CutsProject = {
        ...projectState,
      };

      const completedShot =
        guidedPlan.completedShots?.[
          timelineItemId
        ];

      if (completedShot) {
        const videoClipId =
          completedShot.video?.clipId ??
          completedShot.clipId;

        const audioClipId =
          completedShot.audio?.clipId;

        const videoAssetId =
          completedShot.video?.assetId ??
          completedShot.assetId;

        const audioAssetId =
          completedShot.audio?.assetId;

        const clipIdsToRemove =
          new Set(
            [
              videoClipId,
              audioClipId,
            ].filter(Boolean) as string[]
          );

        const assetIdsToRemove =
          new Set(
            [
              videoAssetId,
              audioAssetId,
            ].filter(Boolean) as string[]
          );

        updatedProject = {
          ...updatedProject,

          tracks:
            updatedProject.tracks.map(
              (track) => ({
                ...track,

                clips:
                  track.clips.filter(
                    (clip) =>
                      !clipIdsToRemove.has(
                        clip.id
                      )
                  ),
              })
            ),

          assets:
            updatedProject.assets.filter(
              (asset) =>
                !assetIdsToRemove.has(
                  asset.id
                )
            ),
        };
      }

      const nextCompletedShots = {
        ...(guidedPlan.completedShots ??
          {}),
      };

      delete nextCompletedShots[
        timelineItemId
      ];

      const nextTimeline =
        guidedPlan.timeline.filter(
          (t) =>
            t.id !== timelineItemId
        );

      updatedProject = {
        ...updatedProject,

        guidedPlan: {
          ...guidedPlan,

          timeline:
            nextTimeline,

          completedShots:
            nextCompletedShots,
        },
      };

      updatedProject =
        layoutGuidedVideoClips(
          updatedProject
        );

      await saveProject(
        updatedProject
      );

      setProjectState(
        updatedProject
      );

      setPlan({
        timeline:
          nextTimeline,

        script:
          guidedPlan.script,

        language:
          guidedPlan.language as any,

        template:
          guidedPlan.template as any,

        propertyInfo:
          guidedPlan.propertyInfo,
      });
    };

  /* ============================================================
     Drag / reorder
     ============================================================ */

  const handleDragEnd =
    async ({
      data,
    }: {
      data: RecordingTimelineItem[];
    }) => {
      if (
        !projectId ||
        !projectState?.guidedPlan
      ) {
        return;
      }

      let updatedProject:
        CutsProject = {
        ...projectState,

        guidedPlan: {
          ...projectState.guidedPlan,

          timeline: data,
        },
      };

      updatedProject =
        layoutGuidedVideoClips(
          updatedProject
        );

      await saveProject(
        updatedProject
      );

      setProjectState(
        updatedProject
      );

      setPlan(
        (prev) =>
          prev
            ? {
                ...prev,
                timeline: data,
              }
            : prev
      );
    };

  /* ============================================================
     Film shot
     ============================================================ */

  const handleFilmShot = (
    item: RecordingTimelineItem,
    index: number
  ) => {
    if (!projectId || !plan || !projectState) return;

    const num = item.shotNumber ?? index + 1;

    const fileName = `Shot-${num}.mp4`;
    const recordScript = item.shot ?? "";
    const teleprompterScript = item.script ?? "";

    setPendingRecordScript(projectId, recordScript);
    setPendingTeleprompterScript(projectId, teleprompterScript);

    const task = {
      timelineItemId: item.id,

      title: `Shot ${num}`,

      shot: recordScript,

      fileName,

      teleprompter: teleprompterScript,

      suggestedDurationSec:
        item.suggestedDurationSec,
    };

    console.log(
      "🎬 Starting guided shot (video):",
      task
    );

    setPendingRecordingTask(
      task
    );

    router.push({
      pathname: "/cuts/record",

      params: {
        projectId,
        mode: "video",
      },
    });
  };

  /* ============================================================
     Project Voiceover
     ============================================================ */

  const handleRecordProjectAudio =
    () => {
      if (
        !projectId ||
        !plan ||
        !projectState
      ) {
        return;
      }

      const fullTeleprompter =
        plan.timeline
          .map(
            (i) =>
              i.script ?? i.shot
          )
          .filter(Boolean)
          .join("\n\n");

      setPendingTeleprompterScript(
        projectId,
        fullTeleprompter
      );

      setPendingRecordScript(
        projectId,
        ""
      );

      setRecordingContent(
        projectId,
        fullTeleprompter,
        "",
        plan.timeline
      );

      setPendingRecordingTask({
        title:
          "Project voiceover",

        shot:
          "Full project",

        fileName:
          PROJECT_VO_FILENAME,

        teleprompter:
          fullTeleprompter,
      });

      console.log(
        "🎙️ Starting project voiceover (full script)"
      );

      router.push({
        pathname: "/cuts/record",

        params: {
          projectId,
          mode: "audio",
        },
      });
    };

  /* ============================================================
     Completion helpers
     ============================================================ */

  const isShotCompleted = (
    item: RecordingTimelineItem
  ): boolean => {
    const entry =
      projectState
        ?.guidedPlan
        ?.completedShots?.[
        item.id
      ];

    return !!entry?.video;
  };

  const hasVideo = (
    item: RecordingTimelineItem
  ) =>
    !!projectState
      ?.guidedPlan
      ?.completedShots?.[
        item.id
      ]?.video;

  /* ============================================================
     Get recorded video URI
     ============================================================ */

  const getShotVideoUri = (
    item: RecordingTimelineItem
  ): string | null => {
    const entry =
      projectState
        ?.guidedPlan
        ?.completedShots?.[
        item.id
      ];

    if (!entry?.video?.assetId) {
      return null;
    }

    const asset =
      projectState?.assets.find(
        (a) =>
          a.id ===
          entry.video!.assetId
      );

    return asset?.uri ?? null;
  };

  /* ============================================================
     Project voiceover state
     ============================================================ */

  const hasProjectVoiceover =
    useMemo(() => {
      return !!(
        projectState
          ?.guidedPlan as any
      )?.projectVoiceover;
    }, [projectState]);

  /* ============================================================
     Open editor
     ============================================================ */

  const handleOpenCuts = () => {
    if (!projectId) {
      return;
    }

    router.push({
      pathname: "/cuts/editor",

      params: {
        projectId,
      },
    });
  };

  /* ============================================================
     Loading
     ============================================================ */

  if (
    !ready ||
    !plan ||
    !projectId
  ) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
        ]}
      >
        <ActivityIndicator
          color="#7B4DFF"
          size="large"
        />
      </View>
    );
  }

  /* ============================================================
     Timeline item
     ============================================================ */

const renderItem = ({
  item,
  drag,
  isActive,
  getIndex,
}: RenderItemParams<RecordingTimelineItem>) => {
  const index =
    getIndex() ?? 0;

  const done =
    isShotCompleted(item);

  const videoUri =
    getShotVideoUri(item);

  return (
    <ScaleDecorator>
      <TouchableOpacity
        onLongPress={drag}
        disabled={isActive}
        delayLongPress={150}
        style={[
          styles.timelineItem,

          isActive && {
            opacity: 0.92,
            elevation: 6,
          },
        ]}
        activeOpacity={0.9}
      >
        {/* ====================================================
            Shot information
           ==================================================== */}

        <View
          style={
            styles.timelineItemHeader
          }
        >
          {/* Small circular shot number */}

          <View
            style={[
              styles.timelineNumber,
              done &&
                styles.timelineNumberDone,
            ]}
          >
            <Text
              style={
                styles.timelineNumberText
              }
            >
              {item.shotNumber ??
                index + 1}
            </Text>
          </View>

          {/* Shot information */}

          <View
            style={
              styles.timelineItemInfo
            }
          >
            <Text
              style={
                styles.timelineTime
              }
            >
              {item.suggestedDurationSec
                ? `~${item.suggestedDurationSec}s`
                : item.time ?? ""}
            </Text>

            <Text
              style={
                styles.timelineShot
              }
            >
              {item.shot}
            </Text>

            {done && (
              <Text
                style={
                  styles.completedLabel
                }
              >
                Completed
              </Text>
            )}
          </View>

          {/* Drag handle */}

          <Text
            style={
              styles.dragHandle
            }
          >
            ☰
          </Text>
        </View>

        {/* ====================================================
            Film / retake button
           ==================================================== */}

        <View
          style={
            styles.recordButtonsRow
          }
        >
          <TouchableOpacity
            style={[
              styles.recordButton,
              styles.videoButton,

              hasVideo(item) &&
                styles.completedVideoButton,
            ]}
            activeOpacity={0.8}
            onPress={() =>
              handleFilmShot(
                item,
                index
              )
            }
          >
            <Text
              style={
                styles.recordButtonText
              }
            >
              {hasVideo(item)
                ? "Retake video"
                : "Film video"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ====================================================
            Large video preview
           ==================================================== */}

        {videoUri ? (
          <View
            style={
              styles.shotPreviewWrapper
            }
          >
            <ShotVideoPreview
              uri={videoUri}
              onPress={() =>setPreviewUri(videoUri)}
            />
          </View>
        ) : null}

        {/* ====================================================
            Delete manually added shots
           ==================================================== */}

        {item.isManual && (
          <TouchableOpacity
            style={
              styles.deleteShotButton
            }
            activeOpacity={0.8}
            onPress={() =>
              handleDeleteShot(
                item
              )
            }
          >
            <Text
              style={
                styles.deleteShotButtonText
              }
            >
              Delete shot
            </Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </ScaleDecorator>
  );
};
  /* ============================================================
     Main UI
     ============================================================ */

  return (
    <GestureHandlerRootView
      style={{ flex: 1 }}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop:
              insets.top,
          },
        ]}
      >
        {/* ======================================================
            Header
           ====================================================== */}

        <View
          style={styles.header}
        >
          <TouchableOpacity
            onPress={() =>
              router.back()
            }
            hitSlop={12}
          >
            <Text
              style={styles.close}
            >
              ✕
            </Text>
          </TouchableOpacity>

          <Text
            style={styles.title}
          >
            Project Plan
          </Text>

          <View
            style={{
              width: 28,
            }}
          />
        </View>

        {/* ======================================================
            Timeline
           ====================================================== */}

        <DraggableFlatList
          style={{ flex: 1 }}
          containerStyle={{
            flex: 1,
          }}
          data={plan.timeline}
          keyExtractor={(item) =>
            item.id
          }
          onDragEnd={
            handleDragEnd
          }
          renderItem={
            renderItem
          }
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 40,
          }}
          ListHeaderComponent={
            <Text
              style={
                styles.sectionTitle
              }
            >
              Suggested timeline
            </Text>
          }
          ListFooterComponent={
            <>
              {/* Add shot */}

              <TouchableOpacity
                style={
                  styles.addShotButton
                }
                activeOpacity={0.8}
                onPress={
                  handleAddShot
                }
              >
                <Text
                  style={
                    styles.addShotButtonText
                  }
                >
                  + Add shot
                </Text>
              </TouchableOpacity>

              {/* Teleprompter script */}

              {plan.script ? (
                <>
                  <Text
                    style={[
                      styles.sectionTitle,
                      {
                        marginTop: 24,
                      },
                    ]}
                  >
                    Teleprompter script
                  </Text>

                  <Text
                    style={
                      styles.scriptText
                    }
                  >
                    {plan.script}
                  </Text>
                </>
              ) : null}
            </>
          }
        />

        {/* ======================================================
            Bottom bar
           ====================================================== */}

        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom:
                insets.bottom + 12,
            },
          ]}
        >
          <Text
            style={
              styles.voiceoverHint
            }
          >
            Recommended after all shots taken - one voiceover for the whole project & subtitles matching the shots
          </Text>

          {/* Voiceover + Subtitles side-by-side */}

          <View
            style={styles.bottomRow}
          >
            <TouchableOpacity
              style={[
                styles.bottomBtn,
                styles.bottomBtnHalf,
                styles.voiceoverBtn,

                hasProjectVoiceover &&
                  styles.voiceoverBtnDone,
              ]}
              onPress={
                handleRecordProjectAudio
              }
              activeOpacity={0.85}
            >
              <Text
                style={
                  styles.bottomBtnTextSmall
                }
                numberOfLines={2}
              >
                {hasProjectVoiceover
                  ? "Retake voiceover"
                  : "Optional voiceover"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.bottomBtn,
                styles.bottomBtnHalf,
                {
                  backgroundColor:
                    "#7B4DFF",
                },
              ]}
              onPress={
                handleAddAllTextOverlays
              }
              activeOpacity={0.85}
            >
              <Text
                style={
                  styles.bottomBtnTextSmall
                }
                numberOfLines={2}
              >
                Add Subtitles
              </Text>
            </TouchableOpacity>
          </View>

          {/* Editor */}

          <TouchableOpacity
            style={
              styles.bottomBtn
            }
            onPress={
              handleOpenCuts
            }
          >
            <Text
              style={
                styles.cutsBtnText
              }
            >
              Go to editor - Cuts
            </Text>
          </TouchableOpacity>
        </View>

        {/* ======================================================
            Add-shot modal
           ====================================================== */}

        <ModalCard
          visible={
            addShotModalVisible
          }
          title="Add shot"
          subtitle="What do you want to film for this shot?"
        >
          <ModalTextInput
            value={newShotText}
            onChangeText={
              setNewShotText
            }
            placeholder="e.g. ~5s - Show the balcony and city view"
            multiline
            numberOfLines={4}
          />

          <View
            style={
              modalStyles.buttonRow
            }
          >
            <ModalButton
              title="Cancel"
              color="#555"
              onPress={() => {
                setAddShotModalVisible(
                  false
                );

                setNewShotText("");
              }}
            />

            <ModalButton
              title="Add shot"
              onPress={
                handleConfirmAddShot
              }
              disabled={
                !newShotText.trim()
              }
            />
          </View>
        </ModalCard>

        {/* ======================================================
            Full-screen video preview
           ====================================================== */}

        <Modal
          visible={!!previewUri}
          transparent
          animationType="fade"
          onRequestClose={() =>
            setPreviewUri(null)
          }
        >
          <View
            style={
              styles.previewOverlay
            }
          >
            {/* Tap outside to close */}

            <Pressable
              style={
                styles.previewCloseArea
              }
              onPress={() =>
                setPreviewUri(null)
              }
            />

            {previewUri && (
              <View
                style={
                  styles.previewVideoWrap
                }
              >
                <FullVideoPreview
                  uri={previewUri}
                />

                <TouchableOpacity
                  style={
                    styles.previewCloseBtn
                  }
                  onPress={() =>
                    setPreviewUri(null)
                  }
                  hitSlop={12}
                >
                  <Text
                    style={
                      styles.previewCloseText
                    }
                  >
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Modal>
      </View>
    </GestureHandlerRootView>
  );
}

/* ==============================================================
   Styles
   ============================================================== */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },

  centered: {
    justifyContent: "center",
    alignItems: "center",
  },

  /* ============================================================
     Header
     ============================================================ */

  header: {
    height: 52,
    paddingHorizontal: 16,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    borderBottomWidth:
      StyleSheet.hairlineWidth,

    borderBottomColor:
      "rgba(255,255,255,0.12)",
  },

  close: {
    color: "#fff",
    fontSize: 20,
    width: 28,
  },

  title: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },

  sectionTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
  },

  /* ============================================================
     Timeline item
     ============================================================ */

  timelineItem: {
    marginBottom: 12,
    padding: 12,

    borderRadius: 12,

    backgroundColor: "#242424",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.06)",
  },

  timelineItemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  timelineItemInfo: {
    flex: 1,
    minWidth: 0,
  },

  timelineNumber: {
    width: 38,
    height: 38,

    borderRadius: 20,

    backgroundColor: "#4DA3FF",

    justifyContent: "center",
    alignItems: "center",

    marginRight: 12,
  },

  timelineNumberText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "500",
  },

  timelineNumberDone: {
    backgroundColor: "#2E7D32",
  },

  timelineTime: {
    color: "#4DA3FF",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },

  timelineShot: {
    color: "#e0e0e0",
    fontSize: 14,
    lineHeight: 21,
  },

  completedLabel: {
    marginTop: 4,
    color: "#81C784",
    fontSize: 12,
    fontWeight: "600",
  },

  dragHandle: {
    color: "#666",
    fontSize: 18,
    paddingLeft: 8,
  },

  /* ============================================================
     actual video preview
     ============================================================ */

  shotPreviewWrapper: {
    alignItems: "center",
    marginTop: 12,
  },

  shotPreviewTouchable: {
    width: 160,
    height: 284,

    marginRight: 12,

    borderRadius: 10,

    overflow: "hidden",

    backgroundColor: "#111",
  },

  shotPreviewContainer: {
    width: "100%",
    height: "100%",

    backgroundColor: "#111",

    position: "relative",
  },

  shotPreviewVideo: {
    width: "100%",
    height: "100%",
  },

  shotPreviewPlayBadge: {
    position: "absolute",

    bottom: 5,
    right: 5,

    width: 24,
    height: 24,

    borderRadius: 12,

    backgroundColor:
      "rgba(0,0,0,0.7)",

    alignItems: "center",
    justifyContent: "center",
  },

  shotPreviewPlayText: {
    color: "#fff",
    fontSize: 10,
    marginLeft: 1,
  },

  /* ============================================================
     Record button
     ============================================================ */

  recordButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },

  recordButton: {
    flex: 1,

    height: 38,

    borderRadius: 9,

    alignItems: "center",
    justifyContent: "center",

    paddingHorizontal: 8,
  },

  videoButton: {
    backgroundColor: "#3B82F6",
  },

  completedVideoButton: {
    backgroundColor: "#24529c",
  },

  recordButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },

  /* ============================================================
     Script
     ============================================================ */

  scriptText: {
    color: "#eaeaea",
    fontSize: 14,
    lineHeight: 22,
  },

  /* ============================================================
     Bottom bar
     ============================================================ */

  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 14,

    borderTopWidth:
      StyleSheet.hairlineWidth,

    borderTopColor:
      "rgba(255,255,255,0.1)",

    backgroundColor: "#121212",

    gap: 10,
  },

  bottomRow: {
    flexDirection: "row",
    gap: 10,
  },

  bottomBtn: {
    height: 52,

    borderRadius: 14,

    backgroundColor: "#5c17cc",

    alignItems: "center",
    justifyContent: "center",
  },

  bottomBtnHalf: {
    flex: 1,
  },

  bottomBtnTextSmall: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    paddingHorizontal: 4,
  },

  voiceoverBtn: {
    backgroundColor: "#1DA518",
  },

  voiceoverBtnDone: {
    backgroundColor: "#11640f",
  },

  voiceoverHint: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    textAlign: "center",

    marginTop: -2,
    marginBottom: -2,

    paddingHorizontal: 8,
  },

  cutsBtnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  /* ============================================================
     Delete shot
     ============================================================ */

  deleteShotButton: {
    marginTop: 8,

    backgroundColor:
      "rgba(243, 28, 28, 0.83)",

    height: 36,

    borderRadius: 9,

    alignItems: "center",
    justifyContent: "center",

    borderWidth: 1,

    borderColor:
      "rgba(139, 0, 0, 0.72)",
  },

  deleteShotButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },

  /* ============================================================
     Add shot
     ============================================================ */

  addShotButton: {
    height: 46,

    borderRadius: 10,

    borderWidth: 3,

    backgroundColor:
      "#beb9b981",

    borderColor:
      "rgba(218, 216, 216, 0.7)",

    borderStyle: "dashed",

    alignItems: "center",
    justifyContent: "center",

    marginTop: 4,
    marginBottom: 12,
  },

  addShotButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },

  /* ============================================================
     Full-screen preview
     ============================================================ */

  previewOverlay: {
    flex: 1,

    backgroundColor:
      "rgba(0,0,0,0.92)",

    justifyContent: "center",
    alignItems: "center",
  },

  previewCloseArea: {
    ...StyleSheet.absoluteFillObject,
  },

  previewVideoWrap: {
    width:
      SCREEN_WIDTH - 32,

    aspectRatio: 9 / 16,

    maxHeight: "80%",

    borderRadius: 16,

    overflow: "hidden",

    backgroundColor: "#000",

    zIndex: 2,
    elevation: 2,
  },

  fullPreviewVideoContainer: {
    width: "100%",
    height: "100%",

    backgroundColor: "#000",
  },

  fullPreviewVideo: {
    width: "100%",
    height: "100%",
  },

  previewCloseBtn: {
    position: "absolute",

    top: 12,
    right: 12,

    width: 36,
    height: 36,

    borderRadius: 18,

    backgroundColor:
      "rgba(0,0,0,0.7)",

    alignItems: "center",
    justifyContent: "center",

    zIndex: 10,
    elevation: 10,
  },

  previewCloseText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
});