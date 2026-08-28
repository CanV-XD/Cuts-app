// app/cuts/index.tsx

import HomeScreen from "../features/cuts/screens/HomeScreen";
import { router } from "expo-router";
import { loadProject } from "../features/cuts/storage/projectStorage";

export default function CutsHome() {
  const handleCreateProject = () => {
    router.push({
      pathname: "/cuts/create",
    });
  };

  const handleOpenProject = async (projectId: string) => {
    try {
      console.log(
        "Opening project:",
        projectId
      );

      const project = await loadProject(
        projectId
      );

      if (!project) {
        console.error(
          "Could not load project:",
          projectId
        );

        return;
      }

      console.log(
        "Project loaded:",
        {
          projectId: project.projectId,
          name: project.name,
          recordingMode:
            project.recordingMode,
          hasGuidedPlan:
            !!project.guidedPlan,
        }
      );

      // ------------------------------------------
      // GUIDED / AI PROJECT
      // ------------------------------------------
      //
      // Existing AI project should return to
      // Project Plan instead of opening the editor.
      //
      if (
        project.recordingMode ===
        "guided"
      ) {
        console.log(
          "Opening guided project in Plan:",
          project.projectId
        );

        router.push({
          pathname: "/cuts/plan",
          params: {
            projectId:
              project.projectId,
          },
        });

        return;
      }

      // ------------------------------------------
      // NORMAL PROJECT
      // ------------------------------------------
      //
      // Normal projects continue to open directly
      // in the Cuts editor.
      //
      console.log(
        "Opening normal project in Editor:",
        project.projectId
      );

      router.push({
        pathname: "/cuts/editor",
        params: {
          projectId:
            project.projectId,
        },
      });
    } catch (error) {
      console.error(
        "Failed to open project:",
        error
      );
    }
  };

  return (
    <HomeScreen
      onCreateProject={
        handleCreateProject
      }
      onOpenProject={
        handleOpenProject
      }
    />
  );
}