import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
  Dimensions,
} from "react-native";

import LottieAnimation from "./LottieAnimation";
declare const window: any;

import businessmanAnimation from "./businessman-notes.json";

const { width } = Dimensions.get('window');

export default function SuitAnimation() {
  const rotateX = useRef(new Animated.Value(0)).current;
  const rotateY = useRef(new Animated.Value(0)).current;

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
    <View style={styles.container}>
      {/* Background Particles */}
      <View style={styles.particlesContainer}>
        {[...Array(25)].map((_, i) => (
          <View key={i} style={styles.particle} />
        ))}
      </View>

      {Platform.OS === "web" ? (
        <Pressable
          {...({
            onMouseMove: handleMouseMove,
            onMouseLeave: resetTilt,
          } as any)}
          style={styles.logoWrapper}
        >
          <Animated.Text
            style={[
              styles.logoText,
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
        <Text style={styles.logoText}>3DROBE</Text>
      )}

      <View style={styles.lottieWrapper}>
        <LottieAnimation
          source={businessmanAnimation}
          autoPlay
          loop
          style={{ width: Math.min(width * 0.8, 360), aspectRatio: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: "#001f3f",
    overflow: "hidden",
    position: "relative",
    borderBottomWidth: 2,
    borderColor: "rgba(0,150,255,0.4)",
  },

  logoWrapper: {
    marginBottom: 20,
    cursor: "pointer",
  },

  logoText: {
    fontSize: 54,
    fontWeight: "900",
    color: "#00baff",
    letterSpacing: 6,
    textShadowColor: "rgba(0,180,255,1)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25,
  },

  particlesContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },

  particle: {
    width: 6,
    height: 6,
    backgroundColor: "rgba(0,150,255,0.6)",
    borderRadius: 50,
    position: "absolute",
    top: Math.random() * 600,
    left: Math.random() * 400,
    opacity: 0.3,
  },

  lottieWrapper: {
    marginTop: 10,
  },
});
