import React from 'react';
import { View, Text } from 'react-native';
import { Redirect } from 'expo-router';
import useAuthStore from '@/store/authStore';
import { routePermissions, UserRole } from '@/constants/rbac';

interface RoleGuardProps {
    children: React.ReactNode;
    allowedRoles: UserRole[];
    fallbackRoute?: string;
}

export default function RoleGuard({ 
    children, 
    allowedRoles, 
    fallbackRoute 
}: RoleGuardProps) {
    const { isAuthenticated, user, isLoading } = useAuthStore();

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text>Loading...</Text>
            </View>
        );
    }

    // Not authenticated: redirect to login
    if (!isAuthenticated || !user) {
        return <Redirect href="/login" />;
    }

    // Check if user role is allowed
    if (!allowedRoles.includes(user.role)) {
        // Use fallback route or default home route for user's role
        const redirectTo = fallbackRoute || routePermissions.getHomeRoute(user.role);
        return <Redirect href={redirectTo} />;
    }

    return <>{children}</>;
}
