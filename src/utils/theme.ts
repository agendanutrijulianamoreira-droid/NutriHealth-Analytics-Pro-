import { Theme } from "../types";

export const themes: Record<string, Theme> = {
  esmeralda: {
    id: "esmeralda",
    primary: "#059669",
    secondary: "#0a3d2e",
    primaryLight: "#d1fae5",
    primaryDark: "#064e3b"
  },
  oceano: {
    id: "oceano",
    primary: "#0284c7",
    secondary: "#0c4a6e",
    primaryLight: "#e0f2fe",
    primaryDark: "#075985"
  },
  rosa: {
    id: "rosa",
    primary: "#db2777",
    secondary: "#831843",
    primaryLight: "#fce7f3",
    primaryDark: "#9d174d"
  },
  lavanda: {
    id: "lavanda",
    primary: "#7c3aed",
    secondary: "#4c1d95",
    primaryLight: "#ede9fe",
    primaryDark: "#5b21b6"
  },
  terracota: {
    id: "terracota",
    primary: "#ea580c",
    secondary: "#7c2d12",
    primaryLight: "#ffedd5",
    primaryDark: "#9a3412"
  },
  natureza: {
    id: "natureza",
    primary: "#65a30d",
    secondary: "#365314",
    primaryLight: "#ecfccb",
    primaryDark: "#3f6212"
  }
};

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.style.setProperty('--primary', theme.primary);
  root.style.setProperty('--primary-light', theme.primaryLight);
  root.style.setProperty('--primary-dark', theme.primaryDark);
  root.style.setProperty('--secondary', theme.secondary);
  root.style.setProperty('--secondary-dark', theme.secondary.replace('#', '#0')); // Simple darken for secondary
}

export function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

export function generateThemeFromHex(hex: string): Theme {
  // Simple logic to generate light/dark variants from a single hex
  const rgb = hexToRgb(hex);
  if (!rgb) return themes.esmeralda;

  // Lighten: mix with white
  const lighten = (c: number) => Math.min(255, Math.floor(c + (255 - c) * 0.8));
  // Darken: mix with black
  const darken = (c: number) => Math.floor(c * 0.6);

  const rgbToHex = (r: number, g: number, b: number) => 
    "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);

  return {
    id: "custom",
    primary: hex,
    secondary: rgbToHex(darken(rgb.r), darken(rgb.g), darken(rgb.b)),
    primaryLight: rgbToHex(lighten(rgb.r), lighten(rgb.g), lighten(rgb.b)),
    primaryDark: rgbToHex(darken(rgb.r), darken(rgb.g), darken(rgb.b))
  };
}
