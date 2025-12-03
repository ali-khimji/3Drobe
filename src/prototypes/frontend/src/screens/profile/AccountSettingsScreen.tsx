import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography, shadows } from '../../styles/theme';
import { showAlert } from '../../utils/platform';
import { usersService } from '../../services/usersService';

type AccountSettingsNavigationProp = StackNavigationProp<RootStackParamList, 'AccountSettings'>;

export default function AccountSettingsScreen() {
  const navigation = useNavigation<AccountSettingsNavigationProp>();
  const { user, signOut } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = () => {
    showAlert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setIsDeleting(true);
            try {
              const result = await usersService.deleteMe();
              if (result.success) {
                showAlert('Account Deleted', 'Your account has been permanently deleted.', [
                  { 
                    text: 'OK', 
                    onPress: () => {
                      signOut();
                    }
                  }
                ]);
              } else {
                showAlert('Error', result.error?.message || 'Failed to delete account');
              }
            } catch (error: any) {
              showAlert('Error', error.message || 'Failed to delete account');
            } finally {
              setIsDeleting(false);
            }
          }
        },
      ]
    );
  };

  const handleSignOut = () => {
    showAlert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: () => {
            signOut();
          }
        },
      ]
    );
  };

  const SettingsItem = ({ 
    icon, 
    title, 
    subtitle,
    onPress, 
    color = colors.text,
    showArrow = true,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    onPress: () => void;
    color?: string;
    showArrow?: boolean;
  }) => (
    <TouchableOpacity style={styles.settingsItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.settingsIconContainer, { backgroundColor: `${colors.primary}20` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={styles.settingsContent}>
        <Text style={[styles.settingsTitle, { color }]}>{title}</Text>
        {subtitle && <Text style={styles.settingsSubtitle}>{subtitle}</Text>}
      </View>
      {showArrow && <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={40} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name || 'User'}</Text>
            <Text style={styles.profileEmail}>{user?.email || 'email@example.com'}</Text>
          </View>
        </View>

        {/* Account Section */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.settingsSection}>
          <SettingsItem
            icon="person-outline"
            title="Edit Profile"
            subtitle="Change your name and photo"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="mail-outline"
            title="Email"
            subtitle={user?.email}
            onPress={() => showAlert('Coming Soon', 'Email change will be available soon.')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="lock-closed-outline"
            title="Change Password"
            subtitle="Update your password"
            onPress={() => navigation.navigate('ChangePassword')}
          />
        </View>

        {/* Preferences Section */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.settingsSection}>
          <SettingsItem
            icon="notifications-outline"
            title="Notifications"
            subtitle="Manage notification settings"
            onPress={() => showAlert('Coming Soon', 'Notifications settings will be available soon.')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="color-palette-outline"
            title="Appearance"
            subtitle="Theme and display options"
            onPress={() => showAlert('Coming Soon', 'Appearance settings will be available soon.')}
          />
        </View>

        {/* Support Section */}
        <Text style={styles.sectionTitle}>Support</Text>
        <View style={styles.settingsSection}>
          <SettingsItem
            icon="help-circle-outline"
            title="Help & FAQ"
            onPress={() => showAlert('Coming Soon', 'Help center will be available soon.')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="document-text-outline"
            title="Privacy Policy"
            onPress={() => showAlert('Coming Soon', 'Privacy policy will be available soon.')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="information-circle-outline"
            title="Terms of Service"
            onPress={() => showAlert('Coming Soon', 'Terms of service will be available soon.')}
          />
        </View>

        {/* Danger Zone */}
        <Text style={styles.sectionTitle}>Danger Zone</Text>
        <View style={styles.settingsSection}>
          <SettingsItem
            icon="trash-outline"
            title="Delete Account"
            subtitle="Permanently delete your account"
            onPress={handleDeleteAccount}
            color={colors.error}
            showArrow={false}
          />
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={22} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Version */}
        <Text style={styles.version}>3Drobe v1.0.0</Text>
      </ScrollView>

      {/* Loading Overlay */}
      {isDeleting && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Deleting account...</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    minHeight: '100%',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: Platform.OS === 'ios' ? 60 : Platform.OS === 'web' ? 30 : 40,
    paddingBottom: 60,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  avatarContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: `${colors.primary}25`,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.glow,
  },
  profileInfo: {
    flex: 1,
    marginLeft: spacing.lg,
  },
  profileName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  profileEmail: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textMuted,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  settingsSection: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  settingsIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  settingsTitle: {
    fontSize: typography.md,
    fontWeight: typography.medium,
  },
  settingsSubtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginLeft: 68,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    paddingVertical: spacing.lg,
    backgroundColor: `${colors.error}15`,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  signOutText: {
    color: colors.error,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
  version: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: spacing.xl,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    minWidth: 200,
  },
  loadingText: {
    color: colors.text,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
});
