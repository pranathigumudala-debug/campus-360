import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
    Switch,
    Alert,
    KeyboardAvoidingView,
    Platform,
    FlatList,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NewsItem } from '@/types/news';
import fetchWithHeader from '@/utils/fetchWithHeader';
import * as ImagePicker from 'expo-image-picker';
import RoleGuard from '@/components/RoleGuard';

export default function AdminNews() {
    const [newsList, setNewsList] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        image: '',
        imageUri: '',
        isBanner: false,
        isActive: true,
    });

    useEffect(() => {
        fetchNews();
    }, []);

    const fetchNews = async () => {
        try {
            const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/news`);
            const data = await response.json();
            setNewsList(data);
        } catch (error) {
            console.error('Error fetching news:', error);
            Alert.alert('Error', 'Failed to load news');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchNews();
    };

    const handleOpenModal = (news?: NewsItem) => {
        if (news) {
            setEditingId(news._id);
            setFormData({
                title: news.title,
                content: news.content,
                image: news.image || '',
                imageUri: '',
                isBanner: news.isBanner || false,
                isActive: news.isActive,
            });
        } else {
            setEditingId(null);
            setFormData({
                title: '',
                content: '',
                image: '',
                imageUri: '',
                isBanner: false,
                isActive: true,
            });
        }
        setModalVisible(true);
    };

    const handleSubmit = async () => {
        if (!formData.title.trim() || !formData.content.trim()) {
            Alert.alert('Error', 'Please fill in title and content');
            return;
        }

        try {
            const url = editingId
                ? `${process.env.EXPO_PUBLIC_API_URL}/news/${editingId}`
                : `${process.env.EXPO_PUBLIC_API_URL}/news`;

            const method = editingId ? 'PUT' : 'POST';

            // If user selected an image file URI, submit multipart/form-data
            if (formData.imageUri) {
                const fd = new FormData();
                fd.append('title', formData.title);
                fd.append('content', formData.content);
                fd.append('isBanner', String(formData.isBanner));
                fd.append('isActive', String(formData.isActive));

                // Extract filename and mime type
                const uri = formData.imageUri;
                const filename = uri.split('/').pop() || `photo.jpg`;
                const match = filename.match(/\.([0-9a-z]+)(?:\?|$)/i);
                const ext = match ? match[1] : 'jpg';
                const type = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

                // @ts-ignore
                fd.append('image', { uri, name: filename, type });

                await fetchWithHeader(url, method, fd);
            } else {
                await fetchWithHeader(url, method, {
                    title: formData.title,
                    content: formData.content,
                    image: formData.image,
                    isBanner: formData.isBanner,
                    isActive: formData.isActive,
                });
            }

            Alert.alert('Success', editingId ? 'News updated successfully' : 'News posted successfully');
            setModalVisible(false);
            await fetchNews();
        } catch (error) {
            console.error('Error submitting news:', error);
            Alert.alert('Error', 'Failed to submit news');
        }
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission required', 'Permission to access media library is required');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
            allowsEditing: true,
        });

        // Newer expo-image-picker returns { canceled: boolean, assets: [{ uri, ... }] }
        // older versions returned { cancelled, uri }
        // Handle both shapes for compatibility
        // @ts-ignore
        if (result?.canceled === true) return;

        // try newer API
        // @ts-ignore
        const uri = result?.assets?.[0]?.uri ?? result?.uri;
        if (uri) {
            setFormData({ ...formData, imageUri: uri, image: '' });
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert('Delete News', 'Are you sure you want to delete this news item?', [
            { text: 'Cancel', onPress: () => {} },
            {
                text: 'Delete',
                onPress: async () => {
                    try {
                        await fetchWithHeader(`${process.env.EXPO_PUBLIC_API_URL}/news/${id}`, 'DELETE');
                        Alert.alert('Success', 'News deleted successfully');
                        await fetchNews();
                    } catch (error) {
                        console.error('Error deleting news:', error);
                        Alert.alert('Error', 'Failed to delete news');
                    }
                },
                style: 'destructive',
            },
        ]);
    };

    const renderNewsItem = ({ item }: { item: NewsItem }) => (
        <View style={{ backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: item.isBanner ? '#f57f17' : '#ccc' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 4 }}>{item.title}</Text>
                    <Text style={{ fontSize: 12, color: '#666' }}>
                        {new Date(item.createdAt).toLocaleDateString()}
                    </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity onPress={() => handleOpenModal(item)}>
                        <MaterialCommunityIcons name="pencil" size={20} color="#1976d2" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(item._id)}>
                        <MaterialCommunityIcons name="delete" size={20} color="#d32f2f" />
                    </TouchableOpacity>
                </View>
            </View>
            <Text style={{ fontSize: 13, color: '#555', marginBottom: 8, lineHeight: 18 }} numberOfLines={2}>
                {item.content}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
                {item.isBanner && (
                    <View style={{ backgroundColor: '#fff3e0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 }}>
                        <Text style={{ fontSize: 11, color: '#f57f17', fontWeight: '600' }}>BANNER</Text>
                    </View>
                )}
                {!item.isActive && (
                    <View style={{ backgroundColor: '#ffebee', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 }}>
                        <Text style={{ fontSize: 11, color: '#d32f2f', fontWeight: '600' }}>INACTIVE</Text>
                    </View>
                )}
            </View>
        </View>
    );

    if (loading) {
        return (
            <RoleGuard allowedRoles={['admin']}>
                <View className="flex-1 justify-center items-center bg-white">
                    <ActivityIndicator size="large" color="#4A9D5B" />
                </View>
            </RoleGuard>
        );
    }

    return (
        <RoleGuard allowedRoles={['admin']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1, backgroundColor: '#f5f5f5' }}
            >
                <View style={{ flex: 1 }}>
                    <View style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ddd' }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View>
                                <Text style={{ fontSize: 18, fontWeight: '700' }}>News & Announcements</Text>
                                <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>Manage campus news and announcements</Text>
                            </View>
                            <TouchableOpacity
                                onPress={handleRefresh}
                                disabled={refreshing}
                                style={{ padding: 8 }}
                            >
                                <MaterialCommunityIcons
                                    name="refresh"
                                    size={24}
                                    color={refreshing ? '#999' : '#333'}
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView
                        style={{ flex: 1, padding: 16 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {newsList.length === 0 ? (
                            <View style={{ alignItems: 'center', marginTop: 40 }}>
                                <MaterialCommunityIcons name="newspaper-variant-outline" size={48} color="#ccc" />
                                <Text style={{ fontSize: 16, color: '#999', marginTop: 12 }}>No news posted yet</Text>
                            </View>
                        ) : (
                            <FlatList
                                data={newsList}
                                renderItem={renderNewsItem}
                                keyExtractor={(item) => item._id}
                                scrollEnabled={false}
                            />
                        )}
                    </ScrollView>

                    <TouchableOpacity
                        onPress={() => handleOpenModal()}
                        style={{
                            position: 'absolute',
                            bottom: 20,
                            right: 20,
                            width: 56,
                            height: 56,
                            borderRadius: 28,
                            backgroundColor: '#4A9D5B',
                            justifyContent: 'center',
                            alignItems: 'center',
                            elevation: 5,
                        }}
                    >
                        <MaterialCommunityIcons name="plus" size={28} color="#fff" />
                    </TouchableOpacity>
                </View>

                <Modal
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                    animationType="slide"
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={{ flex: 1, backgroundColor: '#fff' }}
                    >
                        <View style={{ flex: 1 }}>
                            <View style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ddd', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={{ fontSize: 18, fontWeight: '700' }}>
                                    {editingId ? 'Edit News' : 'Create News'}
                                </Text>
                                <TouchableOpacity onPress={() => setModalVisible(false)}>
                                    <MaterialCommunityIcons name="close" size={24} color="#333" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                style={{ flex: 1, padding: 16 }}
                                showsVerticalScrollIndicator={false}
                            >
                                <View style={{ marginBottom: 16 }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#333' }}>Title</Text>
                                    <TextInput
                                        style={{
                                            borderWidth: 1,
                                            borderColor: '#ddd',
                                            borderRadius: 8,
                                            paddingHorizontal: 12,
                                            paddingVertical: 10,
                                            fontSize: 14,
                                        }}
                                        placeholder="Enter news title"
                                        value={formData.title}
                                        onChangeText={(text) => setFormData({ ...formData, title: text })}
                                    />
                                </View>

                                <View style={{ marginBottom: 16 }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#333' }}>Content</Text>
                                    <TextInput
                                        style={{
                                            borderWidth: 1,
                                            borderColor: '#ddd',
                                            borderRadius: 8,
                                            paddingHorizontal: 12,
                                            paddingVertical: 10,
                                            fontSize: 14,
                                            minHeight: 120,
                                            textAlignVertical: 'top',
                                        }}
                                        placeholder="Enter news content"
                                        value={formData.content}
                                        onChangeText={(text) => setFormData({ ...formData, content: text })}
                                        multiline
                                    />
                                </View>

                                <View style={{ marginBottom: 16 }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#333' }}>Image (Optional)</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <TextInput
                                            style={{
                                                flex: 1,
                                                borderWidth: 1,
                                                borderColor: '#ddd',
                                                borderRadius: 8,
                                                paddingHorizontal: 12,
                                                paddingVertical: 10,
                                                fontSize: 14,
                                            }}
                                            placeholder="https://example.com/image.jpg or pick from gallery"
                                            value={formData.image || formData.imageUri}
                                            onChangeText={(text) => setFormData({ ...formData, image: text, imageUri: '' })}
                                        />
                                        <TouchableOpacity onPress={pickImage} style={{ padding: 10, backgroundColor: '#eee', borderRadius: 8 }}>
                                            <MaterialCommunityIcons name="image" size={20} color="#333" />
                                        </TouchableOpacity>
                                    </View>
                                    {formData.imageUri ? (
                                        <Text style={{ fontSize: 12, color: '#666', marginTop: 8 }}>Selected: {formData.imageUri.split('/').pop()}</Text>
                                    ) : null}
                                </View>

                                <View style={{ marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>Set as Banner</Text>
                                    <Switch
                                        value={formData.isBanner}
                                        onValueChange={(value) => setFormData({ ...formData, isBanner: value })}
                                    />
                                </View>

                                <View style={{ marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>Active</Text>
                                    <Switch
                                        value={formData.isActive}
                                        onValueChange={(value) => setFormData({ ...formData, isActive: value })}
                                    />
                                </View>
                            </ScrollView>

                            <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#ddd', flexDirection: 'row', gap: 12 }}>
                                <TouchableOpacity
                                    onPress={() => setModalVisible(false)}
                                    style={{
                                        flex: 1,
                                        paddingVertical: 12,
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: '#ddd',
                                        alignItems: 'center',
                                    }}
                                >
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={handleSubmit}
                                    style={{
                                        flex: 1,
                                        paddingVertical: 12,
                                        borderRadius: 8,
                                        backgroundColor: '#4A9D5B',
                                        alignItems: 'center',
                                    }}
                                >
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#fff' }}>
                                        {editingId ? 'Update' : 'Post'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </Modal>
            </KeyboardAvoidingView>
        </RoleGuard>
    );
}
