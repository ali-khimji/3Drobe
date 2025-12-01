import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useAuth } from '../context/AuthContext';
import SuitAnimation from '../components/SuitAnimation';
import { colors, spacing, typography, shadows, borderRadius } from '../styles/theme';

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

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: signOut,
        },
      ]
    );
  };

  const MenuCard = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    color = colors.primary,
    disabled = false 
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    onPress: () => void;
    color?: string;
    disabled?: boolean;
  }) => (
    <TouchableOpacity 
      style={[styles.menuCard, disabled && styles.menuCardDisabled]} 
      onPress={onPress}
      disabled={disabled}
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
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => navigation.navigate('AccountSettings')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="settings-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Compact Animation Section */}
        <View style={styles.animationContainer}>
          <SuitAnimation compact />
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <LinearGradient
            colors={[hasScan ? '#2ecc7120' : '#ff444420', 'transparent']}
            style={styles.statusGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons 
              name={hasScan ? "checkmark-circle" : "alert-circle"} 
              size={22} 
              color={hasScan ? colors.success : colors.error} 
            />
            <Text style={styles.statusText}>
              {hasScan 
                ? "Your 3D body scan is ready!" 
                : "No body scan yet. Start your first scan!"}
            </Text>
          </LinearGradient>
        </View>

        {/* Menu Section */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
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

          {/* View Measurements - Always enabled for testing */}
          <MenuCard
            icon="analytics-outline"
            title="View Measurements"
            subtitle="See your body measurements"
            onPress={() => navigation.navigate('Measurements')}
            color="#9b59b6"
          />

          {/* Try On Suits - Always enabled for testing */}
          <MenuCard
            icon="shirt-outline"
            title="Try On Suits"
            subtitle="Virtual fitting room"
            onPress={() => navigation.navigate('TryOnSuits')}
            color="#2ecc71"
          />

          {/* Account Settings */}
          <MenuCard
            icon="person-outline"
            title="Account Settings"
            subtitle="Manage your profile"
            onPress={() => navigation.navigate('AccountSettings')}
            color="#e74c3c"
          />

          {/* Admin Dashboard - Temporary Public Access */}
          <MenuCard
            icon="shield-checkmark-outline"
            title="Admin Dashboard"
            subtitle="Manage users and system"
            onPress={() => navigation.navigate('AdminDashboard')}
            color={colors.primary}
          />

          {/* Tailor Dashboard - Temporary Public Access */}
          <MenuCard
            icon="cut-outline"
            title="Tailor Dashboard"
            subtitle="Manage orders and catalog"
            onPress={() => navigation.navigate('TailorDashboard')}
            color="#f39c12"
          />

          {/* Custom Order Flow */}
          <MenuCard
            icon="cart-outline"
            title="Start Custom Order"
            subtitle="Design your perfect suit"
            onPress={() => navigation.navigate('SuitCustomization')}
            color="#2ecc71"
          />
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.version}>3Drobe v1.0.0</Text>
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
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === "ios" ? spacing.sm : spacing.md,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.md,
  },

  headerLeft: {
    flex: 1,
  },

  greeting: {
    fontSize: typography.md,
    color: colors.textSecondary,
  },

  userName: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    marginTop: 2,
  },

  settingsButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
  },

  animationContainer: {
    marginVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    overflow: "hidden",
  },

  statusCard: {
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

  statusText: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.text,
    fontWeight: typography.medium,
  },

  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  menuGrid: {
    gap: spacing.sm,
  },

  menuGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  menuCard: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },

  menuCardDisabled: {
    opacity: 0.5,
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

  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.2)',
  },

  signOutText: {
    color: colors.error,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },

  version: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },

  sectionContent: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    ...shadows.soft,
  },

  button: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },

  buttonText: {
    color: colors.text,
    fontWeight: typography.bold,
  },
});
