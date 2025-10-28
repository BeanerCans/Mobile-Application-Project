import { createContext, useContext } from "react";
import { useColorScheme } from "react-native";

type Theme = "light" | "dark" | "system";
const ThemeContext = createContext<{
  theme: Theme | "system";
  setTheme: (theme: Theme) => void;
}>({
  theme: "light",
  setTheme: (theme) => {},
});

function useBinaryTheme() {
  const systemTheme = useColorScheme();
  const theme = useContext(ThemeContext).theme;
  if (theme === "system")
    return systemTheme ?? "light";
  return theme;
}

function toggleTheme(theme: string, setTheme: (theme: Theme) => void) {
  if (theme === "light") setTheme("dark");
  else setTheme("light");
}

export { ThemeContext as default, toggleTheme, Theme, useBinaryTheme };
