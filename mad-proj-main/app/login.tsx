import { View, Text, TextInput, Button, TouchableOpacity, StyleSheet } from "react-native";
import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/firebase/firebaseConfig"
import { useRouter } from "expo-router";
import StyledStatusBar from "@/components/StyledStatusBar";
import { useBinaryTheme } from "@/context/ThemeContext";
import colors from "@/assets/colors";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const styles = useThemedStyles();

  const login = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log("Login successful as", email);
      router.replace("/");
    } catch (e) {
      console.error("Login failed", e);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.wrapper}>
        <Text style={styles.textStyle}>Email</Text>
        <TextInput testID="emailInput" style={[styles.inputBox, styles.textStyle]} onChangeText={setEmail} value={email} autoCapitalize="none" />
        <Text style={styles.textStyle}>Password</Text>
        <TextInput testID="passwordInput" style={[styles.inputBox, styles.textStyle]} onChangeText={setPassword} value={password} secureTextEntry />
        <TouchableOpacity testID="loginBtn" onPress={login} style={styles.login}>
          <Text style={styles.loginText}>Log in</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity testID="signupBtn" style={styles.createAccBtn} onPress={() => router.push("/signup")}>
        <Text style={styles.textStyle}>No account? Create one here</Text>
      </TouchableOpacity>
      <StyledStatusBar/>
    </View>
  );
}


function useThemedStyles() {
  const theme = useBinaryTheme();
  const c = colors[theme];

  return StyleSheet.create({
    root: {
      backgroundColor: colors[theme].background,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      height: "100%",
    },
    inputBox: {
      marginTop: 10,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: colors[theme].outline,
      borderRadius: 10
    },
    wrapper: {
      width: "40%",
      minWidth: 350
    },
    login: {
      marginTop: 10,
      padding: 15,
      borderRadius: 20,
      backgroundColor: colors[theme].primaryContainer,
      alignItems: "center",
    },
    loginText: {
      color: colors[theme].onPrimaryContainer,
    },
    createAccBtn: {
      marginTop: 100
    },
    textStyle: {
      color: colors[theme].onBackground
    }
  })
}