import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { getActiveScan, getMyScans, Scan } from '../../services/scanService';

type MeasurementsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Measurements'>;

interface MeasurementItemProps {
  label: string;
  value: number;
  unit: string;
}

const MeasurementItem: React.FC<MeasurementItemProps> = ({ label, value, unit }) => (
  <View style={styles.measurementItem}>
    <Text style={styles.measurementLabel}>{label}</Text>
    <View style={styles.measurementValueContainer}>
      <Text style={styles.measurementValue}>{value.toFixed(1)}</Text>
      <Text style={styles.measurementUnit}>{unit}</Text>
    </View>
  </View>
);

const MeasurementsScreen: React.FC = () => {
  const navigation = useNavigation<MeasurementsScreenNavigationProp>();
  const [activeScan, setActiveScan] = useState<Scan | null>(null);
  const [hasCompletedScanWithoutMeasurements, setHasCompletedScanWithoutMeasurements] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadMeasurements = useCallback(async () => {
    setLoading(true);
    setHasCompletedScanWithoutMeasurements(false);

    const activeResult = await getActiveScan();
    if (activeResult.success && activeResult.data?.measurements) {
      setActiveScan(activeResult.data);
      setLoading(false);
      return;
    }

    const scansResult = await getMyScans();
    if (scansResult.success && scansResult.data?.scans) {
      const completedWithMeasurements = scansResult.data.scans.find(
        (scan) => scan.status === 'completed' && !!scan.measurements,
      );
      if (completedWithMeasurements) {
        setActiveScan(completedWithMeasurements);
      } else {
        setActiveScan(null);
        // Check if there's a completed scan but no measurements
        const anyCompleted = scansResult.data.scans.some(
          (scan) => scan.status === 'completed',
        );
        setHasCompletedScanWithoutMeasurements(anyCompleted);
      }
    } else {
      setActiveScan(null);
    }

    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMeasurements();
    }, [loadMeasurements]),
  );

  const measurements = useMemo(() => {
    const measurementData = activeScan?.measurements;
    if (!measurementData) {
      return [] as Array<{ label: string; value: number; unit: string }>;
    }

    return [
      { label: 'Height', value: measurementData.height, unit: 'cm' },
      { label: 'Chest', value: measurementData.chest, unit: 'cm' },
      { label: 'Waist', value: measurementData.waist, unit: 'cm' },
      { label: 'Hips', value: measurementData.hips, unit: 'cm' },
      { label: 'Shoulders', value: measurementData.shoulders, unit: 'cm' },
      { label: 'Sleeve', value: measurementData.sleeveLength, unit: 'cm' },
      { label: 'Inseam', value: measurementData.inseam, unit: 'cm' },
      { label: 'Neck', value: measurementData.neck, unit: 'cm' },
      { label: 'Arm', value: measurementData.armLength, unit: 'cm' },
    ].filter((item) => typeof item.value === 'number') as Array<{
      label: string;
      value: number;
      unit: string;
    }>;
  }, [activeScan]);

  const hasScanned = measurements.length > 0;

  return (
    <LinearGradient
      colors={[colors.background, colors.backgroundDark]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Your Measurements</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.noScanContainer}>
              <Text style={styles.noScanDescription}>Loading measurements...</Text>
            </View>
          ) : hasScanned ? (
            <>
              {/* Measurements Grid */}
              <View style={styles.measurementsCard}>
                <Text style={styles.cardTitle}>Body Measurements</Text>
                <View style={styles.measurementsGrid}>
                  {measurements.map((measurement) => (
                    <MeasurementItem
                      key={measurement.label}
                      label={measurement.label}
                      value={measurement.value}
                      unit={measurement.unit}
                    />
                  ))}
                </View>
              </View>

              {/* Actions */}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => navigation.navigate('Scanner')}
              >
                <LinearGradient
                  colors={[colors.primary, colors.primaryDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionButtonGradient}
                >
                  <Text style={styles.actionButtonText}>Update Scan</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : (
            /* No scan yet or scan without measurements */
            <View style={styles.noScanContainer}>
              <View style={styles.noScanIconContainer}>
                <Ionicons name="resize-outline" size={48} color={colors.primary} />
              </View>
              <Text style={styles.noScanTitle}>
                {hasCompletedScanWithoutMeasurements
                  ? 'Measurements Unavailable'
                  : 'No Measurements Yet'}
              </Text>
              <Text style={styles.noScanDescription}>
                {hasCompletedScanWithoutMeasurements
                  ? 'Your scan completed but measurements could not be extracted. Please try scanning again to get your body measurements.'
                  : 'Complete a body scan to see your measurements here. Your measurements will be used to find perfectly fitting suits.'}
              </Text>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => navigation.navigate('Scanner')}
              >
                <LinearGradient
                  colors={[colors.primary, colors.primaryDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionButtonGradient}
                >
                  <Text style={styles.actionButtonText}>
                    {hasCompletedScanWithoutMeasurements ? 'Rescan' : 'Start Your First Scan'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100%',
  },
  safeArea: {
    flex: 1,
    minHeight: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'web' ? spacing.lg : spacing.md,
  },
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    color: colors.text,
    fontSize: typography.xl,
    fontWeight: typography.bold,
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  measurementsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.semibold,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  measurementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  measurementItem: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  measurementLabel: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginBottom: spacing.xs,
  },
  measurementValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  measurementValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  measurementUnit: {
    color: colors.textSecondary,
    fontSize: typography.md,
    marginLeft: 4,
  },
  actionButton: {
    marginTop: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  actionButtonText: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: '600',
  },
  noScanContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  noScanIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(74, 168, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  noScanTitle: {
    color: colors.text,
    fontSize: typography.xl,
    fontWeight: typography.bold,
    marginBottom: spacing.sm,
  },
  noScanDescription: {
    color: colors.textSecondary,
    fontSize: typography.md,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
});

export default MeasurementsScreen;
