import colors from "@/assets/colors";
import { useBinaryTheme } from "@/context/ThemeContext";
import { StatusBar } from "expo-status-bar";

export default function () {
  const theme = useBinaryTheme();
  return (
    <StatusBar
      style={theme === "light" ? "dark" : "light"}
      backgroundColor={colors[theme].background}
    />
  );
}
