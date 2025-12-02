import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

// Mock Data
const MOCK_ORDERS = [
  { id: '1', customer: 'John Doe', item: 'Custom Suit', status: 'In Progress', date: '2023-11-28', price: '$450' },
  { id: '2', customer: 'Jane Smith', item: 'Evening Gown', status: 'Pending', date: '2023-11-29', price: '$850' },
  { id: '3', customer: 'Mike Johnson', item: 'Tuxedo', status: 'Completed', date: '2023-11-25', price: '$600' },
  { id: '4', customer: 'Sarah Williams', item: 'Blazer', status: 'In Progress', date: '2023-11-27', price: '$250' },
];

export default function OrderManagementScreen() {
  const navigation = useNavigation();
  const [orders, setOrders] = useState(MOCK_ORDERS);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return colors.success;
      case 'In Progress': return colors.primary;
      case 'Pending': return colors.error; // Using error color for pending/attention needed
      default: return colors.textMuted;
    }
  };

  const renderOrderItem = ({ item }: { item: typeof MOCK_ORDERS[0] }) => (
    <TouchableOpacity style={styles.orderCard} activeOpacity={0.7}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{item.id}</Text>
        <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.status)}20` }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      
      <View style={styles.orderContent}>
        <View style={styles.orderRow}>
          <Ionicons name="person-outline" size={16} color={colors.textMuted} />
          <Text style={styles.orderText}>{item.customer}</Text>
        </View>
        <View style={styles.orderRow}>
          <Ionicons name="shirt-outline" size={16} color={colors.textMuted} />
          <Text style={styles.orderText}>{item.item}</Text>
        </View>
        <View style={styles.orderRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.textMuted} />
          <Text style={styles.orderText}>{item.date}</Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.orderPrice}>{item.price}</Text>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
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
          <Text style={styles.headerTitle}>Order Management</Text>
          <View style={{ width: 24 }} />
        </View>

        <FlatList
          data={orders}
          renderItem={renderOrderItem}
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
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  listContent: {
    padding: spacing.lg,
  },
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  orderId: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  orderContent: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orderText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.md,
  },
  orderPrice: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
  },
});
