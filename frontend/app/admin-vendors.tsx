import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, Alert, TouchableOpacity, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import axios from 'axios';
import useAuthStore from '@/store/authStore';
import RoleGuard from '@/components/RoleGuard';
import { API_URL } from '@/config/api';

interface Vendor {
    _id: string;
    name: string;
    email: string;
    type: 'canteen' | 'stationery' | 'office';
    status: 'active' | 'inactive' | 'suspended';
    createdAt: string;
    rating?: number;
    totalOrders?: number;
}

const AdminVendors = () => {
    const router = useRouter();
    const { getAuthHeader, user } = useAuthStore();
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [suspensionReason, setSuspensionReason] = useState('');

    const fetchVendors = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_URL}/vendor`, {
                headers: getAuthHeader(),
            });
            setVendors(response.data);
        } catch (error) {
            console.error('Error fetching vendors:', error);
            Alert.alert('Error', 'Failed to load vendors');
        } finally {
            setLoading(false);
        }
    }, [getAuthHeader]);

    useEffect(() => {
        fetchVendors();
    }, [fetchVendors]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchVendors().finally(() => setRefreshing(false));
    }, [fetchVendors]);

    const updateVendorStatus = async (vendorId: string, newStatus: 'active' | 'inactive' | 'suspended') => {
        try {
            await axios.patch(
                `${API_URL}/vendor/${vendorId}/status`,
                { status: newStatus, suspensionReason: suspensionReason || undefined },
                { headers: getAuthHeader() }
            );
            Alert.alert('Success', `Vendor ${newStatus} successfully`);
            setSuspensionReason('');
            setShowModal(false);
            fetchVendors();
        } catch (error) {
            console.error('Error updating vendor status:', error);
            Alert.alert('Error', 'Failed to update vendor status');
        }
    };

    const handleActivate = (vendor: Vendor) => {
        Alert.alert(
            'Activate Vendor',
            `Are you sure you want to activate ${vendor.name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Activate',
                    onPress: () => updateVendorStatus(vendor._id, 'active'),
                },
            ]
        );
    };

    const handleDeactivate = (vendor: Vendor) => {
        Alert.alert(
            'Deactivate Vendor',
            `Are you sure you want to deactivate ${vendor.name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Deactivate',
                    onPress: () => updateVendorStatus(vendor._id, 'inactive'),
                },
            ]
        );
    };

    const handleSuspend = (vendor: Vendor) => {
        setSelectedVendor(vendor);
        setShowModal(true);
    };

    const confirmSuspend = () => {
        if (!selectedVendor) return;
        if (!suspensionReason.trim()) {
            Alert.alert('Required', 'Please provide a suspension reason');
            return;
        }
        updateVendorStatus(selectedVendor._id, 'suspended');
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active':
                return 'bg-green-100';
            case 'inactive':
                return 'bg-gray-100';
            case 'suspended':
                return 'bg-red-100';
            default:
                return 'bg-gray-100';
        }
    };

    const getStatusBadgeColor = (status: string) => {
        switch (status) {
            case 'active':
                return '#10b981';
            case 'inactive':
                return '#6b7280';
            case 'suspended':
                return '#ef4444';
            default:
                return '#6b7280';
        }
    };

    const getVendorTypeLabel = (type: string) => {
        const labels: Record<string, string> = {
            canteen: '🍽️ Canteen',
            stationery: '✏️ Stationery',
            office: '🏢 Office Services',
        };
        return labels[type] || type;
    };

    if (loading) {
        return (
            <SafeAreaView className="flex-1 justify-center items-center bg-white">
                <ActivityIndicator size="large" color="#4A9D5B" />
            </SafeAreaView>
        );
    }

    return (
        <RoleGuard allowedRoles={['admin']}>
            <SafeAreaView className="flex-1 bg-gray-50">
                <StatusBar style="dark" />
                
                {/* Header */}
                <View className="bg-white border-b border-gray-200 p-4 flex-row items-center justify-between">
                    <TouchableOpacity onPress={() => router.back()} className="p-2">
                        <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
                    </TouchableOpacity>
                    <Text className="text-xl font-bold text-gray-800 flex-1 ml-2">Vendor Management</Text>
                </View>

                <ScrollView
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    contentContainerStyle={{ paddingBottom: 20 }}
                >
                    <View className="p-4">
                        <Text className="text-sm text-gray-600 mb-6">
                            View, activate, deactivate, or suspend vendors. Admin actions only.
                        </Text>

                        {/* Stats Overview */}
                        <View className="flex-row gap-4 mb-6">
                            <View className="flex-1 bg-white rounded-lg p-4 border border-green-200">
                                <Text className="text-xs text-gray-600">Active Vendors</Text>
                                <Text className="text-2xl font-bold text-green-700">
                                    {vendors.filter(v => v.status === 'active').length}
                                </Text>
                            </View>
                            <View className="flex-1 bg-white rounded-lg p-4 border border-gray-200">
                                <Text className="text-xs text-gray-600">Inactive</Text>
                                <Text className="text-2xl font-bold text-gray-700">
                                    {vendors.filter(v => v.status === 'inactive').length}
                                </Text>
                            </View>
                            <View className="flex-1 bg-white rounded-lg p-4 border border-red-200">
                                <Text className="text-xs text-gray-600">Suspended</Text>
                                <Text className="text-2xl font-bold text-red-700">
                                    {vendors.filter(v => v.status === 'suspended').length}
                                </Text>
                            </View>
                        </View>

                        {/* Vendor List */}
                        <View>
                            {vendors.length === 0 ? (
                                <View className="bg-white rounded-lg p-8 items-center">
                                    <MaterialCommunityIcons name="store-outline" size={48} color="#ccc" />
                                    <Text className="text-gray-500 mt-4">No vendors found</Text>
                                </View>
                            ) : (
                                vendors.map((vendor) => (
                                    <View key={vendor._id} className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
                                        <View className="flex-row items-start justify-between mb-3">
                                            <View className="flex-1">
                                                <Text className="text-lg font-bold text-gray-800">{vendor.name}</Text>
                                                <Text className="text-sm text-gray-600 mt-1">{getVendorTypeLabel(vendor.type)}</Text>
                                                <Text className="text-xs text-gray-500 mt-1">{vendor.email}</Text>
                                            </View>
                                            <View
                                                style={{
                                                    backgroundColor: getStatusBadgeColor(vendor.status),
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 6,
                                                    borderRadius: 12,
                                                }}
                                            >
                                                <Text className="text-white text-xs font-semibold capitalize">
                                                    {vendor.status}
                                                </Text>
                                            </View>
                                        </View>

                                        {/* Vendor Stats */}
                                        <View className="flex-row gap-4 mb-4 py-3 border-t border-b border-gray-200">
                                            <View className="flex-1">
                                                <Text className="text-xs text-gray-600">Total Orders</Text>
                                                <Text className="text-lg font-bold text-gray-800">{vendor.totalOrders || 0}</Text>
                                            </View>
                                            <View className="flex-1">
                                                <Text className="text-xs text-gray-600">Rating</Text>
                                                <Text className="text-lg font-bold text-gray-800">
                                                    {vendor.rating ? `${vendor.rating.toFixed(1)} ⭐` : 'N/A'}
                                                </Text>
                                            </View>
                                        </View>

                                        {/* Action Buttons */}
                                        <View className="flex-row gap-2">
                                            {vendor.status !== 'active' && (
                                                <TouchableOpacity
                                                    onPress={() => handleActivate(vendor)}
                                                    className="flex-1 bg-green-700 py-2 rounded-lg"
                                                >
                                                    <Text className="text-white text-center font-semibold text-sm">
                                                        Activate
                                                    </Text>
                                                </TouchableOpacity>
                                            )}

                                            {vendor.status === 'active' && (
                                                <>
                                                    <TouchableOpacity
                                                        onPress={() => handleDeactivate(vendor)}
                                                        className="flex-1 bg-gray-600 py-2 rounded-lg"
                                                    >
                                                        <Text className="text-white text-center font-semibold text-sm">
                                                            Deactivate
                                                        </Text>
                                                    </TouchableOpacity>

                                                    <TouchableOpacity
                                                        onPress={() => handleSuspend(vendor)}
                                                        className="flex-1 bg-red-600 py-2 rounded-lg"
                                                    >
                                                        <Text className="text-white text-center font-semibold text-sm">
                                                            Suspend
                                                        </Text>
                                                    </TouchableOpacity>
                                                </>
                                            )}
                                        </View>
                                    </View>
                                ))
                            )}
                        </View>
                    </View>
                </ScrollView>

                {/* Suspension Reason Modal */}
                <Modal
                    visible={showModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowModal(false)}
                >
                    <View className="flex-1 bg-black bg-opacity-50 justify-center items-center p-4">
                        <View className="bg-white rounded-lg p-6 w-full max-w-sm">
                            <Text className="text-xl font-bold mb-4 text-gray-800">
                                Suspend Vendor
                            </Text>

                            <Text className="text-sm text-gray-600 mb-3">
                                Vendor: {selectedVendor?.name}
                            </Text>

                            <Text className="text-sm text-gray-700 mb-2 font-semibold">
                                Suspension Reason (Required)
                            </Text>
                            <TextInput
                                className="border border-gray-300 rounded-lg p-3 mb-4 text-gray-800"
                                placeholder="Enter suspension reason..."
                                value={suspensionReason}
                                onChangeText={setSuspensionReason}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                            />

                            <View className="flex-row gap-3">
                                <TouchableOpacity
                                    onPress={() => {
                                        setShowModal(false);
                                        setSuspensionReason('');
                                        setSelectedVendor(null);
                                    }}
                                    className="flex-1 bg-gray-300 py-3 rounded-lg"
                                >
                                    <Text className="text-gray-800 text-center font-semibold">Cancel</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={confirmSuspend}
                                    className="flex-1 bg-red-600 py-3 rounded-lg"
                                >
                                    <Text className="text-white text-center font-semibold">Suspend</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </RoleGuard>
    );
};

export default AdminVendors;
