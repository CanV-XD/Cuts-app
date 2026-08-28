import React, { useEffect, useRef, } from "react";

import { useAudioPlayer } from "expo-audio";

import { CutsAsset, CutsAudioClip, } from "../engine/types";


type Props = {
  clip: CutsAudioClip;
  asset: CutsAsset;

  currentTime: number;

  isPlaying: boolean;

  registerMediaResetHandler:
    (
      handler:(time:number)=>void
    )=>()=>void;
};



export default function AudioPlayback({

  clip,

  asset,

  currentTime,

  isPlaying,

  registerMediaResetHandler,

}:Props){


  const player =
    useAudioPlayer({
      uri: asset.uri,
    });



  const wasActiveRef =
    useRef(false);



  const mountedRef =
    useRef(false);



  const previousTimeRef =
    useRef(currentTime);



  const lastSeekTimeRef =
    useRef(0);




  const isActive =
    currentTime >= clip.timelineStart &&
    currentTime < clip.timelineEnd;

  /*
    ==========================
    INITIAL MOUNT SEEK
    ==========================
  */

  useEffect(()=>{
    if(!mountedRef.current){
      const localTime =
        Math.max(
          0,
          clip.start + (currentTime -
          clip.timelineStart)
        );

      console.log(
        "🎵 AUDIO INITIAL SEEK",
        {
          clip:clip.id,
          localTime
        }
      );

      player.pause();

      player.seekTo(
        localTime
      );
      mountedRef.current = true;


    }


  },[]);


  // mute function
  useEffect(() => {
  const volume = clip.volume ?? 1;
  player.volume = volume;

  console.log("🎵 SET AUDIO VOLUME", {
    clip: clip.id,
    volume,
  });
}, [clip.volume, player]);

  /*
    ==========================
    GLOBAL RESET
    ==========================
  */


  useEffect(()=>{
    const cleanup =
      registerMediaResetHandler(
        (time)=>{

          const localTime =
            time -
            clip.timelineStart;

          console.log(
            "🎵 AUDIO RESET",
            {
              clip:clip.id,
              localTime,
              timelineTime:time
            }
          );



          if(
            localTime >= 0 &&
            localTime <=
            clip.timelineEnd -
            clip.timelineStart
          ){

            player.seekTo(
              localTime
            );

          }


        }
      );



    return cleanup;


  },[
    clip.id
  ]);


  /*
    ==========================
    PLAY / PAUSE
    ==========================
  */


  useEffect(()=>{


    console.log(
      "🎵 AUDIO CONTROL",
      {
        clip:clip.id,
        isActive,
        isPlaying
      }
    );



    if(!isActive){


      player.pause();


      wasActiveRef.current =
        false;


      return;

    }





    if(isPlaying){



      if(!wasActiveRef.current){



        const localTime =
          Math.max(
            0,
            clip.start + (currentTime -
            clip.timelineStart)
          );



        console.log(
          "▶️  START AUDIO",
          {
            clip:clip.id,
            localTime
          }
        );



        player.pause();



        player.seekTo(
          localTime
        );



        setTimeout(()=>{


          player.play();


        },50);



      }



      wasActiveRef.current =
        true;



    }

    else{


      console.log(
        "⏸️  PAUSE AUDIO",
        clip.id
      );


      player.pause();



      wasActiveRef.current =
        false;


    }



  },[
    isActive,
    isPlaying
  ]);









  /*
    ==========================
    TIMELINE SCRUB
    ==========================
  */


  useEffect(()=>{


    const previous =
      previousTimeRef.current;



    const diff =
      Math.abs(
        currentTime -
        previous
      );



    if(diff > 1){


      if(isActive){



        const now =
          Date.now();



        if(
          now -
          lastSeekTimeRef.current
          <
          500
        ){

          return;

        }



        lastSeekTimeRef.current =
          now;



        const localTime =
          Math.max(
            0,
            clip.start + (currentTime -
            clip.timelineStart)
          );



        console.log(
          "🎵 AUDIO SEEK",
          {
            clip:clip.id,
            localTime
          }
        );



        player.seekTo(
          localTime
        );


      }


    }



    previousTimeRef.current =
      currentTime;



  },[
    currentTime,
    isActive
  ]);





  return null;

}