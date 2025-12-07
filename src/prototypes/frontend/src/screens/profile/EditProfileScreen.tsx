import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { usersService } from '../../services/usersService';
import FormInput from '../../components/ui/FormInput';
import GlowButton from '../../components/ui/GlowButton';
import { colors, spacing, typography, shadows } from '../../styles/theme';
import { showAlert } from '../../utils/platform';

type EditProfileNavigationProp = StackNavigationProp<RootStackParamList, 'EditProfile'>;

interface ProfileData {
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  preferredColors: string;
  preferredStyles: string;
  formalVsCasual: 'formal' | 'casual' | 'mixed' | '';
}

const STYLE_OPTIONS = [
  { value: '', label: 'Select preference' },
  { value: 'formal', label: 'Formal' },
  { value: 'casual', label: 'Casual' },
  { value: 'mixed', label: 'Mixed' },
];

export default function EditProfileScreen() {
  const navigation = useNavigation<EditProfileNavigationProp>();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    preferredColors: '',
    preferredStyles: '',
    formalVsCasual: '',
  });

  // Load current profile data
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const result = await usersService.getMe();
        if (result.success && result.data) {
          const userData = result.data;
          setProfileData({
            name: userData.name || '',
            phone: userData.profile?.phone || '',
            street: userData.profile?.address?.street || '',
            city: userData.profile?.address?.city || '',
            state: userData.profile?.address?.state || '',
            postalCode: userData.profile?.address?.postalCode || '',
            country: userData.profile?.address?.country || '',
            preferredColors: userData.profile?.stylePreferences?.preferredColors?.join(', ') || '',
            preferredStyles: userData.profile?.stylePreferences?.preferredStyles?.join(', ') || '',
            formalVsCasual: userData.profile?.stylePreferences?.formalVsCasual || '',
          });
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleSave = async () => {
    if (!profileData.name.trim()) {
      showAlert('Error', 'Name is required');
      return;
    }

    setIsSaving(true);
    try {
      // Parse comma-separated values into arrays
      const preferredColors = profileData.preferredColors
        .split(',')
        .map(c => c.trim())
        .filter(c => c.length > 0);
      
      const preferredStyles = profileData.preferredStyles
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const updatePayload: any = {
        name: profileData.name.trim(),
        profile: {
          phone: profileData.phone.trim() || null,
          address: {
            street: profileData.street.trim() || null,
            city: profileData.city.trim() || null,
            state: profileData.state.trim() || null,
            postalCode: profileData.postalCode.trim() || null,
            country: profileData.country.trim() || null,
          },
          stylePreferences: {
            preferredColors: preferredColors.length > 0 ? preferredColors : null,
            preferredStyles: preferredStyles.length > 0 ? preferredStyles : null,
            formalVsCasual: profileData.formalVsCasual || null,
          },
        },
      };

      const result = await usersService.updateMe(updatePayload);
      
      if (result.success) {
        showAlert('Success', 'Profile updated successfully', [
          { 
            text: 'OK', 
            onPress: () => {
              // Use setTimeout to ensure navigation happens after alert dismisses
              setTimeout(() => {
                navigation.goBack();
              }, 100);
            }
          }
        ]);
      } else {
        showAlert('Error', result.error?.message || 'Failed to update profile');
      }
    } catch (error) {
      showAlert('Error', 'An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (field: keyof ProfileData, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LinearGradient
          colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
          style={styles.background}
        />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
        style={styles.background}
      />
      
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color={colors.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Profile</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarContainer}>
              <Ionicons name="person" size={50} color={colors.primary} />
            </View>
            <TouchableOpacity 
              style={styles.changePhotoButton}
              onPress={() => showAlert('Coming Soon', 'Photo upload will be available soon.')}
            >
              <Ionicons name="camera-outline" size={16} color={colors.primary} />
              <Text style={styles.changePhotoText}>Change Photo</Text>
            </TouchableOpacity>
          </View>

          {/* Basic Info Section */}
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <View style={styles.section}>
            <FormInput
              label="Full Name"
              placeholder="Enter your name"
              value={profileData.name}
              onChangeText={(value) => updateField('name', value)}
              autoCapitalize="words"
            />

            <View style={styles.inputSpacer} />
            
            <View style={styles.readOnlyField}>
              <Text style={styles.readOnlyLabel}>Email</Text>
              <Text style={styles.readOnlyValue}>{user?.email}</Text>
              <Text style={styles.readOnlyNote}>Email cannot be changed</Text>
            </View>

            <View style={styles.inputSpacer} />

            <FormInput
              label="Phone Number"
              placeholder="Enter your phone number"
              value={profileData.phone}
              onChangeText={(value) => updateField('phone', value)}
              keyboardType="phone-pad"
            />
          </View>

          {/* Address Section */}
          <Text style={styles.sectionTitle}>Address</Text>
          <View style={styles.section}>
            <FormInput
              label="Street Address"
              placeholder="Enter street address"
              value={profileData.street}
              onChangeText={(value) => updateField('street', value)}
            />

            <View style={styles.inputSpacer} />

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <FormInput
                  label="City"
                  placeholder="City"
                  value={profileData.city}
                  onChangeText={(value) => updateField('city', value)}
                />
              </View>
              <View style={styles.halfInput}>
                <FormInput
                  label="State/Province"
                  placeholder="State"
                  value={profileData.state}
                  onChangeText={(value) => updateField('state', value)}
                />
              </View>
            </View>

            <View style={styles.inputSpacer} />

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <FormInput
                  label="Postal Code"
                  placeholder="Postal code"
                  value={profileData.postalCode}
                  onChangeText={(value) => updateField('postalCode', value)}
                  keyboardType="default"
                />
              </View>
              <View style={styles.halfInput}>
                <FormInput
                  label="Country"
                  placeholder="Country"
                  value={profileData.country}
                  onChangeText={(value) => updateField('country', value)}
                />
              </View>
            </View>
          </View>

          {/* Style Preferences Section */}
          <Text style={styles.sectionTitle}>Style Preferences</Text>
          <View style={styles.section}>
            <FormInput
              label="Preferred Colors"
              placeholder="e.g., navy, charcoal, black"
              value={profileData.preferredColors}
              onChangeText={(value) => updateField('preferredColors', value)}
            />
            <Text style={styles.inputHint}>Separate multiple colors with commas</Text>

            <View style={styles.inputSpacer} />

            <FormInput
              label="Preferred Styles"
              placeholder="e.g., slim-fit, classic, modern"
              value={profileData.preferredStyles}
              onChangeText={(value) => updateField('preferredStyles', value)}
            />
            <Text style={styles.inputHint}>Separate multiple styles with commas</Text>

            <View style={styles.inputSpacer} />

            <Text style={styles.inputLabel}>Formal vs Casual Preference</Text>
            <View style={styles.optionContainer}>
              {STYLE_OPTIONS.filter(o => o.value !== '').map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionButton,
                    profileData.formalVsCasual === option.value && styles.optionButtonSelected,
                  ]}
                  onPress={() => setProfileData(prev => ({ 
                    ...prev, 
                    formalVsCasual: option.value as 'formal' | 'casual' | 'mixed' | ''
                  }))}
                >
                  <Text style={[
                    styles.optionText,
                    profileData.formalVsCasual === option.value && styles.optionTextSelected,
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Save Button */}
          <View style={styles.buttonContainer}>
            <GlowButton
              label={isSaving ? 'Saving...' : 'Save Changes'}
              onPress={handleSave}
              loading={isSaving}
              disabled={isSaving}
            />
          </View>

          {/* Cancel Button */}
          <TouchableOpacity 
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            disabled={isSaving}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: spacing.md,
    fontSize: typography.md,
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
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: `${colors.primary}25`,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.glow,
  },
  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  changePhotoText: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: typography.medium,
    marginLeft: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textMuted,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  inputSpacer: {
    height: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfInput: {
    flex: 1,
  },
  readOnlyField: {
    marginBottom: spacing.sm,
  },
  readOnlyLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    fontWeight: typography.medium,
    marginBottom: spacing.xs,
  },
  readOnlyValue: {
    color: colors.text,
    fontSize: typography.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    overflow: 'hidden',
  },
  readOnlyNote: {
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    fontWeight: typography.medium,
    marginBottom: spacing.sm,
  },
  inputHint: {
    color: colors.textMuted,
    fontSize: typography.xs,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  optionContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  optionButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  optionButtonSelected: {
    backgroundColor: `${colors.primary}20`,
    borderColor: colors.primary,
  },
  optionText: {
    color: colors.textMuted,
    fontSize: typography.sm,
    fontWeight: typography.medium,
  },
  optionTextSelected: {
    color: colors.primary,
  },
  buttonContainer: {
    marginTop: spacing.xl,
  },
  cancelButton: {
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
  },
  cancelText: {
    color: colors.textMuted,
    fontSize: typography.md,
    fontWeight: typography.medium,
  },
});
