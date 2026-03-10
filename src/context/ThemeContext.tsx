import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

interface ThemeContextType {
  theme: {
    primaryColor: string;
    secondaryColor: string;
    buttonColor: string;
    headerColor: string;
    backgroundStyle: string;
  };
  setTheme: (theme: any) => void;
}

const defaultTheme = {
  primaryColor: '#ff4e00',
  secondaryColor: '#3a1510',
  buttonColor: '#ff4e00',
  headerColor: '#ffffff',
  backgroundStyle: 'default',
};

const ThemeContext = createContext<ThemeContextType>({
  theme: defaultTheme,
  setTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState(defaultTheme);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'theme'), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setThemeState({ ...defaultTheme, ...data });
        
        // Apply to CSS variables
        document.documentElement.style.setProperty('--primary-color', data.primaryColor || defaultTheme.primaryColor);
        document.documentElement.style.setProperty('--secondary-color', data.secondaryColor || defaultTheme.secondaryColor);
        document.documentElement.style.setProperty('--button-color', data.buttonColor || defaultTheme.buttonColor);
        document.documentElement.style.setProperty('--header-color', data.headerColor || defaultTheme.headerColor);
      }
    }, (error) => {
      console.error("Theme Firestore error:", error);
    });

    return unsubscribe;
  }, []);

  const contextValue = useMemo(() => ({ theme, setTheme: setThemeState }), [theme]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
