import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PlusCircle, User, Clock, Home, Globe } from "lucide-react-native";
import { useLocale } from '../providers/LocaleProvider';

import HomeScreen from '../screens/tabs/HomeScreen';
import NewDreamScreen from '../screens/tabs/NewDreamScreen';
import PublicScreen from '../screens/tabs/PublicScreen';
import HistoryScreen from '../screens/tabs/HistoryScreen';
import ProfileScreen from '../screens/tabs/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
    const { t, locale } = useLocale();

    return (
        <Tab.Navigator
            key={locale}
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: "#e94560",
                tabBarInactiveTintColor: "#666",
                tabBarStyle: {
                    backgroundColor: "#1a1a2e",
                    borderTopColor: "#2a2a3e",
                },
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarLabel: t('tabs_home'),
                    tabBarIcon: ({ color }) => <Home size={24} color={color} />,
                }}
            />
            <Tab.Screen
                name="NewDream"
                component={NewDreamScreen}
                options={{
                    tabBarLabel: t('tabs_newDream'),
                    tabBarIcon: ({ color }) => <PlusCircle size={24} color={color} />,
                }}
            />
            <Tab.Screen
                name="Public"
                component={PublicScreen}
                options={{
                    tabBarLabel: t('tabs_public'),
                    tabBarIcon: ({ color }) => <Globe size={24} color={color} />,
                }}
            />
            <Tab.Screen
                name="History"
                component={HistoryScreen}
                options={{
                    tabBarLabel: t('tabs_history'),
                    tabBarIcon: ({ color }) => <Clock size={24} color={color} />,
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    tabBarLabel: t('tabs_profile'),
                    tabBarIcon: ({ color }) => <User size={24} color={color} />,
                }}
            />
        </Tab.Navigator>
    );
}
