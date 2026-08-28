const {
  withPodfile,
  withDangerousMod,
  createRunOncePlugin,
} = require("@expo/config-plugins");
const {
  mergeContents,
} = require("@expo/config-plugins/build/utils/generateCode");
const fs = require("fs");
const path = require("path");

const TAG = "ffmpeg-kit-full-gpl";

const POD_SNIPPET = `  pod 'ffmpeg-kit-ios-full-gpl', :podspec => './ffmpeg-kit-ios-full-gpl.podspec'
  pod 'ffmpeg-kit-react-native',
      :subspecs => ['full-gpl'],
      :path => '../node_modules/@wokcito/ffmpeg-kit-react-native'`;

function withFfmpegKitPodspec(config) {
  return withDangerousMod(config, [
    "ios",
    async (config) => {
      const src = path.join(__dirname, "ffmpeg-kit-ios-full-gpl.podspec");
      const dest = path.join(
        config.modRequest.platformProjectRoot,
        "ffmpeg-kit-ios-full-gpl.podspec"
      );
      fs.copyFileSync(src, dest);
      return config;
    },
  ]);
}

function withFfmpegKitPodfile(config) {
  return withPodfile(config, (config) => {
    try {
      const results = mergeContents({
        tag: TAG,
        src: config.modResults.contents,
        newSrc: POD_SNIPPET,
        anchor: /use_native_modules!/,
        offset: 0,
        comment: "#",
      });
      if (results.didMerge || results.didClear) {
        config.modResults.contents = results.contents;
      }
    } catch (error) {
      if (error.code === "ERR_NO_MATCH") {
        throw new Error(
          "Cannot add ffmpeg-kit to Podfile: missing use_native_modules! anchor"
        );
      }
      throw error;
    }
    return config;
  });
}

function withFfmpegKit(config) {
  config = withFfmpegKitPodspec(config);
  config = withFfmpegKitPodfile(config);
  return config;
}

module.exports = createRunOncePlugin(withFfmpegKit, "with-ffmpeg-kit", "1.0.0");
