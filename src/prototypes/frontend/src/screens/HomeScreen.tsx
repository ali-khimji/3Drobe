import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import SuitAnimation from '../components/animations/SuitAnimation';
import { 
  MenuCard, 
  DashboardHeader, 
  SectionTitle,
  AppVersion 
} from '../components/dashboard/DashboardComponents';
import { colors, spacing, borderRadius } from '../styles/theme';
import { recommendationsService, RecommendationSuit } from '../services/recommendationsService';
import { notificationsService } from '../services/notificationsService';
import { getMyScans, Scan } from '../services/scanService';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const isWideScreen = width > 500;
  
  const [hasScan, setHasScan] = useState(false);
  const [latestScan, setLatestScan] = useState<Scan | null>(null);
  const [recommendedSuits, setRecommendedSuits] = useState<RecommendationSuit[]>([]);
  const [recommendationsTitle, setRecommendationsTitle] = useState('Recommended for You');
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchScanStatus = async () => {
    const result = await getMyScans();
    if (result.success && result.data?.scans) {
      const scans = result.data.scans;

      const latestOverallScan = scans.length > 0 ? scans[0] : null;
      const latestCompletedScan = scans.find((scan) => scan.status === 'completed') || null;

      setLatestScan(latestCompletedScan || latestOverallScan);
      setHasScan(Boolean(latestCompletedScan));
      return;
    }

    setLatestScan(null);
    setHasScan(false);
  };

  const fetchRecommendations = async () => {
    setRecommendationsLoading(true);
    const bestFit = await recommendationsService.getBestFit(5);
    if (bestFit.success && bestFit.data?.recommendations?.length) {
      setRecommendedSuits(bestFit.data.recommendations.map((r) => r.suit));
      setRecommendationsTitle('Recommended for You');
      setRecommendationsLoading(false);
      return;
    }

    const popular = await recommendationsService.getPopular(5);
    if (popular.success && popular.data?.suits?.length) {
      setRecommendedSuits(popular.data.suits);
      setRecommendationsTitle('Popular Suits');
    }
    setRecommendationsLoading(false);
  };

  const fetchUnreadCount = async () => {
    const result = await notificationsService.getUnreadCount();
    if (result.success && typeof result.data?.unreadCount === 'number') {
      setUnreadCount(result.data.unreadCount);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchScanStatus();
      fetchRecommendations();
      fetchUnreadCount();
    }, [])
  );

  const statusText = hasScan
    ? 'Your 3D body scan is ready!'
    : latestScan?.status === 'processing' || latestScan?.status === 'uploaded'
      ? 'Your scan is processing now.'
      : latestScan?.status === 'failed'
        ? 'Your latest scan failed. Please rescan.'
        : 'No body scan yet. Start your first scan!';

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
        <TouchableOpacity
          style={styles.statusCard}
          onPress={() => {
            if (latestScan?.status === 'completed') {
              navigation.navigate('Preview3D', { scanId: latestScan.id });
            } else if (!hasScan) {
              navigation.navigate('ScanTips');
            }
          }}
          activeOpacity={0.7}
        >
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
              {statusText}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </LinearGradient>
        </TouchableOpacity>

        {/* Recommendations */}
        <SectionTitle title={recommendationsTitle} style={styles.sectionTitle} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.recommendationsContainer}
        >
          {recommendationsLoading ? (
            <View style={styles.recommendationLoading}>
              <Text style={styles.recommendationLoadingText}>Loading...</Text>
            </View>
          ) : (
            recommendedSuits.map((suit) => (
              <TouchableOpacity
                key={suit._id}
                style={styles.recommendationCard}
                onPress={() => navigation.navigate('SuitDetail', { suitId: suit._id })}
              >
                <Text style={styles.recommendationName} numberOfLines={1}>{suit.name}</Text>
                <Text style={styles.recommendationCategory}>{suit.category}</Text>
                <Text style={styles.recommendationPrice}>${suit.basePrice}</Text>
              </TouchableOpacity>
            ))
          )}
          {!recommendationsLoading && recommendedSuits.length === 0 && (
            <View style={styles.recommendationEmpty}>
              <Text style={styles.recommendationLoadingText}>No recommendations yet.</Text>
            </View>
          )}
        </ScrollView>

        {/* Quick Actions */}
        <SectionTitle title="Quick Actions" style={styles.sectionTitle} />
        
        <View style={[styles.menuGrid, isWideScreen && styles.menuGridWide]}>
          {/* Start New Scan - Only show if no scan */}
          {!hasScan && (
            <MenuCard
              icon="body-outline"
              title="Start New Scan"
              subtitle="Create your 3D body model"
              onPress={() => navigation.navigate('ScanTips')}
              color="#4aa8ff"
            />
          )}

          {/* Replace Scan - Only show if has scan */}
          {hasScan && (
            <MenuCard
              icon="refresh-outline"
              title="Replace Scan"
              subtitle="Update your body measurements"
              onPress={() => navigation.navigate('ScanTips')}
              color="#f39c12"
            />
          )}

          {/* View 3D Model - Only show if has completed scan */}
          {hasScan && latestScan?.status === 'completed' && (
            <MenuCard
              icon="cube-outline"
              title="View 3D Model"
              subtitle="View your body scan & measurements"
              onPress={() => navigation.navigate('Preview3D', { scanId: latestScan.id })}
              color="#1abc9c"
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

          {/* Notifications */}
          <MenuCard
            icon="notifications-outline"
            title="Notifications"
            subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'No new notifications'}
            onPress={() => navigation.navigate('Notifications')}
            color="#e67e22"
          />

          {/* Order History */}
          <MenuCard
            icon="receipt-outline"
            title="My Orders"
            subtitle="View order history"
            onPress={() => navigation.navigate('OrderHistory')}
            color="#3498db"
          />
        </View>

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
  recommendationsContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  recommendationCard: {
    width: 180,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  recommendationName: {
    color: colors.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  recommendationCategory: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: 6,
  },
  recommendationPrice: {
    color: colors.primary,
    fontWeight: '700',
  },
  recommendationLoading: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  recommendationLoadingText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  recommendationEmpty: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
});
