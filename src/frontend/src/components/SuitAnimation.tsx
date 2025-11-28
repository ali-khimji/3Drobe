import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
  useWindowDimensions,
} from "react-native";

import LottieAnimation from "./LottieAnimation";
declare const window: any;

import businessmanAnimation from "./businessman-notes.json";

interface SuitAnimationProps {
  compact?: boolean; // For smaller display on HomeScreen
}

export default function SuitAnimation({ compact = false }: SuitAnimationProps) {
  const { width } = useWindowDimensions();
  const rotateX = useRef(new Animated.Value(0)).current;
  const rotateY = useRef(new Animated.Value(0)).current;
  
  // Responsive animation size - smaller in compact mode
  const animationSize = compact 
    ? Math.min(width * 0.4, 160) 
    : Math.min(width * 0.7, 280);

  const handleMouseMove = (e: any) => {
    if (Platform.OS !== "web") return;

    const x = e?.nativeEvent?.clientX ?? 0;
    const y = e?.nativeEvent?.clientY ?? 0;

    const h = window?.innerHeight ?? 1;
    const w = window?.innerWidth ?? 1;

    const tiltX = ((y / h) - 0.5) * 30;
    const tiltY = ((x / w) - 0.5) * 30;

    Animated.spring(rotateX, {
      toValue: tiltX,
      useNativeDriver: true,
      speed: 4,
      bounciness: 8,
    }).start();

    Animated.spring(rotateY, {
      toValue: tiltY,
      useNativeDriver: true,
      speed: 4,
      bounciness: 8,
    }).start();
  };

  const resetTilt = () => {
    Animated.spring(rotateX, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    Animated.spring(rotateY, {
      toValue: 0,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {/* Background Particles - fewer in compact mode */}
      <View style={styles.particlesContainer}>
        {[...Array(compact ? 10 : 25)].map((_, i) => (
          <View key={i} style={styles.particle} />
        ))}
      </View>

      {Platform.OS === "web" ? (
        <Pressable
          {...({
            onMouseMove: handleMouseMove,
            onMouseLeave: resetTilt,
          } as any)}
          style={[styles.logoWrapper, compact && styles.logoWrapperCompact]}
        >
          <Animated.Text
            style={[
              styles.logoText,
              compact && styles.logoTextCompact,
              {
                transform: [
                  { perspective: 800 },
                  {
                    rotateX: rotateX.interpolate({
                      inputRange: [-30, 30],
                      outputRange: ["-30deg", "30deg"],
                    }),
                  },
                  {
                    rotateY: rotateY.interpolate({
                      inputRange: [-30, 30],
                      outputRange: ["-30deg", "30deg"],
                    }),
                  },
                ],
              },
            ]}
          >
            3DROBE
          </Animated.Text>
        </Pressable>
      ) : (
        <Text style={[styles.logoText, compact && styles.logoTextCompact]}>3DROBE</Text>
      )}

      <View style={[styles.lottieWrapper, compact && styles.lottieWrapperCompact]}>
        <LottieAnimation
          source={businessmanAnimation}
          autoPlay
          loop
          style={{ width: animationSize, aspectRatio: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: "#001f3f",
    overflow: "hidden",
    position: "relative",
    borderBottomWidth: 2,
    borderColor: "rgba(0,150,255,0.4)",
  },

  containerCompact: {
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },

  logoWrapper: {
    marginBottom: 16,
    cursor: "pointer",
  },

  logoWrapperCompact: {
    marginBottom: 8,
  },

  logoText: {
    fontSize: 42,
    fontWeight: "900",
    color: "#00baff",
    letterSpacing: 4,
    textShadowColor: "rgba(0,180,255,1)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },

  logoTextCompact: {
    fontSize: 28,
    letterSpacing: 3,
    textShadowRadius: 12,
  },

  particlesContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },

  particle: {
    width: 5,
    height: 5,
    backgroundColor: "rgba(0,150,255,0.6)",
    borderRadius: 50,
    position: "absolute",
    top: Math.random() * 400,
    left: Math.random() * 400,
    opacity: 0.3,
  },

  lottieWrapper: {
    marginTop: 8,
  },

  lottieWrapperCompact: {
    marginTop: 4,
  },
});
