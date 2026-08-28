// AIScreen.tsx
import React, { useState } from "react";
import { router } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
  Pressable,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { setPendingRecordScript } from "../ai/recordScript";
import { setPendingTeleprompterScript } from "../ai/pendingScript";
import {
  setRecordingContent,
  RecordingTimelineItem,
  getRecordingContent,
} from "../ai/recordingContent";

type TemplateId =
  | "walkthrough"
  | "open_house"
  | "room_tour"
  | "neighborhood"
  | "others";

type LanguageId = "en" | "canto";

type AITask =
  | "suggest_shots"
  | "write_script"
  | "improve_script";

type Props = {
  projectId: string;
  onClose: () => void;
  onUseScript?: (script: string) => void;
};

const TEMPLATES: {
  id: TemplateId;
  label: string;
  emoji: string;
}[] = [
  {
    id: "walkthrough",
    label: "Listing walkthrough",
    emoji: "🏠",
  },
  {
    id: "open_house",
    label: "Open house",
    emoji: "🚪",
  },
  {
    id: "room_tour",
    label: "Single room",
    emoji: "🛋️",
  },
  {
    id: "neighborhood",
    label: "Neighborhood",
    emoji: "🌳",
  },
  {
    id: "others",
    label: "Others",
    emoji: "💬",
  },
];

const LANGUAGES: {
  id: LanguageId;
  label: string;
}[] = [
  {
    id: "en",
    label: "English",
  },
  {
    id: "canto",
    label: "繁體中文(香港)",
  },
];

const TASKS: {
  id: AITask;
  title: string;
  description: string;
}[] = [
  {
    id: "suggest_shots",
    title: "Suggest shots",
    description: "Get ideas for what else you could film.",
  },
  {
    id: "write_script",
    title: "Write a script",
    description: "Create a teleprompter script for your video.",
  },
  {
    id: "improve_script",
    title: "Improve my script",
    description: "Make an existing script clearer and more natural.",
  },
];

