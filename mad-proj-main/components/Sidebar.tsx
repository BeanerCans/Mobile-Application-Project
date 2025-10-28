import React, { useContext } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Button, Pressable, Switch } from "react-native";
import { Link, router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import colors from "@/assets/colors";
import { signOut } from "firebase/auth";
import { auth } from "@/firebase/firebaseConfig";
import ThemeContext, { Theme } from "@/context/ThemeContext";
import {Picker} from '@react-native-picker/picker';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {theme, setTheme} = useContext(ThemeContext);
  if (!isOpen) return null;

  async function onSignout() {
    await signOut(auth).then(() => {
      console.log("Signed out");
      router.replace('/');
      onClose();
    }).catch((error) => {
      console.log("Error occured signing out: ", error);
    });
  }

  return (
    <View style={styles.sidebar}>
      {/* Close Button */}
      <TouchableOpacity onPress={onClose} style={styles.closeButton}>
        <Ionicons name="close-outline" size={32} color={colors.light.onPrimaryContainer}/>
      </TouchableOpacity>

      {/* Sidebar Content */}
      <ScrollView>
        
        <Link href="/calendarMonthView" onPress={onClose} style={styles.link}>Calendar</Link>
        
        <Link href="/clubsList" onPress={onClose} style={styles.link}>All Clubs List</Link>
        <Link href="/followedClubsList" onPress={onClose} style={styles.link}>Followed Clubs List</Link>
        <Link href="/myEvents" onPress={onClose} style={styles.link}>My Events</Link>
        <View style={styles.themeToggleView}>
          <Text style={styles.themeText}>Theme</Text>
          <Picker
            selectedValue={theme}
            onValueChange={(itemValue: Theme, _: number) =>
              setTheme(itemValue)
            }
            style={styles.themePicker}
            dropdownIconColor={colors.light.onPrimaryContainer}
            >
            <Picker.Item label="System" value="system" />
            <Picker.Item label="Light" value="light" />
            <Picker.Item label="Dark" value="dark" />
          </Picker>
        </View>
        <Pressable onPress={onSignout}>
          <Text style={styles.link}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    position: "absolute",
    top: 0,
    left: 0,
    minWidth: 300,
    width: "40%",
    height: "100%",
    backgroundColor: colors.light.primaryContainer,
    zIndex: 1002,
    padding: 20,
    elevation: 10,
  },
  closeButton: {
    alignSelf: "flex-end" ,
    marginTop: 20,   
  },
  title: {
    fontSize: 24,
    color: "white",
    marginBottom: 20,
  },
  link: {
    fontSize: 22,
    color: "white",
    marginVertical: 10,
  },
  themeToggleView: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  themeText: {
    fontSize: 22,
    color: "white",
    marginVertical: 10,
  },
  themePicker: { 
    height: "100%", 
    width: 120, 
    color: colors.light.onPrimaryContainer, 
    fontSize: 20 
  }
});

export default Sidebar;