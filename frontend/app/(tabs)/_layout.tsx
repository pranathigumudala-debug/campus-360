import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { Text } from 'react-native';
import useAuthStore from '@/store/authStore';

export default function TabsLayout() {
    const { user, isAuthenticated, logout } = useAuthStore();
    const router = useRouter();
    const segments = useSegments();

    // Auth protection moved to root layout to prevent early navigation
    // Only prevent non-auth users from accessing (tabs)
    useEffect(() => {
        if (!isAuthenticated && segments[0] === '(tabs)') {
            // Don't navigate here; let root layout handle auth
        }
    }, [isAuthenticated, segments]);

    if (!isAuthenticated || !user) {
        return null;
    }

    return (
        <Stack 
            screenOptions={{
                headerTitle(props) {
                    return <Text {...props} className="text-xl text-black font-medium capitalize" />;
                },
                animation: 'slide_from_right',
                presentation: 'modal',
            }}
        />
    )
}
