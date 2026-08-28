// app/cuts/plan.tsx
import { Stack } from "expo-router";
import ProjectPlanScreen from "../../features/cuts/screens/ProjectPlanScreen";

export default function CutsPlan() {
  return (
    <>
      <Stack.Screen
        options={{
          title: "Project Plan",
          headerBackTitle: "Back",
          headerShown: false,
        }}
      />
      <ProjectPlanScreen />
    </>
  );
}