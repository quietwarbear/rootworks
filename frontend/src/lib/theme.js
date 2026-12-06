import { createContext, useContext, useEffect, useState } from "react";

const ThemeCtx = createContext({ dark: false, toggle: () => {} });
const KEY = "rootworks-theme";

export function RootworksThemeProvider({ children }) {
  const [dark, setDark] = useState(() => localStorage.getItem(KEY) === "dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem(KEY, dark ? "dark" : "light");
  }, [dark]);
  return <ThemeCtx.Provider value={{ dark, toggle: () => setDark((d) => !d) }}>{children}</ThemeCtx.Provider>;
}

export const useRootworksTheme = () => useContext(ThemeCtx);

// False when the sign-in service could not be reached; the public site keeps working without it.
export const ClerkReadyCtx = createContext(false);
export const useClerkReady = () => useContext(ClerkReadyCtx);
