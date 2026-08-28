// CreateProjectScreen.tsx
// features/cuts/screens/CreateProjScreen.tsx

import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";

import { getNextUntitledProjectName } from "../storage/projectStorage";
import { setPendingProjectPlan } from "../ai/pendingProjectPlan";
import { RecordingTimelineItem } from "../ai/recordingContent";

type TemplateId =
  | "walkthrough"
  | "open_house"
  | "room_tour"
  | "neighborhood"
  | "others";

type LanguageId = "en" | "canto";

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

export default function CreateProjectScreen() {
  const insets = useSafeAreaInsets();

  const [language, setLanguage] =
    useState<LanguageId>("en");

  const [template, setTemplate] =
    useState<TemplateId>("walkthrough");

  const [propertyInfo, setPropertyInfo] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  /*
   * IMPORTANT:
   *
   * This is a synchronous request lock.
   *
   * React state alone is not ideal for preventing
   * duplicate async calls because setState is asynchronous.
   */
  const requestInFlightRef =
    useRef(false);

  /*
   * --------------------------------------------------
   * Skip → go straight to editor
   * --------------------------------------------------
   */

  const handleSkip = async () => {
    /*
     * Don't allow Skip while AI generation is running.
     */
    if (requestInFlightRef.current) {
      return;
    }

    try {
      const name =
        await getNextUntitledProjectName();

      router.replace({
        pathname: "/cuts/editor",
        params: {
          projectName: name,
        },
      });
    } catch (e) {
      console.error(
        "Failed to create empty project:",
        e
      );

      setError(
        "Failed to create project."
      );
    }
  };

  /*
   * --------------------------------------------------
   * Continue with AI
   * --------------------------------------------------
   */

  const handleContinue = async () => {
    /*
     * HARD DUPLICATE REQUEST PROTECTION
     *
     * If this function somehow gets called twice before
     * the first call finishes, the second call exits here.
     */
    if (requestInFlightRef.current) {
      console.log(
        "AI request already in progress - ignoring duplicate call"
      );

      return;
    }

    /*
     * Validate property information first.
     */

    const trimmedPropertyInfo =
      propertyInfo.trim();

    if (!trimmedPropertyInfo) {
      setError(
        "Please enter some property details first."
      );

      return;
    }

    /*
     * Lock immediately.
     *
     * Do this BEFORE fetch().
     */
    requestInFlightRef.current = true;

    setLoading(true);
    setError(null);

    /*
     * Give this request a unique ID.
     *
     * This makes duplicate requests very easy
     * to identify in Metro logs.
     */

    const requestId =
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;

    console.log(
      "===================================="
    );

    console.log(
      "CALLING AI PROXY",
      requestId
    );

    console.log(
      "Template:",
      template
    );

    console.log(
      "Language:",
      language
    );

    try {
      /*
       * IMPORTANT:
       *
       * Log BEFORE fetch().
       */

      console.log(
        "Sending POST /generate...",
        requestId
      );

      const res = await fetch(
        "https://cuts-ai-proxy.fchuicmk.workers.dev/generate",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            mode: "guided",
            template,
            language,
            propertyInfo: trimmedPropertyInfo,

            /*
             * Debug-only request ID.
             * Your Worker can log this too.
             */
            requestId,
          }),
        }
      );

      console.log(
        "Proxy response received:",
        {
          requestId,
          status: res.status,
          ok: res.ok,
        }
      );

      /*
       * ------------------------------------------------
       * Handle proxy error
       * ------------------------------------------------
       */

      if (!res.ok) {
        const errText =
          await res.text();

        console.error(
          "Proxy returned error:",
          {
            requestId,
            status: res.status,
            body: errText,
          }
        );

        throw new Error(
          `Proxy error ${res.status}: ${errText}`
        );
      }

      /*
       * ------------------------------------------------
       * Parse response
       * ------------------------------------------------
       */

      const data =
        await res.json();

      console.log(
        "AI result received:",
        {
          requestId,
          hasTimeline:
            Array.isArray(
              data?.timeline
            ),
          timelineLength:
            Array.isArray(
              data?.timeline
            )
              ? data.timeline.length
              : 0,
          hasScript:
            typeof data?.script ===
            "string",
        }
      );

      /*
       * ------------------------------------------------
       * Validate AI response
       * ------------------------------------------------
       */

      if (!data || typeof data !== "object") {
        throw new Error("AI returned an invalid response.");
      }

      if (!Array.isArray(data.timeline)) {
        throw new Error("AI returned an invalid timeline.");
      }

      if (typeof data.script !== "string") {
        throw new Error("AI returned an invalid script.");
      }

      /*
       * ------------------------------------------------
       * Convert timeline
       * ------------------------------------------------
       */

      const timeline: RecordingTimelineItem[] = data.timeline.map(
        (item: any, index: number) => {
          // Basic safety – the Worker already validates, but be defensive
          const shot = typeof item?.shot === "string" ? item.shot.trim() : "";
          const script = typeof item?.script === "string" ? item.script.trim() : "";
          const suggestedDurationSec = typeof item?.suggestedDurationSec === "number" &&
            Number.isFinite(item.suggestedDurationSec)
              ? item.suggestedDurationSec
              : 5; // sensible fallback

          if (!shot) {
            throw new Error(`AI timeline item ${index} is missing a shot description.`);
          }

          return {
            // id will be generated later in ProjectPlanScreen via ensureUniqueTimelineIds
            // (or generate here if you prefer)
            id: "", // temporary – ProjectPlanScreen will assign real ids
            shot,
            script: script || shot, // fallback to shot text if model omitted script
            suggestedDurationSec,
            shotNumber: index + 1,
            // deliberately omit old "time" field
          };
        }
      );

      const script: string = data.script.trim();

      /*
       * ------------------------------------------------
       * Store project plan
       * ------------------------------------------------
       */

      console.log("Saving pending AI project plan:", requestId);

      setPendingProjectPlan({
        timeline,
        script,
        language,
        template,
        propertyInfo: trimmedPropertyInfo,
      });

      /*
       * ------------------------------------------------
       * IMPORTANT NAVIGATION CHANGE
       * ------------------------------------------------
       *
       * Use replace(), NOT push().
       *
       * Before:
       *
       * Home
       *   ↓
       * Create
       *   ↓ push
       * Plan
       *
       * Back from Plan → Create
       *
       * Now:
       *
       * Home
       *   ↓
       * Create
       *   ↓ replace
       * Plan
       *
       * Back from Plan → Home
       */

      console.log(
        "AI generation successful. Opening Plan:",
        requestId
      );

      router.replace({
        pathname: "/cuts/plan",
        params: {
          mode: "guided",
        },
      });

      console.log(
        "===================================="
      );
    } catch (e: any) {
      /*
       * IMPORTANT:
       *
       * Only the request that actually failed
       * should reach here.
       */

      console.error(
        "AI generate failed:",
        {
          requestId,
          error:
            e?.message ?? e,
        }
      );

      setError(
        e?.message ||
          "Something went wrong"
      );
    } finally {
      /*
       * Unlock request.
       *
       * If navigation succeeded, this screen is
       * being replaced anyway.
       */

      requestInFlightRef.current =
        false;

      setLoading(false);

      console.log(
        "AI request finished:",
        requestId
      );
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop:
            insets.top,
        },
      ]}
    >
      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (
              requestInFlightRef.current
            ) {
              return;
            }

            router.back();
          }}
          hitSlop={12}
          disabled={loading}
        >
          <Text style={styles.close}>
            ✕
          </Text>
        </TouchableOpacity>

        <Text style={styles.title}>
          New Project
        </Text>

        <View
          style={{
            width: 28,
          }}
        />
      </View>

      <KeyboardAvoidingView
        style={{
          flex: 1,
        }}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <ScrollView
          contentContainerStyle={
            styles.content
          }
          keyboardShouldPersistTaps="handled"
        >
          {/* Language */}

          <Text
            style={
              styles.sectionLabel
            }
          >
            Language of script
          </Text>

          <View
            style={
              styles.templateRow
            }
          >
            {LANGUAGES.map((l) => {
              const active =
                language === l.id;

              return (
                <TouchableOpacity
                  key={l.id}
                  style={[
                    styles.templateChip,
                    active &&
                      styles.templateChipActive,
                  ]}
                  onPress={() =>
                    setLanguage(
                      l.id
                    )
                  }
                  disabled={loading}
                >
                  <Text
                    style={[
                      styles.templateText,
                      active &&
                        styles.templateTextActive,
                    ]}
                  >
                    {l.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Template */}

          <Text
            style={
              styles.sectionLabel
            }
          >
            Template
          </Text>

          <View
            style={
              styles.templateRow
            }
          >
            {TEMPLATES.map((t) => {
              const active =
                template === t.id;

              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.templateChip,
                    active &&
                      styles.templateChipActive,
                  ]}
                  onPress={() =>
                    setTemplate(
                      t.id
                    )
                  }
                  disabled={loading}
                >
                  <Text
                    style={
                      styles.templateEmoji
                    }
                  >
                    {t.emoji}
                  </Text>

                  <Text
                    style={[
                      styles.templateText,
                      active &&
                        styles.templateTextActive,
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Property details */}

          <Text
            style={
              styles.sectionLabel
            }
          >
            Property details
          </Text>

          <TextInput
            style={styles.input}
            multiline
            placeholder="e.g. 3-bed apartment, renovated kitchen, balcony, near metro…"
            placeholderTextColor="#777"
            value={propertyInfo}
            onChangeText={
              setPropertyInfo
            }
            textAlignVertical="top"
            editable={!loading}
          />

          {/* Error */}

          {error && (
            <Text
              style={
                styles.errorText
              }
            >
              {error}
            </Text>
          )}

          {/* Continue with AI */}

          <TouchableOpacity
            style={[
              styles.continueBtn,
              loading &&
                styles.btnDisabled,
            ]}
            onPress={
              handleContinue
            }
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator
                  color="#fff"
                />

                <Text
                  style={[
                    styles.continueBtnText,
                    {
                      marginLeft: 8,
                    },
                  ]}
                >
                  Generating...
                </Text>
              </>
            ) : (
              <Text
                style={
                  styles.continueBtnText
                }
              >
                Continue with AI (guided project)
              </Text>
            )}
          </TouchableOpacity>

          {/* Skip */}

          <TouchableOpacity
            style={styles.skipBtn}
            onPress={
              handleSkip
            }
            disabled={loading}
          >
            <Text
              style={
                styles.skipBtnText
              }
            >
              Skip (start an empty free project)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#121212",
    },

    header: {
      height: 52,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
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
      paddingBottom: 40,
    },

    sectionLabel: {
      color: "#aaa",
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 10,
      marginTop: 8,
    },

    templateRow: {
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
      backgroundColor:
        "#2a2a2a",
    },

    templateChipActive: {
      backgroundColor:
        "#4DA3FF",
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

    input: {
      minHeight: 110,
      borderRadius: 12,
      backgroundColor:
        "#1c1c1c",
      color: "#fff",
      padding: 12,
      fontSize: 15,
      lineHeight: 22,
      marginBottom: 16,
    },

    errorText: {
      color: "#ff6b6b",
      marginBottom: 12,
      textAlign: "center",
      fontSize: 14,
    },

    continueBtn: {
      height: 50,
      borderRadius: 12,
      backgroundColor:
        "#7B4DFF",
      alignItems: "center",
      justifyContent:
        "center",
      flexDirection: "row",
      marginBottom: 12,
    },

    btnDisabled: {
      opacity: 0.7,
    },

    continueBtnText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "700",
    },

    skipBtn: {
      height: 46,
      borderRadius: 12,
      backgroundColor:
        "transparent",
      borderWidth: 1,
      borderColor:
        "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent:
        "center",
    },

    skipBtnText: {
      color: "#aaa",
      fontSize: 15,
      fontWeight: "600",
    },
  });