import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { theme } from '../../shared/theme';

export type Palette = { [K in keyof typeof theme.dark]: string };

const ThemeContext = createContext<Palette>(theme.dark);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Dark first: only switch to light when the phone explicitly asks for it.
  const scheme = useColorScheme();
  const colors = scheme === 'light' ? theme.light : theme.dark;
  return <ThemeContext.Provider value={colors}>{children}</ThemeContext.Provider>;
}

export function usePalette(): Palette {
  return useContext(ThemeContext);
}

export const fonts = {
  heading: 'Poppins_800ExtraBold',
  label: 'Poppins_600SemiBold',
  body: 'Poppins_400Regular',
} as const;
