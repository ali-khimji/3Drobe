// Cross-platform ScrollView with better web support
import React from 'react';
import { ScrollView, Platform, ScrollViewProps, StyleSheet } from 'react-native';

interface CrossPlatformScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
}

export const CrossPlatformScrollView: React.FC<CrossPlatformScrollViewProps> = ({
  children,
  style,
  contentContainerStyle,
  ...props
}) => {
  if (Platform.OS === 'web') {
    return (
      <ScrollView
        style={[styles.webScrollView, style]}
        contentContainerStyle={[styles.webContentContainer, contentContainerStyle]}
        {...props}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={style}
      contentContainerStyle={contentContainerStyle}
      {...props}
    >
      {children}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  webScrollView: {
    flex: 1,
    width: '100%',
  },
  webContentContainer: {
    minHeight: '100%',
    paddingBottom: 40, // Extra padding for web
  },
});
