import React, { useState, useEffect } from 'react';
import { 
    View, Text, FlatList, ActivityIndicator, 
    TouchableOpacity, RefreshControl, StyleSheet, Alert, Linking
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import useAuthStore from '@/store/authStore';
import { Order, OrderItem } from '@/store/orderStore';
import { API_URL } from '@/config/api';

export default function VendorOrders() {
    const [loading, setLoading] = useState(true);
    const [incomingOrders, setIncomingOrders] = useState<Order[]>([]);
    const [orderHistory, setOrderHistory] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState<'incoming' | 'history'>('incoming');
    const { user } = useAuthStore();
    
    const fetchIncomingOrders = async () => {
        try {
            console.log(`[VENDOR ORDERS] Fetching incoming orders...`);
            const authHeader = useAuthStore.getState().getAuthHeader();
            const response = await axios.get(`${API_URL}/orders/admin`, {
                headers: authHeader
            });
            console.log(`[VENDOR ORDERS] Incoming orders fetched:`, response.data);
            setIncomingOrders(response.data);
        } catch (error) {
            console.error(`[VENDOR ORDERS] Failed to fetch incoming orders:`, error);
        }
    };

    const fetchOrderHistory = async () => {
        try {
            console.log(`[VENDOR ORDERS] Fetching order history...`);
            const authHeader = useAuthStore.getState().getAuthHeader();
            const response = await axios.get(`${API_URL}/orders/vendor/history`, {
                headers: authHeader
            });
            console.log(`[VENDOR ORDERS] Order history fetched:`, response.data);
            if (response.data.success) {
                setOrderHistory(response.data.orders);
            }
        } catch (error) {
            console.error(`[VENDOR ORDERS] Failed to fetch order history:`, error);
        }
    };

    const fetchAllOrders = async () => {
        try {
            setLoading(true);
            await Promise.all([fetchIncomingOrders(), fetchOrderHistory()]);
        } catch (error) {
            Alert.alert("Error", "Failed to load orders. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        fetchAllOrders();
        
        // Poll for new orders every 30 seconds
        const interval = setInterval(() => {
            fetchAllOrders();
        }, 30000);
        
        return () => clearInterval(interval);
    }, []);
    
    const onRefresh = async () => {
        setRefreshing(true);
        await fetchAllOrders();
        setRefreshing(false);
    };
    
    const updateOrderStatus = async (orderId: string, newStatus: 'ready' | 'completed' | 'cancelled') => {
        try {
            const authHeader = useAuthStore.getState().getAuthHeader();
            console.log(`[VENDOR ORDERS] Attempting to update order ${orderId} to status: ${newStatus}`);
            console.log(`[VENDOR ORDERS] Auth header:`, authHeader);
            
            const response = await axios.patch(
                `${API_URL}/orders/${orderId}/status`, 
                { status: newStatus }, 
                { headers: authHeader }
            );

            console.log(`[VENDOR ORDERS] Response:`, response.data);

            if (response.data.success || response.status === 200) {
                Alert.alert("Success", `Order status updated to ${newStatus}`);
                // Refresh orders after status update
                await fetchAllOrders();
            } else {
                Alert.alert("Error", response.data.message || "Failed to update order status");
            }
        } catch (error: any) {
            console.error(`[VENDOR ORDERS] Error updating order:`, error);
            const errorMessage = error.response?.data?.message || error.message || "Failed to update order status";
            Alert.alert("Error", errorMessage);
        }
    };
    
    const handleStatusUpdate = (order: Order, newStatus: 'ready' | 'completed' | 'cancelled') => {
        const actionText = newStatus === 'ready' ? 'Mark as Ready' : 
                          newStatus === 'completed' ? 'Mark as Completed' : 
                          'Cancel Order';
        
        console.log(`[VENDOR ORDERS] Status action triggered: ${actionText} for order ${order._id}`);

        // On web, React Native's Alert with multiple buttons does not reliably
        // invoke the "Confirm" callback. To ensure the vendor UI always works,
        // call the update immediately and use the alert only for feedback.
        updateOrderStatus(order._id, newStatus);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'preparing': return '#FFA500';
            case 'ready': return '#4CAF50';
            case 'completed': return '#2196F3';
            case 'cancelled': return '#F44336';
            default: return '#666';
        }
    };

    const getStatusBgColor = (status: string) => {
        switch (status) {
            case 'preparing': return '#FFF0C2';
            case 'ready': return '#C7F9CC';
            case 'completed': return '#BBDEFB';
            case 'cancelled': return '#FFCDD2';
            default: return '#f0f0f0';
        }
    };

    const handleOpenDocument = (item: OrderItem) => {
        const url = item.documentDetails?.url;
        if (!url) {
            Alert.alert('No document', 'This print item does not have an attached document URL.');
            return;
        }
        Linking.openURL(url).catch((err) => {
            console.error('[VENDOR ORDERS] Failed to open document URL:', err);
            Alert.alert('Error', 'Failed to open document.');
        });
    };

    const renderStatusActions = (order: Order) => {
        const actions = [];
        
        switch (order.status) {
            case 'preparing':
                actions.push(
                    <TouchableOpacity 
                        key="ready"
                        style={[styles.actionButton, { backgroundColor: '#4CAF50' }]} 
                        onPress={() => handleStatusUpdate(order, 'ready')}
                    >
                        <MaterialCommunityIcons name="check-circle" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Mark Ready</Text>
                    </TouchableOpacity>
                );
                actions.push(
                    <TouchableOpacity 
                        key="cancel"
                        style={[styles.actionButton, { backgroundColor: '#F44336' }]} 
                        onPress={() => handleStatusUpdate(order, 'cancelled')}
                    >
                        <MaterialCommunityIcons name="close-circle" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Cancel</Text>
                    </TouchableOpacity>
                );
                break;
            case 'ready':
                actions.push(
                    <TouchableOpacity 
                        key="completed"
                        style={[styles.actionButton, { backgroundColor: '#2196F3' }]} 
                        onPress={() => handleStatusUpdate(order, 'completed')}
                    >
                        <MaterialCommunityIcons name="check-all" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Mark Completed</Text>
                    </TouchableOpacity>
                );
                break;
        }

        return actions.length > 0 ? (
            <View style={styles.actionsContainer}>
                {actions}
            </View>
        ) : null;
    };
    
    const renderItem = ({ item }: { item: Order }) => (
        <View style={styles.orderCard}>
            <View style={styles.orderHeader}>
                <View style={styles.orderTitleSection}>
                    <Text style={styles.orderId}>Order #{item.orderId}</Text>
                    <Text style={styles.orderTime}>
                        {new Date(item.createdAt).toLocaleDateString()} {' '}
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
                <View style={[
                    styles.statusBadge, 
                    { backgroundColor: getStatusBgColor(item.status) }
                ]}>
                    <MaterialCommunityIcons 
                        name={
                            item.status === 'preparing' ? 'clock-outline' :
                            item.status === 'ready' ? 'check-circle' :
                            item.status === 'completed' ? 'check-all' :
                            'close-circle'
                        }
                        size={14}
                        color={getStatusColor(item.status)}
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
                        {item.status.toUpperCase()}
                    </Text>
                </View>
            </View>

            <View style={styles.customerSection}>
                <MaterialCommunityIcons name="account" size={16} color="#666" />
                <Text style={styles.customerName}>{item.user?.name || 'Unknown'}</Text>
            </View>
            
            <View style={styles.orderItems}>
                <Text style={styles.itemsHeader}>Items ({item.items.length}):</Text>
                {item.items.map((orderItem, index) => (
                    <View key={index} style={styles.itemRow}>
                        <View style={styles.itemDetails}>
                            <Text style={styles.itemName}>
                                {orderItem.name} {orderItem.isPrintItem && '📄'}
                            </Text>
                            <Text style={styles.itemQty}>Qty: {orderItem.quantity}</Text>
                            {orderItem.isPrintItem && orderItem.documentDetails?.url && (
                                <TouchableOpacity
                                    style={styles.viewDocButton}
                                    onPress={() => handleOpenDocument(orderItem)}
                                >
                                    <MaterialCommunityIcons name="file-pdf-box" size={16} color="#1D4ED8" />
                                    <Text style={styles.viewDocText}>View document</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        <Text style={styles.itemPrice}>₹{(orderItem.price * orderItem.quantity).toFixed(2)}</Text>
                    </View>
                ))}
            </View>
            
            <View style={styles.orderFooter}>
                <Text style={styles.totalLabel}>Total Amount:</Text>
                <Text style={styles.totalAmount}>₹{item.totalAmount.toFixed(2)}</Text>
            </View>
            
            {renderStatusActions(item)}
        </View>
    );

    const currentOrders = activeTab === 'incoming' ? incomingOrders : orderHistory;
    const isEmptyState = currentOrders.length === 0;
    
    if (loading && !refreshing) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4A9D5B" />
                <Text style={styles.loadingText}>Loading orders...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Vendor Type Indicator */}
            <View style={[styles.vendorTypeBar, user?.type === 'canteen' ? styles.canteenBar : styles.stationeryBar]}>
                <MaterialCommunityIcons
                    name={user?.type === 'canteen' ? 'silverware-fork-knife' : 'package-variant'}
                    size={16}
                    color="#fff"
                />
                <Text style={styles.vendorTypeText}>
                    {user?.type === 'canteen' ? 'Canteen' : 'Stationery'} Orders
                </Text>
            </View>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'incoming' && styles.activeTab]}
                    onPress={() => setActiveTab('incoming')}
                >
                    <MaterialCommunityIcons 
                        name="inbox-multiple" 
                        size={20} 
                        color={activeTab === 'incoming' ? '#4A9D5B' : '#999'}
                    />
                    <Text style={[
                        styles.tabText, 
                        activeTab === 'incoming' && styles.activeTabText
                    ]}>
                        Incoming ({incomingOrders.length})
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'history' && styles.activeTab]}
                    onPress={() => setActiveTab('history')}
                >
                    <MaterialCommunityIcons 
                        name="history" 
                        size={20} 
                        color={activeTab === 'history' ? '#4A9D5B' : '#999'}
                    />
                    <Text style={[
                        styles.tabText, 
                        activeTab === 'history' && styles.activeTabText
                    ]}>
                        History ({orderHistory.length})
                    </Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={currentOrders}
                renderItem={renderItem}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContainer}
                refreshControl={
                    <RefreshControl 
                        refreshing={refreshing} 
                        onRefresh={onRefresh} 
                        colors={["#4A9D5B"]}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <MaterialCommunityIcons 
                            name={activeTab === 'incoming' ? 'inbox-empty' : 'file-document-outline'} 
                            size={64} 
                            color="#ccc" 
                        />
                        <Text style={styles.emptyText}>
                            {activeTab === 'incoming' ? 'No incoming orders' : 'No order history'}
                        </Text>
                        <Text style={styles.emptySubText}>
                            {activeTab === 'incoming' 
                                ? 'New orders will appear here' 
                                : 'Completed and cancelled orders will appear here'}
                        </Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f8f8',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#555',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        paddingHorizontal: 8,
    },
    activeTab: {
        borderBottomWidth: 3,
        borderBottomColor: '#4A9D5B',
    },
    tabText: {
        marginLeft: 8,
        fontSize: 14,
        color: '#999',
        fontWeight: '500',
    },
    activeTabText: {
        color: '#4A9D5B',
        fontWeight: '600',
    },
    listContainer: {
        padding: 12,
        paddingBottom: 100,
    },
    orderCard: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    orderTitleSection: {
        flex: 1,
    },
    orderId: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    orderTime: {
        fontSize: 13,
        color: '#888',
        marginTop: 4,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
        marginLeft: 8,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    customerSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    customerName: {
        fontSize: 14,
        color: '#666',
        marginLeft: 8,
        fontWeight: '500',
    },
    orderItems: {
        marginBottom: 12,
    },
    itemsHeader: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    itemDetails: {
        flex: 1,
    },
    itemName: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
    },
    itemQty: {
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    itemPrice: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4A9D5B',
    },
    viewDocButton: {
        marginTop: 4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    viewDocText: {
        fontSize: 12,
        color: '#1D4ED8',
        fontWeight: '500',
    },
    orderFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 12,
        paddingBottom: 12,
        borderTopWidth: 2,
        borderTopColor: '#f0f0f0',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    totalAmount: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#4A9D5B',
    },
    actionsContainer: {
        flexDirection: 'row',
        marginTop: 12,
        gap: 8,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 13,
        marginLeft: 6,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 64,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#555',
        marginTop: 16,
    },
    emptySubText: {
        fontSize: 14,
        color: '#888',
        marginTop: 8,
    },
    vendorTypeBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 8,
    },
    canteenBar: {
        backgroundColor: '#2E7D32',
    },
    stationeryBar: {
        backgroundColor: '#1565C0',
    },
    vendorTypeText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    }
});
