import {
  CutsProject,
  CutsAudioClip,
  CutsAsset,
} from "../types";


export type AudioFrame = {
  clip: CutsAudioClip;
  asset: CutsAsset;
  sourceTime: number;
  timelineTime: number;
};


export function getActiveAudioClips(
  project: CutsProject,
  playhead:number
): AudioFrame[] {

  const frames:AudioFrame[] = [];


  for(const track of project.tracks){

    if(track.type !== "audio"){
      continue;
    }


    for(const clip of track.clips){

      if(clip.type !== "audio"){
        continue;
      }


      const audioClip = clip as CutsAudioClip;


      if(
        playhead >= audioClip.timelineStart &&
        playhead < audioClip.timelineEnd
      ){

        const asset =
          project.assets.find(
            a => a.id === audioClip.assetId
          );


        if(!asset){
          continue;
        }


        const sourceTime =
          playhead -
          audioClip.timelineStart;


        frames.push({
          clip: audioClip,
          asset,
          sourceTime,
          timelineTime: playhead,
        });

      }

    }

  }


  return frames;
}