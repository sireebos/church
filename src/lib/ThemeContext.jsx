import { createContext, useContext, useEffect, useState } from 'react';

export const DESIGN_STYLES = [
  {
    id: 'editorial',
    num: '01',
    name: 'Warm Editorial',
    desc: 'Cream, Forest Green & Serif Display',
    swatches: ['#faf7f2', '#1b4332'],
  },
  {
    id: 'luxury',
    num: '02',
    name: 'Luxury Sanctuary',
    desc: 'Alabaster, Burnished Bronze & Soft Glass',
    swatches: ['#f8f5f0', '#b47b38'],
  },
  {
    id: 'community',
    num: '03',
    name: 'Modern Community',
    desc: 'Crisp White, Royal Cobalt & Vibrant Cards',
    swatches: ['#f8f9fc', '#1e3a8a'],
  },
  {
    id: 'swiss',
    num: '04',
    name: 'Swiss Editorial',
    desc: 'Warm Ivory, Deep Crimson & 1px Grid',
    swatches: ['#f4f1ea', '#991b1b'],
  },
];

const ThemeContext = createContext({
  style: 'swiss',
  setStyle: () => {},
  styles: DESIGN_STYLES,
  theme: 'light',
  toggleTheme: () => {},
  allowToggle: true,
});

export function ThemeProvider({ children, defaultTheme = 'light', allowToggle = true }) {
  const [style, setStyleState] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('gh_design_style_v2');
      if (DESIGN_STYLES.some((s) => s.id === saved)) return saved;
    }
    return 'swiss';
  });

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('gh_dark_mode');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return defaultTheme === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-style', style);
    try {
      window.localStorage.setItem('gh_design_style_v2', style);
    } catch {
      // ignore
    }
  }, [style]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('gh_dark_mode', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setStyle = (id) => {
    if (DESIGN_STYLES.some((s) => s.id === id)) setStyleState(id);
  };

  const toggleTheme = () => {
    if (!allowToggle) return;
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{ style, setStyle, styles: DESIGN_STYLES, theme, toggleTheme, allowToggle }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
