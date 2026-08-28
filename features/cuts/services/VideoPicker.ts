import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";
import { getVideoDuration } from "./MediaMetadata";

export async function pickVideo() {
  const permission =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      "Permission required",
      "Allow photo library access to select a video."
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["videos"],
    allowsEditing: false,
    quality: 1,
  });

  if (result.canceled) {
    return null;
  }

  const file = result.assets[0];
  // ImagePicker duration is ms; getVideoDuration returns seconds
  const duration =
    file.duration != null && file.duration > 0
      ? file.duration / 1000
      : await getVideoDuration(file.uri);

  return {
    uri: file.uri,
    fileName: file.fileName ?? `video_${Date.now()}.mp4`,
    mimeType: file.mimeType,
    size: file.fileSize,
    width: file.width,
    height: file.height,
    duration,
  };
}
