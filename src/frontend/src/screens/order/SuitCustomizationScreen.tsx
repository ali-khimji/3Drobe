import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

type SuitCustomizationNavigationProp = StackNavigationProp<RootStackParamList, 'SuitCustomization'>;

const FABRICS = [
  { id: 'wool', name: 'Italian Wool', price: 850 },
  { id: 'cotton', name: 'Premium Cotton', price: 650 },
  { id: 'linen', name: 'Summer Linen', price: 700 },
];

const COLORS = [
  { id: 'navy', name: 'Navy Blue', hex: '#000080' },
  { id: 'charcoal', name: 'Charcoal Grey', hex: '#36454F' },
  { id: 'black', name: 'Classic Black', hex: '#000000' },
  { id: 'beige', name: 'Sand Beige', hex: '#F5F5DC' },
];

const STYLES = [
  { id: 'slim', name: 'Slim Fit', description: 'Modern, close-fitting cut' },
  { id: 'regular', name: 'Regular Fit', description: 'Classic, comfortable cut' },
  { id: 'relaxed', name: 'Relaxed Fit', description: 'Loose, easy-going cut' },
];

export default function SuitCustomizationScreen() {
  const navigation = useNavigation<SuitCustomizationNavigationProp>();
  const [selectedFabric, setSelectedFabric] = useState(FABRICS[0]);
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0]);

  const handleContinue = () => {
    navigation.navigate('OrderSummary', {
      fabric: selectedFabric,
      color: selectedColor,
      style: selectedStyle,
    });
  };

  const SectionTitle = ({ title }: { title: string }) => (
    <Text style={styles.sectionTitle}>{title}</Text>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Customize Your Suit</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Fabric Selection */}
          <SectionTitle title="Select Fabric" />
          <View style={styles.optionsGrid}>
            {FABRICS.map((fabric) => (
              <TouchableOpacity
                key={fabric.id}
                style={[
                  styles.optionCard,
                  selectedFabric.id === fabric.id && styles.selectedOption,
                ]}
                onPress={() => setSelectedFabric(fabric)}
              >
                <Text style={styles.optionTitle}>{fabric.name}</Text>
                <Text style={styles.optionPrice}>${fabric.price}</Text>
                {selectedFabric.id === fabric.id && (
                  <View style={styles.checkIcon}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Color Selection */}
          <SectionTitle title="Select Color" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
            {COLORS.map((color) => (
              <TouchableOpacity
                key={color.id}
                style={[
                  styles.colorOption,
                  selectedColor.id === color.id && styles.selectedColorOption,
                ]}
                onPress={() => setSelectedColor(color)}
              >
                <View style={[styles.colorCircle, { backgroundColor: color.hex }]} />
                <Text style={styles.colorName}>{color.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Style Selection */}
          <SectionTitle title="Select Fit" />
          <View style={styles.styleList}>
            {STYLES.map((style) => (
              <TouchableOpacity
                key={style.id}
                style={[
                  styles.styleCard,
                  selectedStyle.id === style.id && styles.selectedOption,
                ]}
                onPress={() => setSelectedStyle(style)}
              >
                <View>
                  <Text style={styles.optionTitle}>{style.name}</Text>
                  <Text style={styles.optionDescription}>{style.description}</Text>
                </View>
                {selectedStyle.id === style.id && (
                  <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.totalLabel}>Total Price</Text>
            <Text style={styles.totalPrice}>${selectedFabric.price}</Text>
          </View>
          <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
            <Text style={styles.continueButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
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
