import { createAudioPlayer } from "expo-audio";
import { createVideoPlayer } from "expo-video";
import { FFmpegKit } from "@wokcito/ffmpeg-kit-react-native";


export async function getVideoDuration(uri:string){

  const player = createVideoPlayer(uri);

  await new Promise<void>((resolve) => {

    const checkDuration = () => {

      if(player.duration > 0){
        resolve();
      }
      else{
        setTimeout(checkDuration,100);
      }

    };

    checkDuration();

  });
  const duration = player.duration;
  player.release();
  return duration;
}


export async function getAudioDuration(
  uri:string
):Promise<number>{


  const player =
    createAudioPlayer(uri);


  // wait until metadata loads
  await new Promise(resolve => {
    const interval = setInterval(()=>{

      if(player.duration > 0){
        clearInterval(interval);
        resolve(true);
      }

    },100);
  });


  const duration =
    player.duration;


  player.remove();


  return duration;
}

/*
export async function getVideoMetadata(uri: string) {
  return new Promise<{
    width: number;
    height: number;
  }>((resolve, reject) => {
    FFmpegKit.executeAsync(
      `-i "${uri}" -f null -`,
      async (session) => {
        const logs = await session.getAllLogsAsString();

        const dimensionMatch = logs.match(
          /Video:.*?(\d{2,5})x(\d{2,5})/
        );

        if (!dimensionMatch) {
          reject(new Error("Could not read video dimensions"));
          return;
        }

        let width = Number(dimensionMatch[1]);
        let height = Number(dimensionMatch[2]);

        // Android may store the actual camera orientation
        // as rotation metadata instead of rotating the pixels.
        const rotationMatch = logs.match(
          /displaymatrix:\s*rotation of\s*(-?\d+(?:\.\d+)?)\s*degrees/
        );

        const rotation = rotationMatch
          ? Number(rotationMatch[1])
          : 0;

        console.log(
          "Raw video dimensions:",
          width,
          "x",
          height
        );

        console.log(
          "Video rotation:",
          rotation
        );

        // 90° / 270° means displayed width and height are swapped.
        if (
          Math.abs(rotation) === 90 ||
          Math.abs(rotation) === 270
        ) {
          [width, height] = [height, width];
        }

        console.log(
          "Final video dimensions:",
          width,
          "x",
          height
        );

        resolve({
          width,
          height,
        });
      }
    );
  });
}*/