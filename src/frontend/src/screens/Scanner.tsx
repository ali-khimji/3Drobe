import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Speech from "expo-speech";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../navigation/RootNavigator";

type ScannerNavigationProp = StackNavigationProp<RootStackParamList, 'Scanner'>;

export default function Scanner() {
  const navigation = useNavigation<ScannerNavigationProp>();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);

  // Ask camera permission on mount
  useEffect(() => {
    if (permission && permission.status !== "granted") {
      requestPermission();
    }
  }, [permission]);

  if (!permission || permission.status !== "granted") {
    return (
      <View style={styles.center}>
        <Text style={{ color: "white" }}>Requesting camera permission…</Text>
      </View>
    );
  }

  /* --------------------------------------------------------
        VOICE HELPER
  -------------------------------------------------------- */
  const speak = (msg: string) => {
    Speech.speak(msg, { rate: 0.9, pitch: 1 });
  };

  /* --------------------------------------------------------
        10 SECOND COUNTDOWN
  -------------------------------------------------------- */
  const startCountdown = () => {
    setCountdown(10);
    speak("Stand in an A pose. The scan will begin in ten seconds.");

    let timeLeft = 10;

    const interval = setInterval(() => {
      timeLeft -= 1;
      setCountdown(timeLeft);

      if (timeLeft === 5) speak("Prepare to rotate.");
      if (timeLeft === 1) speak("Starting scan.");

      if (timeLeft === 0) {
        clearInterval(interval);
        beginScan();
      }
    }, 1000);
  };

  /* --------------------------------------------------------
        BEGIN SCAN (150 images)
  -------------------------------------------------------- */
  const beginScan = async () => {
    if (!cameraRef.current) return;

    setIsScanning(true);
    speak("Begin rotating slowly.");

    const images: any[] = [];

    for (let i = 0; i < 150; i++) {
      if (!cameraRef.current) break;

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        skipProcessing: true,
      });

      images.push(photo);
      setProgress((i + 1) / 150);

      // voice cues
      if (i === 30) speak("Rotate left in 360 degrees.");
      if (i === 100) speak("Good, keep rotating.");

      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 45);
      });
    }

    speak("Scan completed.");

    setIsScanning(false);
    setProgress(1);

    (navigation as any).navigate("Preview3D", { images });
  };

  /* --------------------------------------------------------
        UI
  -------------------------------------------------------- */
  return (
    <View style={{ flex: 1 }}>
      
      {/* CAMERA */}
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="front"
      />

      {/* ARUCO OVERLAY */}
      <View style={styles.arucoBox} />

      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.navigate('MainScreen')}
      >
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      {/* COUNTDOWN */}
      {countdown !== null && countdown > 0 && (
        <View style={styles.countdownOverlay}>
          <Text style={styles.countdownText}>{countdown}</Text>
          <Text style={styles.instructions}>Stand in A-pose and rotate</Text>
        </View>
      )}

      {/* START SCAN */}
      {!isScanning && countdown === null && (
        <TouchableOpacity style={styles.scanButton} onPress={startCountdown}>
          <Text style={styles.scanText}>Start Scan</Text>
        </TouchableOpacity>
      )}

      {/* PROGRESS */}
      {isScanning && (
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>
      )}

      {isScanning && (
        <View style={styles.scanningOverlay}>
          <Text style={styles.scanMsg}>Scanning… Rotate 360°</Text>
        </View>
      )}
    </View>
  );
}

/* --------------------------------------------------------
        STYLES
-------------------------------------------------------- */
const styles = StyleSheet.create({
  camera: { flex: 1 },

  backButton: {
    position: "absolute",
    top: Platform.OS === 'web' ? 20 : 50,
    left: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    zIndex: 10,
  },
  backText: { color: "white", fontSize: 18 },

  scanButton: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    backgroundColor: "#4a7cff",
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 50,
  },
  scanText: { color: "white", fontSize: 20, fontWeight: "700" },

  countdownOverlay: {
    position: "absolute",
    top: "40%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  countdownText: {
    fontSize: 80,
    color: "white",
    fontWeight: "900",
  },
  instructions: { marginTop: 10, fontSize: 20, color: "white" },

  progressContainer: {
    position: "absolute",
    bottom: 110,
    left: 20,
    right: 20,
    height: 10,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 10,
  },
  progressBar: {
    backgroundColor: "#4a7cff",
    height: "100%",
    borderRadius: 10,
  },

  scanningOverlay: {
    position: "absolute",
    bottom: 150,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 12,
    borderRadius: 10,
  },
  scanMsg: { color: "white", fontSize: 18 },

  arucoBox: {
    position: "absolute",
    top: "20%",
    left: "20%",
    right: "20%",
    height: "15%",
    borderWidth: 3,
    borderColor: "#00ff6a",
    borderRadius: 10,
    opacity: 0.7,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "black",
  },
});
