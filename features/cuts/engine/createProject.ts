import { CutsProject } from "./types";

export function createNewProject(
  name = "Untitled Project"
): CutsProject {

  const now = Date.now();

  return {
    version:"1.0",

    projectId:
      `cuts_${now}`,

    name,

    fps:30,

    resolution:{
      width:undefined,
      height:undefined,
    },

    tracks:[
      {
        id:"video-1",
        type:"video",
        name:"Video 1",
        trackNumber:1,
        zIndex:0,
        clips:[],
      },
      {
        id:"text-1",
        type:"text",
        name:"Text 1",
        trackNumber:1,
        zIndex:0,
        clips:[],
      },
      {
        id:"audio-1",
        type:"audio",
        name:"Audio 1",
        trackNumber:1,
        zIndex:0,
        clips:[],
      },
    ],

    activeVideoTrackId:"video-1",

    assets:[],

    createdAt:now,
    updatedAt:now,
  };
}

