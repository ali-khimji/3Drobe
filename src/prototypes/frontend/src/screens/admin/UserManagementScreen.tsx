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
import { usersService, User } from '../../services/usersService';
import { showAlert } from '../../utils/platform';

export default function UserManagementScreen() {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [viewingUser, setViewingUser] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      // Fetch only customers (not tailors or admins)
      const result = await usersService.getAllUsers({ role: 'customer' });
      if (result.success && result.data) {
        setUsers(result.data.users);
      } else {
        showAlert('Error', result.error?.message || 'Failed to load users');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load users');
    }
  }, []);

  useEffect(() => {
    const loadUsers = async () => {
      setIsLoading(true);
      await fetchUsers();
      setIsLoading(false);
    };
    loadUsers();
  }, [fetchUsers]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchUsers();
    setIsRefreshing(false);
  };

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleViewUser = (user: User) => {
    setViewingUser(user);
    setModalVisible(true);
  };

  const handleToggleStatus = async (user: User) => {
    const isActive = user.accountStatus === 'active';
    const newStatus = isActive ? 'suspended' : 'active';
    
    showAlert(
      `Confirm ${isActive ? 'Suspend' : 'Activate'}`,
      `Are you sure you want to ${isActive ? 'suspend' : 'activate'} this user?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: async () => {
            try {
              const result = isActive 
                ? await usersService.suspendUser(user._id)
                : await usersService.activateUser(user._id);

              if (result.success && result.data) {
                setUsers(users.map(u => u._id === user._id ? result.data! : u));
              } else {
                showAlert('Error', result.error?.message || 'Failed to update user status');
              }
            } catch (error) {
              showAlert('Error', 'Failed to update user status');
            }
          }
        }
      ]
    );
  };

  const handleDeleteUser = (user: User) => {
    showAlert(
      'Delete User',
      'Are you sure you want to delete this user? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await usersService.deleteUser(user._id);
              if (result.success) {
                setUsers(users.filter(u => u._id !== user._id));
                showAlert('Success', 'User deleted successfully');
              } else {
                showAlert('Error', result.error?.message || 'Failed to delete user');
              }
            } catch (error) {
              showAlert('Error', 'Failed to delete user');
            }
          }
        }
      ]
    );
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'suspended': return 'Suspended';
      case 'deleted': return 'Deleted';
      default: return status;
    }
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <TouchableOpacity 
        style={styles.userInfo} 
        onPress={() => handleViewUser(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.userDetails}>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
          <View style={[
            styles.statusBadge, 
            item.accountStatus === 'active' ? styles.statusActive : styles.statusDisabled
          ]}>
            <Text style={[
              styles.statusText,
              { color: item.accountStatus === 'active' ? colors.success : colors.error }
            ]}>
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
          onPress={handleDeleteUser.bind(null, item)}
        >
          <Ionicons name="trash-outline" size={20} color={colors.error} />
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
          <Text style={styles.loadingText}>Loading users...</Text>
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
          <Text style={styles.headerTitle}>User Management</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <FlatList
          data={filteredUsers}
          renderItem={renderUserItem}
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
              <Ionicons name="people-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No users found</Text>
            </View>
          }
        />

        <Modal
          animationType="fade"
          transparent={false}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>User Details</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              
              <ScrollView 
                style={styles.modalScrollView} 
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={true}
                keyboardShouldPersistTaps="handled"
              >

                {/* Avatar and Basic Info */}
                <View style={styles.userProfileHeader}>
                  <View style={styles.modalAvatar}>
                    <Text style={styles.modalAvatarText}>
                      {viewingUser?.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.modalUserName}>{viewingUser?.name}</Text>
                  <Text style={styles.modalUserEmail}>{viewingUser?.email}</Text>
                  <View style={[
                    styles.modalStatusBadge,
                    viewingUser?.accountStatus === 'active' ? styles.statusActive : styles.statusDisabled
                  ]}>
                    <Text style={[
                      styles.statusText,
                      { color: viewingUser?.accountStatus === 'active' ? colors.success : colors.error }
                    ]}>
                      {getStatusDisplay(viewingUser?.accountStatus || '')}
                    </Text>
                  </View>
                </View>

                {/* Account Info Section */}
                <Text style={styles.sectionLabel}>Account Information</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Role</Text>
                    <Text style={styles.infoValue}>{viewingUser?.role}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Email Verified</Text>
                    <Text style={[styles.infoValue, { color: viewingUser?.isEmailVerified ? colors.success : colors.error }]}>
                      {viewingUser?.isEmailVerified ? 'Yes' : 'No'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Last Login</Text>
                    <Text style={styles.infoValue}>
                      {viewingUser?.lastLogin ? new Date(viewingUser.lastLogin).toLocaleDateString() : 'Never'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Created</Text>
                    <Text style={styles.infoValue}>
                      {viewingUser?.createdAt ? new Date(viewingUser.createdAt).toLocaleDateString() : '-'}
                    </Text>
                  </View>
                </View>

                {/* Contact Info Section */}
                <Text style={styles.sectionLabel}>Contact Information</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Phone</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.phone || 'Not provided'}</Text>
                  </View>
                </View>

                {/* Address Section */}
                <Text style={styles.sectionLabel}>Address</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Street</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.address?.street || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>City</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.address?.city || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>State/Province</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.address?.state || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Postal Code</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.address?.postalCode || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Country</Text>
                    <Text style={styles.infoValue}>{viewingUser?.profile?.address?.country || 'Not provided'}</Text>
                  </View>
                </View>

                {/* Style Preferences Section */}
                <Text style={styles.sectionLabel}>Style Preferences</Text>
                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Preferred Colors</Text>
                    <Text style={styles.infoValue}>
                      {viewingUser?.profile?.stylePreferences?.preferredColors?.join(', ') || 'Not set'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Preferred Styles</Text>
                    <Text style={styles.infoValue}>
                      {viewingUser?.profile?.stylePreferences?.preferredStyles?.join(', ') || 'Not set'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Formal vs Casual</Text>
                    <Text style={styles.infoValue}>
                      {viewingUser?.profile?.stylePreferences?.formalVsCasual || 'Not set'}
                    </Text>
                  </View>
                </View>

                {/* Close Button */}
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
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
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  userCard: {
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
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userDetails: {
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
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: typography.md,
  },
  userName: {
    color: colors.text,
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
  userEmail: {
    color: colors.textMuted,
    fontSize: typography.xs,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginTop: 4,
  },
  statusActive: {
    backgroundColor: 'rgba(46, 204, 113, 0.2)',
  },
  statusDisabled: {
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    paddingBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    maxHeight: '85%',
    width: '100%',
  },
  modalScrollView: {
    flexGrow: 0,
  },
  modalScrollContent: {
    paddingBottom: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
  },
  userProfileHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalAvatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: typography.xxl,
  },
  modalUserName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  modalUserEmail: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  modalStatusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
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
  inputLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  modalInput: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalButton: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  modalButtonCancel: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modalButtonSave: {
    backgroundColor: colors.primary,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
    fontSize: typography.md,
  },
});
