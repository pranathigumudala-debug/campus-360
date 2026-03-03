import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    RefreshControl,
    Switch,
    ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useAuthStore from '@/store/authStore';
import axios from 'axios';
import { getVendorTypeForApi } from '@/constants/types';
import { API_URL } from '@/config/api';

interface DashboardSummary {
    totalSales: number;
    avgOrderValue: number;
    totalOrders: number;
    completedOrders: number;
    growth: number;
}

export default function VendorDashboard() {
    const router = useRouter();
    const { user, logout, getAuthHeader } = useAuthStore();
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isOnline, setIsOnline] = useState(true);
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [periodLabel, setPeriodLabel] = useState<string>('Today');

    const vendorType = getVendorTypeForApi(user?.type);

    const fetchStatus = useCallback(async () => {
        try {
            console.log('Vendor Dashboard - User type:', user?.type, '-> API type:', vendorType);
            const res = await axios.get(
                `${API_URL}/vendor/status/${vendorType}`
            );
            if (res.data?.data?.isAvailable !== undefined) {
                setIsOnline(res.data.data.isAvailable);
            }
        } catch {
            // keep current state on error
        }
    }, [vendorType]);

    const fetchDashboard = useCallback(async () => {
        try {
            const authHeader = getAuthHeader();
            const res = await axios.get(
                `${API_URL}/vendor/dashboard?period=daily`,
                { headers: authHeader }
            );
            if (res.data?.success && res.data?.data) {
                const d = res.data.data;
                setPeriodLabel(d.period || 'Today');
                if (d.summary) {
                    setSummary({
                        totalSales: d.summary.totalSales ?? 0,
                        avgOrderValue: d.summary.avgOrderValue ?? 0,
                        totalOrders: d.summary.totalOrders ?? 0,
                        completedOrders: d.summary.completedOrders ?? 0,
                        growth: d.summary.growth ?? 0,
                    });
                }
            }
        } catch (err) {
            console.error('Failed to fetch vendor dashboard:', err);
        } finally {
            setLoading(false);
        }
    }, [getAuthHeader]);

    const loadAll = useCallback(async () => {
        setLoading(true);
        await Promise.all([fetchStatus(), fetchDashboard()]);
        setLoading(false);
    }, [fetchStatus, fetchDashboard]);

    useEffect(() => {
        loadAll();
    }, [vendorType]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadAll();
        setRefreshing(false);
    }, [loadAll]);

    const toggleOnlineStatus = async (value: boolean) => {
        setIsOnline(value);
        try {
            await axios.post(
                `${API_URL}/vendor/status`,
                { isOnline: value, vendorType },
                { headers: getAuthHeader() }
            );
        } catch (err) {
            console.error('Failed to update status', err);
            setIsOnline(!value);
        }
    };

    const handleLogout = async () => {
        await logout();
        router.replace('/login');
    };

    const pendingOrders = (summary?.totalOrders ?? 0) - (summary?.completedOrders ?? 0);

    if (loading && !refreshing && !summary) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4A9D5B" />
                <Text style={styles.loadingText}>Loading dashboard...</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.contentContainer}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    colors={['#4A9D5B']}
                />
            }
        >
            {/* Header */}
            <View style={styles.headerSection}>
                <View>
                    <Text style={styles.greetingText}>Welcome back,</Text>
                    <Text style={styles.vendorName}>{user?.name || 'Vendor'}</Text>
                </View>
                <View style={styles.vendorTypeIcon}>
                    <MaterialCommunityIcons
                        name={vendorType === 'canteen' ? 'silverware-fork-knife' : 'package-variant'}
                        size={32}
                        color="#4A9D5B"
                    />
                </View>
            </View>

            {/* Status Card */}
            <View style={[styles.card, styles.statusCard]}>
                <View style={styles.statusLeft}>
                    <View style={[styles.statusDot, isOnline && styles.statusDotOnline]} />
                    <View>
                        <Text style={styles.statusLabel}>Store status</Text>
                        <Text style={styles.statusValue}>{isOnline ? 'Online' : 'Offline'}</Text>
                    </View>
                </View>
                <Switch
                    value={isOnline}
                    onValueChange={toggleOnlineStatus}
                    trackColor={{ false: '#E5E5E5', true: '#E1F5E4' }}
                    thumbColor={isOnline ? '#4A9D5B' : '#f4f3f4'}
                    style={styles.switch}
                />
            </View>

            {/* Quick Stats */}
            <View style={styles.statsSection}>
                <Text style={styles.sectionTitle}>
                    {periodLabel} · Quick stats
                </Text>
                <View style={styles.statsGrid}>
                    <View style={[styles.statBox, { borderLeftColor: '#4A9D5B' }]}>
                        <MaterialCommunityIcons name="currency-inr" size={24} color="#4A9D5B" />
                        <Text style={styles.statValue}>
                            ₹{(summary?.totalSales ?? 0).toLocaleString('en-IN')}
                        </Text>
                        <Text style={styles.statLabel}>Sales</Text>
                    </View>
                    <View style={[styles.statBox, { borderLeftColor: '#FF9800' }]}>
                        <MaterialCommunityIcons name="cart-outline" size={24} color="#FF9800" />
                        <Text style={styles.statValue}>{summary?.totalOrders ?? 0}</Text>
                        <Text style={styles.statLabel}>Orders</Text>
                    </View>
                    <View style={[styles.statBox, { borderLeftColor: '#2196F3' }]}>
                        <MaterialCommunityIcons name="check-circle-outline" size={24} color="#2196F3" />
                        <Text style={styles.statValue}>{summary?.completedOrders ?? 0}</Text>
                        <Text style={styles.statLabel}>Completed</Text>
                    </View>
                </View>
                {typeof summary?.growth === 'number' && (
                    <View style={styles.growthRow}>
                        <MaterialCommunityIcons
                            name={summary.growth >= 0 ? 'trending-up' : 'trending-down'}
                            size={18}
                            color={summary.growth >= 0 ? '#4A9D5B' : '#F44336'}
                        />
                        <Text
                            style={[
                                styles.growthText,
                                { color: summary.growth >= 0 ? '#4A9D5B' : '#F44336' },
                            ]}
                        >
                            {summary.growth >= 0 ? '+' : ''}{summary.growth.toFixed(1)}% vs previous period
                        </Text>
                    </View>
                )}
            </View>

            {/* Menu */}
            <View style={styles.menuSection}>
                <Text style={styles.sectionTitle}>Manage your store</Text>

                <TouchableOpacity
                    style={[styles.menuCard, styles.ordersCard]}
                    onPress={() => router.push('/vendor/orders')}
                    activeOpacity={0.7}
                >
                    <View style={styles.menuCardContent}>
                        <View style={styles.menuCardIcon}>
                            <MaterialCommunityIcons name="cart-outline" size={28} color="#fff" />
                        </View>
                        <View style={styles.menuCardText}>
                            <Text style={styles.menuCardTitle}>Order management</Text>
                            <Text style={styles.menuCardDesc}>View and update orders</Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={24} color="#4A9D5B" />
                    </View>
                    {pendingOrders > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{pendingOrders}</Text>
                        </View>
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.menuCard, styles.inventoryCard]}
                    onPress={() => router.push('/vendor/inventory')}
                    activeOpacity={0.7}
                >
                    <View style={styles.menuCardContent}>
                        <View style={styles.menuCardIcon}>
                            <MaterialCommunityIcons name="package-variant-closed" size={28} color="#fff" />
                        </View>
                        <View style={styles.menuCardText}>
                            <Text style={styles.menuCardTitle}>Inventory</Text>
                            <Text style={styles.menuCardDesc}>Manage products and stock</Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={24} color="#FF9800" />
                    </View>
                </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <MaterialCommunityIcons name="logout" size={20} color="#FF6B6B" />
                <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>

            <View style={{ height: 24 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 32,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#666',
    },
    headerSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    greetingText: {
        fontSize: 14,
        color: '#888',
        marginBottom: 4,
    },
    vendorName: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#333',
    },
    vendorTypeIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#E8F5E9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    statusCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 12,
        backgroundColor: '#F44336',
    },
    statusDotOnline: {
        backgroundColor: '#4CAF50',
    },
    statusLabel: {
        fontSize: 12,
        color: '#999',
        marginBottom: 2,
    },
    statusValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    switch: {
        transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }],
    },
    statsSection: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 12,
    },
    statsGrid: {
        gap: 12,
    },
    statBox: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        borderLeftWidth: 4,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginLeft: 12,
        flex: 1,
    },
    statLabel: {
        fontSize: 12,
        color: '#999',
    },
    growthRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingHorizontal: 4,
    },
    growthText: {
        fontSize: 13,
        marginLeft: 6,
        fontWeight: '500',
    },
    menuSection: {
        marginBottom: 24,
    },
    menuCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
        overflow: 'hidden',
    },
    menuCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuCardIcon: {
        width: 52,
        height: 52,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    ordersCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#4A9D5B',
    },
    inventoryCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#FF9800',
    },
    menuCardText: {
        flex: 1,
    },
    menuCardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    menuCardDesc: {
        fontSize: 13,
        color: '#999',
    },
    badge: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: '#F44336',
        borderRadius: 12,
        minWidth: 24,
        height: 24,
        paddingHorizontal: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#FF6B6B',
        borderRadius: 12,
        paddingVertical: 14,
        marginTop: 8,
    },
    logoutText: {
        marginLeft: 10,
        fontSize: 16,
        fontWeight: '600',
        color: '#FF6B6B',
    },
});
