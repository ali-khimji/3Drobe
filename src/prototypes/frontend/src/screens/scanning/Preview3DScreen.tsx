import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { getScanById, Scan, pollScanStatus } from "../../services/scanService";
import ModelViewer from '../../components/ModelViewer';

const AVATAR_BASE_ASSET = require('../../../assets/models/avatar_base.glb');
const SUIT_SLIM_ASSET = require('../../../assets/models/Suit_Slim.glb');

type Preview3DRouteParams = {
  scanId?: string;
  uploadedCount?: number;
  // Legacy support for old navigation
  images?: any[];
};

export default function Preview3D() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<Record<string, Preview3DRouteParams>, string>>();

  const scanId = route.params?.scanId;
  const uploadedCount = route.params?.uploadedCount || 0;
  const legacyImages = route.params?.images || [];

  const [scan, setScan] = useState<Scan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const isMountedRef = useRef(true);
  const pollAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scanId) {
      loadScan();
    } else {
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (pollAbortRef.current) {
        pollAbortRef.current.abort();
      }
    };
  }, []);

  const loadScan = async () => {
    if (!scanId) return;

    setLoading(true);
    setError(null);

    const result = await getScanById(scanId);

    if (result.success && result.data) {
      if (isMountedRef.current) {
        setScan(result.data);
      }

      // If scan is still processing, start polling
      if (['uploaded', 'processing'].includes(result.data.status)) {
        startPolling();
      }
    } else {
      if (isMountedRef.current) {
        setError(result.error?.message || 'Failed to load scan');
      }
    }

    if (isMountedRef.current) {
      setLoading(false);
    }
  };

  const startPolling = async () => {
    if (!scanId || isPolling) return;

    const abortController = new AbortController();
    pollAbortRef.current = abortController;

    if (isMountedRef.current) {
      setIsPolling(true);
    }

    const result = await pollScanStatus(
      scanId,
      5000, // 5 second interval
      60,   // Max 5 minutes
      (updatedScan) => {
        if (isMountedRef.current) {
          setScan(updatedScan);
        }
      },
      abortController.signal
    );

    if (isMountedRef.current) {
      setIsPolling(false);

      if (result.success && result.data) {
        setScan(result.data);
      }
    }
  };

  const getStatusInfo = () => {
    if (!scan) {
      return {
        icon: 'cloud-upload-outline' as const,
        title: 'Upload Complete',
        subtitle: `${uploadedCount || legacyImages.length} photos uploaded`,
        color: colors.primary,
      };
    }

    switch (scan.status) {
      case 'pending_upload':
      case 'uploading':
        return {
          icon: 'cloud-upload-outline' as const,
          title: 'Uploading...',
          subtitle: 'Your images are being uploaded',
          color: colors.primary,
        };
      case 'uploaded':
        return {
          icon: 'hourglass-outline' as const,
          title: 'Queued for Processing',
          subtitle: 'Your scan will be processed shortly',
          color: colors.warning,
        };
      case 'processing':
        return {
          icon: 'sync-outline' as const,
          title: 'Processing Scan',
          subtitle: 'Generating your 3D model...',
          color: colors.primary,
        };
      case 'completed':
        return {
          icon: 'checkmark-circle-outline' as const,
          title: 'Scan Complete!',
          subtitle: scan.scanQuality?.grade === 'good'
            ? 'High quality scan'
            : scan.scanQuality?.grade === 'borderline'
            ? 'Acceptable quality scan'
            : 'Scan completed with some issues',
          color: colors.success,
        };
      case 'failed':
        return {
          icon: 'alert-circle-outline' as const,
          title: 'Scan Failed',
          subtitle: scan.errorMessage || 'An error occurred during processing',
          color: colors.error,
        };
      default:
        return {
          icon: 'help-circle-outline' as const,
          title: 'Unknown Status',
          subtitle: 'Please try again',
          color: colors.textMuted,
        };
    }
  };

  const renderMeasurements = () => {
    if (scan?.status !== 'completed') return null;

    return (
      <TouchableOpacity
        style={styles.measurementsCard}
        activeOpacity={0.8}
        onPress={() => (navigation as any).navigate('Measurements')}
      >
        <View style={styles.measurementsCardRow}>
          <Ionicons name="body-outline" size={24} color={colors.primary} />
          <View style={styles.measurementsCardText}>
            <Text style={styles.measurementsTitle}>Your Measurements</Text>
            <Text style={styles.measurementsSubtitle}>
              {scan?.measurements
                ? 'Tap to view all your body measurements'
                : 'Measurements are being processed'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </View>
      </TouchableOpacity>
    );
  };

  const statusInfo = getStatusInfo();
  const isProcessing = scan && ['uploaded', 'processing'].includes(scan.status);

  return (
    <LinearGradient
      colors={[colors.background, colors.backgroundDark]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          {scan?.status === 'completed' || scan?.status === 'failed' || error ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color={colors.primary} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
          <Text style={styles.headerTitle}>Scan Results</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          scrollEnabled={scrollEnabled}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Loading scan...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={60} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={loadScan}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Processing / Failed status - only show when not completed */}
              {scan?.status !== 'completed' && (
                <View style={[styles.statusCard, { borderColor: statusInfo.color }]}>
                  {isProcessing ? (
                    <ActivityIndicator size="large" color={statusInfo.color} />
                  ) : (
                    <Ionicons name={statusInfo.icon} size={60} color={statusInfo.color} />
                  )}
                  <Text style={styles.statusTitle}>{statusInfo.title}</Text>
                  <Text style={styles.statusSubtitle}>{statusInfo.subtitle}</Text>
                </View>
              )}

              {/* 3D Model Viewer — shown first for completed scans */}
              {scan?.status === 'completed' && (
                <View style={styles.modelContainer}>
                  <Text style={styles.modelTitle}>Your 3D Body Model</Text>
                  <ModelViewer
                    height={420}
                    // Prefer generated scan artifacts from backend (new architecture).
                    avatarUrl={scan.bodyMeshUrl || scan.meshUrl}
                    suitUrl={scan.fittedSuitUrl}
                    // Keep local assets as migration fallback for older scans.
                    avatarAssetModule={AVATAR_BASE_ASSET}
                    suitAssetModule={SUIT_SLIM_ASSET}
                    measurements={scan.measurements}
                    onGestureActive={(active) => setScrollEnabled(!active)}
                  />
                </View>
              )}

              {/* Measurements — below model */}
              {renderMeasurements()}

              {/* Action Buttons */}
              <View style={styles.buttonContainer}>
                {scan?.status === 'failed' && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => (navigation as any).navigate('Scanner')}
                  >
                    <Ionicons name="refresh-outline" size={20} color={colors.text} />
                    <Text style={styles.primaryButtonText}>Try Again</Text>
                  </TouchableOpacity>
                )}

                {isProcessing && (
                  <Text style={styles.waitHint}>
                    Please wait while your 3D model is being generated...
                  </Text>
                )}

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => (navigation as any).navigate('Home')}
                >
                  <Text style={styles.secondaryButtonText}>Go to Home</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'ios' ? spacing.md : spacing.lg,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.xl * 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    color: colors.textSecondary,
    marginTop: spacing.md,
    fontSize: typography.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  errorText: {
    color: colors.error,
    marginTop: spacing.md,
    fontSize: typography.md,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    color: colors.text,
    fontWeight: typography.semibold,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: spacing.xl,
  },
  statusTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    marginTop: spacing.md,
  },
  statusSubtitle: {
    fontSize: typography.md,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  qualityBadge: {
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
  },
  qualityBadgeText: {
    color: colors.text,
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  measurementsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  measurementsCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  measurementsCardText: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  measurementsTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
  },
  measurementsSubtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  notesContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  notesTitle: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  noteText: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.textSecondary,
  },
  modelContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    overflow: 'hidden',
  },
  modelTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  modelHint: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  buttonContainer: {
    gap: spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  primaryButtonText: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
  waitHint: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
