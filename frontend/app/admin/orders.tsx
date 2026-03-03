import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AppStatusBar from '@/components/AppStatusBar';

const Orders = () => {
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(false);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
    }, []);

    return (
        <SafeAreaView className="flex-1 bg-gray-100" style={{ paddingTop: -28 }} edges={['top', 'left', 'right']}>
            <AppStatusBar />
            <ScrollView 
                className="p-4"
                refreshControl={
                    <RefreshControl 
                        refreshing={refreshing} 
                        onRefresh={onRefresh} 
                        tintColor="#000" 
                        colors={['#00f']} 
                    />
                }
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                <View className="mb-6">
                    <Text className="text-2xl font-bold mb-2 text-gray-800">System Monitoring</Text>
                    <Text className="text-sm text-gray-600">Monitor real-time platform status and system health</Text>
                </View>

                {/* System Health Card */}
                <View className="bg-white rounded-xl shadow-sm mb-4 p-4 border border-green-200">
                    <View className="flex-row items-center justify-between mb-4">
                        <Text className="text-lg font-semibold text-gray-800">System Status</Text>
                        <View className="bg-green-100 px-3 py-1 rounded-full">
                            <Text className="text-green-700 font-semibold text-xs">● OPERATIONAL</Text>
                        </View>
                    </View>
                    <View className="space-y-2">
                        <View className="flex-row justify-between">
                            <Text className="text-gray-600">API Server</Text>
                            <Text className="text-green-600 font-semibold">● Online</Text>
                        </View>
                        <View className="flex-row justify-between">
                            <Text className="text-gray-600">Database</Text>
                            <Text className="text-green-600 font-semibold">● Connected</Text>
                        </View>
                        <View className="flex-row justify-between">
                            <Text className="text-gray-600">Platform Uptime</Text>
                            <Text className="text-green-600 font-semibold">99.9%</Text>
                        </View>
                    </View>
                </View>

                {/* Vendor Services Status */}
                <View className="bg-white rounded-xl shadow-sm mb-4 p-4">
                    <Text className="text-lg font-semibold text-gray-800 mb-4">Vendor Services Status</Text>
                    
                    <View>
                        <View className="flex-row justify-between items-center">
                            <Text className="text-gray-700 font-medium">Office Services</Text>
                            <View className="bg-green-100 px-3 py-1 rounded-full">
                                <Text className="text-green-700 font-semibold text-xs">● ONLINE</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Active Orders Monitor */}
                <View className="bg-white rounded-xl shadow-sm mb-4 p-4">
                    <Text className="text-lg font-semibold text-gray-800 mb-4">Active Orders</Text>
                    
                    <View className="flex-row justify-around">
                        <View className="items-center">
                            <Text className="text-2xl font-bold text-blue-600">24</Text>
                            <Text className="text-xs text-gray-600 mt-1">Preparing</Text>
                        </View>
                        <View className="items-center">
                            <Text className="text-2xl font-bold text-yellow-600">12</Text>
                            <Text className="text-xs text-gray-600 mt-1">Ready</Text>
                        </View>
                        <View className="items-center">
                            <Text className="text-2xl font-bold text-green-600">156</Text>
                            <Text className="text-xs text-gray-600 mt-1">Completed Today</Text>
                        </View>
                    </View>
                </View>

                {/* Recent Alerts */}
                <View className="bg-white rounded-xl shadow-sm p-4">
                    <Text className="text-lg font-semibold text-gray-800 mb-3">System Alerts</Text>
                    <Text className="text-sm text-gray-600 text-center py-6">No alerts - All systems operating normally</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

export default Orders;
