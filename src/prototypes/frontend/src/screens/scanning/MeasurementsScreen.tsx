import React from 'react';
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
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

type MeasurementsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Measurements'>;

interface MeasurementItemProps {
  label: string;
  value: string;
  unit: string;
}

const MeasurementItem: React.FC<MeasurementItemProps> = ({ label, value, unit }) => (
  <View style={styles.measurementItem}>
    <Text style={styles.measurementLabel}>{label}</Text>
    <View style={styles.measurementValueContainer}>
      <Text style={styles.measurementValue}>{value}</Text>
      <Text style={styles.measurementUnit}>{unit}</Text>
    </View>
  </View>
);

const MeasurementsScreen: React.FC = () => {
  const navigation = useNavigation<MeasurementsScreenNavigationProp>();

  // Placeholder measurements - will be replaced with real data
  const measurements = {
    chest: '40',
    waist: '32',
    hips: '38',
    shoulders: '18',
    sleeveLength: '25',
    inseam: '32',
    neck: '15.5',
    armLength: '24',
  };

  const hasScanned = true; // Set to true for testing purposes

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
          {hasScanned ? (
            <>
              {/* Measurements Grid */}
              <View style={styles.measurementsCard}>
                <Text style={styles.cardTitle}>Body Measurements</Text>
                <View style={styles.measurementsGrid}>
                  <MeasurementItem label="Chest" value={measurements.chest} unit="in" />
                  <MeasurementItem label="Waist" value={measurements.waist} unit="in" />
                  <MeasurementItem label="Hips" value={measurements.hips} unit="in" />
                  <MeasurementItem label="Shoulders" value={measurements.shoulders} unit="in" />
                  <MeasurementItem label="Sleeve" value={measurements.sleeveLength} unit="in" />
                  <MeasurementItem label="Inseam" value={measurements.inseam} unit="in" />
                  <MeasurementItem label="Neck" value={measurements.neck} unit="in" />
                  <MeasurementItem label="Arm" value={measurements.armLength} unit="in" />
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
            /* No scan yet */
            <View style={styles.noScanContainer}>
              <View style={styles.noScanIconContainer}>
                <Ionicons name="resize-outline" size={48} color={colors.primary} />
              </View>
              <Text style={styles.noScanTitle}>No Measurements Yet</Text>
              <Text style={styles.noScanDescription}>
                Complete a body scan to see your measurements here. Your measurements
                will be used to find perfectly fitting suits.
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
                  <Text style={styles.actionButtonText}>Start Your First Scan</Text>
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
