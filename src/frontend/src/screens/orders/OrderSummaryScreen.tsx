import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { ordersService, CreateOrderData } from '../../services/ordersService';

type OrderSummaryRouteProp = RouteProp<RootStackParamList, 'OrderSummary'>;
type OrderSummaryNavigationProp = StackNavigationProp<RootStackParamList, 'OrderSummary'>;

export default function OrderSummaryScreen() {
  const navigation = useNavigation<OrderSummaryNavigationProp>();
  const route = useRoute<OrderSummaryRouteProp>();
  const { suit, fabric, color, style } = route.params;
  const [loading, setLoading] = useState(false);

  const tailoringFee = 150;
  const fabricPrice = fabric.priceModifier || 0;
  const subtotal = suit.basePrice + fabricPrice;
  const total = subtotal + tailoringFee;

  const handlePlaceOrder = async () => {
    setLoading(true);
    try {
      const orderData: CreateOrderData = {
        suitTemplateId: suit._id,
        measurementId: 'temp-measurement-id', // TODO: Get from user's saved measurements
        selectedFabric: {
          fabricId: fabric.id,
          name: fabric.name,
          priceModifier: fabric.priceModifier,
        },
        selectedStyle: {
          styleId: style.id,
          name: style.name,
          priceModifier: 0,
        },
        selectedColor: {
          colorId: color.id,
          name: color.name,
          hexCode: color.hex,
        },
        customizations: {
          specialInstructions: '',
        },
        deliveryAddress: {
          // TODO: Get from user's saved address or input
          street: '',
          city: '',
          state: '',
          postalCode: '',
          country: '',
        },
      };

      const result = await ordersService.createOrder(orderData);
      if (result.success && result.data) {
        navigation.navigate('OrderConfirmation', { orderId: result.data._id });
      } else {
        Alert.alert('Error', result.error?.message || 'Failed to place order. Please try again.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const SummaryItem = ({ label, value, subtext }: { label: string, value: string, subtext?: string }) => (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <View style={styles.summaryValueContainer}>
        <Text style={styles.summaryValue}>{value}</Text>
        {subtext && <Text style={styles.summarySubtext}>{subtext}</Text>}
      </View>
    </View>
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
          <Text style={styles.headerTitle}>Order Summary</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{suit.name}</Text>
            <Text style={styles.tailorInfo}>
              by {suit.tailor?.name || 'Expert Tailor'}
            </Text>
            <View style={styles.divider} />
            <SummaryItem 
              label="Fabric" 
              value={fabric.name} 
              subtext={fabricPrice > 0 ? `+$${fabricPrice}` : 'Included'} 
            />
            <SummaryItem label="Color" value={color.name} />
            <SummaryItem label="Fit Style" value={style.name} subtext={style.description} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Measurements</Text>
            <View style={styles.measurementInfo}>
              <Ionicons name="scan-circle-outline" size={24} color={colors.primary} />
              <Text style={styles.measurementText}>Using your saved 3D Body Scan</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Summary</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Base Price</Text>
              <Text style={styles.rowValue}>${suit.basePrice}</Text>
            </View>
            {fabricPrice > 0 && (
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Fabric Upgrade</Text>
                <Text style={styles.rowValue}>+${fabricPrice}</Text>
              </View>
            )}
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Tailoring Fee</Text>
              <Text style={styles.rowValue}>${tailoringFee}</Text>
            </View>
            <View style={[styles.row, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>${total}</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.placeOrderButton, loading && styles.buttonDisabled]} 
            onPress={handlePlaceOrder}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Text style={styles.placeOrderText}>Place Order</Text>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
              </>
            )}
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  tailorInfo: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  summaryItem: {
    marginBottom: spacing.md,
  },
  summaryLabel: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginBottom: 2,
  },
  summaryValueContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: typography.md,
    color: colors.text,
    fontWeight: typography.medium,
  },
  summarySubtext: {
    fontSize: typography.sm,
    color: colors.primary,
  },
  measurementInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceLight,
    padding: spacing.md,
    borderRadius: borderRadius.sm,
  },
  measurementText: {
    color: colors.text,
    fontSize: typography.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  rowLabel: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  rowValue: {
    color: colors.text,
    fontSize: typography.sm,
    fontWeight: typography.medium,
  },
  totalRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    marginBottom: 0,
  },
  totalLabel: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.bold,
  },
  totalValue: {
    color: colors.primary,
    fontSize: typography.xl,
    fontWeight: typography.bold,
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
  },
  placeOrderButton: {
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  placeOrderText: {
    color: '#fff',
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
});
