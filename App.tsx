import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StyleSheet, StatusBar } from "react-native";
import { AuthProvider } from "./src/providers/AuthProvider";
import { DreamProvider } from "./src/providers/DreamProvider";
import { LocaleProvider } from "./src/providers/LocaleProvider";
import RootNavigator from './src/navigation/RootNavigator';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={styles.container}>
        <LocaleProvider>
          <AuthProvider>
            <DreamProvider>
              <NavigationContainer>
                <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
                <RootNavigator />
              </NavigationContainer>
            </DreamProvider>
          </AuthProvider>
        </LocaleProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
});
