import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  TextInput,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Slider,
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
import { performScanUpload, UploadProgress } from "../../services/scanService";
import { SCAN_CONFIG } from "../../config/scanConfig";

type ScannerNavigationProp = StackNavigationProp<RootStackParamList, 'Scanner'>;

type ScanPhase = 'setup' | 'ready' | 'countdown' | 'scanning' | 'uploading';

export default function Scanner() {
  const navigation = useNavigation<ScannerNavigationProp>();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  // Setup phase state
  const [phase, setPhase] = useState<ScanPhase>('setup');
  const [userHeight, setUserHeight] = useState('');
  const [heightError, setHeightError] = useState('');
  const [imageCount, setImageCount] = useState(SCAN_CONFIG.IMAGE_COUNT.DEFAULT);

  // Scanning state
  const [countdown, setCountdown] = useState<number>(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [isCancelled, setIsCancelled] = useState(false);

  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const capturedImages = useRef<Array<{ uri: string }>>([]);
  const isCancelledRef = useRef(false);
  const uploadAbortRef = useRef<AbortController | null>(null);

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
      isCancelledRef.current = true;
      if (uploadAbortRef.current) {
        uploadAbortRef.current.abort();
      }
      Speech.stop();
    };
  }, []);

  const handleBackPress = () => {
    if (phase === 'ready') {
      setPhase('setup');
      return;
    }
    if (phase === 'scanning' || phase === 'uploading') {
      showAlert(
        "Stop Scanning?",
        "The scan is in progress. Are you sure you want to stop? Your progress will be lost.",
        [
          { text: "Continue", style: "cancel" },
          {
            text: "Stop & Go Back",
            style: "destructive",
            onPress: () => {
              isCancelledRef.current = true;
              setIsCancelled(true);
              setPhase('setup');
              setScanProgress(0);
              setUploadProgress(0);
              if (uploadAbortRef.current) {
                uploadAbortRef.current.abort();
              }
              Speech.stop();
              navigation.goBack();
            },
          },
        ]
      );
    } else if (phase === 'countdown') {
      showAlert(
        "Cancel Scan?",
        "Are you sure you want to cancel?",
        [
          { text: "No, Continue", style: "cancel" },
          {
            text: "Yes, Cancel",
            style: "destructive",
            onPress: () => {
              if (countdownIntervalRef.current) {
                clearInterval(countdownIntervalRef.current);
              }
              isCancelledRef.current = true;
              setPhase('setup');
              setCountdown(0);
              Speech.stop();
            },
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  const validateHeight = (): boolean => {
    const height = parseInt(userHeight, 10);
    if (isNaN(height) || height < 100 || height > 250) {
      setHeightError('Please enter a valid height (100-250 cm)');
      return false;
    }
    setHeightError('');
    return true;
  };

  const speak = (msg: string) => {
    Speech.speak(msg, { rate: 0.9, pitch: 1 });
  };

  const startCountdown = () => {
    if (!validateHeight()) return;

    setPhase('countdown');
    setCountdown(10);
    setIsCancelled(false);
    isCancelledRef.current = false;
    capturedImages.current = [];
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

  const confirmHeight = () => {
    if (!validateHeight()) return;
    setPhase('ready');
  };

  const beginScan = async () => {
    if (!cameraRef.current) return;

    setPhase('scanning');
    setIsCancelled(false);
    isCancelledRef.current = false;
    setScanProgress(0);
    speak("Begin rotating slowly.");

    const totalImages = imageCount;
    
    for (let i = 0; i < totalImages; i++) {
      if (isCancelledRef.current || !cameraRef.current) break;

      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          skipProcessing: true,
        });

        if (photo) {
          capturedImages.current.push({ uri: photo.uri });
        }
      } catch (error) {
        console.warn(`Failed to capture image ${i}:`, error);
      }

      setScanProgress((i + 1) / totalImages);

      // Give feedback at key milestones
      const progressPercent = ((i + 1) / totalImages) * 100;
      if (progressPercent === 25) speak("One quarter done.");
      if (progressPercent === 50) speak("Halfway there, keep rotating.");
      if (progressPercent === 75) speak("Almost done, keep going.");

      await new Promise<void>((resolve) => setTimeout(resolve, 45));
    }

    if (!isCancelledRef.current && capturedImages.current.length > 0) {
      speak("Scan complete. Uploading images.");
      await uploadImages();
    }
  };

  const uploadImages = async () => {
    setPhase('uploading');
    setStatusMessage('Uploading images to server...');
    setUploadProgress(0);

    const abortController = new AbortController();
    uploadAbortRef.current = abortController;

    const heightCm = parseInt(userHeight, 10);
    const images = capturedImages.current;

    const result = await performScanUpload(
      heightCm,
      images,
      (progress: UploadProgress) => {
        setUploadProgress(progress.percentage / 100);
        setStatusMessage(`Uploading: ${progress.uploaded}/${progress.total} images`);
      },
      abortController.signal
    );

    uploadAbortRef.current = null;

    if (result.success && result.data) {
      if (isCancelledRef.current) {
        return;
      }
      speak("Upload complete. Processing your scan.");
      setStatusMessage('Upload complete!');

      // Navigate to Preview3D with scanId
      (navigation as any).navigate("Preview3D", {
        scanId: result.data.scanId,
        uploadedCount: result.data.uploadedCount,
      });
    } else if (!isCancelledRef.current) {
      speak("Upload failed. Please try again.");
      showAlert(
        "Upload Failed",
        result.error?.message || "Failed to upload scan images. Please try again.",
        [
          { text: "OK", onPress: () => setPhase('setup') }
        ]
      );
    }
  };

  if (phase !== 'setup' && (!permission || permission.status !== "granted")) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "white" }}>Requesting camera permission…</Text>
      </View>
    );
  }

  const renderSetupPhase = () => (
    <KeyboardAvoidingView
      style={styles.setupScreen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SafeAreaView style={styles.setupSafeArea}>
        <View style={styles.setupHeader}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Body Scanner</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.setupScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.setupCard}>
            <Ionicons name="body-outline" size={48} color={colors.primary} />
            <Text style={styles.setupTitle}>Enter Your Height</Text>
            <Text style={styles.setupSubtitle}>
              We need your height to accurately calculate your measurements
            </Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.heightInput, heightError ? styles.inputError : null]}
                placeholder="175"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={userHeight}
                onChangeText={(text) => {
                  setUserHeight(text.replace(/[^0-9]/g, ''));
                  setHeightError('');
                }}
                maxLength={3}
              />
              <Text style={styles.unitLabel}>cm</Text>
            </View>

            {heightError ? (
              <Text style={styles.errorText}>{heightError}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.startButton, !userHeight && styles.startButtonDisabled]}
              onPress={confirmHeight}
              disabled={!userHeight}
            >
              <Ionicons name="arrow-forward-outline" size={22} color={colors.text} style={{ marginRight: 8 }} />
              <Text style={styles.startButtonText}>Continue</Text>
            </TouchableOpacity>

            <Text style={styles.hint}>
              You can adjust this later if needed
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );

  const renderReadyPhase = () => {
    const estimatedSeconds = Math.ceil((imageCount * 45) / 1000);
    const estimatedMinutes = Math.ceil(estimatedSeconds / 60);
    
    return (
      <View style={styles.setupContainer}>
        <View style={styles.setupCard}>
          <Ionicons name="scan-outline" size={48} color={colors.primary} />
          <Text style={styles.setupTitle}>Ready to Scan</Text>
          <Text style={styles.setupSubtitle}>
            Stand in an A-pose, keep the ArUco marker visible, and rotate slowly.
          </Text>

          {/* Image Count Configuration */}
          <View style={styles.imageCountSection}>
            <View style={styles.imageCountHeader}>
              <Text style={styles.sectionLabel}>Number of Images</Text>
              <Text style={styles.imageCountValue}>{imageCount}</Text>
            </View>
            
            <Slider
              style={styles.slider}
              minimumValue={SCAN_CONFIG.IMAGE_COUNT.MIN}
              maximumValue={SCAN_CONFIG.IMAGE_COUNT.MAX}
              step={SCAN_CONFIG.IMAGE_COUNT.STEP}
              value={imageCount}
              onValueChange={setImageCount}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.textMuted}
              thumbTintColor={colors.primary}
            />

            <View style={styles.imageCountRange}>
              <Text style={styles.rangeLabel}>
                Min: {SCAN_CONFIG.IMAGE_COUNT.MIN}
              </Text>
              <Text style={styles.rangeLabel}>
                Max: {SCAN_CONFIG.IMAGE_COUNT.MAX}
              </Text>
            </View>

            <View style={styles.estimatedTimeBox}>
              <Ionicons name="time-outline" size={16} color={colors.primary} />
              <Text style={styles.estimatedTimeText}>
                Estimated scan time: ~{estimatedMinutes} minute{estimatedMinutes !== 1 ? 's' : ''}
              </Text>
            </View>

            <Text style={styles.imageCountHint}>
              More images = higher quality but longer scan. {SCAN_CONFIG.IMAGE_COUNT.DEFAULT} is recommended.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.startButton}
            onPress={startCountdown}
          >
            <Ionicons name="scan-outline" size={24} color={colors.text} style={{ marginRight: 8 }} />
            <Text style={styles.startButtonText}>Start Scan</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderCountdownPhase = () => (
    <View style={styles.countdownOverlay}>
      <Text style={styles.countdownText}>{countdown}</Text>
      <Text style={styles.instructions}>Stand in A-pose and prepare to rotate</Text>
    </View>
  );

  const renderScanningPhase = () => (
    <>
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${scanProgress * 100}%` }]} />
      </View>
      <View style={styles.scanningOverlay}>
        <Text style={styles.scanMsg}>Scanning… Rotate 360°</Text>
        <Text style={styles.progressPercent}>{Math.round(scanProgress * 100)}%</Text>
      </View>
    </>
  );

  const renderUploadingPhase = () => (
    <View style={styles.uploadingOverlay}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.uploadingTitle}>Uploading Scan</Text>
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { width: `${uploadProgress * 100}%` }]} />
      </View>
      <Text style={styles.uploadingStatus}>{statusMessage}</Text>
      <Text style={styles.progressPercent}>{Math.round(uploadProgress * 100)}%</Text>
    </View>
  );

  if (phase === 'setup') {
    return renderSetupPhase();
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="front"
      />

      {phase !== 'uploading' && <View style={styles.arucoBox} />}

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

      {phase === 'ready' && renderReadyPhase()}
      {phase === 'countdown' && renderCountdownPhase()}
      {phase === 'scanning' && renderScanningPhase()}
      {phase === 'uploading' && renderUploadingPhase()}

      {(phase === 'scanning' || phase === 'countdown') && (
        <TouchableOpacity style={styles.cancelButton} onPress={handleBackPress}>
          <Ionicons name="close-circle-outline" size={20} color={colors.error} />
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      )}
    </KeyboardAvoidingView>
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
  setupScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  setupSafeArea: {
    flex: 1,
  },
  setupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === "android" ? spacing.xl + 10 : spacing.md,
  },
  setupScrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl * 2,
    justifyContent: 'center',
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
  // Setup phase styles
  setupContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl + 20,
  },
  setupCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  setupTitle: {
    color: colors.text,
    fontSize: typography.xl,
    fontWeight: typography.bold,
    marginTop: spacing.md,
  },
  setupSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heightInput: {
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    textAlign: 'center',
    width: 120,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  inputError: {
    borderColor: colors.error,
  },
  unitLabel: {
    color: colors.textSecondary,
    fontSize: typography.xl,
    fontWeight: typography.medium,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.sm,
    marginTop: spacing.sm,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl + 10,
    borderRadius: borderRadius.xl,
    marginTop: spacing.xl,
  },
  startButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
  startButtonText: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.xs,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  // Countdown styles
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
  // Progress styles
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
  // Uploading styles
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  uploadingTitle: {
    color: colors.text,
    fontSize: typography.xl,
    fontWeight: typography.bold,
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  uploadingStatus: {
    color: colors.textSecondary,
    fontSize: typography.md,
    marginTop: spacing.lg,
  },
  // Cancel button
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
  // Image count styles
  imageCountSection: {
    marginVertical: spacing.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  imageCountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    textTransform: 'uppercase',
  },
  imageCountValue: {
    color: colors.primary,
    fontSize: typography.xl,
    fontWeight: typography.bold,
  },
  slider: {
    width: '100%',
    height: 40,
    marginVertical: spacing.md,
  },
  imageCountRange: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.lg,
  },
  rangeLabel: {
    color: colors.textMuted,
    fontSize: typography.xs,
  },
  estimatedTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '10',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  estimatedTimeText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    flex: 1,
  },
  imageCountHint: {
    color: colors.textMuted,
    fontSize: typography.xs,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});
