// Cross-platform SafeAreaView that works on web and mobile
import React from 'react';
import { View, Platform, ViewStyle, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface CrossPlatformSafeAreaViewProps {
  children: React.ReactNode;
  style?: ViewStyle;
  edges?: Array<'top' | 'right' | 'bottom' | 'left'>;
}

export const CrossPlatformSafeAreaView: React.FC<CrossPlatformSafeAreaViewProps> = ({
  children,
  style,
  edges,
}) => {
  if (Platform.OS === 'web') {
    // On web, just use a regular View with web-safe styling
    return <View style={[styles.webContainer, style]}>{children}</View>;
  }

  // On mobile, use the actual SafeAreaView
  return (
    <SafeAreaView style={style} edges={edges}>
      {children}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 1200, // Max width for better desktop experience
    marginHorizontal: 'auto',
  },
});
