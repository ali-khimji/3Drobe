import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { suitsService, Suit } from '../../services/suitsService';
import { analyticsService, AnalyticsAction } from '../../services/analyticsService';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

type SuitDetailScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SuitDetail'>;
type SuitDetailScreenRouteProp = RouteProp<RootStackParamList, 'SuitDetail'>;

interface Props {
  navigation: SuitDetailScreenNavigationProp;
  route: SuitDetailScreenRouteProp;
}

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

const getSuitImages = (suit: Suit): any[] => {
  const validImages = suit.images?.filter(img => typeof img === 'string' && img.trim().length > 0);
  if (validImages && validImages.length > 0) return validImages.map(uri => ({ uri }));
  // Try to match by primary color first, fall back to category
  const primaryColor = suit.availableColors?.[0]?.toLowerCase() || '';
  for (const [key, img] of Object.entries(SUIT_IMAGES_BY_COLOR)) {
    if (primaryColor.includes(key)) return [img];
  }
  return [SUIT_IMAGES_BY_CATEGORY[suit.category] || SUIT_IMAGES_BY_CATEGORY['custom']];
};

const getColorHex = (colorName: string): string => {
  const colorMap: { [key: string]: string } = {
    navy: '#1e3a5f',
    charcoal: '#36454f',
    black: '#1a1a2e',
    grey: '#6b7280',
    gray: '#6b7280',
    brown: '#6b4423',
    beige: '#c4a77d',
    blue: '#2563eb',
    white: '#f5f5f5',
    red: '#dc2626',
    green: '#16a34a',
  };
  const lowerName = colorName.toLowerCase();
  for (const [key, value] of Object.entries(colorMap)) {
    if (lowerName.includes(key)) return value;
  }
  return '#4a5568';
};

