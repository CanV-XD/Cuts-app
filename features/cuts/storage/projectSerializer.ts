import { CutsProject } from "../engine/types";


export type SerializedCutsProject = string;


/**
 * Convert project object into JSON string
 */
export function serializeProject(
  project: CutsProject
): SerializedCutsProject {

  return JSON.stringify(
    project,
    null,
    2
  );

}


/**
 * Convert JSON string back into project object
 */
export function deserializeProject(
  json: SerializedCutsProject
): CutsProject {

  const project = JSON.parse(json);

  return migrateProject(project);

}


/**
 * Handle old project versions
 */
function migrateProject(
  project:any
):CutsProject {


  switch(project.version){

    case "1.0":
      return project;


    default:
      throw new Error(
        `Unsupported project version: ${project.version}`
      );

  }

}