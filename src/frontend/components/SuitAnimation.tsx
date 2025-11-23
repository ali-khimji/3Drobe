import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
} from "react-native";
import Lottie from "lottie-react";

// ✅ FIX: STATIC IMPORT so iOS does NOT crash
import businessmanAnimation from "./businessman-notes.json";

export default function SuitAnimation() {
  const rotateX = useRef(new Animated.Value(0)).current;
  const rotateY = useRef(new Animated.Value(0)).current;

  const handleMouseMove = (e: any) => {
    const x = e.nativeEvent.clientX;
    const y = e.nativeEvent.clientY;

    const tiltX = ((y / window.innerHeight) - 0.5) * 30; // -15° to 15°
    const tiltY = ((x / window.innerWidth) - 0.5) * 30;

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
      {/* Floating neon particles */}
      <View style={styles.particlesContainer}>
        {[...Array(25)].map((_, i) => (
          <View key={i} style={styles.particle} />
        ))}
      </View>

      {/* 3D interactive logo (web only) */}
      {Platform.OS === "web" ? (
        <Pressable
          style={styles.logoWrapper}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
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

      {/* Lottie Animation */}
      <View style={styles.lottieWrapper}>
        <Lottie
          animationData={businessmanAnimation}
          autoPlay
          loop
          style={{ width: 240, height: 240 }}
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
    borderColor: "rgba(0, 150, 255, 0.4)",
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
    textShadowColor: "rgba(0, 180, 255, 1)",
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
    backgroundColor: "rgba(0, 150, 255, 0.6)",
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
