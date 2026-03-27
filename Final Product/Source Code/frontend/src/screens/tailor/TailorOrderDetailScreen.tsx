import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { ordersService, Order, OrderStatus } from '../../services/ordersService';
import { showAlert } from '../../utils/platform';
import SuitImage from '../../components/SuitImage';

type TailorOrderDetailNavigationProp = StackNavigationProp<RootStackParamList, 'TailorOrderDetail'>;
type TailorOrderDetailRouteProp = RouteProp<RootStackParamList, 'TailorOrderDetail'>;

const STATUS_OPTIONS: { value: OrderStatus; label: string; color: string }[] = [
  { value: 'pending', label: 'Pending', color: '#f39c12' },
  { value: 'confirmed', label: 'Confirmed', color: '#3498db' },
  { value: 'in-progress', label: 'In Progress', color: '#9b59b6' },
  { value: 'ready', label: 'Ready', color: '#1abc9c' },
  { value: 'completed', label: 'Completed', color: '#27ae60' },
  { value: 'cancelled', label: 'Cancelled', color: '#e74c3c' },
];

interface DetailSectionProps {
  title: string;
  children: React.ReactNode;
}

const DetailSection: React.FC<DetailSectionProps> = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionContent}>{children}</View>
  </View>
);

interface DetailRowProps {
  label: string;
  value: string;
  icon?: string;
}

const DetailRow: React.FC<DetailRowProps> = ({ label, value, icon }) => (
  <View style={styles.detailRow}>
    {icon && <Ionicons name={icon as any} size={16} color={colors.textMuted} style={styles.rowIcon} />}
    <View style={styles.rowContent}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  </View>
);

