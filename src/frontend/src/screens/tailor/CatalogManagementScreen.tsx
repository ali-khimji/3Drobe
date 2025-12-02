import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

// Mock Data
const MOCK_CATALOG = [
  { id: '1', name: 'Italian Wool Suit', category: 'Suits', price: '$850', stock: 'In Stock' },
  { id: '2', name: 'Silk Tie Collection', category: 'Accessories', price: '$45', stock: 'Low Stock' },
  { id: '3', name: 'Cotton Dress Shirt', category: 'Shirts', price: '$120', stock: 'In Stock' },
  { id: '4', name: 'Leather Oxfords', category: 'Shoes', price: '$350', stock: 'Out of Stock' },
];

export default function CatalogManagementScreen() {
  const navigation = useNavigation();
  const [items, setItems] = useState(MOCK_CATALOG);

  const getStockColor = (stock: string) => {
    switch (stock) {
      case 'In Stock': return colors.success;
      case 'Low Stock': return colors.primary; // Warning color would be better but using primary for now
      case 'Out of Stock': return colors.error;
      default: return colors.textMuted;
    }
  };

  const renderCatalogItem = ({ item }: { item: typeof MOCK_CATALOG[0] }) => (
    <TouchableOpacity style={styles.itemCard} activeOpacity={0.7}>
      <View style={styles.itemIcon}>
        <Ionicons name="shirt" size={24} color={colors.text} />
      </View>
      
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemCategory}>{item.category}</Text>
        <Text style={[styles.itemStock, { color: getStockColor(item.stock) }]}>{item.stock}</Text>
      </View>

      <View style={styles.itemPriceContainer}>
        <Text style={styles.itemPrice}>{item.price}</Text>
        <TouchableOpacity style={styles.editButton}>
          <Ionicons name="create-outline" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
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
          <Text style={styles.headerTitle}>Catalog Management</Text>
          <TouchableOpacity style={styles.addButton}>
            <Ionicons name="add" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={items}
          renderItem={renderCatalogItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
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
  addButton: {
    padding: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
  },
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  listContent: {
    padding: spacing.lg,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  itemIcon: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.text,
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginBottom: 4,
  },
  itemStock: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  itemPriceContainer: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  itemPrice: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
  },
  editButton: {
    padding: spacing.xs,
  },
});
