import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import RoleGuard from '@/components/RoleGuard';
import useAuthStore from '@/store/authStore';
import { Link } from 'expo-router';

export default function VendorDashboard() {
    const { user } = useAuthStore();

    return (
        <RoleGuard allowedRoles={['vendor', 'admin']}>
            <View style={{ flex: 1, padding: 16 }}>
                <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>Vendor Dashboard</Text>

                <Text style={{ fontSize: 16, marginBottom: 8 }}>Vendor: {user?.name || '—'}</Text>
                {user?.vendorId && <Text style={{ marginBottom: 12 }}>VendorId: {user.vendorId}</Text>}

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8, marginBottom: 8 }}>
                    <Link href="/vendor/inventory">Manage Inventory</Link>
                </TouchableOpacity>

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8, marginBottom: 8 }}>
                    <Link href="/vendor/orders">Vendor Orders</Link>
                </TouchableOpacity>

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8, marginBottom: 8 }}>
                    <Link href="/vendor/analytics">Vendor Analytics</Link>
                </TouchableOpacity>
            </View>
        </RoleGuard>
    );
}
