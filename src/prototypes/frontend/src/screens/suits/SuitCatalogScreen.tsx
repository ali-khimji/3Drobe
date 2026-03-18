import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { suitsService, Suit } from '../../services/suitsService';
import { recommendationsService, RecommendationSuit } from '../../services/recommendationsService';
import { showAlert } from '../../utils/platform';

type SuitCatalogScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SuitCatalog'>;

const SUIT_IMAGES_BY_COLOR: { [key: string]: any } = {
  navy: require('../../../assets/images/suits/navy_two_piece.jpg'),
  blue: require('../../../assets/images/suits/navy_two_piece.jpg'),
  charcoal: require('../../../assets/images/suits/charcoal_three_piece.jpg'),
  grey: require('../../../assets/images/suits/grey_two_piece.png'),
  gray: require('../../../assets/images/suits/grey_two_piece.png'),
  black: require('../../../assets/images/suits/black_tuxedo.png'),
  brown: require('../../../assets/images/suits/brown_two_piece.png'),
  beige: require('../../../assets/images/suits/beige_blazer.png'),
  white: require('../../../assets/images/suits/white_tuxedo.png'),
};

const SUIT_IMAGES_BY_CATEGORY: { [key: string]: any } = {
  'two-piece': require('../../../assets/images/suits/navy_two_piece.jpg'),
  'three-piece': require('../../../assets/images/suits/charcoal_three_piece.jpg'),
  'tuxedo': require('../../../assets/images/suits/black_tuxedo.png'),
  'blazer': require('../../../assets/images/suits/navy_blazer.png'),
  'custom': require('../../../assets/images/suits/tweed_custom.png'),
};

const getSuitImage = (suit: Suit): any => {
  const firstImage = suit.images?.find(img => typeof img === 'string' && img.trim().length > 0);
  if (firstImage) return { uri: firstImage };
  // Try to match by primary color first, fall back to category
  const primaryColor = suit.availableColors?.[0]?.toLowerCase() || '';
  for (const [key, img] of Object.entries(SUIT_IMAGES_BY_COLOR)) {
    if (primaryColor.includes(key)) return img;
  }
  return SUIT_IMAGES_BY_CATEGORY[suit.category] || SUIT_IMAGES_BY_CATEGORY['custom'];
};


