import React, { createContext, ReactNode, useContext } from 'react';
import { useColorScheme } from 'react-native';

export interface Theme {
  colors: {
    // Globals
    background: string;
    secondBackground: string;
    text: string;


    // Tabbar
    activeTab: string;
  };
}

const lightTheme: Theme = {
  colors: {
    // Globals
    background: '#FFFFFF',
    secondBackground: '#FFFFFF',
    text: '#171717',

    // Tabbar
    activeTab: '',
  },
};

const darkTheme: Theme = {
  colors: {
    // Globals
    background: '#171717',
    secondBackground: '#2f2f2fff',
    text: '#ffffffff',

    // Tabbar
    activeTab: '#38bdf8',
  },
};

interface ThemeContextType {
  colors: Theme['colors'];
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = isDark ? darkTheme : lightTheme;

  const value: ThemeContextType = {
    colors: theme.colors,
    isDark,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};