export default function TailorOrderDetailScreen() {
  const navigation = useNavigation<TailorOrderDetailNavigationProp>();
  const route = useRoute<TailorOrderDetailRouteProp>();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [newStatus, setNewStatus] = useState<OrderStatus | null>(null);
  const [tailorNotes, setTailorNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadOrder();
  }, []);

  const loadOrder = async () => {
    try {
      setIsLoading(true);
      const result = await ordersService.getOrderById(orderId);
      if (result.success && result.data) {
        setOrder(result.data);
        setNewStatus(result.data.status);
        setTailorNotes(result.data.tailorNotes || '');
      } else {
        showAlert('Error', result.error?.message || 'Failed to load order');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load order');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!order || !newStatus) return;

    setIsSubmitting(true);
    try {
      const result = await ordersService.updateOrderStatus(order._id, {
        status: newStatus,
        tailorNotes: tailorNotes.trim() || undefined,
      });

      if (result.success && result.data) {
        setOrder(result.data);
        setIsModalVisible(false);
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

  const getStatusColor = (status: OrderStatus) => {
    return STATUS_OPTIONS.find(s => s.value === status)?.color || '#95a5a6';
  };

  const getStatusLabel = (status: OrderStatus) => {
    return STATUS_OPTIONS.find(s => s.value === status)?.label || status;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: number) => {
    return `$${price.toFixed(2)}`;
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
          <Text style={styles.loadingText}>Loading order details...</Text>
        </View>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
          style={styles.background}
        />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Order Details</Text>
            <View style={{ width: 24 }} />
          </View>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Order not found</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.retryButtonText}>Go Back</Text>
            </TouchableOpacity>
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order #{order._id.slice(-8).toUpperCase()}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Status Overview */}
          <View style={[styles.statusCard, { borderLeftColor: getStatusColor(order.status) }]}>
            <View style={styles.statusCardContent}>
              <Text style={styles.statusLabel}>Current Status</Text>
              <View style={styles.statusBadgeContainer}>
                <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(order.status)}20` }]}>
                  <View style={[styles.statusDot, { backgroundColor: getStatusColor(order.status) }]} />
                  <Text style={[styles.statusBadgeText, { color: getStatusColor(order.status) }]}>
                    {getStatusLabel(order.status)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => setIsModalVisible(true)}
                >
                  <Ionicons name="pencil-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Customer Information */}
          <DetailSection title="Customer Information">
            <DetailRow
              icon="person-outline"
              label="Name"
              value={order.customer?.name || 'N/A'}
            />
            <DetailRow
              icon="mail-outline"
              label="Email"
              value={order.customer?.email || 'N/A'}
            />
          </DetailSection>

          {/* Suit Details */}
          <DetailSection title="Suit Details">
            <SuitImage suit={order.suit || {}} style={styles.suitPreview} resizeMode="contain" />
            <DetailRow
              icon="shirt-outline"
              label="Suit Name"
              value={order.suit?.name || 'N/A'}
            />
            <DetailRow
              icon="color-palette-outline"
              label="Fabric"
              value={order.selectedFabric.name}
            />
            <DetailRow
              icon="star-outline"
              label="Style"
              value={order.selectedStyle.name}
            />
            <DetailRow
              label="Color"
              value={order.selectedColor}
            />
          </DetailSection>

          {/* Customizations */}
          {order.customizations && (
            Object.values(order.customizations).some(v => v) && (
              <DetailSection title="Customizations">
                {order.customizations.lapelType && (
                  <DetailRow label="Lapel Type" value={order.customizations.lapelType} />
                )}
                {order.customizations.buttonStyle && (
                  <DetailRow label="Button Style" value={order.customizations.buttonStyle} />
                )}
                {order.customizations.pocketStyle && (
                  <DetailRow label="Pocket Style" value={order.customizations.pocketStyle} />
                )}
                {order.customizations.ventType && (
                  <DetailRow label="Vent Type" value={order.customizations.ventType} />
                )}
                {order.customizations.liningOption && (
                  <DetailRow label="Lining" value={order.customizations.liningOption} />
                )}
                {order.customizations.specialInstructions && (
                  <View style={styles.detailRow}>
                    <View style={styles.rowContent}>
                      <Text style={styles.label}>Special Instructions</Text>
                      <Text style={[styles.value, { marginTop: spacing.xs }]}>
                        {order.customizations.specialInstructions}
                      </Text>
                    </View>
                  </View>
                )}
              </DetailSection>
            )
          )}

          {/* Pricing */}
          <DetailSection title="Pricing">
            <DetailRow label="Base Price" value={formatPrice(order.basePrice)} />
            <DetailRow label="Fabric Modifier" value={formatPrice(order.selectedFabric.priceModifier)} />
            <DetailRow label="Style Modifier" value={formatPrice(order.selectedStyle.priceModifier)} />
            <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: colors.borderLight, paddingTop: spacing.md }]}>
              <View style={styles.rowContent}>
                <Text style={[styles.label, { fontWeight: typography.bold }]}>Total Price</Text>
                <Text style={[styles.value, { fontSize: typography.lg, fontWeight: typography.bold, color: colors.primary }]}>
                  {formatPrice(order.totalPrice)}
                </Text>
              </View>
            </View>
          </DetailSection>

          {/* Delivery Information */}
          <DetailSection title="Delivery Information">
            <DetailRow
              label="Street"
              value={order.deliveryAddress.street}
            />
            <DetailRow
              label="City"
              value={`${order.deliveryAddress.city}, ${order.deliveryAddress.state}`}
            />
            <DetailRow
              label="Postal Code"
              value={order.deliveryAddress.postalCode}
            />
            <DetailRow
              label="Country"
              value={order.deliveryAddress.country}
            />
            {order.estimatedDelivery && (
              <DetailRow
                icon="calendar-outline"
                label="Estimated Delivery"
                value={formatDate(order.estimatedDelivery)}
              />
            )}
          </DetailSection>

          {/* Tailor Notes */}
          {order.tailorNotes && (
            <DetailSection title="Tailor Notes">
              <Text style={styles.notes}>{order.tailorNotes}</Text>
            </DetailSection>
          )}

          {/* Customer Notes */}
          {order.customerNotes && (
            <DetailSection title="Customer Notes">
              <Text style={styles.notes}>{order.customerNotes}</Text>
            </DetailSection>
          )}

          {/* Payment Information */}
          <DetailSection title="Payment Information">
            <DetailRow
              label="Status"
              value={order.paymentInfo?.paymentStatus || 'N/A'}
            />
            <DetailRow
              label="Method"
              value={order.paymentInfo?.paymentMethod || 'N/A'}
            />
          </DetailSection>

          {/* Order Timeline / Status History */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <DetailSection title="Order Timeline">
              {order.statusHistory.map((history, index) => (
                <View key={index} style={styles.timelineItem}>
                  <View style={styles.timelineDot} />
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineHeader}>
                      <View style={[styles.timelineStatusBadge, { backgroundColor: `${getStatusColor(history.status)}20` }]}>
                        <Text style={[styles.timelineStatusText, { color: getStatusColor(history.status) }]}>
                          {getStatusLabel(history.status)}
                        </Text>
                      </View>
                      <Text style={styles.timelineDate}>
                        {formatDate(history.changedAt)}
                      </Text>
                    </View>
                    {history.notes && (
                      <Text style={styles.timelineNotes}>{history.notes}</Text>
                    )}
                  </View>
                </View>
              ))}
            </DetailSection>
          )}

          {/* Order Dates */}
          <DetailSection title="Order Dates">
            <DetailRow
              icon="time-outline"
              label="Created"
              value={formatDate(order.createdAt)}
            />
            <DetailRow
              icon="time-outline"
              label="Last Updated"
              value={formatDate(order.updatedAt)}
            />
          </DetailSection>
        </ScrollView>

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

                <Text style={styles.inputLabel}>New Status</Text>
                <View style={styles.statusOptions}>
                  {STATUS_OPTIONS.map((status) => (
                    <TouchableOpacity
                      key={status.value}
                      style={[
                        styles.statusOption,
                        newStatus === status.value && {
                          backgroundColor: `${status.color}20`,
                          borderColor: status.color,
                          borderWidth: 2,
                        },
                      ]}
                      onPress={() => setNewStatus(status.value)}
                    >
                      <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                      <Text
                        style={[
                          styles.statusOptionText,
                          newStatus === status.value && { color: status.color, fontWeight: typography.bold },
                        ]}
                      >
                        {status.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.inputLabel}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={tailorNotes}
                  onChangeText={setTailorNotes}
                  placeholder="Add notes about this status update..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  errorText: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginBottom: spacing.md,
  },
  retryButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  statusCardContent: {
    flex: 1,
  },
  statusLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.xs,
  },
  statusBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  statusBadgeText: {
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
  editButton: {
    padding: spacing.sm,
    marginLeft: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  sectionContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: 'hidden',
  },
  suitPreview: {
    width: '100%',
    height: 200,
    backgroundColor: colors.surfaceLight,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  rowIcon: {
    marginRight: spacing.md,
    marginTop: 2,
  },
  rowContent: {
    flex: 1,
  },
  label: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  value: {
    fontSize: typography.md,
    color: colors.text,
    fontWeight: typography.semibold,
  },
  notes: {
    fontSize: typography.sm,
    color: colors.text,
    lineHeight: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    marginRight: spacing.md,
    marginTop: spacing.xs,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timelineStatusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
  },
  timelineStatusText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  timelineDate: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  timelineNotes: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    fontWeight: typography.semibold,
  },
  input: {
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  textArea: {
    minHeight: 100,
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
  statusOptionText: {
    color: colors.text,
    fontSize: typography.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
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
