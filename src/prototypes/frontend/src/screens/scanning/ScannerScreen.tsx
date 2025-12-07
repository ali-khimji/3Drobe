import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Speech from "expo-speech";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "../../navigation/types";
import { colors, spacing, typography, borderRadius } from "../../styles/theme";
import { showAlert } from "../../utils/platform";

type ScannerNavigationProp = StackNavigationProp<RootStackParamList, 'Scanner'>;

export default function Scanner() {
  const navigation = useNavigation<ScannerNavigationProp>();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isCancelled, setIsCancelled] = useState(false);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

 
  useEffect(() => {
    if (permission && permission.status !== "granted") {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      Speech.stop();
    };
  }, []);

  const handleBackPress = () => {
    if (isScanning) {
      showAlert(
        "Stop Scanning?",
        "The scan is in progress. Are you sure you want to stop and go back? Your progress will be lost.",
        [
          { text: "Continue Scanning", style: "cancel" },
          {
            text: "Stop & Go Back",
            style: "destructive",
            onPress: () => {
              setIsCancelled(true);
              setIsScanning(false);
              setProgress(0);
              Speech.stop();
              navigation.goBack();
            },
          },
        ]
      );
    } else if (countdown !== null && countdown > 0) {
      showAlert(
        "Cancel Scan?",
        "Are you sure you want to cancel the scan?",
        [
          { text: "No, Continue", style: "cancel" },
          {
            text: "Yes, Cancel",
            style: "destructive",
            onPress: () => {
              if (countdownIntervalRef.current) {
                clearInterval(countdownIntervalRef.current);
              }
              setCountdown(null);
              Speech.stop();
              navigation.goBack();
            },
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  if (!permission || permission.status !== "granted") {
    return (
      <View style={styles.center}>
        <Text style={{ color: "white" }}>Requesting camera permission…</Text>
      </View>
    );
  }

  const speak = (msg: string) => {
    Speech.speak(msg, { rate: 0.9, pitch: 1 });
  };

  const startCountdown = () => {
    setCountdown(10);
    setIsCancelled(false);
    speak("Stand in an A pose. The scan will begin in ten seconds.");

    let timeLeft = 10;

    countdownIntervalRef.current = setInterval(() => {
      timeLeft -= 1;
      setCountdown(timeLeft);

      if (timeLeft === 5) speak("Prepare to rotate.");
      if (timeLeft === 1) speak("Starting scan.");

      if (timeLeft === 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
        }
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
    setIsCancelled(false);
    speak("Begin rotating slowly.");

    const images: any[] = [];

    for (let i = 0; i < 150; i++) {
      // Check if scan was cancelled
      if (isCancelled || !cameraRef.current) break;

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        skipProcessing: true,
      });

      images.push(photo);
      setProgress((i + 1) / 150);

      if (i === 30) speak("Rotate left in 360 degrees.");
      if (i === 100) speak("Good, keep rotating.");

      await new Promise<void>((resolve) => {
        setTimeout(() => resolve(), 45);
      });
    }

    if (!isCancelled) {
      speak("Scan completed.");
      setIsScanning(false);
      setProgress(1);
      (navigation as any).navigate("Preview3D", { images });
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="front"
      />

      <View style={styles.arucoBox} />

      <SafeAreaView style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Body Scanner</Text>
          
          <View style={styles.headerPlaceholder} />
        </View>
      </SafeAreaView>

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
          <Ionicons name="scan-outline" size={24} color={colors.text} style={{ marginRight: 8 }} />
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
          <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
        </View>
      )}

      {/* Cancel button during scanning */}
      {(isScanning || (countdown !== null && countdown > 0)) && (
        <TouchableOpacity style={styles.cancelButton} onPress={handleBackPress}>
          <Ionicons name="close-circle-outline" size={20} color={colors.error} />
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  camera: { 
    flex: 1,
  },

  headerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === "android" ? spacing.xl + 10 : spacing.md,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },

  backText: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },

  headerTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.bold,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  headerPlaceholder: {
    width: 80,
  },

  scanButton: {
    position: "absolute",
    bottom: 50,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl + 10,
    borderRadius: borderRadius.xl,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },

  scanText: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },

  countdownOverlay: {
    position: "absolute",
    top: "40%",
    left: 0,
    right: 0,
    alignItems: "center",
  },

  countdownText: {
    fontSize: 100,
    color: colors.text,
    fontWeight: "900",
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },

  instructions: {
    marginTop: spacing.md,
    fontSize: typography.lg,
    color: colors.text,
    fontWeight: typography.medium,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  progressContainer: {
    position: "absolute",
    bottom: 130,
    left: spacing.xl,
    right: spacing.xl,
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: borderRadius.sm,
    overflow: "hidden",
  },

  progressBar: {
    backgroundColor: colors.primary,
    height: "100%",
    borderRadius: borderRadius.sm,
  },

  scanningOverlay: {
    position: "absolute",
    bottom: 160,
    alignSelf: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    alignItems: "center",
  },

  scanMsg: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },

  progressPercent: {
    color: colors.primary,
    fontSize: typography.lg,
    fontWeight: typography.bold,
    marginTop: spacing.xs,
  },

  cancelButton: {
    position: "absolute",
    bottom: 50,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.error,
  },

  cancelText: {
    color: colors.error,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },

  arucoBox: {
    position: "absolute",
    top: "22%",
    left: "15%",
    right: "15%",
    height: "18%",
    borderWidth: 2,
    borderColor: colors.success,
    borderRadius: borderRadius.md,
    opacity: 0.6,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
});
