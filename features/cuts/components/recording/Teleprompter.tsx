import React, { useEffect, useRef, useState, } from "react";

import { View, Text, StyleSheet, ScrollView, TouchableOpacity, } from "react-native";

import ModalCard from "../ui/ModalCard";
import ModalButton from "../ui/ModalButton";
import ModalTextInput from "../ui/ModalTextInput";
import { modalStyles } from "../ui/modalStyles";

type TeleprompterView =
  | "teleprompter"
  | "recordScript";

type Props = {
  isRecording: boolean;

  // Teleprompter
  initialScript?: string;
  onScriptChange?: (script: string) => void;

  // Record Script
  recordScript?: string | null;
  onRecordScriptChange?: (script: string) => void;

  // open record script directly for AI assist in free project
  initialView?: TeleprompterView;
};

const DEFAULT_TELEPROMPTER =
  "Type or paste your script here.\n\nIt will scroll automatically while you record.";

const DEFAULT_RECORD_SCRIPT =
  "Your recording script will appear here.";

export default function Teleprompter({
  isRecording,
  initialScript = DEFAULT_TELEPROMPTER,
  onScriptChange,
  recordScript,
  onRecordScriptChange,
  initialView = "teleprompter",
}: Props) {
  const scrollRef = useRef<ScrollView>(null);

  // --------------------------------------------------
  // Editor
  // --------------------------------------------------

  const [editVisible, setEditVisible] = useState(false);

  const [draft, setDraft] = useState("");

  // --------------------------------------------------
  // Current view
  // --------------------------------------------------

  const [view, setView] = useState<TeleprompterView>(initialView);

  // --------------------------------------------------
  // Teleprompter controls
  // --------------------------------------------------

  const SPEED_PRESETS = [
    0.5,
    1,
    1.5,
    2,
  ];

  const [speed, setSpeed] = useState(1);

  const [fontSize, setFontSize] =
    useState(22);

  const offsetRef = useRef(0);

  const rafRef =
    useRef<number | null>(null);

  // --------------------------------------------------
  // Current content
  // --------------------------------------------------

  const currentScript =
    view === "teleprompter"
      ? initialScript
      : recordScript || "";

  // --------------------------------------------------
  // Auto-scroll teleprompter
  // --------------------------------------------------

  useEffect(() => {
    if (
      !isRecording ||
      view !== "teleprompter" ||
      editVisible
    ) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(
          rafRef.current
        );

        rafRef.current = null;
      }

      return;
    }

    const pixelsPerSecond =
      5 * speed;

    let lastTimestamp = 0;

    const tick = (
      timestamp: number
    ) => {
      if (!lastTimestamp) {
        lastTimestamp =
          timestamp;
      }

      const delta =
        (timestamp -
          lastTimestamp) /
        1000;

      lastTimestamp =
        timestamp;

      offsetRef.current +=
        pixelsPerSecond *
        delta;

      scrollRef.current?.scrollTo({
        y: offsetRef.current,
        animated: false,
      });

      rafRef.current =
        requestAnimationFrame(
          tick
        );
    };

    rafRef.current =
      requestAnimationFrame(tick);

    return () => {
      if (
        rafRef.current !== null
      ) {
        cancelAnimationFrame(
          rafRef.current
        );

        rafRef.current = null;
      }
    };
  }, [
    isRecording,
    view,
    editVisible,
    speed,
  ]);

  // --------------------------------------------------
  // Reset teleprompter position
  // --------------------------------------------------

  useEffect(() => {
    if (
      isRecording &&
      view === "teleprompter"
    ) {
      offsetRef.current = 0;

      scrollRef.current?.scrollTo({
        y: 0,
        animated: false,
      });
    }
  }, [
    isRecording,
    view,
  ]);

  // --------------------------------------------------
  // Open editor
  // --------------------------------------------------

  const openEditor = () => {
    setDraft(currentScript);
    setEditVisible(true);
  };

  // --------------------------------------------------
  // Save editor
  // --------------------------------------------------

  const saveScript = () => {
    const trimmed =
      draft.trim();

    /*
     * Do not replace the user's text
     * with the default if they intentionally
     * leave it empty.
     */
    const next =
      trimmed.length > 0
        ? draft
        : "";

    if (
      view === "teleprompter"
    ) {
      onScriptChange?.(next);
    } else {
      onRecordScriptChange?.(
        next
      );
    }

    setEditVisible(false);
  };

  // --------------------------------------------------
  // Switch to teleprompter
  // --------------------------------------------------

  const switchToTeleprompter =
    () => {
      if (
        rafRef.current !== null
      ) {
        cancelAnimationFrame(
          rafRef.current
        );

        rafRef.current = null;
      }

      offsetRef.current = 0;

      setView(
        "teleprompter"
      );

      requestAnimationFrame(
        () => {
          scrollRef.current?.scrollTo(
            {
              y: 0,
              animated: false,
            }
          );
        }
      );
    };

  // --------------------------------------------------
  // Switch to record script
  // --------------------------------------------------

  const switchToRecordScript =
    () => {
      if (
        rafRef.current !== null
      ) {
        cancelAnimationFrame(
          rafRef.current
        );

        rafRef.current = null;
      }

      setView(
        "recordScript"
      );
    };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <View style={styles.container}>
      {/* ================================================= */}
      {/* View switcher */}
      {/* ================================================= */}

      <View
        style={styles.viewSwitcher}
      >
        <TouchableOpacity
          style={[
            styles.viewButton,
            view ===
              "teleprompter" &&
              styles.viewButtonActive,
          ]}
          onPress={
            switchToTeleprompter
          }
        >
          <Text
            style={[
              styles.viewButtonText,
              view ===
                "teleprompter" &&
                styles.viewButtonTextActive,
            ]}
          >
            Teleprompter
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.viewButton,
            view ===
              "recordScript" &&
              styles.viewButtonActive,
          ]}
          onPress={
            switchToRecordScript
          }
        >
          <Text
            style={[
              styles.viewButtonText,
              view ===
                "recordScript" &&
                styles.viewButtonTextActive,
            ]}
          >
            Record Script
          </Text>
        </TouchableOpacity>
      </View>

      {/* ================================================= */}
      {/* Teleprompter controls */}
      {/* ================================================= */}

      {view ===
        "teleprompter" && (
        <View
          style={styles.controls}
        >
          {/* Speed */}

          <View
            style={styles.controlGroup}
          >
            {SPEED_PRESETS.map(
              (preset) => (
                <TouchableOpacity
                  key={preset}
                  style={[
                    styles.presetBtn,
                    speed ===
                      preset &&
                      styles.presetBtnActive,
                  ]}
                  onPress={() =>
                    setSpeed(
                      preset
                    )
                  }
                  disabled={
                    isRecording
                  }
                >
                  <Text
                    style={[
                      styles.presetText,
                      speed ===
                        preset &&
                        styles.presetTextActive,
                    ]}
                  >
                    {preset}x
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>

          {/* Font size */}

          <View
            style={styles.controlGroup}
          >
            <TouchableOpacity
              style={
                styles.controlBtn
              }
              onPress={() =>
                setFontSize(
                  (current) =>
                    Math.max(
                      16,
                      current - 2
                    )
                )
              }
              disabled={
                isRecording
              }
            >
              <Text
                style={
                  styles.controlText
                }
              >
                −
              </Text>
            </TouchableOpacity>

            <Text
              style={
                styles.fontLabel
              }
            >
              A
            </Text>

            <TouchableOpacity
              style={
                styles.controlBtn
              }
              onPress={() =>
                setFontSize(
                  (current) =>
                    Math.min(
                      40,
                      current + 2
                    )
                )
              }
              disabled={
                isRecording
              }
            >
              <Text
                style={
                  styles.controlText
                }
              >
                +
              </Text>
            </TouchableOpacity>
          </View>

          {/* Edit */}

          <TouchableOpacity
            style={[
              styles.controlBtn,
              styles.editBtn,
            ]}
            onPress={
              openEditor
            }
            disabled={
              isRecording
            }
          >
            <Text
              style={
                styles.controlText
              }
            >
              Edit
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ================================================= */}
      {/* Record Script controls */}
      {/* ================================================= */}

      {view ===
        "recordScript" && (
        <View
          style={
            styles.recordScriptToolbar
          }
        >
          <Text
            style={
              styles.recordScriptLabel
            }
          >
            Record Script - scroll for more
          </Text>

          <TouchableOpacity
            style={[
              styles.controlBtn,
              styles.editBtn,
            ]}
            onPress={
              openEditor
            }
            disabled={
              isRecording
            }
          >
            <Text
              style={
                styles.controlText
              }
            >
              Edit
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ================================================= */}
      {/* Main content */}
      {/* ================================================= */}

      {view ===
      "teleprompter" ? (
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={
            styles.scrollContent
          }
          showsVerticalScrollIndicator={
            false
          }
          scrollEnabled={
            !isRecording
          }
        >
          <Text
            style={[
              styles.scriptText,
              {
                fontSize,
                lineHeight:
                  fontSize * 1.6,
              },
            ]}
          >
            {initialScript}
          </Text>

          <View
            style={{
              height: 200,
            }}
          />
        </ScrollView>
      ) : (
        <ScrollView
          style={
            styles.recordScriptContainer
          }
          contentContainerStyle={
            styles.recordScriptContent
          }
          showsVerticalScrollIndicator={
            false
          }
        >
          {recordScript ? (
            <Text
              style={
                styles.recordScriptText
              }
            >
              {recordScript}
            </Text>
          ) : (
            <Text
              style={
                styles.recordScriptPlaceholder
              }
            >
              No record script yet.
            </Text>
          )}
        </ScrollView>
      )}

      {/* ================================================= */}
      {/* Edit modal */}
      {/* ================================================= */}

      <ModalCard
        visible={
          editVisible
        }
        title={
          view ===
          "teleprompter"
            ? "Edit teleprompter"
            : "Edit record script"
        }
        subtitle={
          view ===
          "teleprompter"
            ? "This text will scroll automatically while you record."
            : "Edit the script you will use as a recording guide."
        }
      >
        <ModalTextInput
          value={draft}
          onChangeText={
            setDraft
          }
          placeholder={
            view ===
            "teleprompter"
              ? DEFAULT_TELEPROMPTER
              : DEFAULT_RECORD_SCRIPT
          }
          multiline
          numberOfLines={12}
          style={{
            minHeight: 220,
          }}
        />

        <View
          style={
            modalStyles.row
          }
        >
          <ModalButton
            title="Cancel"
            color="#555"
            onPress={() =>
              setEditVisible(
                false
              )
            }
          />

          <ModalButton
            title="Save"
            onPress={
              saveScript
            }
          />
        </View>
      </ModalCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor:
      "#0d0d0d",
  },

  // ==================================================
  // View switcher
  // ==================================================

  viewSwitcher: {
    flexDirection:
      "row",
    alignItems:
      "center",
    justifyContent:
      "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor:
      "rgba(255,255,255,0.08)",
    backgroundColor:
      "rgba(0,0,0,0.25)",
  },

  viewButton: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems:
      "center",
    justifyContent:
      "center",
    backgroundColor:
      "rgba(255,255,255,0.08)",
  },

  viewButtonActive: {
    backgroundColor:
      "#4DA3FF",
  },

  viewButtonText: {
    color: "#aaa",
    fontSize: 13,
    fontWeight: "600",
  },

  viewButtonTextActive: {
    color: "#fff",
  },

  // ==================================================
  // Teleprompter controls
  // ==================================================

  controls: {
    flexDirection:
      "row",
    flexWrap:
      "wrap",
    alignItems:
      "center",
    justifyContent:
      "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor:
      "rgba(255,255,255,0.08)",
  },

  controlGroup: {
    flexDirection:
      "row",
    alignItems:
      "center",
    gap: 6,
    flexShrink: 1,
  },

  controlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor:
      "rgba(255,255,255,0.12)",
    justifyContent:
      "center",
    alignItems:
      "center",
  },

  presetBtn: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor:
      "rgba(255,255,255,0.10)",
  },

  presetBtnActive: {
    backgroundColor:
      "#4DA3FF",
  },

  presetText: {
    color: "#ccc",
    fontSize: 12,
    fontWeight: "600",
  },

  presetTextActive: {
    color: "#fff",
  },

  fontLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    minWidth: 18,
    textAlign:
      "center",
  },

  editBtn: {
    width: "auto",
    paddingHorizontal: 14,
  },

  controlText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  // ==================================================
  // Record Script toolbar
  // ==================================================

  recordScriptToolbar: {
    minHeight: 56,
    flexDirection:
      "row",
    alignItems:
      "center",
    justifyContent:
      "space-between",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor:
      "rgba(255,255,255,0.08)",
  },

  recordScriptLabel: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },

  // ==================================================
  // Teleprompter
  // ==================================================

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 260,
  },

  scriptText: {
    color: "#f0f0f0",
    fontWeight: "500",
  },

  // ==================================================
  // Record Script
  // ==================================================

  recordScriptContainer: {
    flex: 1,
  },

  recordScriptContent: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    paddingBottom: 80,
  },

  recordScriptText: {
    color: "#f0f0f0",
    fontSize: 18,
    lineHeight: 28,
    fontWeight: "500",
  },

  recordScriptPlaceholder: {
    color: "#666",
    fontSize: 16,
    lineHeight: 24,
    fontStyle: "italic",
  },
});