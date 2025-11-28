import React, { useState } from 'react';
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
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography, borderRadius } from '../styles/theme';

type TryOnSuitsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'TryOnSuits'>;

interface SuitOption {
  id: string;
  name: string;
  color: string;
  style: string;
  price: string;
}

const suitOptions: SuitOption[] = [
  { id: '1', name: 'Classic Navy', color: '#1e3a5f', style: 'Two-Button', price: '$299' },
  { id: '2', name: 'Charcoal Grey', color: '#36454f', style: 'Three-Button', price: '$329' },
  { id: '3', name: 'Midnight Black', color: '#1a1a2e', style: 'Double-Breasted', price: '$349' },
  { id: '4', name: 'Light Grey', color: '#6b7280', style: 'Slim Fit', price: '$279' },
  { id: '5', name: 'Brown Tweed', color: '#6b4423', style: 'Classic Fit', price: '$359' },
  { id: '6', name: 'Navy Pinstripe', color: '#1e3a5f', style: 'Modern Fit', price: '$379' },
];

const SuitCard: React.FC<{
  suit: SuitOption;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ suit, isSelected, onSelect }) => (
  <TouchableOpacity
    style={[styles.suitCard, isSelected && styles.suitCardSelected]}
    onPress={onSelect}
  >
    <View style={[styles.suitPreview, { backgroundColor: suit.color }]}>
      <Ionicons name="shirt-outline" size={40} color="rgba(255,255,255,0.8)" />
    </View>
    <View style={styles.suitInfo}>
      <Text style={styles.suitName}>{suit.name}</Text>
      <Text style={styles.suitStyle}>{suit.style}</Text>
      <Text style={styles.suitPrice}>{suit.price}</Text>
    </View>
    {isSelected && (
      <View style={styles.selectedBadge}>
        <Ionicons name="checkmark" size={14} color="#fff" />
      </View>
    )}
  </TouchableOpacity>
);

const TryOnSuitsScreen: React.FC = () => {
  const navigation = useNavigation<TryOnSuitsScreenNavigationProp>();
  const [selectedSuit, setSelectedSuit] = useState<string | null>(null);

  const hasScanned = true; // Set to true for testing purposes

  const handleTryOn = () => {
    if (selectedSuit) {
      // TODO: Navigate to 3D preview with selected suit
      console.log('Trying on suit:', selectedSuit);
    }
  };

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
          <Text style={styles.headerTitle}>Try On Suits</Text>
          <View style={styles.placeholder} />
        </View>

        {hasScanned ? (
          <>
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Instructions */}
              <Text style={styles.instructions}>
                Select a suit style to see how it looks on your 3D model
              </Text>

              {/* Suit Grid */}
              <View style={styles.suitsGrid}>
                {suitOptions.map((suit) => (
                  <SuitCard
                    key={suit.id}
                    suit={suit}
                    isSelected={selectedSuit === suit.id}
                    onSelect={() => setSelectedSuit(suit.id)}
                  />
                ))}
              </View>
            </ScrollView>

            {/* Try On Button */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.tryOnButton, !selectedSuit && styles.tryOnButtonDisabled]}
                onPress={handleTryOn}
                disabled={!selectedSuit}
              >
                <LinearGradient
                  colors={selectedSuit 
                    ? [colors.primary, colors.primaryDark]
                    : ['#666', '#555']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.tryOnButtonGradient}
                >
                  <Text style={styles.tryOnButtonText}>
                    {selectedSuit ? 'Try On Selected Suit' : 'Select a Suit'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          /* No scan yet */
          <View style={styles.noScanContainer}>
            <View style={styles.noScanIconContainer}>
              <Ionicons name="shirt-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.noScanTitle}>Scan Required</Text>
            <Text style={styles.noScanDescription}>
              To try on suits virtually, we need your body measurements first.
              Complete a quick scan to see how different suits will look on you.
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
                <Text style={styles.actionButtonText}>Start Body Scan</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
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
  instructions: {
    color: colors.textSecondary,
    fontSize: typography.md,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  suitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  suitCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  suitCardSelected: {
    borderColor: colors.primary,
  },
  suitPreview: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suitInfo: {
    padding: spacing.md,
  },
  suitName: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: '600',
    marginBottom: 4,
  },
  suitStyle: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginBottom: 4,
  },
  suitPrice: {
    color: colors.primary,
    fontSize: typography.md,
    fontWeight: '700',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  tryOnButton: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  tryOnButtonDisabled: {
    opacity: 0.7,
  },
  tryOnButtonGradient: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  tryOnButtonText: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: '600',
  },
  noScanContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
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
    marginBottom: spacing.xl,
  },
  actionButton: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    width: '100%',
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
});

export default TryOnSuitsScreen;
