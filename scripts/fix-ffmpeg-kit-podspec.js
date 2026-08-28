/**
 * @wokcito/ffmpeg-kit-react-native sets s.name from package.json ("@wokcito/...").
 * CocoaPods treats "/" as a subspec separator, so pod install fails with:
 *   No podspec found for `@wokcito` in .../@wokcito/ffmpeg-kit-react-native
 */
const fs = require("fs");
const path = require("path");

const podspec = path.join(
  __dirname,
  "..",
  "node_modules",
  "@wokcito",
  "ffmpeg-kit-react-native",
  "ffmpeg-kit-react-native.podspec"
);

if (!fs.existsSync(podspec)) {
  process.exit(0);
}

const src = fs.readFileSync(podspec, "utf8");
const fixed = src.replace(
  /s\.name\s*=\s*package\["name"\]/,
  's.name         = "ffmpeg-kit-react-native"'
);

if (fixed !== src) {
  fs.writeFileSync(podspec, fixed);
  console.log("Fixed @wokcito/ffmpeg-kit-react-native CocoaPods name");
}
