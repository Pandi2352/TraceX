import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

interface ThemePrefs {
  density: string;
  fontSize: string;
  accentColor: string;
}

interface ThemeContextType {
  prefs: ThemePrefs;
  setPrefs: (prefs: Partial<ThemePrefs>) => void;
}

const defaults: ThemePrefs = {
  density: "comfortable",
  fontSize: "default",
  accentColor: "#1E5185",
};

const ThemeContext = createContext<ThemeContextType>({
  prefs: defaults,
  setPrefs: () => {},
});

// HSL manipulation for accent color variants
function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function applyTheme(prefs: ThemePrefs) {
  const root = document.documentElement;

  // Density
  const densityMap: Record<string, string> = { compact: "4px", comfortable: "6px", spacious: "8px" };
  root.style.setProperty("--density-padding", densityMap[prefs.density] || "6px");
  root.setAttribute("data-density", prefs.density);

  // Font size
  const fontMap: Record<string, string> = { small: "13px", default: "14px", large: "15px" };
  root.style.fontSize = fontMap[prefs.fontSize] || "14px";

  // Accent color
  if (prefs.accentColor && /^#[0-9A-Fa-f]{6}$/.test(prefs.accentColor)) {
    const [h, s, l] = hexToHsl(prefs.accentColor);
    root.style.setProperty("--color-accent", `hsl(${h} ${s}% ${l}%)`);
    root.style.setProperty("--color-accent-hover", `hsl(${h} ${s}% ${Math.max(l - 6, 10)}%)`);
    root.style.setProperty("--color-accent-muted", `hsl(${h} ${s}% ${l}% / 0.1)`);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [prefs, setPrefsState] = useState<ThemePrefs>(() => {
    try {
      const stored = localStorage.getItem("themePrefs");
      return stored ? { ...defaults, ...JSON.parse(stored) } : defaults;
    } catch { return defaults; }
  });

  // Load from server on auth
  useEffect(() => {
    if (!token) return;
    api.getProfile().then((data) => {
      const p = data.user?.preferences;
      if (p) {
        const merged = {
          density: p.density || defaults.density,
          fontSize: p.fontSize || defaults.fontSize,
          accentColor: p.accentColor || defaults.accentColor,
        };
        setPrefsState(merged);
        localStorage.setItem("themePrefs", JSON.stringify(merged));
      }
    }).catch(() => {});
  }, [token]);

  // Apply on change
  useEffect(() => {
    applyTheme(prefs);
  }, [prefs]);

  const setPrefs = (partial: Partial<ThemePrefs>) => {
    const updated = { ...prefs, ...partial };
    setPrefsState(updated);
    localStorage.setItem("themePrefs", JSON.stringify(updated));
  };

  return (
    <ThemeContext.Provider value={{ prefs, setPrefs }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
