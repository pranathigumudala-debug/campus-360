import React, { useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Orders from './orders';
import Dashboard from './dashboard';
import OrderHistory from './orderHistory';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useRoleProtection from '@/hooks/useRoleProtection';

const Tab = createBottomTabNavigator();

const AdminLayout = () => {
    const { isLoading } = useRoleProtection(['admin', 'vendor']);
    const [isRefreshing, setIsRefreshing] = useState(false);

    if (isLoading) {
        return (
            <View className="flex-1 justify-center items-center bg-white">
                <ActivityIndicator size="large" color="#4A9D5B" />
            </View>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <Tab.Navigator
                screenOptions={({ route }: { route: any }) => ({
                    header: () => (
                        <View className="flex-row justify-between items-center px-4 py-2 bg-white border-b border-gray-200">
                            <View className="flex-row items-center">
                                <Text className="text-lg font-bold mr-2">{route.name}</Text>
                                {isRefreshing && <ActivityIndicator size="small" color="#666" />}
                            </View>
                            <View className="flex-row items-center">
                                <TouchableOpacity onPress={() => setIsRefreshing(!isRefreshing)} className="mr-4" disabled={isRefreshing}>
                                    <MaterialCommunityIcons name="refresh" size={24} color={isRefreshing ? '#999' : '#333'} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ),
                    tabBarStyle: {
                        backgroundColor: '#fff',
                        elevation: 0,
                        height: 60,
                        borderTopColor: '#ddd',
                        borderTopWidth: 1,
                    },
                    tabBarActiveTintColor: '#4A9D5B',
                    tabBarInactiveTintColor: '#999',
                    tabBarLabelStyle: {
                        fontSize: 12,
                        marginBottom: 4,
                    },
                    tabBarIconStyle: {
                        marginTop: 4,
                        marginBottom: 0,
                    },
                    tabBarItemStyle: {
                        borderTopWidth: 0,
                    },
                })}
            >
                <Tab.Screen
                    name="Dashboard"
                    component={Dashboard}
                    options={{
                        tabBarIcon: ({ color, size }: { color: string; size: number }) => <MaterialCommunityIcons name="view-dashboard" color={color} size={size} />,
                    }}
                />
                <Tab.Screen
                    name="System Monitoring"
                    component={Orders}
                    options={{
                        tabBarIcon: ({ color, size }: { color: string; size: number }) => <MaterialCommunityIcons name="monitor-eye" color={color} size={size} />,
                    }}
                />
                <Tab.Screen
                    name="Reports"
                    component={OrderHistory}
                    options={{
                        tabBarIcon: ({ color, size }: { color: string; size: number }) => <MaterialCommunityIcons name="file-chart" color={color} size={size} />,
                    }}
                />
            </Tab.Navigator>
            
        </SafeAreaView>
    );
};

export default AdminLayout;
