import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import useAuthStore from '@/store/authStore';
import useRoleProtection from '@/hooks/useRoleProtection';

const VendorLayout = () => {
    const { isLoading } = useRoleProtection(['vendor']);

    if (isLoading) {
        return (
            <View className="flex-1 justify-center items-center bg-white">
                <ActivityIndicator size="large" color="#4A9D5B" />
            </View>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <Stack
                screenOptions={{
                    headerStyle: {
                        backgroundColor: '#FFFFFF',
                    },
                    headerTintColor: '#4A9D5B',
                    headerTitleStyle: {
                        fontWeight: 'bold',
                    },
                    headerShadowVisible: false,
                }}
            >
                <Stack.Screen name="index" options={{ title: 'Vendor Dashboard', headerTitleAlign: 'center' }} />
                <Stack.Screen name="inventory" options={{ title: 'Inventory Management', headerTitleAlign: 'center' }} />
                <Stack.Screen name="orders" options={{ title: 'Order Management', headerTitleAlign: 'center' }} />
                {/* <Stack.Screen name="sales" options={{ title: 'Sales Analytics', headerTitleAlign: 'center' }} />
                <Stack.Screen name="profile" options={{ title: 'Vendor Profile', headerTitleAlign: 'center' }} /> */}
            </Stack>
        </SafeAreaView>
    );
};

export default VendorLayout;
