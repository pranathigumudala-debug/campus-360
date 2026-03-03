import React, { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, Alert, ScrollView, RefreshControl, Image } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import useCartStore, { VendorType } from '@/store/cartStore'
import useAuthStore from '@/store/authStore'
import { useRouter } from 'expo-router'
import useOrderStore from '@/store/orderStore'
import { StatusBar } from 'expo-status-bar'
import { FontAwesome } from '@expo/vector-icons'
import CartProduct from '@/components/CartProduct'
import * as NavigationBar from 'expo-navigation-bar';
import { useLocalSearchParams } from 'expo-router'
import { VENDOR_NAMES } from '@/constants/types'
import CancellationPolicy from '@/components/CancellationPolicy'
import RoleGuard from '@/components/RoleGuard'

const Cart = () => {
    const params = useLocalSearchParams();
    const vendor = (params.vendor as VendorType) || 'default';
    const { carts, clearCart, fetchCartFromCloud, syncCartToCloud } = useCartStore()
    const { isAuthenticated, getAuthHeader, user } = useAuthStore()
    const router = useRouter();

    useEffect(() => {
        if (user?.role === 'admin' || user?.role === 'vendor') {
            router.replace('/admin-dashboard');
        }
    }, [user]);
    const { placeOrder: storePlaceOrder } = useOrderStore()
    const [refreshing, setRefreshing] = useState(false)
    const [isPlacingOrder, setIsPlacingOrder] = useState(false)

    NavigationBar.setButtonStyleAsync("dark");
    NavigationBar.setBackgroundColorAsync("white");

    useEffect(() => {
        if (isAuthenticated) {
            const loadCart = async () => {
                try {
                    await fetchCartFromCloud(getAuthHeader());
                } catch (error) {
                    console.error('Failed to load cart:', error);
                }
            };
            loadCart();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && carts.length > 0) {
            const syncCart = async () => {
                try {
                    await syncCartToCloud(getAuthHeader());
                } catch (error) {
                    console.error('Failed to sync cart:', error);
                }
            };
            syncCart();
        }
    }, [carts, isAuthenticated]);

    const onRefresh = React.useCallback(() => {
        setRefreshing(true);
        fetchCartFromCloud(getAuthHeader()).catch(console.error).finally(() => setRefreshing(false));
    }, [getAuthHeader, fetchCartFromCloud]);

    const getTotalPrice = () => {
        return carts.reduce((total, cartItems) => {
            const cartTotal = cartItems.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            return total + cartTotal;
        }, 0);
    };

    const getTotalItems = () => {
        return carts.reduce((total, cartItems) => total + cartItems.items.reduce((sum, item) => sum + item.quantity, 0), 0);
    };

    const handlePlaceOrder = async () => {
        if (carts.length === 0) {
            Alert.alert('Empty Cart', 'Please add items to your cart');
            return;
        }

        setIsPlacingOrder(true);
        try {
            for (const cart of carts) {
                const cartTotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const orderItems = cart.items.map(item => ({
                    productId: item._id,
                    name: item.name,
                    quantity: item.quantity,
                    price: item.price,
                    isPrintItem: item.isPrintItem,
                    printingOptions: item.printingOptions,
                }));
                await storePlaceOrder(
                    orderItems,
                    cartTotal,
                    cart.vendor,
                    getAuthHeader()
                );
            }
            clearCart();
            Alert.alert('Success', 'Order placed successfully');
            router.push('/order-confirmation');
        } catch (error) {
            Alert.alert('Error', 'Failed to place order');
            console.error('Place order error:', error);
        } finally {
            setIsPlacingOrder(false);
        }
    };

    return (
        <RoleGuard allowedRoles={['student']}>
            <SafeAreaView className="flex-1 bg-white">
                <StatusBar style="dark" />
                <ScrollView
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    contentContainerStyle={{ paddingBottom: 150 }}
                >
                    <View className="p-4">
                        <Text className="text-2xl font-bold mb-2">Shopping Cart</Text>
                        <Text className="text-gray-500 mb-4">Items: {getTotalItems()}</Text>

                        {carts.length === 0 ? (
                            <View className="items-center py-10">
                                <FontAwesome name="shopping-cart" size={48} color="#ccc" />
                                <Text className="text-gray-500 mt-4">Your cart is empty</Text>
                            </View>
                        ) : (
                            carts.map((cart) => (
                                <View key={cart.vendor} className="mb-6">
                                    <Text className="font-bold text-lg mb-3 capitalize">
                                        {VENDOR_NAMES[cart.vendor] || cart.vendor}
                                    </Text>
                                    {cart.items.map((item) => (
                                        <CartProduct key={item._id} item={item} />
                                    ))}
                                </View>
                            ))
                        )}
                    </View>
                </ScrollView>

                {carts.length > 0 && (
                    <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
                        <CancellationPolicy />
                        <View className="mt-4 mb-4">
                            <View className="flex-row justify-between mb-2">
                                <Text className="text-gray-600">Subtotal</Text>
                                <Text className="font-semibold">₹{getTotalPrice()}</Text>
                            </View>
                            <View className="flex-row justify-between mb-4 border-t border-gray-200 pt-2">
                                <Text className="font-bold text-lg">Total</Text>
                                <Text className="font-bold text-lg">₹{getTotalPrice()}</Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            className={`p-4 rounded-lg ${isPlacingOrder ? 'bg-gray-400' : 'bg-green-700'}`}
                            onPress={handlePlaceOrder}
                            disabled={isPlacingOrder}
                        >
                            <Text className="text-white text-center font-bold">
                                {isPlacingOrder ? 'Processing...' : 'Proceed to Checkout'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </SafeAreaView>
        </RoleGuard>
    )
}

export default Cart
