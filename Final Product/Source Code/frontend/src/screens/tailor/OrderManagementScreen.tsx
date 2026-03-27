import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { ordersService, Order, OrderStatus } from '../../services/ordersService';
import { showAlert } from '../../utils/platform';
import SuitImage from '../../components/SuitImage';

type OrderManagementNavigationProp = StackNavigationProp<RootStackParamList, 'OrderManagement'>;

const STATUS_OPTIONS: { value: OrderStatus; label: string; color: string }[] = [
  { value: 'pending', label: 'Pending', color: '#f39c12' },
  { value: 'confirmed', label: 'Confirmed', color: '#3498db' },
  { value: 'in-progress', label: 'In Progress', color: '#9b59b6' },
  { value: 'ready', label: 'Ready', color: '#1abc9c' },
  { value: 'completed', label: 'Completed', color: '#27ae60' },
  { value: 'cancelled', label: 'Cancelled', color: '#e74c3c' },
];

const ORDERS_PER_PAGE = 10;

export default function OrderManagementScreen() {
  const navigation = useNavigation<OrderManagementNavigationProp>();

  // Filter state
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  // Data and pagination state
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchOrders = useCallback(async (page: number = 1, replace: boolean = true) => {
    try {
      const result = await ordersService.getTailorOrders({
        status: selectedStatus === 'all' ? undefined : selectedStatus,
        page,
        limit: ORDERS_PER_PAGE,
        customerName: searchQuery || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });

      if (result.success && result.data) {
        const { orders, pagination } = result.data;
        if (replace) {
          setAllOrders(orders);
        } else {
          setAllOrders(prev => [...prev, ...orders]);
        }
        setTotalOrders(pagination.total);
        setCurrentPage(page);
      } else {
        showAlert('Error', result.error?.message || 'Failed to load orders');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load orders');
    }
  }, [selectedStatus, searchQuery, startDate, endDate]);

  useEffect(() => {
    const loadOrders = async () => {
      setIsLoading(true);
      await fetchOrders(1, true);
      setIsLoading(false);
    };
    loadOrders();
  }, [fetchOrders]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchOrders(1, true);
    setIsRefreshing(false);
  };

  const onLoadMore = async () => {
    if (isLoadingMore || currentPage * ORDERS_PER_PAGE >= totalOrders) {
      return;
    }

    setIsLoadingMore(true);
    await fetchOrders(currentPage + 1, false);
    setIsLoadingMore(false);
  };

  const getStatusInfo = (status: OrderStatus) => {
    return STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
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

  const handleViewDetails = (orderId: string) => {
    navigation.navigate('TailorOrderDetail', { orderId });
  };

  const applyFilters = async () => {
    setIsFilterModalVisible(false);
    setCurrentPage(1);
    setIsLoading(true);
    await fetchOrders(1, true);
    setIsLoading(false);
  };

  const clearFilters = async () => {
    setSelectedStatus('all');
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
    setIsLoading(true);
    await fetchOrders(1, true);
    setIsLoading(false);
  };

  const getFilterBadgeCount = () => {
    let count = 0;
    if (selectedStatus !== 'all') count++;
    if (searchQuery) count++;
    if (startDate) count++;
    if (endDate) count++;
    return count;
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const statusInfo = getStatusInfo(item.status);

    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.7}
        onPress={() => handleViewDetails(item._id)}
      >
        <View style={styles.orderHeader}>
          <View style={styles.orderHeaderLeft}>
            <Text style={styles.orderId}>Order #{item._id.slice(-8).toUpperCase()}</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${statusInfo.color}20` }]}>
              <Text style={[styles.statusText, { color: statusInfo.color }]}>
                {statusInfo.label}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>

        <View style={styles.orderContent}>
          <View style={styles.orderPrimaryRow}>
            <SuitImage suit={item.suit || {}} style={styles.orderSuitPreview} resizeMode="contain" />
            <View style={styles.orderPrimaryText}>
              <View style={styles.orderRow}>
                <Ionicons name="person-outline" size={16} color={colors.textMuted} />
                <Text style={styles.orderText} numberOfLines={1}>
                  {item.customer?.name || 'Customer'}
                </Text>
              </View>
              <View style={styles.orderRow}>
                <Ionicons name="shirt-outline" size={16} color={colors.textMuted} />
                <Text style={styles.orderText} numberOfLines={1}>
                  {item.suit?.name || 'Suit'}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.orderRow}>
            <Ionicons name="calendar-outline" size={16} color={colors.textMuted} />
            <Text style={styles.orderText}>{formatDate(item.createdAt)}</Text>
          </View>
        </View>

        <View style={styles.orderFooter}>
          <Text style={styles.orderPrice}>{formatPrice(item.totalPrice)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFilterChip = (status: OrderStatus | 'all', label: string) => {
    const isActive = selectedStatus === status;
    return (
      <TouchableOpacity
        style={[styles.filterChip, isActive && styles.filterChipActive]}
        onPress={() => {
          setSelectedStatus(status);
          setCurrentPage(1);
        }}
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

  const filterBadgeCount = getFilterBadgeCount();
  const totalPages = Math.ceil(totalOrders / ORDERS_PER_PAGE);
  const hasMore = currentPage < totalPages;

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
          <TouchableOpacity
            onPress={() => setIsFilterModalVisible(true)}
            style={styles.filterButton}
          >
            <Ionicons name="funnel-outline" size={24} color={colors.text} />
            {filterBadgeCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{filterBadgeCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Status Filter Chips */}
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

        {/* Orders List with Pagination */}
        <FlatList
          data={allOrders}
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
          onEndReached={onEndReached => {
            if (hasMore && !isLoadingMore) {
              onLoadMore();
            }
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No orders found</Text>
              {filterBadgeCount > 0 && (
                <TouchableOpacity
                  onPress={clearFilters}
                  style={styles.clearFiltersButton}
                >
                  <Text style={styles.clearFiltersButtonText}>Clear filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          ListFooterComponent={
            isLoadingMore ? (
              <ActivityIndicator size="small" color={colors.primary} style={styles.loadMoreSpinner} />
            ) : hasMore ? (
              <TouchableOpacity
                style={styles.loadMoreButton}
                onPress={onLoadMore}
                disabled={isLoadingMore}
              >
                <Text style={styles.loadMoreButtonText}>Load More</Text>
              </TouchableOpacity>
            ) : allOrders.length > 0 ? (
              <Text style={styles.endOfListText}>
                Showing {allOrders.length} of {totalOrders} orders
              </Text>
            ) : null
          }
        />

        {/* Filter Modal */}
        <Modal
          visible={isFilterModalVisible}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setIsFilterModalVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <SafeAreaView style={styles.filterModalContent}>
              <View style={styles.filterModalHeader}>
                <TouchableOpacity onPress={() => setIsFilterModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.filterModalTitle}>Advanced Filters</Text>
                <View style={{ width: 24 }} />
              </View>

              <ScrollView
                style={styles.filterModalScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.filterModalScrollContent}
              >
                {/* Status Filter */}
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Status</Text>
                  <View style={styles.filterOptions}>
                    {['all', ...STATUS_OPTIONS.map(s => s.value)].map(status => (
                      <TouchableOpacity
                        key={status}
                        style={[
                          styles.filterOption,
                          selectedStatus === status && styles.filterOptionActive,
                        ]}
                        onPress={() => setSelectedStatus(status as OrderStatus | 'all')}
                      >
                        <View
                          style={[
                            styles.filterOptionRadio,
                            selectedStatus === status && styles.filterOptionRadioActive,
                          ]}
                        />
                        <Text
                          style={[
                            styles.filterOptionText,
                            selectedStatus === status && styles.filterOptionTextActive,
                          ]}
                        >
                          {status === 'all' ? 'All Statuses' : STATUS_OPTIONS.find(s => s.value === status)?.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Customer Search */}
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Search by Customer</Text>
                  <TextInput
                    style={styles.filterInput}
                    placeholder="Customer name..."
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>

                {/* Date Range Filter */}
                <View style={styles.filterSection}>
                  <Text style={styles.filterSectionTitle}>Date Range</Text>

                  <View style={styles.dateInputSection}>
                    <Text style={styles.dateLabel}>From:</Text>
                    <TextInput
                      style={styles.filterInput}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.textMuted}
                      value={startDate}
                      onChangeText={setStartDate}
                    />
                  </View>

                  <View style={styles.dateInputSection}>
                    <Text style={styles.dateLabel}>To:</Text>
                    <TextInput
                      style={styles.filterInput}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.textMuted}
                      value={endDate}
                      onChangeText={setEndDate}
                    />
                  </View>
                </View>
              </ScrollView>

              {/* Filter Actions */}
              <View style={styles.filterModalActions}>
                <TouchableOpacity
                  style={styles.filterActionButton}
                  onPress={clearFilters}
                >
                  <Text style={styles.filterActionButtonText}>Clear All</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterActionButton, styles.filterActionButtonPrimary]}
                  onPress={applyFilters}
                >
                  <Text style={styles.filterActionButtonTextPrimary}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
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
  filterButton: {
    padding: spacing.xs,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: typography.xs,
    fontWeight: typography.bold,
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
    paddingBottom: spacing.lg,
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
  orderHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
  orderPrimaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  orderPrimaryText: {
    flex: 1,
    gap: spacing.sm,
  },
  orderSuitPreview: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceLight,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orderText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    flex: 1,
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
    paddingHorizontal: spacing.lg,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
  clearFiltersButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  clearFiltersButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  loadMoreButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  loadMoreButtonText: {
    color: colors.primary,
    fontWeight: typography.semibold,
  },
  loadMoreSpinner: {
    marginVertical: spacing.md,
  },
  endOfListText: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.sm,
    marginVertical: spacing.lg,
  },
  // Filter Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filterModalContent: {
    flex: 1,
  },
  filterModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  filterModalTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  filterModalScroll: {
    flex: 1,
  },
  filterModalScrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.lg,
  },
  filterSection: {
    marginBottom: spacing.xl,
  },
  filterSectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  filterOptions: {
    gap: spacing.md,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surfaceLight,
  },
  filterOptionActive: {
    backgroundColor: `${colors.primary}20`,
    borderColor: colors.primary,
  },
  filterOptionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderLight,
    marginRight: spacing.md,
  },
  filterOptionRadioActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterOptionText: {
    fontSize: typography.md,
    color: colors.text,
  },
  filterOptionTextActive: {
    color: colors.primary,
    fontWeight: typography.bold,
  },
  filterInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    fontSize: typography.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  dateInputSection: {
    marginBottom: spacing.md,
  },
  dateLabel: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: spacing.xs,
    fontWeight: typography.semibold,
  },
  filterModalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  filterActionButton: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  filterActionButtonPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterActionButtonText: {
    color: colors.text,
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  filterActionButtonTextPrimary: {
    color: '#fff',
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
});
