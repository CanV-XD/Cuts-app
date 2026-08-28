// features/cuts/recording/useAudioRecord.ts

import { useEffect, useState } from "react";
import {useAudioRecorder, useAudioRecorderState, AudioModule, RecordingPresets, setAudioModeAsync,} from "expo-audio";

export function useAudioRecord() {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const state = useAudioRecorderState(recorder);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    (async () => {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      setPermissionGranted(granted);

      if (granted) {
        await setAudioModeAsync({
          playsInSilentMode: true,
          allowsRecording: true,
        });
      }
    })();
  }, []);

  const start = async () => {
    if (!permissionGranted) {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) throw new Error("Microphone permission denied");
      setPermissionGranted(true);
    }

    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stop = async (): Promise<string | null> => {
    await recorder.stop();
    return recorder.uri ?? null;
  };

  return {
    isRecording: state.isRecording,
    durationMillis: state.durationMillis ?? 0,
    metering: state.metering ?? -100,
    uri: recorder.uri,
    start,
    stop,
    permissionGranted,
  };
}