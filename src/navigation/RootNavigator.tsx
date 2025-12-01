import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TabNavigator } from './TabNavigator';
import ReelViewerScreen from '../screens/ReelViewerScreen';
import type { FeedItem } from '../data/models';

// Define the param list for the root stack navigator
export type RootStackParamList = {
  RootTabs: undefined;
  ReelViewer: {
    items: FeedItem[];
    initialIndex: number;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="RootTabs" component={TabNavigator} />
      <Stack.Screen
        name="ReelViewer"
        component={ReelViewerScreen}
        options={{
          headerShown: false,
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
        }}
      />
    </Stack.Navigator>
  );
};
