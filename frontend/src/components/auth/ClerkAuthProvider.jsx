import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { dark as darkTheme } from "@clerk/ui/themes";
import { useRootworksTheme, ClerkReadyCtx } from "@/lib/theme";

const LIGHT = {
  colorPrimary: "#2D4A3E",
  colorPrimaryForeground: "#F9F6EE",
  colorBackground: "#FCFAF5",
  colorForeground: "#1C1917",
  colorBorder: "#D6CEBF",
  fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
  borderRadius: "0.25rem",
};
const DARK = { ...LIGHT, colorPrimary: "#8FB8A3", colorPrimaryForeground: "#14120E", colorBackground: "#24201A", colorForeground: "#F5F2EB", colorBorder: "#38332B" };

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClerkAuthProvider({ children }) {
  const navigate = useNavigate();
  const { dark } = useRootworksTheme();
  const [config, setConfig] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const cfg = await (await fetch(`${BACKEND_URL}/api/clerk/config`, { signal: AbortSignal.timeout(4000) })).json();
        if (cfg.enabled) return cancelled || setConfig(cfg);
      } catch {}
      if (cancelled) return;
      if (attempt >= 3) return setUnavailable(true);
      setTimeout(() => load(attempt + 1), 1200);
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // Without sign-in the free library, map, journal and book still work; only the editor is off.
  if (unavailable) return <ClerkReadyCtx.Provider value={false}>{children}</ClerkReadyCtx.Provider>;
  if (!config) return null;
  const appearance = dark ? { theme: darkTheme, variables: DARK, captcha: { theme: "dark" } } : { variables: LIGHT };
  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/editor"
      signUpFallbackRedirectUrl="/editor"
      afterSignOutUrl="/"
    >
      <ClerkReadyCtx.Provider value={true}>{children}</ClerkReadyCtx.Provider>
    </ClerkProvider>
  );
}
