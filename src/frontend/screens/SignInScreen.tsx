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
/* 🔵 Blue Neon Glow (same as SignUpScreen) */
/* ----------------------------------------------------------- */
const glow = {
  shadowColor: "#4aa8ff",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: 18,
  elevation: 15,
};

export default function SignInScreen() {
  const navigation = useNavigation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <View style={styles.container}>
      {/* 🔵 SAME TOP ANIMATION AS SIGN UP */}
      <SuitAnimation />

      <Text style={styles.title}>Welcome Back</Text>

      {/* Email */}
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#555"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />

      {/* Password */}
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#555"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {/* Sign In Button */}
      <TouchableOpacity style={styles.signinButton}>
        <Text style={styles.signinButtonText}>Sign In</Text>
      </TouchableOpacity>

      {/* Links */}
      <TouchableOpacity
        onPress={() => navigation.navigate("SignUp" as never)}
      >
        <Text style={styles.link}>Don't have an account? Sign Up</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate("ChangePassword" as never)}
      >
        <Text style={styles.link}>Forgot Password?</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ----------------------------------------------------------- */
/* 🔵 SAME DESIGN LANGUAGE AS SIGN UP */
/* ----------------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1a2b",
    padding: 20,
  },

  title: {
    color: "white",
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 20,
    marginTop: 10,
  },

  // Input Fields
  input: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
  },

  // Sign In Button
  signinButton: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    ...glow,
  },

  signinButtonText: {
    textAlign: "center",
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },

  // Links
  link: {
    color: "#4aa8ff",
    textAlign: "center",
    marginTop: 12,
    fontSize: 16,
  },
});

