import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { usersService } from '../../services/usersService';
import { useAuth } from '../../context/AuthContext';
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
import { showAlert } from '../../utils/platform';

type AdminDashboardNavigationProp = StackNavigationProp<RootStackParamList, 'AdminDashboard'>;

interface DashboardStats {
  totalUsers: number;
  activeTailors: number;
  isLoading: boolean;
}

export default function AdminDashboard() {
  const navigation = useNavigation<AdminDashboardNavigationProp>();
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeTailors: 0,
    isLoading: true,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch all users count (no role filter = all users)
        const allUsersResult = await usersService.getAllUsers({ limit: 1 });
        const tailorsResult = await usersService.getAllUsers({ role: 'tailor', limit: 1 });
        
        setStats({
          totalUsers: allUsersResult.data?.pagination?.total || 0,
          activeTailors: tailorsResult.data?.pagination?.total || 0,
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
          title="Admin Dashboard"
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
          <RoleBadge role="admin" />

          {/* Stats Overview */}
          <SectionTitle title="Overview" style={styles.sectionTitle} />
          <View style={styles.statsGrid}>
            <StatCard 
              title="Total Users" 
              value={stats.totalUsers.toLocaleString()} 
              icon="people" 
              color="#4aa8ff" 
              isLoading={stats.isLoading}
            />
            <StatCard 
              title="Active Tailors" 
              value={stats.activeTailors.toLocaleString()} 
              icon="cut" 
              color="#f39c12" 
              isLoading={stats.isLoading}
            />
          </View>

          {/* Management Actions */}
          <SectionTitle title="Management" style={styles.sectionTitle} />
          <View style={styles.menuGrid}>
            <MenuCard
              icon="people-outline"
              title="User Management"
              subtitle="View, disable, or delete users"
              onPress={() => navigation.navigate('UserManagement')}
              color="#4aa8ff"
            />
            <MenuCard
              icon="cut-outline"
              title="Tailor Management"
              subtitle="Create and manage tailor accounts"
              onPress={() => navigation.navigate('TailorManagement')}
              color="#f39c12"
            />
            <MenuCard
              icon="analytics-outline"
              title="System Analytics"
              subtitle="View detailed system reports"
              onPress={() => showAlert('Coming Soon', 'System analytics and reporting will be available in a future update.')}
              color="#9b59b6"
            />
            <MenuCard
              icon="settings-outline"
              title="System Settings"
              subtitle="Configure global application settings"
              onPress={() => showAlert('Coming Soon', 'System settings will be available in a future update.')}
              color="#e74c3c"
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
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  menuGrid: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
