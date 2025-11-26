import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import SuitAnimation from "../components/SuitAnimation";

/* STATIC IMAGE IMPORTS */
const googleIcon = require("../icons/google.png");
const appleIcon = require("../icons/apple.png");

export default function SignUpScreen() {
  const navigation = useNavigation();
  const [showEmailForm, setShowEmailForm] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  return (
    <View style={styles.container}>
      <SuitAnimation />

      {/* ---------- EMAIL SIGN-UP FORM ---------- */}
      {showEmailForm ? (
        <>
          {/* Back Button */}
          <TouchableOpacity onPress={() => setShowEmailForm(false)}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Create an Account</Text>

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#555"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#555"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            placeholderTextColor="#555"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          {/* Create Account Button */}
          <TouchableOpacity style={styles.signupButton}>
            <Text style={styles.signupButtonText}>Sign Up</Text>
          </TouchableOpacity>

          {/* Already have account */}
          <TouchableOpacity
            onPress={() => navigation.navigate("SignIn" as never)}
          >
            <Text style={styles.link}>Already have an account? Sign In</Text>
          </TouchableOpacity>

          {/* Small Google Button */}
          <TouchableOpacity
            style={styles.smallGoogleButton}
            onPress={() => Linking.openURL("https://accounts.google.com/signin")}
          >
            <Image source={googleIcon} style={styles.smallGoogleIcon} />
            <Text style={styles.smallGoogleText}>Continue with Google</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          {/* ---------- MAIN SIGN-UP OPTIONS ---------- */}

          {/* Google Sign Up */}
          <TouchableOpacity
            style={styles.googleButton}
            onPress={() => Linking.openURL("https://accounts.google.com/signin")}
          >
            <Image source={googleIcon} style={styles.googleIcon} />
            <Text style={styles.googleText}>Continue with Google</Text>
          </TouchableOpacity>

          {/* Apple Sign Up */}
          <TouchableOpacity
            style={styles.appleButton}
            onPress={() => Linking.openURL("https://appleid.apple.com")}
          >
            <Image source={appleIcon} style={styles.appleIcon} />
            <Text style={styles.appleText}>Continue with Apple</Text>
          </TouchableOpacity>

          {/* Email Sign Up */}
          <TouchableOpacity
            style={styles.emailButton}
            onPress={() => setShowEmailForm(true)}
          >
            <Text style={styles.emailText}>Sign Up with Email</Text>
          </TouchableOpacity>

          {/* TEST BUTTON → Goes to MainScreen */}
          <TouchableOpacity
            style={styles.testButton}
            onPress={() => navigation.navigate("MainScreen" as never)}
          >
            <Text style={styles.testButtonText}>Continue to App (Test)</Text>
          </TouchableOpacity>

          {/* Already have account */}
          <TouchableOpacity
            onPress={() => navigation.navigate("SignIn" as never)}
          >
            <Text style={styles.link}>Already have an account? Sign In</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

/* ----------------------------------------------------------- */
/* 🔵 Blue Neon Glow Style */
/* ----------------------------------------------------------- */
const glow = {
  shadowColor: "#4aa8ff",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.8,
  shadowRadius: 18,
  elevation: 15,
};

/* ----------------------------------------------------------- */
/* 🔵 FULL STYLESHEET */
/* ----------------------------------------------------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0e1a2b",
    padding: 20,
  },

  backButton: {
    color: "#4aa8ff",
    fontSize: 18,
    marginVertical: 10,
  },

  title: {
    color: "white",
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 20,
  },

  /* --- GOOGLE BUTTON --- */
  googleButton: {
    flexDirection: "row",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    ...glow,
  },
  googleIcon: {
    width: 22,
    height: 22,
    marginRight: 10,
  },
  googleText: {
    fontSize: 18,
    fontWeight: "600",
  },

  /* --- APPLE BUTTON --- */
  appleButton: {
    flexDirection: "row",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
    ...glow,
  },
  appleIcon: {
    width: 22,
    height: 22,
    marginRight: 10,
    resizeMode: "contain",
  },
  appleText: {
    fontSize: 18,
    fontWeight: "600",
  },

  /* --- EMAIL BUTTON --- */
  emailButton: {
    backgroundColor: "#1e90ff",
    padding: 16,
    borderRadius: 50,
    alignItems: "center",
    marginTop: 18,
    ...glow,
  },
  emailText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },

  /* --- INPUTS --- */
  input: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
  },

  signupButton: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    ...glow,
  },
  signupButtonText: {
    textAlign: "center",
    color: "white",
    fontSize: 18,
    fontWeight: "700",
  },

  link: {
    color: "#4aa8ff",
    textAlign: "center",
    marginTop: 10,
    fontSize: 16,
  },

  /* --- SMALL GOOGLE BUTTON --- */
  smallGoogleButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 50,
    marginTop: 20,
    ...glow,
  },
  smallGoogleIcon: {
    width: 18,
    height: 18,
    marginRight: 8,
  },
  smallGoogleText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },

  /* --- TEST BUTTON → Go to MainScreen --- */
  testButton: {
    backgroundColor: "#4aa8ff",
    padding: 14,
    borderRadius: 50,
    alignItems: "center",
    marginTop: 25,
    ...glow,
  },
  testButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 18,
  },
});
