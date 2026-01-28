import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { Ionicons } from '@expo/vector-icons';

type ScanTipsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ScanTips'>;

interface Tip {
  icon: string;
  title: string;
  description: string;
  tips: string[];
}

const SCAN_TIPS: Tip[] = [
  {
    icon: 'shirt',
    title: 'Clothing',
    description: 'Wear the Right Outfit',
    tips: [
      'Wear fitted or tight clothing (avoid baggy clothes)',
      'Avoid thick, loose-fitting garments',
      'Wear solid-colored clothing for better scanning',
      'Short sleeves or fitted sleeves work best',
    ],
  },
  {
    icon: 'sunny',
    title: 'Lighting',
    description: 'Ensure Proper Illumination',
    tips: [
      'Use a well-lit room (natural light preferred)',
      'Avoid harsh shadows on your body',
      'Position lights at 45-degree angles',
      'Avoid bright lights directly behind you',
    ],
  },
  {
    icon: 'image',
    title: 'Background',
    description: 'Keep It Simple',
    tips: [
      'Use a plain wall as background',
      'Avoid patterns or busy backgrounds',
      'Ensure background is clearly visible',
      'Plain white, gray, or neutral colors work best',
    ],
  },
  {
    icon: 'move',
    title: 'Distance',
    description: 'Optimal Positioning',
    tips: [
      'Stand 6-8 feet away from the camera',
      'Maintain this distance throughout the scan',
      'Ensure your full body is visible in frame',
      'Keep your head and feet in view',
    ],
  },
  {
    icon: 'close-circle',
    title: 'Accessories',
    description: 'Remove Bulky Items',
    tips: [
      'Remove jackets and bulky jackets',
      'Take off large bags or backpacks',
      'Remove scarves or loose accessories',
      'Keep jewelry minimal (remove large rings)',
    ],
  },
  {
    icon: 'people',
    title: 'Assistance',
    description: 'Get Help With Rotation',
    tips: [
      'Have someone help rotate you slowly',
      'Or use a rotating turntable (2-3 rpm)',
      'Maintain steady, smooth rotation',
      'Keep your posture straight and natural',
    ],
  },
];

const TipCard: React.FC<{ tip: Tip }> = ({ tip }) => (
  <View style={styles.tipCard}>
    <LinearGradient
      colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']}
      style={styles.tipCardGradient}
    >
      <View style={styles.tipHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={tip.icon as any} size={28} color={colors.primary} />
        </View>
        <View style={styles.titleContainer}>
          <Text style={styles.tipTitle}>{tip.title}</Text>
          <Text style={styles.tipDescription}>{tip.description}</Text>
        </View>
      </View>

      <View style={styles.tipsList}>
        {tip.tips.map((item, index) => (
          <View key={index} style={styles.tipItem}>
            <View style={styles.bulletPoint}>
              <Text style={styles.bulletText}>•</Text>
            </View>
            <Text style={styles.tipText}>{item}</Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  </View>
);

export default function ScanTipsScreen() {
  const navigation = useNavigation<ScanTipsScreenNavigationProp>();
  const insets = useSafeAreaInsets();

  const handleStartScan = () => {
    navigation.navigate('Scanner');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      {/* Main Content Wrapper */}
      <View style={[styles.mainContent, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scanning Tips</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Scrollable Content */}
        <ScrollView
          scrollEnabled={true}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={styles.scrollContent}
          style={styles.scrollView}
        >
          {/* Info Section */}
          <View style={styles.infoSection}>
            <Text style={styles.infoTitle}>Get the Best Scan Results</Text>
            <Text style={styles.infoSubtitle}>
              Follow these guidelines to ensure accurate body measurements for your custom suit
            </Text>
          </View>

          {/* Tips */}
          {SCAN_TIPS.map((tip, index) => (
            <TipCard key={index} tip={tip} />
          ))}

          {/* Extra padding at bottom for scrolling */}
          <View style={styles.bottomPadding} />
        </ScrollView>

        {/* Button Container - Fixed at bottom */}
        <View style={[styles.buttonContainer, { paddingBottom: insets.bottom || spacing.md }]}>
          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartScan}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="camera" size={20} color="#fff" />
              <Text style={styles.buttonText}>Start Scanning</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '100%',
  },
  mainContent: {
    flex: 1,
    flexDirection: 'column',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    fontSize: typography.xl,
    fontWeight: '700',
    color: colors.text,
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  infoSection: {
    marginBottom: spacing.lg,
  },
  infoTitle: {
    fontSize: typography.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  infoSubtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  tipCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  tipCardGradient: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  iconContainer: {
    width: 45,
    height: 45,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(74, 168, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    flexShrink: 0,
  },
  titleContainer: {
    flex: 1,
  },
  tipTitle: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  tipDescription: {
    fontSize: typography.sm,
    color: colors.primary,
  },
  tipsList: {
    gap: spacing.xs,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletPoint: {
    width: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
    marginTop: 2,
  },
  bulletText: {
    color: colors.primary,
    fontSize: typography.md,
  },
  tipText: {
    flex: 1,
    fontSize: typography.xs,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  bottomPadding: {
    height: spacing.lg,
  },
  buttonContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  startButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  buttonText: {
    fontSize: typography.md,
    fontWeight: '600',
    color: '#fff',
  },
});
