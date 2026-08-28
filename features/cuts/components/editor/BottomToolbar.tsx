import React, { useRef } from "react";
import {View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CutsClip } from "../../engine/types";



type Props = {
 onAddClip:()=>void;
 onAddAudio:()=>void;
 onAddText:()=>void;
 onSplitClip:()=>void;
 onRecord:()=>void;
 recordingMode?: "free" | "guided";
 onOpenAI:()=>void;
 selectedClip: CutsClip | null;
 onToggleMute:()=>void;
};


export default function BottomToolbar({
 onAddClip,
 onAddAudio,
 onAddText,
 onSplitClip,
 onRecord,
 recordingMode,
 onOpenAI,
 selectedClip,
 onToggleMute,
}:Props){
  const insets = useSafeAreaInsets();
  const isVideoSelected = selectedClip?.type === "video";
  const isMuted = isVideoSelected && (selectedClip.volume ?? 1) === 0;

  return(
    <View style={[
    styles.container,
    {
      height: 75+insets.bottom,
      paddingBottom: insets.bottom,
    },
  ]}
>

<ScrollView
  horizontal
  showsHorizontalScrollIndicator={false}
  style={styles.scroll}
  contentContainerStyle={styles.content}
>

{/* ===== Mute button (only for video clips) TODO: unmute text disappearing!!! ===== */}

        {selectedClip?.type === "video" && (
  <TouchableOpacity style={styles.item} onPress={onToggleMute}>
    <Text style={styles.icon}>
      {(selectedClip.volume ?? 1) === 0 ? "🔇" : "🔊"}
    </Text>
    <Text
      style={[
        styles.text,
        (selectedClip.volume ?? 1) === 0 && styles.mutedText,
      ]}
    >
      {(selectedClip.volume ?? 1) === 0 ? "Unmute" : "Mute"}
    </Text>
  </TouchableOpacity>
)}

<TouchableOpacity
 style={styles.item}
 onPress={onAddClip}
>
<Text style={styles.icon}>
🎬
</Text>
<Text style={styles.text}>
Video
</Text>
</TouchableOpacity>

<TouchableOpacity
 style={styles.item}
 onPress={() => {
  console.log("Text button clicked");
  onAddText();}}
>
<Text style={styles.icon}>
T
</Text>
<Text style={styles.text}>
Text
</Text>
</TouchableOpacity>


<TouchableOpacity
 style={styles.item}
 onPress={()=>{
  onAddAudio();
  console.log("Audio button clicked from BottomToolbar");}}
>
<Text style={styles.icon}>
🎵
</Text>
<Text style={styles.text}>
Audio
</Text>
</TouchableOpacity>

{recordingMode !== "guided" && (
<TouchableOpacity
 style={styles.item}
 onPress={onRecord}
>
<Text style={styles.icon}>
🎥
</Text>
<Text style={styles.text}>
Record
</Text>
</TouchableOpacity>
)}


<TouchableOpacity
 style={styles.item}
 onPress={()=>{
  onSplitClip();
 }}
>
<Text style={styles.icon}>
✂️
</Text>
<Text style={styles.text}>
Split
</Text>
</TouchableOpacity>

{recordingMode !== "guided" && (
<TouchableOpacity
 style={styles.item}
 onPress={onOpenAI}
>
<Text style={styles.icon}>
❓
</Text>
<Text style={styles.text}>
AI
</Text>
</TouchableOpacity>)}

<TouchableOpacity
 style={styles.item}
>
<Text style={styles.icon}>
✨
</Text>
<Text style={styles.text}>
Test 1
</Text>
</TouchableOpacity>

<TouchableOpacity
 style={styles.item}
>
<Text style={styles.icon}>
📔
</Text>
<Text style={styles.text}>
Test 2
</Text>
</TouchableOpacity>


<TouchableOpacity
 style={styles.item}
>
<Text style={styles.icon}>
✨
</Text>
<Text style={styles.text}>
Test 3
</Text>
</TouchableOpacity>





</ScrollView>
</View>

 
);

}



const styles=StyleSheet.create({

container:{
 backgroundColor:"#111",
 paddingTop:10,
 flexDirection:"row",
 justifyContent:"space-around",
 alignItems:"center",
 //borderTopWidth:1,
 borderColor:"#333",
},

content:{
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 15,
    alignItems: "center",
    gap: 25,
},

scroll: { maxHeight: 75,},
item:{
 alignItems:"center",
},


icon:{
 color:"white",
 fontSize:24,
},


text:{
 color:"#ccc",
 fontSize:12,
 marginTop:4,
},

mutedIcon:{
  // tbc
},

mutedText:{
  color: "#FF6B6B",
}

});