export default function SuitDetailScreen() {
  const navigation = useNavigation<SuitDetailScreenNavigationProp>();
  const route = useRoute<SuitDetailScreenRouteProp>();
  const { user } = useAuth();
  const [suit, setSuit] = useState<Suit | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedFabric, setSelectedFabric] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);

  const hasScanned = true; // TODO: Check from auth context

  useEffect(() => {
    fetchSuitDetails();
  }, [route.params.suitId]);

  const trackInteraction = async (action: AnalyticsAction) => {
    if (!route.params.suitId) return;
    try {
      await analyticsService.trackInteraction(route.params.suitId, action);
    } catch {
      // Ignore analytics failures
    }
  };

  const fetchSuitDetails = async () => {
    try {
      setLoading(true);
      const result = await suitsService.getSuitById(route.params.suitId);
      if (result.success && result.data) {
        setSuit(result.data);
        if (result.data.availableColors && result.data.availableColors.length > 0) {
          setSelectedColor(result.data.availableColors[0]);
        }
        if (result.data.availableFabrics && result.data.availableFabrics.length > 0) {
          setSelectedFabric(result.data.availableFabrics[0].name);
        }
        if (result.data.availableStyles && result.data.availableStyles.length > 0) {
          setSelectedStyle(result.data.availableStyles[0].name);
        }
        void trackInteraction('view');
      } else {
        Alert.alert('Error', 'Failed to load suit details');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load suit details');
    } finally {
      setLoading(false);
    }
  };

  const handleTryOn = () => {
    if (!hasScanned) {
      Alert.alert('Scan Required', 'Please complete a body scan first to try on suits', [
        { text: 'Cancel', onPress: () => {} },
        { text: 'Scan Now', onPress: () => navigation.navigate('ScanTips') },
      ]);
      return;
    }
    if (suit) {
      void trackInteraction('try_on');
      navigation.navigate('SuitCustomization', { suit });
    }
  };

  const handleOrder = () => {
    if (suit && selectedColor && selectedFabric && selectedStyle) {
      const fabricObj = suit.availableFabrics?.find(f => f.name === selectedFabric);
      const styleObj = suit.availableStyles?.find(s => s.name === selectedStyle);
      if (fabricObj && styleObj) {
        void trackInteraction('add_to_cart');
        navigation.navigate('OrderSummary', {
          suit,
          fabric: {
            id: fabricObj.fabricId || '',
            name: selectedFabric,
            priceModifier: fabricObj.priceModifier || 0,
          },
          color: {
            id: selectedColor,
            name: selectedColor,
            hex: getColorHex(selectedColor),
          },
          style: {
            id: styleObj.styleId || '',
            name: selectedStyle,
            description: styleObj.description || '',
          },
        });
      }
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <LinearGradient
          colors={[colors.background, colors.backgroundDark]}
          style={styles.background}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (!suit) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <LinearGradient
          colors={[colors.background, colors.backgroundDark]}
          style={styles.background}
        />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Suit Details</Text>
            <View style={styles.placeholder} />
          </View>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Suit not found</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }



  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Suit Details</Text>
          <TouchableOpacity onPress={() => Alert.alert('Info', 'Add to wishlist')}>
            <Ionicons name="heart-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Image Carousel */}
          <View style={styles.imageContainer}>
            {(() => {
              const suitImages = getSuitImages(suit);
              const currentImage = suitImages[imageIndex] || suitImages[0];
              return (
                <>
                  <Image
                    source={currentImage}
                    style={styles.imagePreview}
                    resizeMode="cover"
                  />
                  {suitImages.length > 1 && (
                    <View style={styles.imageIndicators}>
                      {suitImages.map((_, index) => (
                        <TouchableOpacity
                          key={index}
                          onPress={() => setImageIndex(index)}
                          style={[
                            styles.indicator,
                            index === imageIndex && styles.indicatorActive,
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </>
              );
            })()}
          </View>

          {/* Suit Info */}
          <View style={styles.infoSection}>
            <Text style={styles.suitName}>{suit.name}</Text>
            <Text style={styles.suitPrice}>${suit.basePrice}</Text>

            {suit.tailor && (
              <View style={styles.tailorInfo}>
                <View style={styles.tailorAvatar}>
                  <Ionicons name="person-circle" size={40} color={colors.primary} />
                </View>
                <View style={styles.tailorDetails}>
                  <Text style={styles.tailorName}>by {suit.tailor.name}</Text>
                  {suit.tailor.email && (
                    <Text style={styles.tailorEmail}>{suit.tailor.email}</Text>
                  )}
                </View>
              </View>
            )}

            {suit.description && (
              <View style={styles.descriptionSection}>
                <Text style={styles.sectionTitle}>Description</Text>
                <Text style={styles.description}>{suit.description}</Text>
              </View>
            )}
          </View>

          {/* Color Selection */}
          {suit.availableColors && suit.availableColors.length > 0 && (
            <View style={styles.selectionSection}>
              <View style={styles.selectionHeader}>
                <Text style={styles.sectionTitle}>Available Colors</Text>
                {selectedColor && (
                  <Text style={styles.selectedValue}>{selectedColor}</Text>
                )}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.colorList}
              >
                {suit.availableColors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: getColorHex(color) },
                      selectedColor === color && styles.colorOptionSelected,
                    ]}
                  >
                    {selectedColor === color && (
                      <Ionicons name="checkmark" size={20} color="#fff" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Fabric Selection */}
          {suit.availableFabrics && suit.availableFabrics.length > 0 && (
            <View style={styles.selectionSection}>
              <View style={styles.selectionHeader}>
                <Text style={styles.sectionTitle}>Fabrics</Text>
                {selectedFabric && (
                  <Text style={styles.selectedValue}>{selectedFabric}</Text>
                )}
              </View>
              <View style={styles.fabricList}>
                {suit.availableFabrics.map((fabric) => (
                  <TouchableOpacity
                    key={fabric.fabricId}
                    onPress={() => setSelectedFabric(fabric.name)}
                    style={[
                      styles.fabricOption,
                      selectedFabric === fabric.name && styles.fabricOptionSelected,
                    ]}
                  >
                    <Text style={styles.fabricName}>{fabric.name}</Text>
                    {fabric.priceModifier > 0 && (
                      <Text style={styles.fabricPrice}>+${fabric.priceModifier}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Style Selection */}
          {suit.availableStyles && suit.availableStyles.length > 0 && (
            <View style={styles.selectionSection}>
              <View style={styles.selectionHeader}>
                <Text style={styles.sectionTitle}>Styles</Text>
                {selectedStyle && (
                  <Text style={styles.selectedValue}>{selectedStyle}</Text>
                )}
              </View>
              <View style={styles.styleList}>
                {suit.availableStyles.map((style) => (
                  <TouchableOpacity
                    key={style.styleId}
                    onPress={() => setSelectedStyle(style.name)}
                    style={[
                      styles.styleOption,
                      selectedStyle === style.name && styles.styleOptionSelected,
                    ]}
                  >
                    <Text style={styles.styleName}>{style.name}</Text>
                    {style.description && (
                      <Text style={styles.styleDesc}>{style.description}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.spacer} />
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.tryOnButton, !hasScanned && styles.tryOnButtonDisabled]}
            onPress={handleTryOn}
            disabled={!hasScanned}
          >
            <LinearGradient
              colors={hasScanned ? [colors.primary, colors.primaryDark] : ['#666', '#555']}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="eye" size={18} color="#fff" />
              <Text style={styles.buttonText}>Try On</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.orderButton} onPress={handleOrder}>
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="cart" size={18} color="#fff" />
              <Text style={styles.buttonText}>Order</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: typography.md,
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
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  imageContainer: {
    marginBottom: spacing.lg,
  },
  imagePreview: {
    height: 280,
    width: '100%',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  imageIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  indicatorActive: {
    backgroundColor: colors.primary,
  },
  infoSection: {
    marginBottom: spacing.lg,
  },
  suitName: {
    fontSize: typography.xl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  suitPrice: {
    fontSize: typography.lg,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  tailorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: spacing.lg,
  },
  tailorAvatar: {
    marginRight: spacing.md,
  },
  tailorDetails: {
    flex: 1,
  },
  tailorName: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
  },
  tailorEmail: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  descriptionSection: {
    marginTop: spacing.lg,
  },
  description: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  selectionSection: {
    marginBottom: spacing.lg,
  },
  selectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
  },
  selectedValue: {
    fontSize: typography.sm,
    color: colors.primary,
    fontWeight: '500',
  },
  colorList: {
    marginRight: -spacing.lg,
  },
  colorOption: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderColor: colors.text,
  },
  fabricList: {
    gap: spacing.sm,
  },
  fabricOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  fabricOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(74, 168, 255, 0.15)',
  },
  fabricName: {
    fontSize: typography.md,
    fontWeight: '500',
    color: colors.text,
  },
  fabricPrice: {
    fontSize: typography.sm,
    color: colors.primary,
    fontWeight: '600',
  },
  styleList: {
    gap: spacing.sm,
  },
  styleOption: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  styleOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(74, 168, 255, 0.15)',
  },
  styleName: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  styleDesc: {
    fontSize: typography.sm,
    color: colors.textSecondary,
  },
  spacer: {
    height: spacing.xl,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  tryOnButton: {
    flex: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  tryOnButtonDisabled: {
    opacity: 0.5,
  },
  orderButton: {
    flex: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  buttonText: {
    fontSize: typography.md,
    fontWeight: '600',
    color: '#fff',
  },
});
