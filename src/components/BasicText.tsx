import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

interface BasicTextProps extends TextProps {
  variant?: 'title' | 'subtitle' | 'body' | 'bodySmall' | 'caption';
}

export const BasicText: React.FC<BasicTextProps> = ({
  variant = 'body',
  style,
  children,
  ...props
}) => {
  return (
    <Text style={[styles.base, typography[variant], style]} {...props}>
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },
});

