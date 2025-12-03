import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';

// ============ Menu Card Component ============
interface MenuCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}

export function MenuCard({ 
  icon, 
  title, 
  subtitle, 
  onPress, 
  color = colors.primary,
  disabled = false 
}: MenuCardProps) {
  return (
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
}

// ============ Stat Card Component ============
interface StatCardProps {
  title: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  isLoading?: boolean;
}

export function StatCard({ title, value, icon, color, isLoading }: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <View>
        {isLoading ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <Text style={styles.statValue}>{value}</Text>
        )}
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </View>
  );
}

// ============ Dashboard Header Component ============
interface DashboardHeaderProps {
  title: string;
  userName?: string;
  showSettings?: boolean;
  onSettingsPress?: () => void;
}

export function DashboardHeader({ 
  title, 
  userName, 
  showSettings = true,
  onSettingsPress 
}: DashboardHeaderProps) {
  return (
    <View style={styles.dashboardHeader}>
      <View style={styles.headerLeft}>
        {userName && (
          <>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{userName}</Text>
          </>
        )}
        {!userName && <Text style={styles.headerTitle}>{title}</Text>}
      </View>
      {showSettings && onSettingsPress && (
        <TouchableOpacity 
          style={styles.settingsButton}
          onPress={onSettingsPress}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="settings-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ============ Sign Out Button Component ============
interface SignOutButtonProps {
  onPress: () => void;
}

export function SignOutButton({ onPress }: SignOutButtonProps) {
  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress,
        },
      ]
    );
  };

  return (
    <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
      <Ionicons name="log-out-outline" size={20} color={colors.error} />
      <Text style={styles.signOutText}>Sign Out</Text>
    </TouchableOpacity>
  );
}

// ============ Role Badge Component ============
interface RoleBadgeProps {
  role: 'admin' | 'tailor' | 'customer';
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const getConfig = () => {
    switch (role) {
      case 'admin':
        return { color: colors.primary, icon: 'shield-checkmark' as const, label: 'Admin Account' };
      case 'tailor':
        return { color: '#f39c12', icon: 'cut' as const, label: 'Tailor Account' };
      default:
        return null;
    }
  };

  const config = getConfig();
  if (!config) return null;

  return (
    <View style={[styles.roleBadge, { borderColor: config.color }]}>
      <LinearGradient
        colors={[`${config.color}20`, 'transparent']}
        style={styles.roleBadgeGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Ionicons name={config.icon} size={22} color={config.color} />
        <Text style={styles.roleBadgeText}>{config.label}</Text>
      </LinearGradient>
    </View>
  );
}

// ============ Section Title Component ============
interface SectionTitleProps {
  title: string;
  style?: any;
}

export function SectionTitle({ title, style }: SectionTitleProps) {
  return <Text style={[styles.sectionTitle, style]}>{title}</Text>;
}

// ============ App Version Component ============
interface AppVersionProps {
  version?: string;
}

export function AppVersion({ version = '1.0.0' }: AppVersionProps) {
  return <Text style={styles.version}>3Drobe v{version}</Text>;
}

// ============ Styles ============
const styles = StyleSheet.create({
  // Menu Card Styles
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
    fontWeight: typography.semibold as any,
  },
  menuCardSubtitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },

  // Stat Card Styles
  statCard: {
    flex: 1,
    minWidth: 140,
    maxWidth: '48%',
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
    fontWeight: typography.bold as any,
    color: colors.text,
  },
  statTitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },

  // Dashboard Header Styles
  dashboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold as any,
    color: colors.text,
  },
  greeting: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: 2,
  },
  userName: {
    fontSize: typography.xl,
    fontWeight: typography.bold as any,
    color: colors.text,
  },
  settingsButton: {
    padding: spacing.xs,
    backgroundColor: `${colors.primary}15`,
    borderRadius: borderRadius.sm,
  },

  // Sign Out Button Styles
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.xl,
    marginHorizontal: spacing.lg,
    backgroundColor: `${colors.error}10`,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  signOutText: {
    color: colors.error,
    fontSize: typography.md,
    fontWeight: typography.semibold as any,
    marginLeft: spacing.sm,
  },

  // Role Badge Styles
  roleBadge: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  roleBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  roleBadgeText: {
    fontSize: typography.sm,
    color: colors.text,
    fontWeight: typography.medium as any,
  },

  // Section Title Styles
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold as any,
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },

  // App Version Styles
  version: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
});
