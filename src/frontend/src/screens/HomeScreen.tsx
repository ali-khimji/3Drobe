import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
  
  // TODO: This should come from backend/context - placeholder for now
  const [hasScan, setHasScan] = useState(false);

  // Placeholder function to check if user has a scan
  useEffect(() => {
    // TODO: Fetch from backend
    // For now, we'll simulate no scan
    setHasScan(false);
  }, []);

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
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />

      {/* FIX: Wrap scrollable area in flex:1 so web stretches correctly */}
      <View style={{ flex: 1 }}>
      
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
        >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => navigation.navigate('AccountSettings')}
          >
            <Ionicons name="settings-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Animation Section */}
        <View style={styles.animationContainer}>
          <SuitAnimation />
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
              size={24} 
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
        
        <View style={styles.menuGrid}>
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

          {/* View Measurements - Only enabled if has scan */}
          <MenuCard
            icon="analytics-outline"
            title="View Measurements"
            subtitle={hasScan ? "See your body measurements" : "Complete a scan first"}
            onPress={() => navigation.navigate('Measurements')}
            color="#9b59b6"
            disabled={!hasScan}
          />

          {/* Try On Suits */}
          <MenuCard
            icon="shirt-outline"
            title="Try On Suits"
            subtitle={hasScan ? "Virtual fitting room" : "Complete a scan first"}
            onPress={() => navigation.navigate('TryOnSuits')}
            color="#2ecc71"
            disabled={!hasScan}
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
        <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.version}>3Drobe v1.0.0</Text>
      </ScrollView>
    </View>
  </View>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    ...(Platform.OS === "web"
      ? { minHeight: "100%", display: "flex", flexDirection: "column", overflowY: "auto" } // Ensure scrolling on web
      : { minHeight: "100%" }),
  },

  background: {
    ...StyleSheet.absoluteFillObject,
  },

  scrollView: {
    flex: 1, // Ensure ScrollView takes up available space
  },

  scrollContent: {
    padding: spacing.xl,
    paddingTop: Platform.OS === "ios" ? 60 : Platform.OS === "web" ? 30 : 40,
    paddingBottom: 60, // Ensure enough padding for bottom content
    flexGrow: 1, // Allow content to grow and enable scrolling
    ...(Platform.OS === "web" ? { display: "flex", flexDirection: "column" } : {}),
  },

  header: {
    width: "100%",
    marginBottom: spacing.xl,
  },

  headerLeft: {
    marginBottom: spacing.sm,
  },

  greeting: {
    fontSize: typography.lg,
    color: colors.textSecondary,
  },

  userName: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },

  settingsButton: {
    position: "absolute",
    right: 0,
    top: 0,
    padding: spacing.sm,
  },

  animationContainer: {
    width: "100%",
    marginVertical: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: spacing.md,
  },

  section: {
    marginTop: spacing.lg,
  },

  sectionTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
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

  menuCard: {
    borderRadius: 16,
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
    padding: spacing.lg,
    gap: spacing.md,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 14,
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
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusCard: {
    marginVertical: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  statusGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  statusText: {
    flex: 1,
    fontSize: typography.md,
    color: colors.text,
    fontWeight: typography.medium,
  },
  menuGrid: {
    gap: spacing.md,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    paddingVertical: spacing.md,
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
    marginTop: spacing.md,
  },
});
