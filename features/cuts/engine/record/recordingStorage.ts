// features/cuts/engine/record/recordingStorage.ts

import {
  Directory,
  File,
  Paths,
} from "expo-file-system";

const recordingsDirectory = new Directory(
  Paths.document,
  "cuts-recordings"
);

export async function ensureRecordingsDirectory() {
  if (!recordingsDirectory.exists) {
    recordingsDirectory.create({
      intermediates: true,
    });
  }
}

/**
 * Save a recording into the Cuts recordings directory.
 *
 * If a filename is provided, it is used directly.
 * If that file already exists (e.g. retake), it is replaced.
 *
 * Otherwise we fall back to:
 *   recording_123456789.mp4
 */
export async function saveRecording(
  sourceUri: string,
  extension: "mp4" | "m4a" = "mp4",
  fileName?: string
): Promise<string> {
  await ensureRecordingsDirectory();

  const sourceFile = new File(sourceUri);

  const finalFileName =
    fileName ??
    `recording_${Date.now()}.${extension}`;

  const destinationFile = new File(
    recordingsDirectory,
    finalFileName
  );

  // Retake / re-save: remove existing file first
  if (destinationFile.exists) {
    console.log(
      "♻️ Replacing existing recording:",
      destinationFile.uri
    );
    destinationFile.delete();
  }

  sourceFile.copy(destinationFile);

  console.log(
    "💾 Recording stored:",
    destinationFile.uri
  );

  return destinationFile.uri;
}