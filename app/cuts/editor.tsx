import { Stack, useLocalSearchParams } from "expo-router";
import CutsScreen from "../../features/cuts/screens/CutsScreen";

export default function CutsEditor(){

  const { projectId, projectName, } = useLocalSearchParams();


  return (
    <>
      <Stack.Screen
        options={{
          title:"Cuts",
          headerBackTitle:"Projects",
        }}
      />

      <CutsScreen
        projectId={projectId as string | undefined}
        projectName={projectName as string | undefined}
      />

    </>
  );
}