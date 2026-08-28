import { Stack, useLocalSearchParams, router } from "expo-router";
import RecordScreen from "../../features/cuts/screens/RecordScreen";
import { setPendingSnackbar } from "@/features/cuts/storage/useRecordingMsg";

export default function CutsRecord() {
  const { projectId, mode } = useLocalSearchParams<{
    projectId: string;
    mode?: "video" | "audio";
  }>();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <RecordScreen
        projectId={projectId}
        initialMode={mode ?? "video"}          // ← default to video
        onRecordingFinished={() => {
          setPendingSnackbar("Recording added to project");
          router.back();
        }}
        onCancel={() => {
          router.back();
        }}
      />
    </>
  );
}