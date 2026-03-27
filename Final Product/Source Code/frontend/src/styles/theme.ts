// Centralized theme for consistent styling across the app

export const colors = {
  // Primary colors
  primary: '#4aa8ff',
  primaryDark: '#3a8ee0',
  
  // Background colors
  background: '#0e1a2b',
  backgroundDark: '#0b1623',
  backgroundDarker: '#09111c',
  
  // Surface colors
  surface: 'rgba(255,255,255,0.06)',
  surfaceLight: 'rgba(255,255,255,0.1)',
  
  // Text colors
  text: '#ffffff',
  textSecondary: 'rgba(255,255,255,0.7)',
  textMuted: 'rgba(255,255,255,0.5)',
  textLink: '#4aa8ff',
  
  // Input colors
  inputBackground: '#ffffff',
  inputPlaceholder: '#888',
  inputBorder: 'transparent',
  
  // Status colors
  error: '#ff4444',
  errorBg: 'rgba(255, 68, 68, 0.1)',
  success: '#2ecc71',
  successBg: 'rgba(46, 204, 113, 0.1)',
  warning: '#f1c40f',
  warningBg: 'rgba(241, 196, 15, 0.1)',
  
  // Border colors
  border: 'rgba(255,255,255,0.2)',
  borderLight: 'rgba(255,255,255,0.08)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 50,
  full: 999,
};

export const typography = {
  // Font sizes
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 28,
  
  // Font weights
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const shadows = {
  glow: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 10,
  },
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
};
