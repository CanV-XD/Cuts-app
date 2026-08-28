import { File, Paths } from "expo-file-system";

export async function makePersistentUri(originalUri: string, prefix = "media"): Promise<string> {
  if (!originalUri) return originalUri;

  // Already in our app storage → keep it
  if (
    originalUri.includes("/files/") ||
    originalUri.includes("/cache/cuts") ||
    originalUri.includes("cuts-")
  ) {
    return originalUri;
  }

  const source = new File(originalUri);
  if (!(await source.exists)) {
    throw new Error(`Source file does not exist: ${originalUri}`);
  }

  const ext = originalUri.split(".").pop()?.toLowerCase() || "mp4";
  const dest = new File(Paths.cache, `${prefix}_${Date.now()}.${ext}`);

  await source.copy(dest);
  console.log("Made persistent copy:", dest.uri);
  return dest.uri;
}