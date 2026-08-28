// app/cuts/create.tsx
import { Stack } from "expo-router";
import CreateProjectScreen from "../../features/cuts/screens/CreateProjScreen";

export default function CutsCreate() {
  return (
    <>
      <Stack.Screen
        options={{
          title: "New Project",
          headerBackTitle: "Projects",
          headerShown: false, // we handle our own header like AIScreen
        }}
      />
      <CreateProjectScreen />
    </>
  );
}