import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useLocale } from '../providers/LocaleProvider';

import WelcomeScreen from '../screens/WelcomeScreen';
import AuthNavigator from './AuthNavigator';
import TabNavigator from './TabNavigator';
import DreamDetailScreen from '../screens/dream/DreamDetailScreen';
import BackendTestScreen from '../screens/BackendTestScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';

const Stack = createStackNavigator();

export default function RootNavigator() {
  const { t } = useLocale();

  return (
    <Stack.Navigator screenOptions={{
      headerBackTitle: t('back'),
      headerStyle: {
        backgroundColor: '#1a1a2e',
      },
      headerTintColor: '#fff',
    }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Auth" component={AuthNavigator} options={{ headerShown: false }} />
      <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
      <Stack.Screen name="DreamDetail" component={DreamDetailScreen} options={{
        title: t('dreamDetail'),
        presentation: "modal",
        headerStyle: {
          backgroundColor: '#1a1a2e',
        },
      }} />
      <Stack.Screen name="BackendTest" component={BackendTestScreen} options={{
        title: t('backendTest'),
        headerStyle: {
          backgroundColor: '#1a1a2e',
        },
      }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{
        title: t('profile_settings'),
        headerStyle: {
          backgroundColor: '#1a1a2e',
        },
      }} />
    </Stack.Navigator>
  );
}
