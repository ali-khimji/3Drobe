import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";

export default function MainScreen() {
  const navigation = useNavigation();
  const { signOut } = useAuth();

  // Camera permission hook
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (!permission) return;
    if (permission.status !== "granted") {
      requestPermission();
    }
  }, [permission]);

  const hasPermission = permission?.status === "granted";

  return (
    <View style={styles.container}>
      {/* BACKGROUND GRADIENT */}
      <LinearGradient
        colors={["#0e1a2b", "#0b1623", "#09111c"]}
        style={styles.background}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 🔵 SIGN OUT BUTTON */}
        <TouchableOpacity style={styles.backButton} onPress={signOut}>
          <Ionicons name="log-out-outline" size={22} color="#4aa8ff" />
          <Text style={styles.backText}>Sign Out</Text>
        </TouchableOpacity>

        {/* MAIN CARD */}
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Ionicons name="cube-outline" size={32} color="#4aa8ff" />
            <Text style={styles.title}>3D Body Scanner</Text>
          </View>

          <Text style={styles.subtitle}>
            Capture hyper-accurate body measurements using your camera.
          </Text>

          {/* Camera Icon */}
          <View style={styles.iconWrapper}>
            <Ionicons name="camera-outline" size={90} color="#4aa8ff" />
          </View>

          {/* Info Box */}
          <BlurView intensity={45} tint="dark" style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#4aa8ff" />
            <Text style={styles.infoText}>
              Tap <Text style={styles.bold}>Start Scan</Text> and follow the on-screen guidance.
            </Text>
          </BlurView>

          {/* Steps */}
          <View style={styles.steps}>
            <Text style={styles.step}>
              • Stand in an <Text style={styles.bold}>A-pose</Text>
            </Text>
            <Text style={styles.step}>
              • Keep 2–3 meters (6–10 ft) distance from the camera
            </Text>
            <Text style={styles.step}>
              • Ensure the whole body is visible
            </Text>
            <Text style={styles.step}>
              • Rotate slowly when instructed
            </Text>
            <Text style={styles.step}>
              • Use good lighting for best results
            </Text>
          </View>

          {/* Permission Status */}
          {!hasPermission ? (
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestPermission}
            >
              <Ionicons name="camera" size={18} color="#4aa8ff" />
              <Text style={styles.permissionText}>Enable Camera Access</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={20} color="#2ecc71" />
              <Text style={styles.successText}>Camera ready</Text>
            </View>
          )}

          {/* Start Scan Button */}
          <TouchableOpacity
            style={[styles.scanButton, !hasPermission && styles.scanDisabled]}
            disabled={!hasPermission}
            onPress={() => navigation.navigate("Scanner" as never)}
          >
            <Text style={styles.scanText}>
              {hasPermission ? "Start Scan →" : "Camera Required"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------- */
/* 🔵 SHARED NEON GLOW USED IN SIGN-UP */
/* ------------------------------------------------------------- */
const glow = {
  shadowColor: "#4aa8ff",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.7,
  shadowRadius: 14,
  elevation: 10,
};

/* ------------------------------------------------------------- */
/* 🔵 FULL STYLES */
/* ------------------------------------------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1a2b",
  },

  background: {
    ...StyleSheet.absoluteFillObject,
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 50,
  },

  /* BACK BUTTON */
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    marginBottom: 18,
    ...glow,
  },

  backText: {
    color: "#4aa8ff",
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 6,
  },

  card: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 28,
    padding: 25,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    ...glow,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },

  title: {
    fontSize: 28,
    color: "#4aa8ff",
    fontWeight: "700",
  },

  subtitle: {
    fontSize: 16,
    color: "#d0d8ff",
    marginBottom: 20,
  },

  iconWrapper: {
    alignSelf: "center",
    backgroundColor: "rgba(74,124,255,0.12)",
    padding: 35,
    borderRadius: 100,
    marginBottom: 20,
    ...glow,
  },

  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 15,
    borderRadius: 14,
    marginBottom: 20,
  },

  infoText: {
    color: "#cbd5ff",
    fontSize: 15,
    flexShrink: 1,
  },

  bold: {
    color: "#4aa8ff",
    fontWeight: "700",
  },

  steps: {
    marginBottom: 25,
  },

  step: {
    color: "#d0d8ff",
    fontSize: 16,
    marginBottom: 10,
  },

  permissionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(74,124,255,0.18)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    ...glow,
  },

  permissionText: {
    color: "#4aa8ff",
    fontSize: 16,
    fontWeight: "600",
  },

  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(50,220,120,0.18)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },

  successText: {
    color: "#2ecc71",
    fontSize: 15,
    fontWeight: "600",
  },

  scanButton: {
    backgroundColor: "#4aa8ff",
    paddingVertical: 16,
    borderRadius: 50,
    alignItems: "center",
    ...glow,
  },

  scanDisabled: {
    backgroundColor: "#627a9f",
    opacity: 0.5,
  },

  scanText: {
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },
});
