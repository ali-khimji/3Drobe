import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import SuitAnimation from "../components/SuitAnimation";

/* ----------------------------------------------------------- */
/* 🔵 Blue Neon Glow (same as SignIn + SignUp) */
/* ----------------------------------------------------------- */
const glow = {
  shadowColor: "#4aa8ff",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: 18,
  elevation: 15,
};

export default function ChangePasswordScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState("");

  return (
    <View style={styles.container}>

      {/* 🔵 SAME HEADER ANIMATION */}
      <SuitAnimation />

      <Text style={styles.title}>Reset Your Password</Text>

      {/* Email Input */}
      <TextInput
        style={styles.input}
        placeholder="Enter your email"
        placeholderTextColor="#555"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />

      {/* Send Reset Link */}
      <TouchableOpacity style={styles.resetButton}>
        <Text style={styles.resetButtonText}>Send Reset Link</Text>
      </TouchableOpacity>

      {/* Back Link */}
      <TouchableOpacity
        onPress={() => navigation.navigate("SignIn" as never)}
      >
        <Text style={styles.link}>Back to Sign In</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ----------------------------------------------------------- */
/* 🔵 FULL MATCHED STYLE */
/* ----------------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1a2b",
    padding: 20,
  },

  title: {
    color: "white",
    fontSize: 26,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },

  input: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
  },

  resetButton: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    ...glow,
  },

  resetButtonText: {
    textAlign: "center",
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },

  link: {
    color: "#4aa8ff",
    textAlign: "center",
    marginTop: 15,
    fontSize: 16,
  },
});
