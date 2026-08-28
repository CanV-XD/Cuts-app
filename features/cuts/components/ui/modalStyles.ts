import { StyleSheet } from "react-native";

export const modalStyles = StyleSheet.create({

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "84%",
    backgroundColor: "#202020",
    borderRadius: 18,
    padding: 20,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  subtitle: {
    color: "#AAAAAA",
    fontSize: 13,
    marginTop: 6,
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 20,
  },
  buttonRow:{
  flexDirection:"row",
  gap:12,
  marginTop:20,
},
});