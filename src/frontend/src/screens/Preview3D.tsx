import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";

type Preview3DRouteParams = {
  images: any[];
};

export default function Preview3D() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<Record<string, Preview3DRouteParams>, string>>();

  // Safe access
  const images = route.params?.images || [];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>3D Model Preview</Text>

      {/* Placeholder for future 3D Model */}
      <View style={styles.placeholder}>
        <Text style={{ color: "#777" }}>3D Model Processing…</Text>
      </View>

      <Text style={styles.subtext}>
        {images.length} photos captured. Your model will be generated soon.
      </Text>

      {/* Continue Button */}
      <TouchableOpacity
        style={styles.doneButton}
        onPress={() =>
          Alert.alert("3D Model Viewer", "Not implemented yet.")
        }
      >
        <Text style={styles.doneText}>Continue</Text>
      </TouchableOpacity>

      {/* Back Button */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
    </View>
  );
}

/* --------------------------------------------------------
   STYLES
-------------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1a2b",
    padding: 20,
    alignItems: "center",
  },

  title: {
    fontSize: 28,
    color: "white",
    fontWeight: "700",
    marginTop: 40,
    marginBottom: 20,
  },

  placeholder: {
    width: "90%",
    height: 300,
    backgroundColor: "#111a2d",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#4a7cff",
    justifyContent: "center",
    alignItems: "center",
  },

  subtext: {
    color: "#adb9d1",
    marginTop: 20,
    marginBottom: 30,
    fontSize: 16,
  },

  doneButton: {
    backgroundColor: "#4a7cff",
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 50,
    marginTop: 10,
  },

  doneText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },

  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
  },

  backText: {
    color: "#4a7cff",
    fontSize: 18,
  },
});
