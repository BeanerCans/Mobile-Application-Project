import React, { useContext, useEffect, useState } from "react";
import { Stack } from "expo-router";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";
import Sidebar from "@/components/Sidebar";
import { TouchableOpacity, StyleSheet } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ThemeContext, { Theme } from "@/context/ThemeContext";
import colors from "@/assets/colors";
import { auth } from "@/firebase/firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";

const Layout = () => {
  return (
    <SidebarProvider>
      <ThemeWrapper>
      <SidebarWrapper>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="map/[eventId]" options={{ headerShown: false }} />
            <Stack.Screen name="calendarMonthView" options={{ headerShown: false }} />
            <Stack.Screen name="calendar/[day]" options={{ headerShown: false }} />
            <Stack.Screen name="clubsList" options={{ headerShown: false }} />
            <Stack.Screen name="club/[clubId]" options={{ headerShown: false }} />
            <Stack.Screen name="myEvents" options={{ headerShown: false }} />
            <Stack.Screen name="followedClubsList" options={{ headerShown: false }} />
          </Stack>
        </SidebarWrapper>
      </ThemeWrapper>
    </SidebarProvider>
  );
};

const SidebarWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isOpen, toggleSidebar } = useSidebar();
  const [ isLoggedIn, setIsLoggedIn ] = useState(auth.currentUser != null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    });

    return unsubscribe;
  }, []);

  return (
    <>
      {/* Sidebar Component */}
      <Sidebar isOpen={isOpen} onClose={toggleSidebar} />

      {/* Universal Sidebar Toggle Button */}
      {isLoggedIn && <TouchableOpacity style={styles.menuButton} onPress={toggleSidebar}>
        <Ionicons name="menu" size={24} color="white" />
      </TouchableOpacity>
      }

      {/* Page Content */}
      {children}
    </>
  );
};

function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  return <ThemeContext.Provider value={{theme, setTheme}}>
    {children}
  </ThemeContext.Provider>;
}

const styles = StyleSheet.create({
  menuButton: {
    position: "absolute",
    top: 40,
    left: 20,
    zIndex: 1001,
    backgroundColor: colors.light.primaryContainer,
    padding: 10,
    borderRadius: 50, // Circular button
    elevation: 5, // Shadow for better visibility
  },
});

export default Layout;