const SuitCard: React.FC<{
  suit: Suit;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ suit, isSelected, onSelect }) => {
  const suitImage = getSuitImage(suit);

  return (
    <TouchableOpacity
      style={[styles.suitCard, isSelected && styles.suitCardSelected]}
      onPress={onSelect}
    >
      <Image
        source={suitImage}
        style={styles.suitPreview}
        resizeMode="cover"
      />
      <View style={styles.suitInfo}>
        <Text style={styles.suitName} numberOfLines={1}>{suit.name}</Text>
        <Text style={styles.suitStyle} numberOfLines={1}>
          {suit.availableStyles?.[0]?.name || 'Classic Fit'}
        </Text>
        <Text style={styles.suitPrice}>${suit.basePrice}</Text>
        <Text style={styles.tailorName} numberOfLines={1}>
          by {suit.tailor?.name || 'Expert Tailor'}
        </Text>
        {suit.tailor?.email && (
          <View style={styles.tailorContactRow}>
            <Ionicons name="mail-outline" size={10} color={colors.textMuted} />
            <Text style={styles.tailorContact} numberOfLines={1}>{suit.tailor.email}</Text>
          </View>
        )}
        {suit.tailor?.phone && (
          <View style={styles.tailorContactRow}>
            <Ionicons name="call-outline" size={10} color={colors.textMuted} />
            <Text style={styles.tailorContact} numberOfLines={1}>{suit.tailor.phone}</Text>
          </View>
        )}
      </View>
      {isSelected && (
        <View style={styles.selectedBadge}>
          <Ionicons name="checkmark" size={14} color="#fff" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const toSuitFallback = (rec: RecommendationSuit): Suit => ({
  _id: rec._id,
  tailorId: '',
  name: rec.name,
  description: '',
  basePrice: rec.basePrice,
  category: rec.category as Suit['category'],
  images: [],
  availableFabrics: [],
  availableStyles: [],
  availableColors: [],
  customizationOptions: {
    lapelTypes: [],
    buttonStyles: [],
    pocketStyles: [],
    ventTypes: [],
    liningOptions: [],
  },
  isActive: true,
  orderCount: 0,
  tags: rec.occasions || [],
  createdAt: '',
  updatedAt: '',
});

type SortOption = 'price' | 'newest' | 'popular';
type OccasionFilter = 'wedding' | 'business' | 'casual' | 'formal' | 'all';
type StyleFilter = 'slim-fit' | 'regular' | 'classic' | 'all';

const SuitCatalogScreen: React.FC = () => {
  const navigation = useNavigation<SuitCatalogScreenNavigationProp>();
  const [selectedSuit, setSelectedSuit] = useState<Suit | null>(null);
  const [allSuits, setAllSuits] = useState<Suit[]>([]);
  const [sourceSuits, setSourceSuits] = useState<Suit[]>([]);
  const [filteredSuits, setFilteredSuits] = useState<Suit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [occasionFilter, setOccasionFilter] = useState<OccasionFilter>('all');
  const [styleFilter, setStyleFilter] = useState<StyleFilter>('all');

  const hasScanned = true; // TODO: Check if user has scanned measurements

  // Apply filters and sorting
  useEffect(() => {
    let filtered = [...sourceSuits];

    // Apply style filter
    if (styleFilter !== 'all') {
      filtered = filtered.filter(suit => {
        const styles = suit.availableStyles || [];
        return styles.some(s => s.name?.toLowerCase().includes(styleFilter.replace('-', ' ')));
      });
    }

    // Apply sorting
    switch (sortBy) {
      case 'price':
        filtered.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case 'newest':
        filtered.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        break;
      case 'popular':
      default:
        break;
    }

    setFilteredSuits(filtered);
  }, [sourceSuits, sortBy, styleFilter]);

  const fetchSuits = async () => {
    try {
      const result = await suitsService.getAllSuits();
      if (result.success && result.data) {
        // Filter to only show active suits
        const activeSuits = result.data.suits.filter((suit: Suit) => suit.isActive);
        setAllSuits(activeSuits);
        setSourceSuits(activeSuits);
      } else {
        showAlert('Error', result.error?.message || 'Failed to load suits');
      }
    } catch (error: any) {
      showAlert('Error', error.message || 'Failed to load suits');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSuits();
    }, [])
  );

  useEffect(() => {
    const loadRecommendedSource = async () => {
      if (occasionFilter !== 'all') {
        setLoadingRecommendations(true);
        const res = await recommendationsService.getByOccasion(occasionFilter, 50);
        if (res.success && res.data) {
          const merged = res.data.suits.map((rec) =>
            allSuits.find((s) => s._id === rec._id) || toSuitFallback(rec),
          );
          setSourceSuits(merged);
        } else {
          setSourceSuits(allSuits);
        }
        setLoadingRecommendations(false);
        return;
      }

      if (sortBy === 'popular') {
        setLoadingRecommendations(true);
        const res = await recommendationsService.getPopular(50);
        if (res.success && res.data) {
          const merged = res.data.suits.map((rec) =>
            allSuits.find((s) => s._id === rec._id) || toSuitFallback(rec),
          );
          setSourceSuits(merged);
        } else {
          setSourceSuits(allSuits);
        }
        setLoadingRecommendations(false);
        return;
      }

      setSourceSuits(allSuits);
    };

    loadRecommendedSource();
  }, [occasionFilter, sortBy, allSuits]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSuits();
  };

  const handleTryOn = () => {
    if (selectedSuit) {
      // Navigate to suit customization with the selected suit
      navigation.navigate('SuitCustomization', { suit: selectedSuit });
    }
  };

  const handleSelectSuit = (suit: Suit) => {
    setSelectedSuit(selectedSuit?._id === suit._id ? null : suit);
  };

  if (loading) {
    return (
      <LinearGradient
        colors={[colors.background, colors.backgroundDark]}
        style={styles.container}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </LinearGradient>
    );
  }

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
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.primary}
                />
              }
            >
              {loadingRecommendations && (
                <View style={styles.recommendationLoading}
                >
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={styles.recommendationLoadingText}>Loading recommendations...</Text>
                </View>
              )}
              {/* Sort Dropdown */}
              <View style={styles.sortContainer}>
                <Text style={styles.filterLabel}>Sort by:</Text>
                <View style={styles.sortOptions}>
                  {(['price', 'newest', 'popular'] as SortOption[]).map((option) => (
                    <TouchableOpacity
                      key={option}
                      onPress={() => setSortBy(option)}
                      style={[styles.sortChip, sortBy === option && styles.sortChipActive]}
                    >
                      <Text style={[styles.sortChipText, sortBy === option && styles.sortChipTextActive]}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Occasion Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Occasion:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChips}>
                  {(['all', 'wedding', 'business', 'casual', 'formal'] as OccasionFilter[]).map((occasion) => (
                    <TouchableOpacity
                      key={occasion}
                      onPress={() => setOccasionFilter(occasion)}
                      style={[
                        styles.filterChip,
                        occasionFilter === occasion && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          occasionFilter === occasion && styles.filterChipTextActive,
                        ]}
                      >
                        {occasion.charAt(0).toUpperCase() + occasion.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Style Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Style:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterChips}>
                  {(['all', 'slim-fit', 'regular', 'classic'] as StyleFilter[]).map((style) => (
                    <TouchableOpacity
                      key={style}
                      onPress={() => setStyleFilter(style)}
                      style={[
                        styles.filterChip,
                        styleFilter === style && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          styleFilter === style && styles.filterChipTextActive,
                        ]}
                      >
                        {style.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Instructions */}
              <Text style={styles.instructions}>
                Select a suit style to customize and order
              </Text>

              {filteredSuits.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="shirt-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>No suits found</Text>
                  <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
                </View>
              ) : (
                /* Suit Grid */
                <View style={styles.suitsGrid}>
                  {filteredSuits.map((suit) => (
                    <SuitCard
                      key={suit._id}
                      suit={suit}
                      isSelected={selectedSuit?._id === suit._id}
                      onSelect={() => handleSelectSuit(suit)}
                    />
                  ))}
                </View>
              )}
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
                    {selectedSuit ? 'Customize Selected Suit' : 'Select a Suit'}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  filterLabel: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  sortContainer: {
    marginBottom: spacing.lg,
  },
  sortOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sortChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
  },
  sortChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  sortChipText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    fontWeight: '500',
  },
  sortChipTextActive: {
    color: '#fff',
  },
  filterSection: {
    marginBottom: spacing.lg,
  },
  filterChips: {
    marginTop: spacing.sm,
  },
  recommendationLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  recommendationLoadingText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  filterChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginRight: spacing.sm,
  },
  filterChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
  emptySubtext: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginTop: spacing.xs,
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
    width: '100%',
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
  tailorName: {
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: 4,
  },
  tailorContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  tailorContact: {
    color: colors.textMuted,
    fontSize: 9,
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

export default SuitCatalogScreen;
