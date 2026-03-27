import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, SelectedFabric, SelectedStyle, SelectedColor } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { Fabric, Style } from '../../services/suitsService';
import SuitImage from '../../components/SuitImage';

type SuitCustomizationNavigationProp = StackNavigationProp<RootStackParamList, 'SuitCustomization'>;
type SuitCustomizationRouteProp = RouteProp<RootStackParamList, 'SuitCustomization'>;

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
  return '#4a5568'; // default gray
};

export default function SuitCustomizationScreen() {
  const navigation = useNavigation<SuitCustomizationNavigationProp>();
  const route = useRoute<SuitCustomizationRouteProp>();
  const { suit } = route.params;

  const fabrics = suit.availableFabrics || [];
  const suitColors = suit.availableColors || [];
  const styles_list = suit.availableStyles || [];

  // Convert to selectable format with fallbacks
  const availableFabrics: SelectedFabric[] = useMemo(() => 
    fabrics.length > 0 
      ? fabrics.map((f: Fabric, idx: number) => ({ 
          id: f.fabricId || `fabric-${idx}`, 
          name: f.name, 
          priceModifier: f.priceModifier || 0 
        }))
      : [
          { id: 'wool', name: 'Italian Wool', priceModifier: 100 },
          { id: 'cotton', name: 'Premium Cotton', priceModifier: 0 },
          { id: 'linen', name: 'Summer Linen', priceModifier: 50 },
        ],
    [fabrics]
  );

  const availableColors: SelectedColor[] = useMemo(() => 
    suitColors.length > 0 
      ? suitColors.map((colorName: string, idx: number) => ({ 
          id: `color-${idx}`, 
          name: colorName, 
          hex: getColorHex(colorName) 
        }))
      : [
          { id: 'navy', name: 'Navy Blue', hex: '#1e3a5f' },
          { id: 'charcoal', name: 'Charcoal Grey', hex: '#36454f' },
          { id: 'black', name: 'Classic Black', hex: '#1a1a2e' },
        ],
    [suitColors]
  );

  const availableStyles: SelectedStyle[] = useMemo(() => 
    styles_list.length > 0 
      ? styles_list.map((s: Style, idx: number) => ({ 
          id: s.styleId || `style-${idx}`, 
          name: s.name, 
          description: s.description || 'Classic tailoring' 
        }))
      : [
          { id: 'slim', name: 'Slim Fit', description: 'Modern, close-fitting cut' },
          { id: 'regular', name: 'Regular Fit', description: 'Classic, comfortable cut' },
          { id: 'relaxed', name: 'Relaxed Fit', description: 'Loose, easy-going cut' },
        ],
    [styles_list]
  );

  const [selectedFabric, setSelectedFabric] = useState<SelectedFabric>(availableFabrics[0]);
  const [selectedColor, setSelectedColor] = useState<SelectedColor>(availableColors[0]);
  const [selectedStyle, setSelectedStyle] = useState<SelectedStyle>(availableStyles[0]);

  const totalPrice = suit.basePrice + (selectedFabric.priceModifier || 0);

  const handleContinue = () => {
    navigation.navigate('OrderSummary', {
      suit,
      fabric: selectedFabric,
      color: selectedColor,
      style: selectedStyle,
    });
  };

  const SectionTitle = ({ title }: { title: string }) => (
    <Text style={customStyles.sectionTitle}>{title}</Text>
  );

  return (
    <View style={customStyles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={customStyles.background}
      />

      <SafeAreaView style={customStyles.safeArea}>
        <View style={customStyles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={customStyles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={customStyles.headerTitle}>Customize Your Suit</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={customStyles.scrollView}
          contentContainerStyle={customStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Selected Suit Info */}
          <View style={customStyles.suitInfoCard}>
            <SuitImage suit={suit} style={customStyles.suitPreview} resizeMode="contain" />
            <Text style={customStyles.suitName}>{suit.name}</Text>
            <Text style={customStyles.tailorInfo}>
              by {suit.tailor?.name || 'Expert Tailor'}
            </Text>
            {suit.tailor?.email && (
              <View style={customStyles.tailorContactRow}>
                <Ionicons name="mail-outline" size={14} color={colors.textMuted} />
                <Text style={customStyles.tailorContactText}>{suit.tailor.email}</Text>
              </View>
            )}
            {suit.tailor?.phone && (
              <View style={customStyles.tailorContactRow}>
                <Ionicons name="call-outline" size={14} color={colors.textMuted} />
                <Text style={customStyles.tailorContactText}>{suit.tailor.phone}</Text>
              </View>
            )}
            {suit.tailor?.address?.city && (
              <View style={customStyles.tailorContactRow}>
                <Ionicons name="location-outline" size={14} color={colors.textMuted} />
                <Text style={customStyles.tailorContactText}>
                  {[suit.tailor.address.city, suit.tailor.address.state, suit.tailor.address.country]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            )}
            <Text style={customStyles.basePrice}>Base Price: ${suit.basePrice}</Text>
          </View>

          {/* Fabric Selection */}
          <SectionTitle title="Select Fabric" />
          <View style={customStyles.optionsGrid}>
            {availableFabrics.map((fabric) => (
              <TouchableOpacity
                key={fabric.id}
                style={[
                  customStyles.optionCard,
                  selectedFabric.id === fabric.id && customStyles.selectedOption,
                ]}
                onPress={() => setSelectedFabric(fabric)}
              >
                <Text style={customStyles.optionTitle}>{fabric.name}</Text>
                <Text style={customStyles.optionPrice}>
                  {fabric.priceModifier > 0 ? `+$${fabric.priceModifier}` : 'Included'}
                </Text>
                {selectedFabric.id === fabric.id && (
                  <View style={customStyles.checkIcon}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Color Selection */}
          <SectionTitle title="Select Color" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={customStyles.colorScroll}>
            {availableColors.map((color) => (
              <TouchableOpacity
                key={color.id}
                style={[
                  customStyles.colorOption,
                  selectedColor.id === color.id && customStyles.selectedColorOption,
                ]}
                onPress={() => setSelectedColor(color)}
              >
                <View style={[customStyles.colorCircle, { backgroundColor: color.hex }]}>
                  {selectedColor.id === color.id && (
                    <Ionicons name="checkmark" size={20} color="#fff" />
                  )}
                </View>
                <Text style={customStyles.colorName}>{color.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Style Selection */}
          <SectionTitle title="Select Fit" />
          <View style={customStyles.styleList}>
            {availableStyles.map((style) => (
              <TouchableOpacity
                key={style.id}
                style={[
                  customStyles.styleCard,
                  selectedStyle.id === style.id && customStyles.selectedOption,
                ]}
                onPress={() => setSelectedStyle(style)}
              >
                <View>
                  <Text style={customStyles.optionTitle}>{style.name}</Text>
                  <Text style={customStyles.optionDescription}>{style.description}</Text>
                </View>
                {selectedStyle.id === style.id && (
                  <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={customStyles.footer}>
          <View style={customStyles.priceContainer}>
            <Text style={customStyles.totalLabel}>Total Price</Text>
            <Text style={customStyles.totalPrice}>${totalPrice}</Text>
          </View>
          <TouchableOpacity style={customStyles.continueButton} onPress={handleContinue}>
            <Text style={customStyles.continueButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const customStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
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
    borderBottomColor: colors.borderLight,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 100,
  },
  suitInfoCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  suitPreview: {
    width: '100%',
    height: 220,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceLight,
    alignSelf: 'center',
  },
  suitName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: 4,
  },
  tailorInfo: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  tailorContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  tailorContactText: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  basePrice: {
    fontSize: typography.md,
    color: colors.primary,
    fontWeight: typography.semibold,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  optionCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    position: 'relative',
  },
  selectedOption: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(74, 168, 255, 0.1)',
  },
  optionTitle: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.text,
    marginBottom: 4,
  },
  optionPrice: {
    fontSize: typography.sm,
    color: colors.primary,
    fontWeight: typography.bold,
  },
  checkIcon: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
  },
  colorScroll: {
    marginBottom: spacing.xl,
  },
  colorOption: {
    alignItems: 'center',
    marginRight: spacing.lg,
    opacity: 0.7,
  },
  selectedColorOption: {
    opacity: 1,
  },
  colorCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginBottom: spacing.xs,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorName: {
    fontSize: typography.xs,
    color: colors.text,
  },
  styleList: {
    gap: spacing.md,
  },
  styleCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionDescription: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.backgroundDark,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceContainer: {
    justifyContent: 'center',
  },
  totalLabel: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  totalPrice: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  continueButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  continueButtonText: {
    color: '#fff',
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
});
