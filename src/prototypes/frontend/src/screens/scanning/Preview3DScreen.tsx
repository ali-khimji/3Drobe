import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../styles/theme';
import { showAlert } from "../../utils/platform";

type Preview3DRouteParams = {
  images: any[];
};

export default function Preview3D() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<Record<string, Preview3DRouteParams>, string>>();

  // Safe access
  const images = route.params?.images || [];

  return (
    <LinearGradient
      colors={[colors.background, colors.backgroundDark]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header with Back Button */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>3D Model Preview</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.content}>
          {/* Placeholder for future 3D Model */}
          <View style={styles.placeholder}>
            <Ionicons name="cube-outline" size={60} color={colors.primary} />
            <Text style={styles.placeholderText}>3D Model Processing…</Text>
          </View>

          <Text style={styles.subtext}>
            {images.length} photos captured. Your model will be generated soon.
          </Text>

          {/* Continue Button */}
          <TouchableOpacity
            style={styles.doneButton}
            onPress={() =>
              showAlert("3D Model Viewer", "Not implemented yet.")
            }
          >
            <Text style={styles.doneText}>Continue</Text>
          </TouchableOpacity>

          {/* Go Home Button */}
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => (navigation as any).navigate('Home')}
          >
            <Text style={styles.homeText}>Go to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

/* --------------------------------------------------------
   STYLES
-------------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    paddingTop: Platform.OS === 'ios' ? spacing.md : spacing.lg,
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
  content: {
    flex: 1,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholder: {
    width: "100%",
    height: 300,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  placeholderText: {
    color: colors.textMuted,
    marginTop: spacing.md,
    fontSize: typography.md,
  },
  subtext: {
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    fontSize: typography.md,
    textAlign: "center",
  },
  doneButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 50,
    marginBottom: spacing.md,
    width: "100%",
    alignItems: "center",
  },
  doneText: {
    color: "white",
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  homeButton: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: colors.primary,
    width: "100%",
    alignItems: "center",
  },
  homeText: {
    color: colors.primary,
    fontSize: typography.md,
    fontWeight: typography.semibold,
  },
});
