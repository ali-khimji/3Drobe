import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  StatusBar,
  Modal,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import { usersService, User, CreateTailorData } from '../../services/usersService';
import FormInput from '../../components/ui/FormInput';
import { showAlert } from '../../utils/platform';
import { isPasswordValid } from '../../components/ui/PasswordRequirements';

type TabType = 'active' | 'pending';

export default function TailorManagementScreen() {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [tailors, setTailors] = useState<User[]>([]);
  const [pendingTailors, setPendingTailors] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [viewingTailor, setViewingTailor] = useState<User | null>(null);
  
  // New Tailor Form State
  const [newTailorName, setNewTailorName] = useState('');
  const [newTailorEmail, setNewTailorEmail] = useState('');
  const [newTailorPassword, setNewTailorPassword] = useState('');
  const [newTailorConfirmPassword, setNewTailorConfirmPassword] = useState('');
  const [newTailorPhone, setNewTailorPhone] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const fetchTailors = useCallback(async () => {
    try {
      const result = await usersService.getAllUsers({ role: 'tailor' });
      if (result.success && result.data) {
        const all = result.data.users;
        setTailors(all.filter(t => t.accountStatus !== 'pending'));
        setPendingTailors(all.filter(t => t.accountStatus === 'pending'));
      } else {
        showAlert('Error', result.error?.message || 'Failed to load tailors');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load tailors');
    }
  }, []);

  useEffect(() => {
    const loadTailors = async () => {
      setIsLoading(true);
      await fetchTailors();
      setIsLoading(false);
    };
    loadTailors();
  }, [fetchTailors]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchTailors();
    setIsRefreshing(false);
  };

  const currentList = activeTab === 'pending' ? pendingTailors : tailors;
  const filteredTailors = currentList.filter(tailor =>
    tailor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tailor.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => {
    setNewTailorName('');
    setNewTailorEmail('');
    setNewTailorPassword('');
    setNewTailorConfirmPassword('');
    setNewTailorPhone('');
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: { [key: string]: string } = {};

    if (!newTailorName.trim()) {
      errors.name = 'Name is required';
    }

    if (!newTailorEmail.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newTailorEmail)) {
      errors.email = 'Invalid email format';
    }

    if (!newTailorPassword) {
      errors.password = 'Password is required';
    } else if (!isPasswordValid(newTailorPassword)) {
      errors.password = 'Password does not meet requirements';
    }

    if (!newTailorConfirmPassword) {
      errors.confirmPassword = 'Please confirm password';
    } else if (newTailorPassword !== newTailorConfirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddTailor = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const tailorData: CreateTailorData = {
        name: newTailorName.trim(),
        email: newTailorEmail.trim().toLowerCase(),
        password: newTailorPassword,
        phone: newTailorPhone.trim() || undefined,
      };

      const result = await usersService.createTailor(tailorData);
      
      if (result.success && result.data) {
        setTailors([result.data, ...tailors]);
        setIsModalVisible(false);
        resetForm();
        showAlert(
          'Success', 
          `Tailor account created successfully! An email with login credentials has been sent to ${tailorData.email}`
        );
      } else {
        showAlert('Error', result.error?.message || 'Failed to create tailor account');
      }
    } catch (error) {
      showAlert('Error', 'Failed to create tailor account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (tailor: User) => {
    const isActive = tailor.accountStatus === 'active';
    const newStatus = isActive ? 'suspended' : 'active';
    
    showAlert(
      `Confirm ${isActive ? 'Suspend' : 'Activate'}`,
      `Are you sure you want to ${isActive ? 'suspend' : 'activate'} this tailor account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: async () => {
            try {
              const result = isActive 
                ? await usersService.suspendUser(tailor._id)
                : await usersService.activateUser(tailor._id);

              if (result.success && result.data) {
                setTailors(tailors.map(t => t._id === tailor._id ? result.data! : t));
              } else {
                showAlert('Error', result.error?.message || 'Failed to update tailor status');
              }
            } catch (error) {
              showAlert('Error', 'Failed to update tailor status');
            }
          }
        }
      ]
    );
  };

  const handleDeleteTailor = (tailor: User) => {
    showAlert(
      'Delete Tailor',
      'Are you sure you want to delete this tailor account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await usersService.deleteUser(tailor._id);
              if (result.success) {
                setTailors(tailors.filter(t => t._id !== tailor._id));
                showAlert('Success', 'Tailor account deleted');
              } else {
                showAlert('Error', result.error?.message || 'Failed to delete tailor');
              }
            } catch (error) {
              showAlert('Error', 'Failed to delete tailor');
            }
          }
        }
      ]
    );
  };

  const handleApproveTailor = (tailor: User) => {
    showAlert(
      'Approve Tailor',
      `Approve ${tailor.name}'s tailor account? They will be able to log in and receive an email notification.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            try {
              const result = await usersService.approveTailor(tailor._id);
              if (result.success && result.data) {
                setPendingTailors(prev => prev.filter(t => t._id !== tailor._id));
                setTailors(prev => [result.data!, ...prev]);
                showAlert('Success', `${tailor.name}'s account has been approved.`);
              } else {
                showAlert('Error', result.error?.message || 'Failed to approve tailor');
              }
            } catch (error) {
              showAlert('Error', 'Failed to approve tailor');
            }
          },
        },
      ]
    );
  };

  const handleRejectTailor = (tailor: User) => {
    showAlert(
      'Reject Tailor',
      `Reject and remove ${tailor.name}'s tailor application? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await usersService.rejectTailor(tailor._id);
              if (result.success) {
                setPendingTailors(prev => prev.filter(t => t._id !== tailor._id));
                showAlert('Done', `${tailor.name}'s application has been rejected.`);
              } else {
                showAlert('Error', result.error?.message || 'Failed to reject tailor');
              }
            } catch (error) {
              showAlert('Error', 'Failed to reject tailor');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return colors.success;
      case 'suspended': return colors.error;
      case 'pending': return colors.warning;
      default: return colors.textMuted;
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'suspended': return 'Suspended';
      case 'deleted': return 'Deleted';
      case 'pending': return 'Pending';
      default: return status;
    }
  };

  const handleViewTailor = (tailor: User) => {
    setViewingTailor(tailor);
    setViewModalVisible(true);
  };

  const renderTailorItem = ({ item }: { item: User }) => (
    <View style={styles.tailorCard}>
      <TouchableOpacity
        style={styles.tailorInfo}
        onPress={() => handleViewTailor(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatar}>
          <Ionicons name="cut" size={20} color="#fff" />
        </View>
        <View style={styles.tailorDetails}>
          <Text style={styles.tailorName}>{item.name}</Text>
          <Text style={styles.tailorEmail}>{item.email}</Text>
          {item.profile?.phone && (
            <Text style={styles.tailorPhone}>{item.profile.phone}</Text>
          )}
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.accountStatus)}20` }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.accountStatus) }]}>
              {getStatusDisplay(item.accountStatus)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonSecondary]}
          onPress={handleToggleStatus.bind(null, item)}
        >
          <Ionicons
            name={item.accountStatus === 'active' ? "ban-outline" : "checkmark-circle-outline"}
            size={20}
            color={item.accountStatus === 'active' ? colors.error : colors.success}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonDanger]}
          onPress={handleDeleteTailor.bind(null, item)}
        >
          <Ionicons name="trash-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPendingItem = ({ item }: { item: User }) => (
    <View style={styles.tailorCard}>
      <TouchableOpacity
        style={styles.tailorInfo}
        onPress={() => handleViewTailor(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.avatar, { backgroundColor: colors.warning }]}>
          <Ionicons name="time-outline" size={20} color="#fff" />
        </View>
        <View style={styles.tailorDetails}>
          <Text style={styles.tailorName}>{item.name}</Text>
          <Text style={styles.tailorEmail}>{item.email}</Text>
          <View style={[styles.statusBadge, { backgroundColor: `${colors.warning}20` }]}>
            <Text style={[styles.statusText, { color: colors.warning }]}>Pending Approval</Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: `${colors.success}15` }]}
          onPress={() => handleApproveTailor(item)}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonDanger]}
          onPress={() => handleRejectTailor(item)}
        >
          <Ionicons name="close-circle-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[colors.background, colors.backgroundDark, colors.backgroundDarker]}
          style={styles.background}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading tailors...</Text>
        </View>
      </View>
    );
  }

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
          <Text style={styles.headerTitle}>Tailor Management</Text>
          <TouchableOpacity onPress={() => setIsModalVisible(true)} style={styles.addButton}>
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search tailors..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'active' && styles.tabActive]}
            onPress={() => setActiveTab('active')}
          >
            <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
              Active ({tailors.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'pending' && styles.tabActive]}
            onPress={() => setActiveTab('pending')}
          >
            <Text style={[styles.tabText, activeTab === 'pending' && styles.tabTextActive]}>
              Pending ({pendingTailors.length})
            </Text>
            {pendingTailors.length > 0 && (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{pendingTailors.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <FlatList
          data={filteredTailors}
          renderItem={activeTab === 'pending' ? renderPendingItem : renderTailorItem}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name={activeTab === 'pending' ? "time-outline" : "cut-outline"}
                size={48}
                color={colors.textMuted}
              />
              <Text style={styles.emptyText}>
                {activeTab === 'pending' ? 'No pending requests' : 'No tailors found'}
              </Text>
              {activeTab === 'active' && (
                <TouchableOpacity
                  style={styles.emptyAddButton}
                  onPress={() => setIsModalVisible(true)}
                >
                  <Text style={styles.emptyAddButtonText}>Add First Tailor</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />

        {/* Add Tailor Modal */}
        <Modal
          visible={isModalVisible}
          animationType="slide"
          transparent={false}
          onRequestClose={() => {
            setIsModalVisible(false);
            resetForm();
          }}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContent}>
              <ScrollView 
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.modalScrollContent}
              >
                <Text style={styles.modalTitle}>Add New Tailor</Text>
                <Text style={styles.modalSubtitle}>
                  Create a tailor account. Login credentials will be emailed to them.
                </Text>
                
                <FormInput
                  label="Business/Tailor Name *"
                  placeholder="e.g. Elite Tailors"
                  value={newTailorName}
                  onChangeText={setNewTailorName}
                  error={formErrors.name}
                />
                
                <FormInput
                  label="Email *"
                  placeholder="contact@example.com"
                  value={newTailorEmail}
                  onChangeText={setNewTailorEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={formErrors.email}
                />
                
                <FormInput
                  label="Password *"
                  placeholder="Min 8 chars with uppercase, lowercase, number, special char"
                  value={newTailorPassword}
                  onChangeText={setNewTailorPassword}
                  secureTextEntry
                  error={formErrors.password}
                />

                <FormInput
                  label="Confirm Password *"
                  placeholder="Re-enter password"
                  value={newTailorConfirmPassword}
                  onChangeText={setNewTailorConfirmPassword}
                  secureTextEntry
                  error={formErrors.confirmPassword}
                />

                <FormInput
                  label="Phone (Optional)"
                  placeholder="+1-555-123-4567"
                  value={newTailorPhone}
                  onChangeText={setNewTailorPhone}
                  keyboardType="phone-pad"
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={styles.modalButtonCancel}
                    onPress={() => {
                      setIsModalVisible(false);
                      resetForm();
                    }}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.modalButtonAdd, isSubmitting && styles.buttonDisabled]}
                    onPress={handleAddTailor}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.modalButtonTextAdd}>Create Tailor</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* View Tailor Details Modal */}
        <Modal
          animationType="fade"
          transparent={false}
          visible={viewModalVisible}
          onRequestClose={() => setViewModalVisible(false)}
        >
          <View style={styles.viewModalOverlay}>
            <View style={styles.viewModalContent}>
              <View style={styles.viewModalHeader}>
                <Text style={styles.viewModalTitle}>Tailor Details</Text>
                <TouchableOpacity onPress={() => setViewModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              
              <ScrollView 
                style={styles.viewModalScrollView} 
                contentContainerStyle={styles.viewModalScrollContent}
                showsVerticalScrollIndicator={true}
              >
                {/* Avatar and Basic Info */}
                <View style={styles.tailorProfileHeader}>
                  <View style={styles.viewModalAvatar}>
                    <Ionicons name="cut" size={32} color="#fff" />
                  </View>
                  <Text style={styles.viewModalName}>{viewingTailor?.name}</Text>
                  <Text style={styles.viewModalEmail}>{viewingTailor?.email}</Text>
                  <View style={[
                    styles.viewModalStatusBadge,
                    { backgroundColor: `${getStatusColor(viewingTailor?.accountStatus || 'active')}20` }
                  ]}>
                    <Text style={[
                      styles.viewStatusText,
                      { color: getStatusColor(viewingTailor?.accountStatus || 'active') }
                    ]}>
                      {getStatusDisplay(viewingTailor?.accountStatus || '')}
                    </Text>
                  </View>
                </View>

                {/* Account Info Section */}
                <Text style={styles.sectionLabel}>Account Information</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Role</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.role}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Email Verified</Text>
                    <Text style={[styles.infoValue, { color: viewingTailor?.isEmailVerified ? colors.success : colors.error }]}>
                      {viewingTailor?.isEmailVerified ? 'Yes' : 'No'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Last Login</Text>
                    <Text style={styles.infoValue}>
                      {viewingTailor?.lastLogin ? new Date(viewingTailor.lastLogin).toLocaleDateString() : 'Never'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Created</Text>
                    <Text style={styles.infoValue}>
                      {viewingTailor?.createdAt ? new Date(viewingTailor.createdAt).toLocaleDateString() : '-'}
                    </Text>
                  </View>
                </View>

                {/* Contact Info Section */}
                <Text style={styles.sectionLabel}>Contact Information</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Phone</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.phone || 'Not provided'}</Text>
                  </View>
                </View>

                {/* Address Section */}
                <Text style={styles.sectionLabel}>Address</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Street</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.address?.street || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>City</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.address?.city || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>State/Province</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.address?.state || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Postal Code</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.address?.postalCode || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Country</Text>
                    <Text style={styles.infoValue}>{viewingTailor?.profile?.address?.country || 'Not provided'}</Text>
                  </View>
                </View>

                {/* Close Button */}
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setViewModalVisible(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: spacing.md,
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
  addButton: {
    padding: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
  },
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: 44,
    color: colors.text,
    fontSize: typography.md,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    gap: 6,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: typography.sm,
    fontWeight: typography.medium,
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  pendingBadge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  pendingBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  tailorCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  tailorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tailorDetails: {
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  tailorName: {
    color: colors.text,
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  tailorEmail: {
    color: colors.textMuted,
    fontSize: typography.xs,
  },
  tailorPhone: {
    color: colors.textSecondary,
    fontSize: typography.xs,
    marginTop: 2,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginTop: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceLight,
  },
  actionButtonSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  actionButtonDanger: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.xxl,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
  emptyAddButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  emptyAddButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modalScrollContent: {
    paddingBottom: spacing.md,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  modalButtonCancel: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
    minHeight: 48,
  },
  modalButtonTextCancel: {
    color: colors.text,
    fontWeight: typography.semibold,
  },
  modalButtonAdd: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 48,
  },
  modalButtonTextAdd: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  // View Tailor Modal Styles
  viewModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  viewModalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    maxHeight: '85%',
    width: '100%',
  },
  viewModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  viewModalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  viewModalScrollView: {
    flexGrow: 0,
  },
  viewModalScrollContent: {
    paddingBottom: spacing.md,
  },
  tailorProfileHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  viewModalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  viewModalName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  viewModalEmail: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  viewModalStatusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  viewStatusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionLabel: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoSection: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  infoLabel: {
    fontSize: typography.sm,
    color: colors.textMuted,
    flex: 1,
  },
  infoValue: {
    fontSize: typography.sm,
    color: colors.text,
    flex: 1,
    textAlign: 'right',
  },
  closeButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
});
