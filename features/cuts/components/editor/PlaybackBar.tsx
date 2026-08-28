import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { getTimelineDuration } from "../../engine/utils/projectDuration";
//import { undo, redo } from "../../engine/history/historyEngine";

type Props = {
  isPlaying: boolean;

  currentTime: number;
  duration: number;

  togglePlayPause: () => void;
  handleStop: () => void;

  onUndo: () => void;
  onRedo: () => void;

  canUndo: boolean;
  canRedo: boolean;
};


export default function PlaybackBar({
  isPlaying,
  currentTime,
  duration,
  togglePlayPause,
  handleStop,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: Props) {

  // time in second initially, so time/60 for min, time%60 & round down for sec, time%1 then *100 for ms
  const formatTime = (time:number)=>{
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60)
      .toString()
      .padStart(2,"0");
    const ms = Math.floor((time % 1) * 100)
      .toString().padStart(2, "0"); // 

    return `${min}:${sec}:${ms}`;
  };


  return (
    <View style={styles.container}>


      <TouchableOpacity
        disabled={!canUndo}
        onPress={onUndo}
        style={[styles.button, { opacity: canUndo ? 1 : 0.4 }]}
      >
        <Text style={styles.icon}>
          ↶
        </Text>
      </TouchableOpacity>


      <TouchableOpacity
        disabled={!canRedo}
        onPress={onRedo}
        style={[styles.button, { opacity: canRedo ? 1 : 0.4 }]}
      >
        <Text style={styles.icon}>
          ↷
        </Text>
      </TouchableOpacity>



      <TouchableOpacity
      disabled={duration == 0}
        onPress={togglePlayPause}
        style={[
          styles.button,
        duration === 0 && styles.disabledButton]}
      >
        <Text style={styles.playIcon}>
          {isPlaying ? "⏸" : "▶"}
        </Text>
      </TouchableOpacity>


      <TouchableOpacity
      disabled={duration === 0}
        onPress={handleStop}
        style={[styles.button,
          duration === 0 && styles.disabledButton
        ]}
      >
        <Text style={styles.icon}>
          ■
        </Text>
      </TouchableOpacity>


      <Text style={styles.time}>
        {formatTime(currentTime)}
        {" / "}
        {formatTime(duration)}
      </Text>


    </View>
  );
}


const styles = StyleSheet.create({

  container:{
    height:55,
    backgroundColor:"#181818",
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"center",
    gap:18,
  },

  disabledButton: {
    opacity: 0.4,
  },

  disabledIcon:{
    color: "#888",
  },

  button:{
    width:35,
    height:35,
    borderRadius:18,
    backgroundColor:"#333",
    justifyContent:"center",
    alignItems:"center",
  },

  icon:{
    color:"white",
    fontSize:18,
  },


  playIcon:{
    color:"white",
    fontSize:20,
  },


  time:{
    color:"#ddd",
    fontSize:14,
    marginLeft:10,
  }

});