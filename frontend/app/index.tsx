import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Animated, RefreshControl, Dimensions, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalPathString, Link, Redirect, RelativePathString, useRouter } from 'expo-router';
import { MaterialCommunityIcons, FontAwesome } from '@expo/vector-icons';
import useAuthStore from '@/store/authStore';
import CartSummary from '@/components/Cart';
import { adminOptions, EXTERNAL_LINKS, studentOptions, vendorOptions } from '@/constants/types';
import Sidebar from '@/components/Sidebar';
import { Icon } from '@roninoss/icons';
import { NewsItem } from '@/types/news';
import AppStatusBar from '@/components/AppStatusBar';
import { API_URL } from '@/config/api';

const SCREEN_WIDTH = Dimensions.get('window').width;

const Home = () => {
    const { isAuthenticated, user, logout } = useAuthStore();
    const [sidebarVisible, setSidebarVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [news, setNews] = useState<NewsItem[]>([]);
    const translateX = useRef(new Animated.Value(-SCREEN_WIDTH * 0.75)).current;
    const router = useRouter();

    const { loadUser, getAuthHeader } = useAuthStore();

    const openSidebar = () => {
        setSidebarVisible(true);
        Animated.timing(translateX, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
        }).start();
    };

    const closeSidebar = () => {
        Animated.timing(translateX, {
            toValue: -SCREEN_WIDTH * 0.75,
            duration: 300,
            useNativeDriver: true,
        }).start(() => setSidebarVisible(false));
    };

    const handleRefresh = () => {
        setRefreshing(true);
        router.replace('/');
        setRefreshing(false);
    };

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setTimeout(() => {
            router.replace('/');
            setRefreshing(false);
        }, 500);
    }, []);

    const fetchNews = async () => {
        try {
            // Add timeout to prevent hanging
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);
            
            const response = await fetch(`${API_URL}/news`, {
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            
            const data = await response.json() as NewsItem[];
            setNews(data);
        } catch (error) {
            console.error('Failed to fetch news:', error);
            // App continues even if news fails to load
        }
    };

    useEffect(() => {
        fetchNews();
    }, []);

    // Ensure we have the latest user from backend (includes `type`) on app start
    useEffect(() => {
        if (!isAuthenticated) {
            return; // Don't load user if not authenticated
        }
        
        (async () => {
            try {
                // Add timeout to prevent hanging
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('User load timeout')), 3000)
                );
                await Promise.race([loadUser(getAuthHeader()), timeoutPromise]);
            } catch (e) {
                console.error('Failed to load user:', e);
                // Don't block app if user load fails
            }
        })();
    }, [isAuthenticated]);

    const handleNewsPress = (newsId: string) => {
        router.push({
            pathname: '/news',
            params: { id: newsId }
        });
    };

    const ServiceCard = ({ name, icon, color, url }: { name: string; icon: string; color?: string; url: RelativePathString | ExternalPathString; }) => (
        <TouchableOpacity
            onPress={() => {
                if (url.startsWith('http')) {
                    Linking.openURL(url);
                } else {
                    router.push(url);
                }
            }}
            style={[styles.card]}
            className="p-4 rounded-lg flex justify-center items-center"
        >
            <Image source={{ uri: icon }} style={{ width: 70, height: 50 }} resizeMode="contain" />
            <Text className="text-green-900 text-sm mt-3 text-center w-[100px]">{name}</Text>
        </TouchableOpacity>
    );

    if (!isAuthenticated) {
        return <Redirect href="/login" />;
    }

    const bannerNews = news.find(item => item.isBanner);

    return (
        <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
            <AppStatusBar />

            <View className="flex-row align-items-center p-4" style={styles.header}>
                <TouchableOpacity onPress={openSidebar}>
                    <MaterialCommunityIcons name="menu" size={24} color="black" />
                </TouchableOpacity>
                <Text className="ml-4 font-bold text-[18px]">Campus 360</Text>
                <TouchableOpacity onPress={handleRefresh} style={{ marginLeft: 'auto' }}>
                    <MaterialCommunityIcons name="refresh" size={24} color="black" />
                </TouchableOpacity>
            </View>

            {sidebarVisible && (
                <TouchableOpacity
                    style={styles.overlay}
                    onPress={closeSidebar}
                    activeOpacity={1}
                />
            )}

            <Sidebar
                openSidebar={openSidebar}
                closeSidebar={closeSidebar}
                translateX={translateX}
            />

            <ScrollView
                contentContainerStyle={{ paddingBottom: 100 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                <View style={styles.bannerContainer}>
  <Image
    source={bannerNews?.image ? { uri: bannerNews.image } : require('@/assets/images/banner.png')}
    style={styles.bannerImage}
    resizeMode="cover"
  />
</View>


                {news.length > 0 && (
                    <View className="px-4 mb-6">
                        <Text className="text-lg font-bold text-zinc-900 mb-4">Latest News</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {news.map((item: NewsItem) => (
                                <Link
                                    href={{ pathname: '/news', params: { id: item._id } }}
                                    key={item._id}
                                    onPress={() => handleNewsPress(item._id)}
                                    className="mr-4 bg-gray-50 rounded-lg p-4"
                                    style={{ width: 300 }}
                                >
                                    {item.image && (
                                        <Image
                                            source={{ uri: item.image }}
                                            style={{ width: '100%', height: 150 }}
                                            resizeMode="cover"
                                            className="rounded-lg mb-2"
                                        />
                                    )}
                                    <Text className="font-bold text-base mb-2">{item.title}</Text>
                                    <Text numberOfLines={3} className="text-gray-600">{item.content}</Text>
                                </Link>
                            ))}
                        </ScrollView>
                    </View>
                )}

                <View className="px-4">
                    <Text className="text-lg font-bold text-zinc-900 mb-4">Services</Text>
                    <View className="flex flex-row flex-wrap gap-2">
                        {user?.role === 'student' && (
                            <>
                                {
                                    Object.entries(studentOptions).map(([key, { name, icon, color, url }]) => (
                                        <ServiceCard key={key} name={name} icon={icon} color={color} url={url as RelativePathString | ExternalPathString} />
                                    ))
                                }
                            </>
                        )}
                    </View>
                </View>

                {user?.role === 'admin' && (
                    <View className="px-4 mt-6">
                        <Text className="text-lg font-bold text-zinc-900 mb-4">Admin Management</Text>
                        <View className="flex flex-row flex-wrap gap-2">
                            <>
                                {
                                    Object.entries(adminOptions).map(([key, { name, icon, color, url }]) => (
                                        <ServiceCard key={key} name={name} icon={icon} color={color} url={url as RelativePathString | ExternalPathString} />
                                    ))
                                }
                            </>
                        </View>
                    </View>
                )}

                {user?.role === 'vendor' && (
                    <View className="px-4 mt-6">
                        <Text className="text-lg font-bold text-zinc-900 mb-4">Vendor Management</Text>
                        <View className="flex flex-row flex-wrap gap-2">
                            <>
                                {
                                    Object.entries(vendorOptions).map(([key, { name, icon, color, url }]) => (
                                        <ServiceCard key={key} name={name} icon={icon} color={color} url={url as RelativePathString | ExternalPathString} />
                                    ))
                                }
                            </>
                        </View>
                    </View>
                )}
            </ScrollView>
            {user?.role === 'student' && <CartSummary />}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    sidebar: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: '75%',
        backgroundColor: 'white',
        zIndex: 10,
        borderTopRightRadius: 20,
        borderBottomRightRadius: 20,
        overflow: 'hidden',
    },
    sidebarTop: {
        backgroundColor: '#166534',
        padding: 16,
        paddingTop: 40,
        borderBottomLeftRadius: 20,
    },
    sidebarHeader: {
        marginBottom: 16,
        paddingTop: 20
    },
    sidebarText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: 'white',
    },
    sidebarSubText: {
        fontSize: 14,
        color: 'white',
        marginTop: 4,
    },
    sidebarContent: {
        padding: 8,
        paddingTop: 30,
    },
    sidebarItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        padding: 16,
        backgroundColor: '#f7f7f7',
        borderRadius: 8,
    },
    sidebarItemText: {
        marginLeft: 8,
        fontSize: 16,
        color: '#166534',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 5,
    },
   bannerContainer: {
  width: '100%',
  height: 350,
  borderRadius: 2,
  overflow: 'hidden', // 🔑 important
},

bannerImage: {
  width: '100%',
  height: '100%',
},

    card: {
        flexDirection: 'column',
        width: '31%',
        height: 120,
        borderRadius: 10,
        backgroundColor: '#efefef',
    },
});

export default Home;
