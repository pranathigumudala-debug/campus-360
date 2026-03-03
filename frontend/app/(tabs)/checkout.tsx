import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, Image, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import useCartStore, { VendorType } from '@/store/cartStore';
import useAuthStore from '@/store/authStore';
import useOrderStore from '@/store/orderStore';
import * as NavigationBar from 'expo-navigation-bar';
import { VENDOR_NAMES } from '@/constants/types';
import CartProduct from '@/components/CartProduct';
import CancellationPolicy from '@/components/CancellationPolicy';
import RoleGuard from '@/components/RoleGuard';

const CheckoutPage = () => {
    const router = useRouter();
    const { isAuthenticated, getAuthHeader, user } = useAuthStore();

    useEffect(() => {
        if (user?.role === 'admin' || user?.role === 'vendor') {
            router.replace('/admin-dashboard');
        }
    }, [user]);
    const { placeOrder } = useOrderStore();
    const [isProcessing, setIsProcessing] = useState(false);
    const [currentOrderIndex, setCurrentOrderIndex] = useState(-1);
    const params = useLocalSearchParams();
    const vendor = (params.vendor as VendorType) || 'default';
    const { carts, clearCart, fetchCartFromCloud, syncCartToCloud } = useCartStore()
    const { placeOrder: storePlaceOrder } = useOrderStore()
    const [refreshing, setRefreshing] = useState(false)
    const [isPlacingOrder, setIsPlacingOrder] = useState(false)

    const totalPrice = carts.reduce((total, cartItems) => {
        const cartTotal = cartItems.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        return total + cartTotal;
    }, 0);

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

    const onRefresh = () => {
        setRefreshing(true);
        fetchCartFromCloud(getAuthHeader()).catch(console.error).finally(() => setRefreshing(false));
    };

    const handleCheckout = async () => {
        if (carts.length === 0) {
            Alert.alert('Empty Cart', 'Please add items to cart');
            return;
        }

        setIsPlacingOrder(true);
        try {
            let successCount = 0;
            for (const cart of carts) {
                try {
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
                    successCount++;
                } catch (error) {
                    console.error(`Error placing order for ${cart.vendor}:`, error);
                }
            }

            if (successCount === carts.length) {
                clearCart();
                Alert.alert('Success', 'Order placed successfully!');
                router.push('/order-confirmation');
            } else if (successCount > 0) {
                Alert.alert('Partial Success', `${successCount} out of ${carts.length} orders were placed`);
                clearCart();
                router.push('/order-confirmation');
            } else {
                Alert.alert('Error', 'Failed to place orders');
            }
        } catch (error) {
            Alert.alert('Error', 'An error occurred');
            console.error(error);
        } finally {
            setIsPlacingOrder(false);
        }
    };

    return (
        <RoleGuard allowedRoles={['student']}>
            <SafeAreaView className="flex-1 bg-gray-50">
                <StatusBar style="dark" />
                <ScrollView
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                        />
                    }
                    contentContainerStyle={{ paddingBottom: 250 }}
                >
                    <View className="p-4">
                        <Text className="text-2xl font-bold mb-2 text-gray-800">Order Summary</Text>
                        <Text className="text-sm text-gray-600 mb-4">Review your order before confirming</Text>

                        {carts.length === 0 ? (
                            <View className="items-center py-10 bg-white rounded-lg">
                                <MaterialCommunityIcons name="cart-outline" size={48} color="#ccc" />
                                <Text className="text-gray-500 mt-4">Your cart is empty</Text>
                            </View>
                        ) : (
                            carts.map((cart, index) => (
                                <View key={cart.vendor} className="mb-4 bg-white rounded-lg p-4">
                                    <View className="flex-row items-center justify-between mb-4 pb-3 border-b border-gray-200">
                                        <Text className="font-bold text-lg capitalize text-gray-800">
                                            {VENDOR_NAMES[cart.vendor] || cart.vendor}
                                        </Text>
                                        <View className="bg-blue-100 px-3 py-1 rounded">
                                            <Text className="text-blue-700 font-semibold text-xs">
                                                {cart.items.length} items
                                            </Text>
                                        </View>
                                    </View>

                                    {cart.items.map((item) => (
                                        <View key={item._id} className="flex-row justify-between items-center mb-3 pb-3 border-b border-gray-100">
                                            {item.imageUrl && (
                                                <Image
                                                    source={{ uri: item.imageUrl }}
                                                    className="w-12 h-12 rounded mr-3"
                                                />
                                            )}
                                            <View className="flex-1">
                                                <Text className="font-semibold text-gray-800">{item.name}</Text>
                                                <Text className="text-sm text-gray-600">x {item.quantity}</Text>
                                            </View>
                                            <Text className="font-bold text-gray-800">
                                                ₹{(item.price * item.quantity).toFixed(2)}
                                            </Text>
                                        </View>
                                    ))}

                                    <View className="mt-3 pt-3 border-t-2 border-gray-200 flex-row justify-between">
                                        <Text className="font-bold text-gray-800">Subtotal</Text>
                                        <Text className="font-bold text-gray-800">
                                            ₹{cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}
                                        </Text>
                                    </View>
                                </View>
                            ))
                        )}

                        {carts.length > 0 && (
                            <>
                                <View className="bg-white rounded-lg p-4 mb-4">
                                    <Text className="font-bold text-gray-800 mb-3">Order Details</Text>
                                    <CancellationPolicy />
                                </View>

                                <View className="bg-white rounded-lg p-4">
                                    <View className="space-y-2">
                                        <View className="flex-row justify-between border-b border-gray-200 pb-2">
                                            <Text className="text-gray-600">Subtotal</Text>
                                            <Text className="font-semibold">₹{totalPrice.toFixed(2)}</Text>
                                        </View>
                                        <View className="flex-row justify-between border-b border-gray-200 pb-2">
                                            <Text className="text-gray-600">Delivery</Text>
                                            <Text className="font-semibold text-green-600">Free</Text>
                                        </View>
                                        <View className="flex-row justify-between pt-2">
                                            <Text className="text-lg font-bold text-gray-800">Total</Text>
                                            <Text className="text-lg font-bold text-green-600">₹{totalPrice.toFixed(2)}</Text>
                                        </View>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>
                </ScrollView>

                {carts.length > 0 && (
                    <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-300 p-4 space-y-2">
                        <TouchableOpacity
                            className={`p-4 rounded-lg flex-row items-center justify-center ${
                                isPlacingOrder ? 'bg-gray-400' : 'bg-green-700'
                            }`}
                            onPress={handleCheckout}
                            disabled={isPlacingOrder}
                        >
                            {isPlacingOrder ? (
                                <ActivityIndicator color="white" style={{ marginRight: 8 }} />
                            ) : (
                                <FontAwesome name="check-circle" size={20} color="white" style={{ marginRight: 8 }} />
                            )}
                            <Text className="text-white text-center font-bold flex-1">
                                {isPlacingOrder ? 'Processing...' : `Confirm Order - ₹${totalPrice.toFixed(2)}`}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            className="p-3 rounded-lg border-2 border-gray-300"
                            onPress={() => router.back()}
                            disabled={isPlacingOrder}
                        >
                            <Text className="text-gray-800 text-center font-semibold">Back to Cart</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </SafeAreaView>
        </RoleGuard>
    );
};

export default CheckoutPage;
