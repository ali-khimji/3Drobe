import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useAuth } from '../context/AuthContext';
import SuitAnimation from '../components/animations/SuitAnimation';
import { 
  MenuCard, 
  DashboardHeader, 
  SignOutButton, 
  SectionTitle,
  AppVersion 
} from '../components/dashboard/DashboardComponents';
import { colors, spacing, borderRadius } from '../styles/theme';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { user, signOut } = useAuth();
  const { width } = useWindowDimensions();
  const isWideScreen = width > 500;
  
  // TODO: This should come from backend/context - placeholder for now
  const [hasScan, setHasScan] = useState(false);

  // Placeholder function to check if user has a scan
  useEffect(() => {
    // TODO: Fetch from backend
    // For now, we'll simulate no scan
    setHasScan(false);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
        {/* Header with greeting and settings */}
        <DashboardHeader 
          title="Home"
          userName={user?.name}
          onSettingsPress={() => navigation.navigate('AccountSettings')}
        />

        {/* Compact Animation Section */}
        <View style={styles.animationContainer}>
          <SuitAnimation compact />
        </View>

        {/* Status Card for scan status */}
        <View style={styles.statusCard}>
          <LinearGradient
            colors={[hasScan ? '#2ecc7120' : '#ff444420', 'transparent']}
            style={styles.statusGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={[styles.statusIcon, { backgroundColor: hasScan ? '#2ecc7120' : '#ff444420' }]}>
              <Text style={styles.statusIconText}>
                {hasScan ? "✓" : "!"}
              </Text>
            </View>
            <Text style={styles.statusText}>
              {hasScan 
                ? "Your 3D body scan is ready!" 
                : "No body scan yet. Start your first scan!"}
            </Text>
          </LinearGradient>
        </View>

        {/* Quick Actions */}
        <SectionTitle title="Quick Actions" style={styles.sectionTitle} />
        
        <View style={[styles.menuGrid, isWideScreen && styles.menuGridWide]}>
          {/* Start New Scan - Only show if no scan */}
          {!hasScan && (
            <MenuCard
              icon="body-outline"
              title="Start New Scan"
              subtitle="Create your 3D body model"
              onPress={() => navigation.navigate('Scanner')}
              color="#4aa8ff"
            />
          )}

          {/* Replace Scan - Only show if has scan */}
          {hasScan && (
            <MenuCard
              icon="refresh-outline"
              title="Replace Scan"
              subtitle="Update your body measurements"
              onPress={() => navigation.navigate('Scanner')}
              color="#f39c12"
            />
          )}

          {/* View Measurements */}
          <MenuCard
            icon="analytics-outline"
            title="View Measurements"
            subtitle="See your body measurements"
            onPress={() => navigation.navigate('Measurements')}
            color="#9b59b6"
          />

          {/* Try On Suits */}
          <MenuCard
            icon="shirt-outline"
            title="Browse Suits"
            subtitle="Find your perfect suit"
            onPress={() => navigation.navigate('SuitCatalog')}
            color="#2ecc71"
          />

          {/* Order History */}
          <MenuCard
            icon="receipt-outline"
            title="My Orders"
            subtitle="View order history"
            onPress={() => navigation.navigate('OrderHistory')}
            color="#3498db"
          />

          {/* Account Settings */}
          <MenuCard
            icon="person-outline"
            title="Account Settings"
            subtitle="Manage your profile"
            onPress={() => navigation.navigate('AccountSettings')}
            color="#e74c3c"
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

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  safeArea: {
    flex: 1,
  },

  background: {
    ...StyleSheet.absoluteFillObject,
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

  statusCard: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },

  statusGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },

  statusIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },

  statusIconText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },

  statusText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },

  sectionTitle: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },

  menuGrid: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },

  menuGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
