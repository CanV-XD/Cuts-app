import AsyncStorage from "@react-native-async-storage/async-storage";

import { CutsProject } from "../engine/types";
import { serializeProject, deserializeProject, } from "./projectSerializer";
import { getTimelineDuration } from "../engine/utils/projectDuration";

const PROJECT_PREFIX = "cuts_project_"; // for exisitng project
const PROJECT_LIST_KEY = "cuts_project_list"; // for holding info of an existing project

/**
 * Build AsyncStorage key
 */
function getProjectKey(projectId: string): string {
  return `${PROJECT_PREFIX}${projectId}`;
}

/**
 * Save project
 */
export async function saveProject(
  project: CutsProject
): Promise<void> {

  try {

    const json = serializeProject(project);

    await AsyncStorage.setItem(
      getProjectKey(project.projectId),
      json
    );

    await addProjectToList(project.projectId);

  } catch (error) {

    console.error(
      "Failed to save project:",
      error
    );

    throw error;
  }
}

/**
 * Load project
 */
export async function loadProject(
  projectId: string
): Promise<CutsProject | null> {

  try {

    const json = await AsyncStorage.getItem(
      getProjectKey(projectId)
    );

    if (!json) {
      return null;
    }

    return deserializeProject(json);

  } catch (error) {

    console.error(
      "Failed to load project:",
      error
    );

    return null;
  }
}

/**
 * Delete project
 */
export async function deleteProject(
  projectId: string
): Promise<void> {
  try{
    await AsyncStorage.removeItem(getProjectKey(projectId));
    const ids = await getProjectIds();
    const updated = ids.filter(id => id !== projectId);
    await AsyncStorage.setItem(
    PROJECT_LIST_KEY,
    JSON.stringify(updated)
  );
  } catch(error){
    console.log("Failed to delete project:", error);
    throw error;
  } 
}

/*
  Info of projects
 */
export async function listProjectInfo() {

  const projects = await listProjects();

  return projects.map(project => {

    const clipCount = project.tracks.reduce(
      (count, track) => count + track.clips.length,
      0
    );

    return {
      id: project.projectId,
      name: project.name,
      updatedAt: project.updatedAt,
      duration: getTimelineDuration(project),
      clipCount,
      recordingMode: project.recordingMode ?? "free",
    };

  });

}

/**
 * Return all project IDs
 */
export async function getProjectIds(): Promise<string[]> {

  try {

    const json = await AsyncStorage.getItem(
      PROJECT_LIST_KEY
    );

    if (!json) {
      return [];
    }

    const ids = JSON.parse(json);

    return Array.isArray(ids)
      ? ids
      : [];

  } catch (error) {

    console.error(
      "Failed to load project list:",
      error
    );

    return [];
  }
}

/**
 * Return all projects
 */
export async function listProjects(): Promise<CutsProject[]> {

  const ids = await getProjectIds();

  const projects: CutsProject[] = [];

  for (const id of ids) {

    const project = await loadProject(id);

    if (project) {
      projects.push(project);
    }
  }

  // Optional: newest first
  projects.sort(
    (a, b) => b.updatedAt - a.updatedAt
  );

  return projects;
}

/**
 * Add project ID into index
 */
async function addProjectToList(
  projectId: string
): Promise<void> {

  const ids = await getProjectIds();

  if (ids.includes(projectId)) {
    return;
  }

  ids.push(projectId);

  await AsyncStorage.setItem(
    PROJECT_LIST_KEY,
    JSON.stringify(ids)
  );
}

/**
 * Check if a project exists
 */
export async function projectExists(
  projectId: string
): Promise<boolean> {

  const json = await AsyncStorage.getItem(
    getProjectKey(projectId)
  );

  return json !== null;
}

export async function getNextUntitledProjectName(): Promise<string> {

  const projects = await listProjects();

  const existingNames = new Set(
    projects.map(project => project.name)
  );

  if (!existingNames.has("Untitled Project")) {
    return "Untitled Project";
  }

  let index = 1;

  while (
    existingNames.has(`Untitled Project ${index}`)
  ) {
    index++;
  }

  return `Untitled Project ${index}`;
}