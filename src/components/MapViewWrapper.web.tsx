// Web version - placeholder since react-native-maps doesn't support web
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

// Placeholder MapView for web
export const MapView = React.forwardRef<any, any>(({ children, style, ...props }, ref) => (
  <View style={[styles.container, style]}>
    <Text style={styles.icon}>🗺️</Text>
    <Text style={styles.title}>Map View</Text>
    <Text style={styles.text}>Maps are available on iOS and Android only.</Text>
    <Text style={styles.text}>Switch to List view to see restaurants.</Text>
  </View>
));

// Placeholder Marker that renders nothing
export const Marker: React.FC<any> = () => null;

export const isMapSupported = false;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    padding: spacing.xl,
  },
  icon: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  text: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});

