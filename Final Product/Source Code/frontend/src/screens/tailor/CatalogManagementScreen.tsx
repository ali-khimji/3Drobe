import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../styles/theme';
import {
  suitsService,
  Suit,
  CreateSuitData,
  Fabric,
  Style,
  CustomizationOptions,
  uploadSuitImages,
} from '../../services/suitsService';
import { showAlert } from '../../utils/platform';
import { getBundledFallbackImage } from '../../utils/suitImages';
import SuitImage from '../../components/SuitImage';

type SuitCategory = 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';

const CATEGORIES: { value: SuitCategory; label: string }[] = [
  { value: 'two-piece', label: 'Two-Piece Suit' },
  { value: 'three-piece', label: 'Three-Piece Suit' },
  { value: 'tuxedo', label: 'Tuxedo' },
  { value: 'blazer', label: 'Blazer' },
  { value: 'custom', label: 'Custom' },
];

const DEFAULT_COLORS = ['Navy', 'Charcoal', 'Black', 'Grey', 'Brown', 'Blue', 'Beige'];

const DEFAULT_CUSTOMIZATION_OPTIONS: CustomizationOptions = {
  lapelTypes: ['Notch Lapel', 'Peak Lapel', 'Shawl Lapel'],
  buttonStyles: ['Single Breasted (2 buttons)', 'Single Breasted (3 buttons)', 'Double Breasted'],
  pocketStyles: ['Flap Pockets', 'Jetted Pockets', 'Patch Pockets'],
  ventTypes: ['Single Vent', 'Double Vent', 'No Vent'],
  liningOptions: ['Full Lining', 'Half Lining', 'Unlined'],
};

const isRemoteImage = (uri: string) => /^https?:\/\//i.test(uri);

