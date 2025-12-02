import React from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

type TailorDashboardNavigationProp = StackNavigationProp<RootStackParamList, 'TailorDashboard'>;

export default function TailorDashboard() {
  const navigation = useNavigation<TailorDashboardNavigationProp>();

  const MenuCard = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    color = colors.primary 
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    onPress: () => void;
    color?: string;
  }) => (
    <TouchableOpacity 
      style={styles.menuCard} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={[`${color}20`, `${color}05`]}
        style={styles.menuCardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={[styles.iconContainer, { backgroundColor: `${color}25` }]}>
          <Ionicons name={icon} size={28} color={color} />
        </View>
        <View style={styles.menuCardContent}>
          <Text style={[styles.menuCardTitle, { color }]}>{title}</Text>
          <Text style={styles.menuCardSubtitle}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </LinearGradient>
    </TouchableOpacity>
  );

  const StatCard = ({ title, value, icon, color }: { title: string, value: string, icon: keyof typeof Ionicons.glyphMap, color: string }) => (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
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
          <Text style={styles.headerTitle}>Tailor Dashboard</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Stats Overview */}
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard title="Active Orders" value="8" icon="clipboard" color="#4aa8ff" />
            <StatCard title="Completed" value="124" icon="checkmark-circle" color="#2ecc71" />
            <StatCard title="Revenue" value="$4.2k" icon="cash" color="#f39c12" />
            <StatCard title="Rating" value="4.8" icon="star" color="#9b59b6" />
          </View>

          {/* Management Actions */}
          <Text style={styles.sectionTitle}>Management</Text>
          <View style={styles.menuGrid}>
            <MenuCard
              icon="list-outline"
              title="Order Management"
              subtitle="View and update assigned orders"
              onPress={() => navigation.navigate('OrderManagement')}
              color="#4aa8ff"
            />
            <MenuCard
              icon="shirt-outline"
              title="Catalog Management"
              subtitle="Manage your fabrics and styles"
              onPress={() => navigation.navigate('CatalogManagement')}
              color="#f39c12"
            />
          </View>
        </ScrollView>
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
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  statValue: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  statTitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  menuGrid: {
    gap: spacing.md,
  },
  menuCard: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  menuCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuCardContent: {
    flex: 1,
  },
  menuCardTitle: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
  menuCardSubtitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
});
