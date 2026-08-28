import React from "react";
import {
  View,
  StyleSheet,
} from "react-native";


type Props = {
  height:number;
};


export default function Playhead({
  height,
}:Props){
  
  return (
    <View
      style={[
        styles.container,
        {
          height,
        },
      ]}
    />
  );
}


const styles = StyleSheet.create({
  container:{
    position:"absolute",
    width:2,
    backgroundColor:"red",
    zIndex:100,
  },

});