export default function CatalogManagementScreen() {
  const navigation = useNavigation();
  const [suits, setSuits] = useState<Suit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingSuit, setEditingSuit] = useState<Suit | null>(null);
  const [activeSection, setActiveSection] = useState<'basic' | 'fabrics' | 'styles' | 'colors' | 'options' | 'tags'>('basic');

  // Form state - Basic
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formBasePrice, setFormBasePrice] = useState('');
  const [formCategory, setFormCategory] = useState<SuitCategory>('two-piece');
  const [formImages, setFormImages] = useState<string[]>([]);

  // Form state - Fabrics
  const [formFabrics, setFormFabrics] = useState<Fabric[]>([]);
  const [newFabricName, setNewFabricName] = useState('');
  const [newFabricPrice, setNewFabricPrice] = useState('');

  // Form state - Styles
  const [formStyles, setFormStyles] = useState<Style[]>([]);
  const [newStyleName, setNewStyleName] = useState('');
  const [newStylePrice, setNewStylePrice] = useState('');

  // Form state - Colors
  const [formColors, setFormColors] = useState<string[]>([]);
  const [newColor, setNewColor] = useState('');

  // Form state - Customization Options
  const [formCustomizationOptions, setFormCustomizationOptions] = useState<CustomizationOptions>(DEFAULT_CUSTOMIZATION_OPTIONS);

  // Form state - Tags
  const [formTags, setFormTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');

  const fetchMySuits = useCallback(async () => {
    try {
      const result = await suitsService.getMySuits();
      if (result.success && result.data) {
        setSuits(result.data);
      } else {
        showAlert('Error', result.error?.message || 'Failed to load catalog');
      }
    } catch (error) {
      showAlert('Error', 'Failed to load catalog');
    }
  }, []);

  useEffect(() => {
    const loadSuits = async () => {
      setIsLoading(true);
      await fetchMySuits();
      setIsLoading(false);
    };
    loadSuits();
  }, [fetchMySuits]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchMySuits();
    setIsRefreshing(false);
  };

  const resetForm = () => {
    setFormName('');
    setFormDescription('');
    setFormBasePrice('');
    setFormCategory('two-piece');
    setFormImages([]);
    setFormFabrics([{ fabricId: 'default-wool', name: 'Wool Blend', priceModifier: 0 }]);
    setFormStyles([{ styleId: 'default-classic', name: 'Classic Fit', priceModifier: 0 }]);
    setFormColors(['Navy', 'Charcoal', 'Black']);
    setFormCustomizationOptions(DEFAULT_CUSTOMIZATION_OPTIONS);
    setFormTags([]);
    setNewFabricName('');
    setNewFabricPrice('');
    setNewStyleName('');
    setNewStylePrice('');
    setNewColor('');
    setNewTag('');
    setActiveSection('basic');
    setEditingSuit(null);
  };

  const handleOpenModal = (suit?: Suit) => {
    if (suit) {
      setEditingSuit(suit);
      setFormName(suit.name);
      setFormDescription(suit.description);
      setFormBasePrice(suit.basePrice.toString());
      setFormCategory(suit.category);
      setFormImages(suit.images || []);
      setFormFabrics(suit.availableFabrics || []);
      setFormStyles(suit.availableStyles || []);
      setFormColors(suit.availableColors || []);
      setFormCustomizationOptions(suit.customizationOptions || DEFAULT_CUSTOMIZATION_OPTIONS);
      setFormTags(suit.occasions || []);
    } else {
      resetForm();
    }
    setActiveSection('basic');
    setIsModalVisible(true);
  };

  // Fabric management
  const handleAddFabric = () => {
    if (!newFabricName.trim()) {
      showAlert('Error', 'Please enter a fabric name');
      return;
    }
    const priceModifier = parseFloat(newFabricPrice) || 0;
    const newFabric: Fabric = {
      fabricId: `fabric-${Date.now()}`,
      name: newFabricName.trim(),
      priceModifier,
    };
    setFormFabrics([...formFabrics, newFabric]);
    setNewFabricName('');
    setNewFabricPrice('');
  };

  const handleRemoveFabric = (fabricId: string) => {
    if (formFabrics.length <= 1) {
      showAlert('Error', 'At least one fabric is required');
      return;
    }
    setFormFabrics(formFabrics.filter(f => f.fabricId !== fabricId));
  };

  // Style management
  const handleAddStyle = () => {
    if (!newStyleName.trim()) {
      showAlert('Error', 'Please enter a style name');
      return;
    }
    const priceModifier = parseFloat(newStylePrice) || 0;
    const newStyle: Style = {
      styleId: `style-${Date.now()}`,
      name: newStyleName.trim(),
      priceModifier,
    };
    setFormStyles([...formStyles, newStyle]);
    setNewStyleName('');
    setNewStylePrice('');
  };

  const handleRemoveStyle = (styleId: string) => {
    if (formStyles.length <= 1) {
      showAlert('Error', 'At least one style is required');
      return;
    }
    setFormStyles(formStyles.filter(s => s.styleId !== styleId));
  };

  // Color management
  const handleAddColor = () => {
    if (!newColor.trim()) {
      showAlert('Error', 'Please enter a color name');
      return;
    }
    if (formColors.includes(newColor.trim())) {
      showAlert('Error', 'This color already exists');
      return;
    }
    setFormColors([...formColors, newColor.trim()]);
    setNewColor('');
  };

  const handleRemoveColor = (color: string) => {
    if (formColors.length <= 1) {
      showAlert('Error', 'At least one color is required');
      return;
    }
    setFormColors(formColors.filter(c => c !== color));
  };

  const handleToggleDefaultColor = (color: string) => {
    if (formColors.includes(color)) {
      if (formColors.length <= 1) {
        showAlert('Error', 'At least one color is required');
        return;
      }
      setFormColors(formColors.filter(c => c !== color));
    } else {
      setFormColors([...formColors, color]);
    }
  };

  // Tag management
  const handleAddTag = () => {
    if (!newTag.trim()) {
      showAlert('Error', 'Please enter a tag');
      return;
    }
    if (formTags.includes(newTag.trim().toLowerCase())) {
      showAlert('Error', 'This tag already exists');
      return;
    }
    setFormTags([...formTags, newTag.trim().toLowerCase()]);
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    setFormTags(formTags.filter(t => t !== tag));
  };

  const handlePickImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert('Permission required', 'Please allow photo library access to upload suit images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.9,
      selectionLimit: 8,
    });

    if (result.canceled) {
      return;
    }

    const pickedUris = result.assets
      .map((asset) => asset.uri)
      .filter((uri): uri is string => !!uri);

    setFormImages((current) => {
      const merged = [...current];
      for (const uri of pickedUris) {
        if (!merged.includes(uri) && merged.length < 8) {
          merged.push(uri);
        }
      }
      return merged;
    });
  };

  const handleRemoveImage = (imageUri: string) => {
    setFormImages((current) => current.filter((uri) => uri !== imageUri));
  };

  const handleSaveSuit = async () => {
    if (!formName.trim() || !formDescription.trim() || !formBasePrice) {
      showAlert('Error', 'Please fill in all required fields');
      return;
    }

    const price = parseFloat(formBasePrice);
    if (isNaN(price) || price <= 0) {
      showAlert('Error', 'Please enter a valid price');
      return;
    }

    if (formFabrics.length === 0) {
      showAlert('Error', 'Please add at least one fabric');
      return;
    }

    if (formStyles.length === 0) {
      showAlert('Error', 'Please add at least one style');
      return;
    }

    if (formColors.length === 0) {
      showAlert('Error', 'Please select at least one color');
      return;
    }

    setIsSubmitting(true);
    try {
      const existingRemoteImages = formImages.filter(isRemoteImage);
      const pendingLocalImages = formImages.filter((uri) => !isRemoteImage(uri));

      const suitData = {
        name: formName.trim(),
        description: formDescription.trim(),
        basePrice: price,
        category: formCategory,
        images: existingRemoteImages,
        availableFabrics: formFabrics,
        availableStyles: formStyles,
        availableColors: formColors,
        customizationOptions: formCustomizationOptions,
        occasions: formTags,
      };

      let savedSuit: Suit | null = null;

      if (editingSuit) {
        const result = await suitsService.updateSuit(editingSuit._id, suitData);

        if (result.success && result.data) {
          savedSuit = result.data;
        } else {
          showAlert('Error', result.error?.message || 'Failed to update suit');
          return;
        }
      } else {
        const result = await suitsService.createSuit(suitData as CreateSuitData);

        if (result.success && result.data) {
          savedSuit = result.data;
        } else {
          showAlert('Error', result.error?.message || 'Failed to create suit');
          return;
        }
      }

      if (!savedSuit) {
        showAlert('Error', 'Suit could not be saved');
        return;
      }

      let finalSuit = savedSuit;
      if (pendingLocalImages.length > 0) {
        const uploadResult = await uploadSuitImages(savedSuit._id, pendingLocalImages);
        if (!uploadResult.success || !uploadResult.data) {
          setSuits((current) => (
            editingSuit
              ? current.map((suit) => (suit._id === savedSuit!._id ? savedSuit! : suit))
              : [savedSuit!, ...current]
          ));
          setIsModalVisible(false);
          resetForm();
          showAlert(
            'Partial success',
            uploadResult.error?.message || 'Suit saved, but image upload failed.',
          );
          return;
        }

        const mergedImages = [...existingRemoteImages, ...uploadResult.data];
        const imageUpdateResult = await suitsService.updateSuit(savedSuit._id, {
          images: mergedImages,
        });

        if (!imageUpdateResult.success || !imageUpdateResult.data) {
          setSuits((current) => (
            editingSuit
              ? current.map((suit) => (suit._id === savedSuit!._id ? savedSuit! : suit))
              : [savedSuit!, ...current]
          ));
          setIsModalVisible(false);
          resetForm();
          showAlert('Partial success', 'Suit saved, but final image links could not be stored.');
          return;
        }

        finalSuit = imageUpdateResult.data;
      }

      setSuits((current) => (
        editingSuit
          ? current.map((suit) => (suit._id === finalSuit._id ? finalSuit : suit))
          : [finalSuit, ...current]
      ));
      setIsModalVisible(false);
      resetForm();
      showAlert('Success', editingSuit ? 'Suit updated successfully' : 'Suit created successfully');
    } catch (error) {
      showAlert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (suit: Suit) => {
    try {
      const result = await suitsService.toggleSuit(suit._id);
      if (result.success && result.data) {
        setSuits(suits.map(s => s._id === suit._id ? result.data! : s));
      } else {
        showAlert('Error', result.error?.message || 'Failed to toggle suit status');
      }
    } catch (error) {
      showAlert('Error', 'Failed to toggle suit status');
    }
  };

  const handleDeleteSuit = (suit: Suit) => {
    showAlert(
      'Delete Suit',
      `Are you sure you want to delete "${suit.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await suitsService.deleteSuit(suit._id);
              if (result.success) {
                setSuits(suits.filter(s => s._id !== suit._id));
                showAlert('Success', 'Suit deleted successfully');
              } else {
                showAlert('Error', result.error?.message || 'Failed to delete suit');
              }
            } catch (error) {
              showAlert('Error', 'Failed to delete suit');
            }
          },
        },
      ]
    );
  };

  const formatPrice = (price: number) => {
    return `$${price.toFixed(2)}`;
  };

  const getCategoryLabel = (category: string) => {
    return CATEGORIES.find(c => c.value === category)?.label || category;
  };

  const renderSuitItem = ({ item }: { item: Suit }) => (
    <TouchableOpacity 
      style={styles.itemCard} 
      activeOpacity={0.7}
      onPress={handleOpenModal.bind(null, item)}
    >
      <SuitImage suit={item} style={styles.itemIcon} resizeMode="cover" />
      
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemCategory}>{getCategoryLabel(item.category)}</Text>
        <View style={styles.itemMeta}>
          <Text style={[
            styles.itemStatus, 
            { color: item.isActive ? colors.success : colors.error }
          ]}>
            {item.isActive ? 'Active' : 'Inactive'}
          </Text>
          <Text style={styles.orderCount}>
            {item.orderCount} order{item.orderCount !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View style={styles.itemActions}>
        <Text style={styles.itemPrice}>{formatPrice(item.basePrice)}</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleToggleActive.bind(null, item)}
          >
            <Ionicons 
              name={item.isActive ? "eye-off-outline" : "eye-outline"} 
              size={18} 
              color={item.isActive ? colors.error : colors.success} 
            />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleDeleteSuit.bind(null, item)}
          >
            <Ionicons name="trash-outline" size={18} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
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
          <Text style={styles.loadingText}>Loading catalog...</Text>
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
          <Text style={styles.headerTitle}>My Catalog</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => handleOpenModal()}>
            <Ionicons name="add" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={suits}
          renderItem={renderSuitItem}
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
              <Ionicons name="shirt-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No suits in your catalog</Text>
              <TouchableOpacity 
                style={styles.emptyAddButton}
                onPress={() => handleOpenModal()}
              >
                <Text style={styles.emptyAddButtonText}>Add Your First Suit</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {/* Add/Edit Suit Modal */}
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
              <Text style={styles.modalTitle}>
                {editingSuit ? 'Edit Suit' : 'Add New Suit'}
              </Text>

              {/* Section Tabs */}
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.sectionTabs}
                contentContainerStyle={styles.sectionTabsContent}
                keyboardShouldPersistTaps="handled"
              >
                {[
                  { key: 'basic', label: 'Basic', icon: 'document-text-outline' },
                  { key: 'fabrics', label: 'Fabrics', icon: 'layers-outline' },
                  { key: 'styles', label: 'Styles', icon: 'color-palette-outline' },
                  { key: 'colors', label: 'Colors', icon: 'color-fill-outline' },
                  { key: 'options', label: 'Options', icon: 'options-outline' },
                  { key: 'tags', label: 'Tags', icon: 'pricetag-outline' },
                ].map((section) => (
                  <TouchableOpacity
                    key={section.key}
                    style={[
                      styles.sectionTab,
                      activeSection === section.key && styles.sectionTabActive,
                    ]}
                    onPress={() => setActiveSection(section.key as typeof activeSection)}
                  >
                    <Ionicons 
                      name={section.icon as any} 
                      size={16} 
                      color={activeSection === section.key ? '#fff' : colors.textMuted} 
                    />
                    <Text
                      style={[
                        styles.sectionTabText,
                        activeSection === section.key && styles.sectionTabTextActive,
                      ]}
                    >
                      {section.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <ScrollView 
                showsVerticalScrollIndicator={false}
                style={styles.modalScrollContent}
                contentContainerStyle={styles.modalScrollContentContainer}
                keyboardShouldPersistTaps="handled"
              >
                {/* Basic Info Section */}
                {activeSection === 'basic' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.inputLabel}>Name *</Text>
                    <TextInput
                      style={styles.input}
                      value={formName}
                      onChangeText={setFormName}
                      placeholder="e.g. Classic Navy Suit"
                      placeholderTextColor={colors.textMuted}
                    />

                    <Text style={styles.inputLabel}>Description *</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={formDescription}
                      onChangeText={setFormDescription}
                      placeholder="Describe your suit..."
                      placeholderTextColor={colors.textMuted}
                      multiline
                      numberOfLines={3}
                    />

                    <Text style={styles.inputLabel}>Base Price ($) *</Text>
                    <TextInput
                      style={styles.input}
                      value={formBasePrice}
                      onChangeText={setFormBasePrice}
                      placeholder="299.99"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                    />

                    <Text style={styles.inputLabel}>Category *</Text>
                    <View style={styles.categoryContainer}>
                      {CATEGORIES.map((cat) => (
                        <TouchableOpacity
                          key={cat.value}
                          style={[
                            styles.categoryButton,
                            formCategory === cat.value && styles.categoryButtonActive,
                          ]}
                          onPress={() => setFormCategory(cat.value)}
                        >
                          <Text
                            style={[
                              styles.categoryButtonText,
                              formCategory === cat.value && styles.categoryButtonTextActive,
                            ]}
                          >
                            {cat.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={styles.inputLabel}>Images</Text>
                    {formImages.length === 0 && (
                      <View style={styles.defaultImagePreviewCard}>
                        <Image
                          source={getBundledFallbackImage({
                            name: formName,
                            category: formCategory,
                            availableColors: formColors,
                          })}
                          style={styles.defaultImagePreview}
                          resizeMode="contain"
                        />
                        <Text style={styles.defaultImagePreviewText}>
                          Default repo image will be used if you do not upload one.
                        </Text>
                      </View>
                    )}
                    <TouchableOpacity style={styles.imagePickerButton} onPress={handlePickImages}>
                      <Ionicons name="images-outline" size={18} color="#fff" />
                      <Text style={styles.imagePickerButtonText}>
                        {formImages.length > 0 ? 'Add More Images' : 'Choose Images'}
                      </Text>
                    </TouchableOpacity>

                    {formImages.length > 0 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.imagePreviewList}
                        contentContainerStyle={styles.imagePreviewListContent}
                      >
                        {formImages.map((imageUri) => (
                          <View key={imageUri} style={styles.formImageCard}>
                            <Image
                              source={{ uri: imageUri }}
                              style={styles.formImagePreview}
                              resizeMode="cover"
                            />
                            <TouchableOpacity
                              style={styles.formImageRemoveButton}
                              onPress={() => handleRemoveImage(imageUri)}
                            >
                              <Ionicons name="close-circle" size={22} color="#fff" />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                )}

                {/* Fabrics Section */}
                {activeSection === 'fabrics' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.sectionDescription}>
                      Add fabrics available for this suit. Price modifiers are added to the base price.
                    </Text>

                    {formFabrics.map((fabric) => (
                      <View key={fabric.fabricId} style={styles.listItem}>
                        <View style={styles.listItemInfo}>
                          <Text style={styles.listItemName}>{fabric.name}</Text>
                          <Text style={styles.listItemMeta}>
                            {fabric.priceModifier > 0 ? '+' : ''}${fabric.priceModifier.toFixed(2)}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.removeButton}
                          onPress={() => handleRemoveFabric(fabric.fabricId)}
                        >
                          <Ionicons name="close-circle" size={22} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    ))}

                    <View style={styles.addItemRow}>
                      <TextInput
                        style={[styles.input, styles.addItemInput]}
                        value={newFabricName}
                        onChangeText={setNewFabricName}
                        placeholder="Fabric name"
                        placeholderTextColor={colors.textMuted}
                      />
                      <TextInput
                        style={[styles.input, styles.addItemPriceInput]}
                        value={newFabricPrice}
                        onChangeText={setNewFabricPrice}
                        placeholder="+$"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                      />
                      <TouchableOpacity style={styles.addItemButton} onPress={handleAddFabric}>
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Styles Section */}
                {activeSection === 'styles' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.sectionDescription}>
                      Add fit styles available for this suit.
                    </Text>

                    {formStyles.map((style) => (
                      <View key={style.styleId} style={styles.listItem}>
                        <View style={styles.listItemInfo}>
                          <Text style={styles.listItemName}>{style.name}</Text>
                          <Text style={styles.listItemMeta}>
                            {style.priceModifier > 0 ? '+' : ''}${style.priceModifier.toFixed(2)}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.removeButton}
                          onPress={() => handleRemoveStyle(style.styleId)}
                        >
                          <Ionicons name="close-circle" size={22} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    ))}

                    <View style={styles.addItemRow}>
                      <TextInput
                        style={[styles.input, styles.addItemInput]}
                        value={newStyleName}
                        onChangeText={setNewStyleName}
                        placeholder="Style name"
                        placeholderTextColor={colors.textMuted}
                      />
                      <TextInput
                        style={[styles.input, styles.addItemPriceInput]}
                        value={newStylePrice}
                        onChangeText={setNewStylePrice}
                        placeholder="+$"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                      />
                      <TouchableOpacity style={styles.addItemButton} onPress={handleAddStyle}>
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Colors Section */}
                {activeSection === 'colors' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.sectionDescription}>
                      Select available colors for this suit.
                    </Text>

                    <Text style={styles.inputLabel}>Quick Select</Text>
                    <View style={styles.colorChipsContainer}>
                      {DEFAULT_COLORS.map((color) => (
                        <TouchableOpacity
                          key={color}
                          style={[
                            styles.colorChip,
                            formColors.includes(color) && styles.colorChipActive,
                          ]}
                          onPress={() => handleToggleDefaultColor(color)}
                        >
                          <Text
                            style={[
                              styles.colorChipText,
                              formColors.includes(color) && styles.colorChipTextActive,
                            ]}
                          >
                            {color}
                          </Text>
                          {formColors.includes(color) && (
                            <Ionicons name="checkmark" size={14} color="#fff" style={{ marginLeft: 4 }} />
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={styles.inputLabel}>Selected Colors</Text>
                    <View style={styles.selectedColors}>
                      {formColors.map((color) => (
                        <View key={color} style={styles.selectedColorChip}>
                          <Text style={styles.selectedColorText}>{color}</Text>
                          <TouchableOpacity onPress={() => handleRemoveColor(color)}>
                            <Ionicons name="close" size={16} color={colors.text} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>

                    <Text style={styles.inputLabel}>Add Custom Color</Text>
                    <View style={styles.addItemRow}>
                      <TextInput
                        style={[styles.input, { flex: 1, marginBottom: 0 }]}
                        value={newColor}
                        onChangeText={setNewColor}
                        placeholder="Custom color name"
                        placeholderTextColor={colors.textMuted}
                      />
                      <TouchableOpacity style={styles.addItemButton} onPress={handleAddColor}>
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Customization Options Section */}
                {activeSection === 'options' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.sectionDescription}>
                      Customize the options available for this suit. These are the default options.
                    </Text>

                    <Text style={styles.inputLabel}>Lapel Types</Text>
                    <Text style={styles.optionsListText}>
                      {formCustomizationOptions.lapelTypes.join(', ')}
                    </Text>

                    <Text style={styles.inputLabel}>Button Styles</Text>
                    <Text style={styles.optionsListText}>
                      {formCustomizationOptions.buttonStyles.join(', ')}
                    </Text>

                    <Text style={styles.inputLabel}>Pocket Styles</Text>
                    <Text style={styles.optionsListText}>
                      {formCustomizationOptions.pocketStyles.join(', ')}
                    </Text>

                    <Text style={styles.inputLabel}>Vent Types</Text>
                    <Text style={styles.optionsListText}>
                      {formCustomizationOptions.ventTypes.join(', ')}
                    </Text>

                    <Text style={styles.inputLabel}>Lining Options</Text>
                    <Text style={styles.optionsListText}>
                      {formCustomizationOptions.liningOptions.join(', ')}
                    </Text>
                  </View>
                )}

                {/* Tags Section */}
                {activeSection === 'tags' && (
                  <View style={styles.sectionContent}>
                    <Text style={styles.sectionDescription}>
                      Add tags to help customers find this suit.
                    </Text>

                    <View style={styles.tagsContainer}>
                      {formTags.map((tag) => (
                        <View key={tag} style={styles.tagChip}>
                          <Text style={styles.tagText}>{tag}</Text>
                          <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                            <Ionicons name="close" size={14} color={colors.text} />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>

                    <View style={styles.addItemRow}>
                      <TextInput
                        style={[styles.input, { flex: 1, marginBottom: 0 }]}
                        value={newTag}
                        onChangeText={setNewTag}
                        placeholder="Add a tag (e.g. wedding, formal)"
                        placeholderTextColor={colors.textMuted}
                      />
                      <TouchableOpacity style={styles.addItemButton} onPress={handleAddTag}>
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </ScrollView>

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
                  style={[styles.modalButtonSave, isSubmitting && styles.buttonDisabled]}
                  onPress={handleSaveSuit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalButtonTextSave}>
                      {editingSuit ? 'Update' : 'Create'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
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
  listContent: {
    padding: spacing.lg,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  itemIcon: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.md,
    marginRight: spacing.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.text,
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginBottom: 4,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  itemStatus: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  orderCount: {
    fontSize: typography.xs,
    color: colors.textSecondary,
  },
  itemActions: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  itemPrice: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    padding: spacing.xs,
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.sm,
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
    height: '85%',
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  categoryButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  categoryButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryButtonText: {
    color: colors.textMuted,
    fontSize: typography.sm,
  },
  categoryButtonTextActive: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  defaultImagePreviewCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  defaultImagePreview: {
    width: '100%',
    height: 180,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
  defaultImagePreviewText: {
    color: colors.textMuted,
    fontSize: typography.sm,
    textAlign: 'center',
  },
  imagePickerButton: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  imagePickerButtonText: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  imagePreviewList: {
    marginBottom: spacing.lg,
  },
  imagePreviewListContent: {
    gap: spacing.sm,
  },
  formImageCard: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceLight,
  },
  formImagePreview: {
    width: '100%',
    height: '100%',
  },
  formImageRemoveButton: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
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
  modalButtonSave: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    minHeight: 48,
  },
  modalButtonTextSave: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  // Section tabs styles
  sectionTabs: {
    marginBottom: spacing.md,
    maxHeight: 44,
  },
  sectionTabsContent: {
    gap: spacing.xs,
  },
  sectionTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    gap: spacing.xs,
  },
  sectionTabActive: {
    backgroundColor: colors.primary,
  },
  sectionTabText: {
    color: colors.textMuted,
    fontSize: typography.xs,
  },
  sectionTabTextActive: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  modalScrollContent: {
    maxHeight: '100%',
  },
  modalScrollContentContainer: {
    flexGrow: 1,
  },
  sectionContent: {
    paddingBottom: spacing.md,
  },
  sectionDescription: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  // List item styles (for fabrics, styles)
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  listItemInfo: {
    flex: 1,
  },
  listItemName: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
  listItemMeta: {
    color: colors.textMuted,
    fontSize: typography.sm,
    marginTop: 2,
  },
  removeButton: {
    padding: spacing.xs,
  },
  // Add item row styles
  addItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  addItemInput: {
    flex: 1,
    marginBottom: 0,
  },
  addItemPriceInput: {
    width: 80,
    marginBottom: 0,
  },
  addItemButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Color styles
  colorChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  colorChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  colorChipText: {
    color: colors.textMuted,
    fontSize: typography.sm,
  },
  colorChipTextActive: {
    color: '#fff',
    fontWeight: typography.semibold,
  },
  selectedColors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    minHeight: 36,
  },
  selectedColorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    gap: spacing.xs,
  },
  selectedColorText: {
    color: '#fff',
    fontSize: typography.sm,
  },
  // Options styles
  optionsListText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  // Tags styles
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
    minHeight: 36,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  tagText: {
    color: colors.text,
    fontSize: typography.sm,
  },
});