export default function AIAssistScreen({
  projectId,
  onClose,
  onUseScript,
}: Props) {
  const insets = useSafeAreaInsets();

  const [task, setTask] = useState<AITask>("suggest_shots");

  const [language, setLanguage] = useState<LanguageId>("en");

  const [template, setTemplate] = useState<TemplateId>("walkthrough");

  const [propertyInfo, setPropertyInfo] = useState("");

  const [existingScript, setExistingScript] = useState("");

  const [propertyModalVisible, setPropertyModalVisible] = useState(false);

  const [scriptModalVisible, setScriptModalVisible] = useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<{
    timeline: RecordingTimelineItem[];
    tips: string[];
    script: string;
  } | null>(null);

  const [selectedShotIds, setSelectedShotIds] = useState<Set<string>>(new Set());
  const [showResultHint, setShowResultHint] = useState(false);

  const handleTaskChange = (nextTask: AITask) => {
    setTask(nextTask);
    setResult(null);
    setError(null);
    setSelectedShotIds(new Set());
  };

  const handleGenerate = async () => {
    if (!propertyInfo.trim()) {
      setError(
        "Please enter some property details first."
      );
      return;
    }

    if (
      task === "improve_script" &&
      !existingScript.trim()
    ) {
      setError(
        "Please enter your existing script first."
      );
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);
    setSelectedShotIds(new Set());

    try {
      console.log("Calling AI proxy...", {
        task,
        template,
        language,
      });

      const res = await fetch(
        "https://cuts-ai-proxy.fchuicmk.workers.dev/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mode: "free",
            task,
            template,
            language,
            propertyInfo: propertyInfo.trim(),
            existingScript:
              task === "improve_script"
                ? existingScript.trim()
                : undefined,
          }),
        }
      );

      console.log(
        "AI proxy status:",
        res.status
      );

      if (!res.ok) {
        const errText = await res.text();

        throw new Error(
          `Proxy error ${res.status}: ${errText}`
        );
      }

      const data = await res.json();

      console.log("AI result:", data);

      const timeline: RecordingTimelineItem[] =
        Array.isArray(data.timeline)
          ? data.timeline.map(
              (item: any, index: number) => ({
                id: `free_ai_shot_${Date.now()}_${index}_${Math.random()
                  .toString(36)
                  .slice(2, 8)}`,

                time: item.time ?? "",

                shot: item.shot ?? "",

                line: item.line,

                script: item.script,

                suggestedDurationSec:
                  item.suggestedDurationSec,
              })
            )
          : [];

      const tips: string[] =
        Array.isArray(data.tips)
          ? data.tips
          : [];

      const script =
        typeof data.script === "string"
          ? data.script
          : "";

      setResult({
        timeline,
        tips,
        script,
      });
      setShowResultHint(true);

      // For "Suggest Shots", automatically
      // select all suggestions initially.
      if (task === "suggest_shots") {
        setSelectedShotIds(
          new Set(
            timeline.map((item) => item.id)
          )
        );
      }
    } catch (e: any) {
      console.error(
        "AI generate failed:",
        e
      );

      setError(
        e?.message ||
          "Something went wrong while generating AI content."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleShot = (shotId: string) => {
    setSelectedShotIds((previous) => {
      const next = new Set(previous);

      if (next.has(shotId)) {
        next.delete(shotId);
      } else {
        next.add(shotId);
      }

      return next;
    });
  };

  const getSelectedTimeline =
    (): RecordingTimelineItem[] => {
      if (!result) return [];

      return result.timeline.filter((item) =>
        selectedShotIds.has(item.id)
      );
    };

  /**
   * Build recording instructions for
   * "Suggest Shots".
   *
   * This includes:
   *   - selected shot descriptions
   *   - recording tips
   *
   * This is intentionally NOT used by
   * "Write Script" or "Improve Script".
   */
  const buildShotRecordScript = (
    timeline: RecordingTimelineItem[],
    tips: string[]
  ) => {
    const timelineText = timeline
      .map(
        (item) =>
          `${
            item.time
              ? `${item.time}: `
              : ""
          }${item.shot}`
      )
      .join("\n\n");

    const tipsText = tips
      .map((tip) => `- ${tip}`)
      .join("\n\n");

    return [
      timelineText,
      tipsText ? "Recording Tips" : "",
      tipsText,
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  /**
   * Build ONLY recording tips.
   *
   * Used by:
   *   - Write Script
   *   - Improve Script
   *
   * These tasks should NOT pass the AI timeline
   * into the recording screen.
   */
  const buildTipsOnly = (
    tips: string[]
  ) => {
    return tips
      .map((tip) => `- ${tip}`)
      .join("\n\n");
  };

  /**
   * Use the generated AI content.
   *
   * Data model:
   *
   * Suggest Shots:
   *   teleprompter = existing teleprompter
   *   recordScript = selected shots + tips
   *   timeline = selected shots
   *
   * Write Script / Improve Script:
   *   teleprompter = generated/improved script
   *   recordScript = recording tips ONLY
   *   timeline = []
   */
  const handleUseScript = () => {
  if (!result) return;

  const teleprompter = result.script.trim();

  if (!teleprompter) {
    setError("No teleprompter script was generated.");
    return;
  }

  // Read the current recording content so that
  // recordScript + timeline remain untouched.
  const currentContent = getRecordingContent(projectId);

  // Only update the teleprompter.
  setPendingTeleprompterScript(
    projectId,
    teleprompter
  );

  setRecordingContent(
    projectId,
    teleprompter,
    currentContent.recordScript ?? "",
    currentContent.timeline ?? []
  );

  console.log(
    "📝 AI teleprompter script applied:",
    {
      projectId,
      task,
      teleprompter,
      preservedRecordScript:
        currentContent.recordScript ?? "",
      preservedTimeline:
        currentContent.timeline ?? [],
    }
  );

  onUseScript?.(teleprompter);
  onClose();
};

  /**
   * Apply only selected AI shot suggestions.
   *
   * This preserves the user's existing
   * teleprompter script.
   */
  const handleUseSelectedShots = () => {
    if (!result) return;

    const selectedTimeline =
      getSelectedTimeline();

    if (selectedTimeline.length === 0) {
      setError(
        "Select at least one suggested shot."
      );
      return;
    }

    const recordScript =
      buildShotRecordScript(
        selectedTimeline,
        result.tips
      );

    const currentContent =
      getRecordingContent(projectId);

    const teleprompter =
      currentContent.teleprompterScript ?? "";

    setPendingTeleprompterScript(
      projectId,
      teleprompter
    );

    setPendingRecordScript(
      projectId,
      recordScript
    );

    setRecordingContent(
      projectId,
      teleprompter,
      recordScript,
      selectedTimeline
    );

    console.log(
      "🎬 AI shots script applied in free project:",
      {
        projectId,
        selectedTimeline,
        teleprompter,
        recordScript,
      }
    );

    router.push({
      pathname: "/cuts/record",
      params: {
        projectId,
        source: "ai_suggest_shots",
      },
    });
  };

  const getGenerateButtonText = () => {
    switch (task) {
      case "suggest_shots":
        return "Suggest shots";

      case "write_script":
        return "Write script";

      case "improve_script":
        return "Improve script";
    }
  };

  const getResultTitle = () => {
    switch (task) {
      case "suggest_shots":
        return "Suggested shots";

      case "write_script":
        return "Generated script";

      case "improve_script":
        return "Improved script";
    }
  };

  /**
   * Close property modal cleanly.
   */
  const closePropertyModal = () => {
    Keyboard.dismiss();
    setPropertyModalVisible(false);
  };

  /**
   * Close existing-script modal cleanly.
   */
  const closeScriptModal = () => {
    Keyboard.dismiss();
    setScriptModalVisible(false);
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
        },
      ]}
    >
      {/* ===================================================== */}
      {/* HEADER */}
      {/* ===================================================== */}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={onClose}
          hitSlop={12}
        >
          <Text style={styles.close}>
            ✕
          </Text>
        </TouchableOpacity>

        <Text style={styles.title}>
          AI Assist
        </Text>

        <View style={{ width: 28 }} />
      </View>

      {/* ===================================================== */}
      {/* MAIN CONTENT */}
      {/* ===================================================== */}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              insets.bottom + 40,
          },
        ]}
        onScroll={() => {
          if(showResultHint) setShowResultHint(false);
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={
          Platform.OS === "ios"
            ? "interactive"
            : "on-drag"
        }
      >
        {/* ================================================= */}
        {/* WHAT CAN AI HELP WITH? */}
        {/* ================================================= */}

        <Text style={styles.sectionLabel}>
          What can AI help with?
        </Text>

        <View style={styles.taskList}>
          {TASKS.map((item) => {
            const active =
              task === item.id;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.taskCard,
                  active &&
                    styles.taskCardActive,
                ]}
                activeOpacity={0.8}
                onPress={() =>
                  handleTaskChange(
                    item.id
                  )
                }
              >
                <View style={styles.taskRadio}>
                  {active && (
                    <View
                      style={
                        styles.taskRadioInner
                      }
                    />
                  )}
                </View>

                <View
                  style={styles.taskInfo}
                >
                  <Text
                    style={[
                      styles.taskTitle,
                      active &&
                        styles.taskTitleActive,
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Text
                    style={
                      styles.taskDescription
                    }
                  >
                    {item.description}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ================================================= */}
        {/* LANGUAGE */}
        {/* ================================================= */}

        <Text style={styles.sectionLabel}>
          Language
        </Text>

        <View style={styles.chipRow}>
          {LANGUAGES.map((item) => {
            const active =
              language === item.id;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.templateChip,
                  active &&
                    styles.templateChipActive,
                ]}
                onPress={() =>
                  setLanguage(item.id)
                }
              >
                <Text
                  style={[
                    styles.templateText,
                    active &&
                      styles.templateTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ================================================= */}
        {/* TEMPLATE */}
        {/* ================================================= */}

        <Text style={styles.sectionLabel}>
          Video type
        </Text>

        <View style={styles.chipRow}>
          {TEMPLATES.map((item) => {
            const active =
              template === item.id;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.templateChip,
                  active &&
                    styles.templateChipActive,
                ]}
                onPress={() =>
                  setTemplate(item.id)
                }
              >
                <Text
                  style={
                    styles.templateEmoji
                  }
                >
                  {item.emoji}
                </Text>

                <Text
                  style={[
                    styles.templateText,
                    active &&
                      styles.templateTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ================================================= */}
        {/* EXISTING SCRIPT */}
        {/* ================================================= */}

        {task === "improve_script" && (
          <>
            <Text style={styles.sectionLabel}>
              Your current script
            </Text>

            <TouchableOpacity
              style={
                styles.textInputCard
              }
              activeOpacity={0.8}
              onPress={() =>
                setScriptModalVisible(
                  true
                )
              }
            >
              <Text
                style={[
                  styles.textInputCardText,
                  !existingScript.trim() &&
                    styles.textInputCardPlaceholder,
                ]}
                numberOfLines={4}
              >
                {existingScript.trim()
                  ? existingScript
                  : "Tap to enter or paste the script you want AI to improve..."}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* ================================================= */}
        {/* PROPERTY DETAILS */}
        {/* ================================================= */}

        <Text style={styles.sectionLabel}>
          Property details
        </Text>

        <TouchableOpacity
          style={styles.textInputCard}
          activeOpacity={0.8}
          onPress={() =>
            setPropertyModalVisible(
              true
            )
          }
        >
          <Text
            style={[
              styles.textInputCardText,
              !propertyInfo.trim() &&
                styles.textInputCardPlaceholder,
            ]}
            numberOfLines={4}
          >
            {propertyInfo.trim()
              ? propertyInfo
              : "Tap to enter property details..."}
          </Text>
        </TouchableOpacity>

        {/* ================================================= */}
        {/* GENERATE */}
        {/* ================================================= */}

        <TouchableOpacity
          style={[
            styles.generateBtn,
            loading &&
              styles.generateBtnDisabled,
          ]}
          onPress={handleGenerate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text
              style={
                styles.generateBtnText
              }
            >
              {getGenerateButtonText()}
            </Text>
          )}
        </TouchableOpacity>

        {/* ================================================= */}
        {/* ERROR */}
        {/* ================================================= */}

        {error && (
          <Text
            style={styles.errorText}
          >
            {error}
          </Text>
        )}

        {/* ================================================= */}
        {/* RESULT */}
        {/* ================================================= */}
        {result && showResultHint && (
          <View style={styles.resultHint}>
            <Text style={styles.resultHintText}>
              AI result ready ↓
            </Text>
          </View>
        )}

        {result && (
          <View style={styles.resultBox}>
            <Text
              style={styles.resultTitle}
            >
              {getResultTitle()}
            </Text>

            {/* ============================================= */}
            {/* SUGGESTED SHOTS */}
            {/* ============================================= */}

            {task === "suggest_shots" &&
              result.timeline.length >
                0 && (
                <>
                  <Text
                    style={
                      styles.resultDescription
                    }
                  >
                    These are optional ideas.
                    Select the shots you want
                    to use and the recording
                    instructions will be passed
                    to the recording screen.
                  </Text>

                  {result.timeline.map(
                    (
                      item,
                      index
                    ) => {
                      const selected =
                        selectedShotIds.has(
                          item.id
                        );

                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[
                            styles.timelineItem,
                            selected &&
                              styles.timelineItemSelected,
                          ]}
                          activeOpacity={0.8}
                          onPress={() =>
                            toggleShot(
                              item.id
                            )
                          }
                        >
                          <View
                            style={
                              styles.timelineItemHeader
                            }
                          >
                            <View
                              style={[
                                styles.timelineNumber,
                                selected &&
                                  styles.timelineNumberSelected,
                              ]}
                            >
                              <Text
                                style={
                                  styles.timelineNumberText
                                }
                              >
                                {index + 1}
                              </Text>
                            </View>

                            <View
                              style={
                                styles.timelineItemInfo
                              }
                            >
                              {item.time ? (
                                <Text
                                  style={
                                    styles.timelineTime
                                  }
                                >
                                  {item.time}
                                </Text>
                              ) : null}

                              <Text
                                style={
                                  styles.timelineShot
                                }
                              >
                                {item.shot}
                              </Text>

                              {item.line ? (
                                <Text
                                  style={
                                    styles.timelineLine
                                  }
                                >
                                  {item.line}
                                </Text>
                              ) : null}
                            </View>

                            <View
                              style={[
                                styles.checkCircle,
                                selected &&
                                  styles.checkCircleSelected,
                              ]}
                            >
                              {selected && (
                                <Text
                                  style={
                                    styles.checkText
                                  }
                                >
                                  ✓
                                </Text>
                              )}
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    }
                  )}

                  <TouchableOpacity
                    style={
                      styles.secondaryActionBtn
                    }
                    onPress={
                      handleUseSelectedShots
                    }
                  >
                    <Text
                      style={
                        styles.secondaryActionText
                      }
                    >
                      Use selected shots
                    </Text>
                  </TouchableOpacity>
                </>
              )}

            {/* ============================================= */}
            {/* TIPS */}
            {/* ============================================= */}

            {result.tips.length >
              0 && (
              <>
                <Text
                  style={[
                    styles.resultTitle,
                    {
                      marginTop: 20,
                    },
                  ]}
                >
                  Tips
                </Text>

                {result.tips.map(
                  (tip, index) => (
                    <Text
                      key={index}
                      style={
                        styles.tipLine
                      }
                    >
                      • {tip}
                    </Text>
                  )
                )}
              </>
            )}

            {/* ============================================= */}
            {/* TELEPROMPTER SCRIPT */}
            {/* ============================================= */}

            {result.script ? (
              <>
                <Text
                  style={[
                    styles.resultTitle,
                    {
                      marginTop: 20,
                    },
                  ]}
                >
                  Teleprompter script
                </Text>

                <View
                  style={
                    styles.scriptBox
                  }
                >
                  <Text
                    style={
                      styles.scriptText
                    }
                  >
                    {result.script}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.useScriptBtn}
                  onPress={handleUseScript}
                >
                  <Text
                    style={
                      styles.useScriptBtnText
                    }
                  >
                    Use this script
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* ===================================================== */}
      {/* PROPERTY DETAILS MODAL */}
      {/* ===================================================== */}

      <Modal
        visible={
          propertyModalVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          closePropertyModal
        }
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
          keyboardVerticalOffset={
            Platform.OS === "ios"
              ? insets.top
              : 0
          }
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={
              closePropertyModal
            }
          />

          <View
            style={styles.modalCard}
          >
            <View
              style={styles.modalHeader}
            >
              <Text
                style={
                  styles.modalTitle
                }
              >
                Property details
              </Text>

              <TouchableOpacity
                onPress={
                  closePropertyModal
                }
                hitSlop={10}
              >
                <Text
                  style={
                    styles.modalClose
                  }
                >
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={
                styles.modalDescription
              }
            >
              Add details about the
              property so the AI can
              generate more relevant
              suggestions.
            </Text>

            <ScrollView
              style={
                styles.modalInputScroll
              }
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={
                false
              }
            >
              <TextInput
                style={
                  styles.modalTextInput
                }
                multiline
                scrollEnabled
                autoFocus
                placeholder="e.g. 3-bed apartment, renovated kitchen, balcony, near metro..."
                placeholderTextColor="#777"
                value={propertyInfo}
                onChangeText={
                  setPropertyInfo
                }
                textAlignVertical="top"
              />
            </ScrollView>

            <TouchableOpacity
              style={
                styles.modalDoneButton
              }
              onPress={
                closePropertyModal
              }
            >
              <Text
                style={
                  styles.modalDoneText
                }
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ===================================================== */}
      {/* EXISTING SCRIPT MODAL */}
      {/* ===================================================== */}

      <Modal
        visible={
          scriptModalVisible
        }
        transparent
        animationType="fade"
        onRequestClose={
          closeScriptModal
        }
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : "height"
          }
          keyboardVerticalOffset={
            Platform.OS === "ios"
              ? insets.top
              : 0
          }
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={
              closeScriptModal
            }
          />

          <View
            style={styles.modalCard}
          >
            <View
              style={styles.modalHeader}
            >
              <Text
                style={
                  styles.modalTitle
                }
              >
                Your current script
              </Text>

              <TouchableOpacity
                onPress={
                  closeScriptModal
                }
                hitSlop={10}
              >
                <Text
                  style={
                    styles.modalClose
                  }
                >
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={
                styles.modalDescription
              }
            >
              Paste or enter the script
              you want the AI to improve.
            </Text>

            <ScrollView
              style={
                styles.modalInputScroll
              }
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={
                false
              }
            >
              <TextInput
                style={[
                  styles.modalTextInput,
                  styles.modalScriptInput,
                ]}
                multiline
                scrollEnabled
                autoFocus
                placeholder="Paste or enter your existing script..."
                placeholderTextColor="#777"
                value={existingScript}
                onChangeText={
                  setExistingScript
                }
                textAlignVertical="top"
              />
            </ScrollView>

            <TouchableOpacity
              style={
                styles.modalDoneButton
              }
              onPress={
                closeScriptModal
              }
            >
              <Text
                style={
                  styles.modalDoneText
                }
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },

  scrollView: {
    flex: 1,
  },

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

  content: {
    padding: 16,
    paddingTop: 16,
  },

  sectionLabel: {
    color: "#aaa",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 8,
  },

  taskList: {
    gap: 8,
    marginBottom: 8,
  },

  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#1c1c1c",
    borderWidth: 1,
    borderColor:
      "rgba(255,255,255,0.08)",
  },

  taskCardActive: {
    backgroundColor: "#241b3d",
    borderColor: "#7B4DFF",
  },

  taskRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#666",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  taskRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#7B4DFF",
  },

  taskInfo: {
    flex: 1,
  },

  taskTitle: {
    color: "#ddd",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 3,
  },

  taskTitleActive: {
    color: "#fff",
  },

  taskDescription: {
    color: "#888",
    fontSize: 13,
    lineHeight: 18,
  },

  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },

  templateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#2a2a2a",
  },

  templateChipActive: {
    backgroundColor: "#4DA3FF",
  },

  templateEmoji: {
    fontSize: 14,
  },

  templateText: {
    color: "#ccc",
    fontSize: 13,
    fontWeight: "600",
  },

  templateTextActive: {
    color: "#fff",
  },

  /* ======================================================= */
  /* INPUT CARDS */
  /* ======================================================= */

  textInputCard: {
    minHeight: 100,
    maxHeight: 140,
    borderRadius: 12,
    backgroundColor: "#1c1c1c",
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor:
      "rgba(255,255,255,0.08)",
  },

  textInputCardText: {
    color: "#fff",
    fontSize: 15,
    lineHeight: 22,
  },

  textInputCardPlaceholder: {
    color: "#777",
  },

  /* ======================================================= */
  /* GENERATE */
  /* ======================================================= */

  generateBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#7B4DFF",
    alignItems: "center",
    justifyContent: "center",
  },

  generateBtnDisabled: {
    opacity: 0.7,
  },

  generateBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  errorText: {
    color: "#ff6b6b",
    marginTop: 12,
    textAlign: "center",
    fontSize: 14,
  },

  /* ======================================================= */
  /* RESULT */
  /* ======================================================= */

  resultHint: {
  alignItems: "center",
  justifyContent: "center",
  paddingVertical: 10,
  marginTop: 8,
  marginBottom: 2,
},

resultHintText: {
  color: "#999",
  fontSize: 13,
  fontWeight: "600",
},

  resultBox: {
    marginTop: 20,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
  },

  resultTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },

  resultDescription: {
    color: "#999",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },

  /* ======================================================= */
  /* TIMELINE */
  /* ======================================================= */

  timelineItem: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#242424",
    borderWidth: 1,
    borderColor:
      "rgba(255,255,255,0.06)",
  },

  timelineItemSelected: {
    borderColor: "#4DA3FF",
    backgroundColor: "#202c3a",
  },

  timelineItemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  timelineNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#4DA3FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  timelineNumberSelected: {
    backgroundColor: "#7B4DFF",
  },

  timelineNumberText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
  },

  timelineItemInfo: {
    flex: 1,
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

  timelineLine: {
    color: "#888",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },

  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#555",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  checkCircleSelected: {
    backgroundColor: "#4DA3FF",
    borderColor: "#4DA3FF",
  },

  checkText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },

  secondaryActionBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: "#4DA3FF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },

  secondaryActionText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },

  /* ======================================================= */
  /* TIPS */
  /* ======================================================= */

  tipLine: {
    color: "#ccc",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 4,
  },

  /* ======================================================= */
  /* TELEPROMPTER */
  /* ======================================================= */

  scriptBox: {
    backgroundColor: "#222",
    borderRadius: 10,
    padding: 12,
  },

  scriptText: {
    color: "#eaeaea",
    fontSize: 14,
    lineHeight: 22,
  },

  useScriptBtn: {
    marginTop: 16,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#4DA3FF",
    alignItems: "center",
    justifyContent: "center",
  },

  useScriptBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },

  /* ======================================================= */
  /* MODAL */
  /* ======================================================= */

  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor:
      "rgba(0,0,0,0.65)",
  },

  modalCard: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "80%",
    backgroundColor: "#1c1c1c",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor:
      "rgba(255,255,255,0.1)",
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  modalTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  modalClose: {
    color: "#aaa",
    fontSize: 20,
    width: 28,
    textAlign: "right",
  },

  modalDescription: {
    color: "#888",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },

  modalInputScroll: {
    maxHeight: 420,
  },

  modalTextInput: {
    minHeight: 220,
    borderRadius: 12,
    backgroundColor: "#121212",
    color: "#fff",
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: "top",
  },

  modalScriptInput: {
    minHeight: 260,
  },

  modalDoneButton: {
    height: 46,
    borderRadius: 11,
    backgroundColor: "#7B4DFF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },

  modalDoneText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});