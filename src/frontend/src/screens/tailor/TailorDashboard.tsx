import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { ordersService } from '../../services/ordersService';
import SuitAnimation from '../../components/animations/SuitAnimation';
import { 
  MenuCard, 
  StatCard, 
  DashboardHeader, 
  SignOutButton, 
  RoleBadge,
  SectionTitle,
  AppVersion 
} from '../../components/dashboard/DashboardComponents';
import { colors, spacing } from '../../styles/theme';

type TailorDashboardNavigationProp = StackNavigationProp<RootStackParamList, 'TailorDashboard'>;

interface DashboardStats {
  activeOrders: number;
  completedOrders: number;
  isLoading: boolean;
}

export default function TailorDashboard() {
  const navigation = useNavigation<TailorDashboardNavigationProp>();
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    activeOrders: 0,
    completedOrders: 0,
    isLoading: true,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch orders assigned to this tailor
        const allOrders = await ordersService.getTailorOrders();
        const completedOrders = await ordersService.getTailorOrders('completed');
        
        const totalCount = allOrders.data?.length || 0;
        const completedCount = completedOrders.data?.length || 0;
        
        setStats({
          activeOrders: totalCount - completedCount,
          completedOrders: completedCount,
          isLoading: false,
        });
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
        setStats(prev => ({ ...prev, isLoading: false }));
      }
    };

    fetchStats();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />

      <SafeAreaView style={styles.safeArea}>
        {/* Header with greeting and settings */}
        <DashboardHeader 
          title="Tailor Dashboard"
          userName={user?.name}
          onSettingsPress={() => navigation.navigate('AccountSettings')}
        />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Compact Animation Section */}
          <View style={styles.animationContainer}>
            <SuitAnimation compact />
          </View>

          {/* Role Badge */}
          <RoleBadge role="tailor" />

          {/* Stats Overview */}
          <SectionTitle title="Overview" style={styles.sectionTitle} />
          <View style={styles.statsGrid}>
            <StatCard 
              title="Active Orders" 
              value={stats.activeOrders.toLocaleString()} 
              icon="clipboard" 
              color="#4aa8ff" 
              isLoading={stats.isLoading}
            />
            <StatCard 
              title="Completed" 
              value={stats.completedOrders.toLocaleString()} 
              icon="checkmark-circle" 
              color="#2ecc71" 
              isLoading={stats.isLoading}
            />
          </View>

          {/* Management Actions */}
          <SectionTitle title="Management" style={styles.sectionTitle} />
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

          {/* Account Section */}
          <SectionTitle title="Account" style={styles.sectionTitle} />
          <View style={styles.menuGrid}>
            <MenuCard
              icon="person-outline"
              title="Account Settings"
              subtitle="Manage your profile"
              onPress={() => navigation.navigate('AccountSettings')}
              color="#3498db"
            />
          </View>

          {/* Sign Out Button */}
          <SignOutButton onPress={signOut} />

          {/* App Version */}
          <AppVersion />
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  animationContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  sectionTitle: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  menuGrid: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
