// Dark theme colors
export const colors = {
  // Core
  primary: '#FF6B35',
  secondary: '#4ECDC4',
  
  // Backgrounds
  background: '#000000',
  surface: '#121212',
  surfaceLight: '#1E1E1E',
  card: '#1A1A1A',
  
  // Text
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  muted: '#6B6B6B',
  
  // UI Elements
  accent: '#FF6B35',
  border: '#2A2A2A',
  
  // Status
  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  
  // Tab bar
  tabBarBackground: '#000000',
  tabBarBorder: '#1A1A1A',
  tabActive: '#FFFFFF',
  tabInactive: '#6B6B6B',
} as const;

export type ColorKey = keyof typeof colors;
