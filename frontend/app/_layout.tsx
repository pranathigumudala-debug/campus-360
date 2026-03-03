import { useFonts } from 'expo-font'
import { Stack, useRouter } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import 'react-native-reanimated'
import "@/global.css"
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import useCartStore from '@/store/cartStore';
import useAuthStore from '@/store/authStore';
import { routePermissions } from '@/constants/rbac';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const [loaded] = useFonts({
        SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    });

    const { fetchCartFromCloud } = useCartStore();
    const { isAuthenticated, token, verifyToken, getAuthHeader, user } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        if (loaded) {
            SplashScreen.hideAsync();
        }
    }, [loaded]);

    useEffect(() => {
        if (token && isAuthenticated) {
            const loadCart = async () => {
                try {
                    // Add timeout to prevent hanging
                    const timeoutPromise = new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Cart fetch timeout')), 3000)
                    );
                    await Promise.race([fetchCartFromCloud(getAuthHeader()), timeoutPromise]);
                } catch (error) {
                    console.error('Failed to fetch latest cart:', error);
                    // Don't block app startup if cart fails
                }
            };
            loadCart();
        }
    }, [token, isAuthenticated]);

    useEffect(() => {
        if (token) {
            (async () => {
                try {
                    // Add timeout to prevent hanging
                    const timeoutPromise = new Promise((_, reject) =>
                        setTimeout(() => reject(new Error('Token verification timeout')), 3000)
                    );
                    await Promise.race([verifyToken(), timeoutPromise]);
                } catch (error) {
                    console.error('Token verification failed:', error);
                    // Don't block app startup if verification fails
                }
            })();
        }
    }, [token]);

    // Remove router navigation from here - it causes "attempted to navigate before mounting" errors
    // Navigation will be handled by conditional rendering or individual route guards instead

    if (!loaded) {
        return null;
    }

    return (
        <SafeAreaProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <BottomSheetModalProvider>
                    <Stack screenOptions={{ headerShown: false }}>
                        {/* Entry Points */}
                        <Stack.Screen name="index" options={{ headerShown: false, title: 'Home' }} />
                        <Stack.Screen name="login" options={{ headerShown: false }} />
                        <Stack.Screen name="register" options={{ headerShown: false }} />

                        {/* Admin Screens */}
                        <Stack.Screen name="admin-dashboard" options={{ headerShown: true, headerTitle: "Admin Dashboard", headerStyle: { backgroundColor: '#ffffff' } }} />
                        <Stack.Screen name="admin-order-details" options={{ headerShown: true, headerTitle: "Order Details", headerStyle: { backgroundColor: '#ffffff' } }} />
                        <Stack.Screen name="admin" options={{ headerShown: false }} />

                        {/* Student/General Screens */}
                        <Stack.Screen name="student-dashboard" options={{ headerShown: true, headerTitle: "Student Dashboard", headerStyle: { backgroundColor: '#ffffff' } }} />
                        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                        <Stack.Screen name="order-confirmation" options={{ headerTitle: "Order Confirmation", headerStyle: { backgroundColor: '#ffffff' }}} />
                        <Stack.Screen name="order-details" options={{ headerTitle: "Order Details", headerShown: true, headerStyle: { backgroundColor: '#ffffff' }}} />
                        <Stack.Screen name="my-orders" options={{ headerTitle: "My Orders", headerShown: true, headerStyle: { backgroundColor: '#ffffff' }}} />
                        <Stack.Screen name="news" options={{ headerShown: true, headerTitle: "News", headerStyle: { backgroundColor: '#ffffff' }}} />
                        <Stack.Screen name="checkout-success" options={{ headerTitle: "Success", headerShown: true, headerStyle: { backgroundColor: '#ffffff' }}} />

                        {/* Vendor Screens */}
                        <Stack.Screen name="vendor-dashboard" options={{ headerShown: true, headerTitle: "Vendor Dashboard", headerStyle: { backgroundColor: '#ffffff' } }} />

                        {/* Common Screens */}
                        <Stack.Screen name="profile" options={{ headerTitle: "Profile", headerStyle: { backgroundColor: '#ffffff' }}} />
                        <Stack.Screen name="forgot-password" options={{ headerTitle: "Reset Password", headerStyle: { backgroundColor: '#ffffff' } }} />
                        <Stack.Screen name="not-found" />
                    </Stack>
                    <StatusBar style="dark" />
                </BottomSheetModalProvider>
            </GestureHandlerRootView>
        </SafeAreaProvider>
    );
}
