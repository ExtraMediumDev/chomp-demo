import React from 'react';
import { View, StyleSheet, Platform, Dimensions } from 'react-native';
import { colors } from '../theme/colors';

const MAX_WIDTH = 430; // iPhone 14 Pro Max width

interface WebContainerProps {
  children: React.ReactNode;
  fullHeight?: boolean;
}

export const WebContainer: React.FC<WebContainerProps> = ({ children, fullHeight = true }) => {
  if (Platform.OS !== 'web') {
    // On native, just render children directly
    return <>{children}</>;
  }

  return (
    <View style={styles.outerContainer}>
      <View style={[styles.innerContainer, fullHeight && styles.fullHeight]}>
        {children}
      </View>
    </View>
  );
};

// Hook to get container width for responsive layouts
export const useContainerWidth = () => {
  const { width } = Dimensions.get('window');
  if (Platform.OS === 'web') {
    return Math.min(width, MAX_WIDTH);
  }
  return width;
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#0a0a0a', // Darker background for outer area
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    backgroundColor: colors.background,
    // Add subtle shadow/border on web for depth
    ...(Platform.OS === 'web' ? {
      boxShadow: '0 0 40px rgba(0,0,0,0.5)',
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: '#1a1a1a',
    } : {}),
  },
  fullHeight: {
    flex: 1,
  },
});

