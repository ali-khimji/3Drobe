import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  StatusBar,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import FormInput from '../../components/FormInput';
import GlowButton from '../../components/GlowButton';

// Mock Data
const MOCK_TAILORS = [
  { id: '1', name: 'Elite Tailors', email: 'contact@elitetailors.com', location: 'New York, NY', rating: 4.8 },
  { id: '2', name: 'Bespoke Masters', email: 'info@bespoke.com', location: 'London, UK', rating: 4.9 },
  { id: '3', name: 'Modern Stitch', email: 'hello@modernstitch.com', location: 'San Francisco, CA', rating: 4.5 },
];

export default function TailorManagementScreen() {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [tailors, setTailors] = useState(MOCK_TAILORS);
  const [isModalVisible, setIsModalVisible] = useState(false);
  
  // New Tailor Form State
  const [newTailorName, setNewTailorName] = useState('');
  const [newTailorEmail, setNewTailorEmail] = useState('');
  const [newTailorLocation, setNewTailorLocation] = useState('');

  const filteredTailors = tailors.filter(tailor => 
    tailor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tailor.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddTailor = () => {
    if (!newTailorName || !newTailorEmail || !newTailorLocation) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const newTailor = {
      id: Date.now().toString(),
      name: newTailorName,
      email: newTailorEmail,
      location: newTailorLocation,
      rating: 0,
    };

    setTailors([...tailors, newTailor]);
    setIsModalVisible(false);
    setNewTailorName('');
    setNewTailorEmail('');
    setNewTailorLocation('');
    Alert.alert('Success', 'Tailor added successfully');
  };

  const handleDeleteTailor = (id: string) => {
    Alert.alert(
      'Delete Tailor',
      'Are you sure you want to delete this tailor account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            setTailors(tailors.filter(t => t.id !== id));
          }
        }
      ]
    );
  };

  const renderTailorItem = ({ item }: { item: typeof MOCK_TAILORS[0] }) => (
    <View style={styles.tailorCard}>
      <View style={styles.tailorInfo}>
        <View style={styles.avatar}>
          <Ionicons name="cut" size={20} color="#fff" />
        </View>
        <View>
          <Text style={styles.tailorName}>{item.name}</Text>
          <Text style={styles.tailorDetail}>{item.location}</Text>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={12} color="#f39c12" />
            <Text style={styles.ratingText}>{item.rating > 0 ? item.rating : 'New'}</Text>
          </View>
        </View>
      </View>
      
      <TouchableOpacity 
        style={[styles.actionButton, styles.actionButtonDanger]}
        onPress={() => handleDeleteTailor(item.id)}
      >
        <Ionicons name="trash-outline" size={20} color={colors.error} />
      </TouchableOpacity>
    </View>
  );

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
            <Ionicons name="add" size={24} color={colors.primary} />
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

        <FlatList
          data={filteredTailors}
          renderItem={renderTailorItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />

        {/* Add Tailor Modal */}
        <Modal
          visible={isModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add New Tailor</Text>
              
              <FormInput
                label="Business Name"
                placeholder="e.g. Elite Tailors"
                value={newTailorName}
                onChangeText={setNewTailorName}
              />
              
              <FormInput
                label="Email"
                placeholder="contact@example.com"
                value={newTailorEmail}
                onChangeText={setNewTailorEmail}
                keyboardType="email-address"
              />
              
              <FormInput
                label="Location"
                placeholder="City, Country"
                value={newTailorLocation}
                onChangeText={setNewTailorLocation}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.modalButtonCancel}
                  onPress={() => setIsModalVisible(false)}
                >
                  <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.modalButtonAdd}
                  onPress={handleAddTailor}
                >
                  <Text style={styles.modalButtonTextAdd}>Add Tailor</Text>
                </TouchableOpacity>
              </View>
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
  tailorDetail: {
    color: colors.textMuted,
    fontSize: typography.xs,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  ratingText: {
    color: colors.textMuted,
    fontSize: 10,
    marginLeft: 4,
  },
  actionButton: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceLight,
  },
  actionButtonDanger: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.backgroundDark,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  modalButtonCancel: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  modalButtonAdd: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  modalButtonTextCancel: {
    color: colors.text,
    fontWeight: typography.medium,
  },
  modalButtonTextAdd: {
    color: '#fff',
    fontWeight: typography.bold,
  },
});
