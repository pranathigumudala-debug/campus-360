import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import RoleGuard from '@/components/RoleGuard';
import { Link, useRouter } from 'expo-router';
import { Platform } from 'react-native';

export default function AdminDashboard() {
    const router = useRouter();

    const goTo = (path: string) => {
        try {
            console.log('Navigating to', path);
            router.push(path);
            // On web, fallback to direct navigation if router didn't change
            if (Platform.OS === 'web') {
                setTimeout(() => {
                    if (typeof window !== 'undefined' && window.location.pathname !== path) {
                        console.log('Router push did not update location; falling back to window.location');
                        window.location.href = path;
                    }
                }, 150);
            }
        } catch (err) {
            console.error('Navigation error', err);
            if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.href = path;
        }
    };

    return (
        <RoleGuard allowedRoles={['admin']}>
            <View style={{ flex: 1, padding: 16 }}>
                <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>Admin Dashboard</Text>
                <Text style={{ fontSize: 14, color: '#666', marginBottom: 20 }}>Platform Administration</Text>

                <Text style={{ fontSize: 16, marginBottom: 8, fontWeight: '600' }}>Management</Text>

                <TouchableOpacity onPress={() => goTo('/profile')} style={{ padding: 12, backgroundColor: '#e8f5e9', borderRadius: 8, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: '#4A9D5B' }}>
                    <Text style={{ fontWeight: '600', color: '#2e7d32' }}>Admin Profile</Text>
                    <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>View and manage your admin account settings</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => goTo('/admin-vendors')} style={{ padding: 12, backgroundColor: '#e3f2fd', borderRadius: 8, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: '#1976d2' }}>
                    <Text style={{ fontWeight: '600', color: '#1565c0' }}>Vendor Management</Text>
                    <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>View, approve, and monitor all vendors</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => goTo('/admin/news')} style={{ padding: 12, backgroundColor: '#fff3e0', borderRadius: 8, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: '#f57c00' }}>
                    <Text style={{ fontWeight: '600', color: '#ef6c00' }}>News & Announcements</Text>
                    <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>Create, edit, and manage campus news and announcements</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => goTo('/admin-books')} style={{ padding: 12, backgroundColor: '#e1f5fe', borderRadius: 8, marginBottom: 20, borderLeftWidth: 4, borderLeftColor: '#0288d1' }}>
                    <Text style={{ fontWeight: '600', color: '#0277bd' }}>Library Books</Text>
                    <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>Add, edit, and manage library books</Text>
                </TouchableOpacity>

                <View style={{ backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginTop: 16 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>About</Text>
                    <Text style={{ fontSize: 12, color: '#666', lineHeight: 18 }}>
                        As an admin, you have access to vendor management, news administration, and account settings. Student services (canteen, stationery, library) are managed separately by their respective vendors.
                    </Text>
                </View>
            </View>
        </RoleGuard>
    );
}
