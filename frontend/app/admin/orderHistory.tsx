import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const OrderHistory = () => {
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = () => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1000);
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: 'white', paddingTop: -28 }}>
            <ScrollView
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                className="p-4"
            >
                <View className="mb-6">
                    <Text className="text-2xl font-bold mb-2 text-gray-800">Platform Reports</Text>
                    <Text className="text-sm text-gray-600">View analytics and performance metrics</Text>
                </View>

                {/* Revenue Overview */}
                <View className="bg-gradient-to-br from-green-50 to-green-100 p-5 rounded-xl mb-4 border border-green-200">
                    <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-row items-center">
                            <MaterialCommunityIcons name="currency-inr" size={28} color="#2e7d32" />
                            <Text className="text-lg font-semibold text-green-900 ml-3">Total Revenue</Text>
                        </View>
                    </View>
                    <Text className="text-3xl font-bold text-green-700 mb-1">₹45,280</Text>
                    <Text className="text-sm text-green-600">+12.5% from last month</Text>
                </View>

                {/* Orders Overview */}
                <View className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-xl mb-4 border border-blue-200">
                    <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-row items-center">
                            <MaterialCommunityIcons name="clipboard-list" size={28} color="#1565c0" />
                            <Text className="text-lg font-semibold text-blue-900 ml-3">Total Orders</Text>
                        </View>
                    </View>
                    <Text className="text-3xl font-bold text-blue-700 mb-1">328</Text>
                    <Text className="text-sm text-blue-600">+24 orders today</Text>
                </View>

                {/* Users Overview */}
                <View className="bg-gradient-to-br from-purple-50 to-purple-100 p-5 rounded-xl mb-6 border border-purple-200">
                    <View className="flex-row items-center justify-between mb-3">
                        <View className="flex-row items-center">
                            <MaterialCommunityIcons name="account-multiple" size={28} color="#6a1b9a" />
                            <Text className="text-lg font-semibold text-purple-900 ml-3">Active Users</Text>
                        </View>
                    </View>
                    <Text className="text-3xl font-bold text-purple-700 mb-1">1,245</Text>
                    <Text className="text-sm text-purple-600">Students and staff</Text>
                </View>

                {/* Quick Stats */}
                <Text className="text-lg font-bold text-gray-800 mb-3">Quick Statistics</Text>
                
                <View className="flex-row mb-3">
                    <View className="flex-1 bg-gray-50 p-4 rounded-lg mr-2 border border-gray-200">
                        <Text className="text-sm text-gray-600 mb-2">Avg Order Value</Text>
                        <Text className="text-xl font-bold text-gray-800">₹138</Text>
                    </View>
                    <View className="flex-1 bg-gray-50 p-4 rounded-lg ml-2 border border-gray-200">
                        <Text className="text-sm text-gray-600 mb-2">Completion Rate</Text>
                        <Text className="text-xl font-bold text-gray-800">94.3%</Text>
                    </View>
                </View>

                <View className="flex-row mb-6">
                    <View className="flex-1 bg-gray-50 p-4 rounded-lg mr-2 border border-gray-200">
                        <Text className="text-sm text-gray-600 mb-2">Vendor Count</Text>
                        <Text className="text-xl font-bold text-gray-800">4</Text>
                    </View>
                    <View className="flex-1 bg-gray-50 p-4 rounded-lg ml-2 border border-gray-200">
                        <Text className="text-sm text-gray-600 mb-2">Platform Uptime</Text>
                        <Text className="text-xl font-bold text-gray-800">99.9%</Text>
                    </View>
                </View>

                {/* Export Options */}
                <Text className="text-lg font-bold text-gray-800 mb-3">Export Reports</Text>
                
                <TouchableOpacity className="bg-blue-50 p-4 rounded-lg mb-3 border border-blue-200 flex-row items-center">
                    <MaterialCommunityIcons name="file-pdf" size={24} color="#1976d2" />
                    <View className="ml-3">
                        <Text className="text-blue-900 font-semibold">Download PDF Report</Text>
                        <Text className="text-xs text-blue-600">Monthly performance summary</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity className="bg-green-50 p-4 rounded-lg border border-green-200 flex-row items-center">
                    <MaterialCommunityIcons name="file-excel" size={24} color="#2e7d32" />
                    <View className="ml-3">
                        <Text className="text-green-900 font-semibold">Download Excel Data</Text>
                        <Text className="text-xs text-green-600">Detailed transaction history</Text>
                    </View>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
};

export default OrderHistory;
