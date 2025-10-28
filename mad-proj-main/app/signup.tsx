import { View, Text, TextInput, Button, TouchableOpacity, StyleSheet } from "react-native";
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/firebase/firebaseConfig"
import { doc, setDoc } from "firebase/firestore";
import { useRouter } from "expo-router";
import StyledStatusBar from "@/components/StyledStatusBar";
import { useBinaryTheme } from "@/context/ThemeContext";
import colors from "@/assets/colors";

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentNumber, setStudentNumber] = useState("");
  const [university, setUniversity] = useState("La Trobe");
  const styles = useThemedStyles();

  const signup = async () => {
  try {
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCred.user;

    // Save extra info to Firestore under /users/{uid}
    await setDoc(doc(db, "users", user.uid), {
      email: user.email,
      firstName,
      lastName,
      studentNumber,
      university,
      createdAt: new Date(),
      followedEvents: [],
      followedClubs: [],
    });

    router.replace("/");
  } catch (e) {
    console.error("Signup failed", e);
  }
};

  return (
    <View style={styles.root}>
      <View style={styles.wrapper}>
        <Text style={styles.textStyle}>First Name</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} onChangeText={setFirstName} value={firstName} />
        <Text style={styles.textStyle}>Last Name</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} onChangeText={setLastName} value={lastName} />
        <Text style={styles.textStyle}>Student Number</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} onChangeText={setStudentNumber} value={studentNumber} keyboardType="numeric" />
        <Text style={styles.textStyle}>University</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} editable={false} value={university} />

        <Text style={styles.textStyle}>Email</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} onChangeText={setEmail} value={email} autoCapitalize="none" />
        <Text style={styles.textStyle}>Password</Text>
        <TextInput style={[styles.inputBox, styles.textStyle]} onChangeText={setPassword} value={password} secureTextEntry />
        <TouchableOpacity style={styles.createAccBtn} onPress={signup}>
          <Text style={styles.createAccText}>Create Account</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.loginBtn} onPress={() => router.push("/login")}>
        <Text style={styles.loginText}>Already have an account? Log in here</Text>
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
      marginTop: 5,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors[theme].outline,
      borderRadius: 10
    },
    wrapper: {
      width: "40%",
      minWidth: 350
    },
    createAccBtn: {
      marginTop: 10,
      padding: 15,
      borderRadius: 20,
      backgroundColor: colors[theme].primaryContainer,
      alignItems: "center",
    },
    createAccText: {
      color: colors[theme].onPrimaryContainer,
    },
    loginBtn: {
      marginTop: 100
    },
    loginText: {
      color: colors[theme].onBackground
    },
    textStyle: {
      color: colors[theme].onBackground
    }
  })
}