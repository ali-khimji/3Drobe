import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { ordersService, Order, OrderStatus, UpdateOrderStatusData } from '../../services/ordersService';
import { showAlert } from '../../utils/platform';

const STATUS_OPTIONS: { value: OrderStatus; label: string; color: string }[] = [
  { value: 'pending', label: 'Pending', color: '#f39c12' },
  { value: 'confirmed', label: 'Confirmed', color: '#3498db' },
  { value: 'in-progress', label: 'In Progress', color: '#9b59b6' },
  { value: 'ready', label: 'Ready', color: '#1abc9c' },
  { value: 'completed', label: 'Completed', color: '#27ae60' },
  { value: 'cancelled', label: 'Cancelled', color: '#e74c3c' },
];

export default function OrderManagementScreen() {
  const navigation = useNavigation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<OrderStatus | 'all'>('all');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus | null>(null);
  const [tailorNotes, setTailorNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const result = await ordersService.getTailorOrders();
      if (result.success && result.data) {
        setOrders(result.data);
      } else {
        showAlert('Error', result.error?.message || 'Failed to load orders');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load orders');
    }
  }, []);

  useEffect(() => {
    const loadOrders = async () => {
      setIsLoading(true);
      await fetchOrders();
      setIsLoading(false);
    };
    loadOrders();
  }, [fetchOrders]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchOrders();
    setIsRefreshing(false);
  };

  const getStatusInfo = (status: OrderStatus) => {
    return STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
  };

  const getFilteredOrders = () => {
    if (selectedFilter === 'all') return orders;
    return orders.filter(order => order.status === selectedFilter);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatPrice = (price: number) => {
    return `$${price.toFixed(2)}`;
  };

  const handleOpenStatusModal = (order: Order) => {
    setSelectedOrder(order);
    setNewStatus(order.status);
    setTailorNotes(order.tailorNotes || '');
    setIsModalVisible(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !newStatus) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateOrderStatusData = {
        status: newStatus,
        tailorNotes: tailorNotes.trim() || undefined,
      };

      const result = await ordersService.updateOrderStatus(selectedOrder._id, updateData);
      
      if (result.success && result.data) {
        setOrders(orders.map(o => o._id === selectedOrder._id ? result.data! : o));
        setIsModalVisible(false);
        setSelectedOrder(null);
        showAlert('Success', 'Order status updated successfully');
      } else {
        showAlert('Error', result.error?.message || 'Failed to update order status');
      }
    } catch (error) {
      showAlert('Error', 'Failed to update order status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const statusInfo = getStatusInfo(item.status);
    
    return (
      <TouchableOpacity 
        style={styles.orderCard} 
        activeOpacity={0.7}
        onPress={handleOpenStatusModal.bind(null, item)}
      >
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order #{item._id.slice(-8).toUpperCase()}</Text>
          <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}20` }]}>
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>
        
        <View style={styles.orderContent}>
          <View style={styles.orderRow}>
            <Ionicons name="person-outline" size={16} color={colors.textMuted} />
            <Text style={styles.orderText}>{item.customer?.name || 'Customer'}</Text>
          </View>
          <View style={styles.orderRow}>
            <Ionicons name="shirt-outline" size={16} color={colors.textMuted} />
            <Text style={styles.orderText}>{item.suit?.name || 'Suit'}</Text>
          </View>
          <View style={styles.orderRow}>
            <Ionicons name="color-palette-outline" size={16} color={colors.textMuted} />
            <Text style={styles.orderText}>
              {item.selectedFabric.name} • {item.selectedStyle.name}
            </Text>
          </View>
          <View style={styles.orderRow}>
            <Ionicons name="calendar-outline" size={16} color={colors.textMuted} />
            <Text style={styles.orderText}>{formatDate(item.createdAt)}</Text>
          </View>
        </View>

        <View style={styles.orderFooter}>
          <Text style={styles.orderPrice}>{formatPrice(item.totalPrice)}</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderFilterChip = (filter: OrderStatus | 'all', label: string) => {
    const isActive = selectedFilter === filter;
    return (
      <TouchableOpacity
        style={[styles.filterChip, isActive && styles.filterChipActive]}
        onPress={() => setSelectedFilter(filter)}
      >
        <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
          style={styles.background}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Management</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Filter Chips */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
          contentContainerStyle={styles.filterContent}
        >
          {renderFilterChip('all', 'All')}
          {renderFilterChip('pending', 'Pending')}
          {renderFilterChip('confirmed', 'Confirmed')}
          {renderFilterChip('in-progress', 'In Progress')}
          {renderFilterChip('ready', 'Ready')}
          {renderFilterChip('completed', 'Completed')}
        </ScrollView>

        <FlatList
          data={getFilteredOrders()}
          renderItem={renderOrderItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No orders found</Text>
            </View>
          }
        />

        {/* Update Status Modal */}
        <Modal
          visible={isModalVisible}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setIsModalVisible(false)}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContent}>
              <ScrollView 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.modalTitle}>Update Order Status</Text>
                
                {selectedOrder && (
                  <View style={styles.orderSummary}>
                    <Text style={styles.summaryText}>
                      Order #{selectedOrder._id.slice(-8).toUpperCase()}
                    </Text>
                    <Text style={styles.summaryCustomer}>
                      {selectedOrder.customer?.name} • {selectedOrder.suit?.name}
                    </Text>
                  </View>
                )}

                <Text style={styles.inputLabel}>New Status</Text>
                <View style={styles.statusOptions}>
                  {STATUS_OPTIONS.filter(s => s.value !== 'cancelled').map((status) => (
                    <TouchableOpacity
                      key={status.value}
                      style={[
                        styles.statusOption,
                        newStatus === status.value && { 
                          backgroundColor: `${status.color}20`,
                          borderColor: status.color,
                        },
                      ]}
                      onPress={() => setNewStatus(status.value)}
                    >
                      <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                      <Text style={[
                        styles.statusOptionText,
                        newStatus === status.value && { color: status.color },
                      ]}>
                        {status.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Notes for Customer (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={tailorNotes}
                  onChangeText={setTailorNotes}
                  placeholder="Add any notes about the order..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={3}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalButtonCancel}
                    onPress={() => setIsModalVisible(false)}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalButtonSave, isSubmitting && styles.buttonDisabled]}
                    onPress={handleUpdateStatus}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.modalButtonTextSave}>Update Status</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: spacing.md,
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
  filterContainer: {
    maxHeight: 50,
  },
  filterContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 20,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.textMuted,
    fontSize: typography.sm,
  },
  filterChipTextActive: {
    color: '#fff',
    fontWeight: typography.semibold,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.xxl,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  orderSummary: {
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
  },
  summaryText: {
    color: colors.text,
    fontWeight: typography.semibold,
  },
  summaryCustomer: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginTop: spacing.xs,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  statusOptions: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  statusOptionText: {
    color: colors.text,
    fontSize: typography.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  modalButtonCancel: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
    minHeight: 48,
  },
  modalButtonTextCancel: {
    color: colors.text,
    fontWeight: typography.semibold,
  },
  modalButtonSave: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 48,
  },
  modalButtonTextSave: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
