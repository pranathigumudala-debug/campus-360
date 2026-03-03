import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import RoleGuard from '@/components/RoleGuard';
import { Link } from 'expo-router';

export default function StudentDashboard() {
    return (
        <RoleGuard allowedRoles={['student', 'admin']}>
            <View style={{ flex: 1, padding: 16 }}>
                <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>Student Dashboard</Text>

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8, marginBottom: 8 }}>
                    <Link href="/tabs/cart">My Cart</Link>
                </TouchableOpacity>

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8, marginBottom: 8 }}>
                    <Link href="/my-orders">My Orders</Link>
                </TouchableOpacity>

                <TouchableOpacity style={{ padding: 12, backgroundColor: '#efefef', borderRadius: 8 }}>
                    <Link href="/news">News & Announcements</Link>
                </TouchableOpacity>
            </View>
        </RoleGuard>
    );
}
