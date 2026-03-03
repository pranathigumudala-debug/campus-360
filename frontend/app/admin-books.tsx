import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import useAuthStore from '@/store/authStore';
import { API_URL } from '@/config/api';
import RoleGuard from '@/components/RoleGuard';

type Book = {
  _id?: string;
  title: string;
  author: string;
  description?: string;
  image: string;
  count: number;
  pdfUrl?: string;
  tags?: string[];
};

const AdminBooks = () => {
  const router = useRouter();
  const { getAuthHeader, user } = useAuthStore();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Book>({
    title: '',
    author: '',
    description: '',
    image: '',
    count: 1,
    pdfUrl: '',
    tags: [],
  });
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/books`, {
        headers: getAuthHeader(),
      });
      setBooks(response.data);
    } catch (err: any) {
      console.error('Error fetching books:', err);
      Alert.alert('Error', err.response?.data?.message || 'Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags?.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...(formData.tags || []), tagInput.trim()],
      });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter((t) => t !== tag) || [],
    });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      author: '',
      description: '',
      image: '',
      count: 1,
      pdfUrl: '',
      tags: [],
    });
    setTagInput('');
    setEditingBook(null);
    setShowAddForm(false);
  };

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.author.trim() || !formData.image.trim()) {
      Alert.alert('Validation Error', 'Title, Author, and Image are required');
      return;
    }

    if (formData.count < 0) {
      Alert.alert('Validation Error', 'Count must be 0 or greater');
      return;
    }

    setSubmitting(true);
    try {
      const bookPayload = {
        title: formData.title.trim(),
        author: formData.author.trim(),
        description: formData.description?.trim() || undefined,
        image: formData.image.trim(),
        count: formData.count,
        pdfUrl: formData.pdfUrl?.trim() || undefined,
        tags: formData.tags || [],
      };

      if (editingBook?._id) {
        // Update existing book
        const response = await axios.put(`${API_URL}/books/${editingBook._id}`, bookPayload, {
          headers: getAuthHeader(),
        });
        Alert.alert('Success', response.data?.message || 'Book updated successfully');
      } else {
        // Create new book
        const response = await axios.post(`${API_URL}/books`, bookPayload, {
          headers: getAuthHeader(),
        });
        Alert.alert('Success', response.data?.message || 'Book added successfully');
      }

      resetForm();
      fetchBooks();
    } catch (err: any) {
      console.error('Error saving book:', err);
      const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to save book';
      Alert.alert('Error', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (book: Book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      description: book.description || '',
      image: book.image,
      count: book.count,
      pdfUrl: book.pdfUrl || '',
      tags: book.tags || [],
    });
    setShowAddForm(true);
  };

  const deleteBookConfirmed = async (bookId: string) => {
    try {
      const response = await axios.delete(`${API_URL}/books/${bookId}`, {
        headers: getAuthHeader(),
      });
      Alert.alert('Success', response.data?.message || 'Book deleted successfully');
      fetchBooks();
    } catch (err: any) {
      console.error('Error deleting book:', err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to delete book';
      Alert.alert('Error', errorMessage);
    }
  };

  const handleDelete = (bookId: string) => {
    if (!bookId) {
      Alert.alert('Error', 'Invalid book ID');
      return;
    }

    // React Native Web doesn't support multi-button Alert the same way;
    // use window.confirm there so Delete actually fires.
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const ok = window.confirm('Are you sure you want to delete this book?');
      if (ok) {
        void deleteBookConfirmed(bookId);
      }
      return;
    }

    Alert.alert(
      'Delete Book',
      'Are you sure you want to delete this book?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteBookConfirmed(bookId);
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#4A9D5B" />
      </SafeAreaView>
    );
  }

  return (
    <RoleGuard allowedRoles={['admin', 'vendor']}>
      <SafeAreaView className="flex-1 bg-gray-50">
        <ScrollView className="flex-1">
          <View className="px-4 py-6">
            {/* Header */}
            <View className="flex-row items-center justify-between mb-6">
              <View>
                <Text className="text-3xl font-extrabold text-black">Book Management</Text>
                <Text className="text-sm text-gray-600 mt-1">Add, edit, and manage library books</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  resetForm();
                  setShowAddForm(!showAddForm);
                }}
                className="bg-green-600 px-4 py-2 rounded-lg flex-row items-center"
              >
                <MaterialCommunityIcons name={showAddForm ? 'close' : 'plus'} size={20} color="white" />
                <Text className="text-white font-semibold ml-2">{showAddForm ? 'Cancel' : 'Add Book'}</Text>
              </TouchableOpacity>
            </View>

            {/* Add/Edit Form */}
            {showAddForm && (
              <View className="bg-white rounded-xl p-4 mb-6 border border-gray-200 shadow-sm">
                <Text className="text-xl font-bold mb-4 text-gray-800">
                  {editingBook ? 'Edit Book' : 'Add New Book'}
                </Text>

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="Title *"
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                />

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="Author *"
                  value={formData.author}
                  onChangeText={(text) => setFormData({ ...formData, author: text })}
                />

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="Description (optional)"
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  multiline
                  numberOfLines={3}
                />

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="Image URL *"
                  value={formData.image}
                  onChangeText={(text) => setFormData({ ...formData, image: text })}
                />

                {formData.image && (
                  <Image
                    source={{ uri: formData.image }}
                    className="w-full h-48 rounded-lg mb-3"
                    resizeMode="cover"
                  />
                )}

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="Count *"
                  value={formData.count.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text) || 0;
                    setFormData({ ...formData, count: num });
                  }}
                  keyboardType="numeric"
                />

                <TextInput
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 mb-3 text-gray-800"
                  placeholder="PDF URL (optional)"
                  value={formData.pdfUrl}
                  onChangeText={(text) => setFormData({ ...formData, pdfUrl: text })}
                />

                {/* Tags */}
                <View className="mb-3">
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Tags</Text>
                  <View className="flex-row mb-2">
                    <TextInput
                      className="flex-1 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 text-gray-800"
                      placeholder="Add tag"
                      value={tagInput}
                      onChangeText={setTagInput}
                      onSubmitEditing={handleAddTag}
                    />
                    <TouchableOpacity
                      onPress={handleAddTag}
                      className="bg-green-600 px-4 py-2 rounded-lg ml-2 justify-center"
                    >
                      <Text className="text-white font-semibold">Add</Text>
                    </TouchableOpacity>
                  </View>
                  {formData.tags && formData.tags.length > 0 && (
                    <View className="flex-row flex-wrap">
                      {formData.tags.map((tag, idx) => (
                        <View
                          key={idx}
                          className="bg-green-100 px-3 py-1 rounded-full mr-2 mb-2 flex-row items-center"
                        >
                          <Text className="text-green-800 text-sm">{tag}</Text>
                          <TouchableOpacity onPress={() => handleRemoveTag(tag)} className="ml-2">
                            <MaterialCommunityIcons name="close-circle" size={16} color="#166534" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={submitting}
                  className={`py-3 rounded-lg ${submitting ? 'bg-green-400' : 'bg-green-600'}`}
                >
                  {submitting ? (
                    <View className="flex-row items-center justify-center">
                      <ActivityIndicator color="white" size="small" />
                      <Text className="text-white text-center font-bold text-lg ml-2">
                        {editingBook ? 'Updating...' : 'Adding...'}
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-white text-center font-bold text-lg">
                      {editingBook ? 'Update Book' : 'Add Book'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Books List */}
            <View>
              <Text className="text-xl font-bold mb-4 text-gray-800">All Books ({books.length})</Text>
              {books.length === 0 ? (
                <Text className="text-center text-gray-500 py-8">No books found. Add your first book!</Text>
              ) : (
                books.map((book) => (
                  <View
                    key={book._id}
                    className="bg-white rounded-lg p-4 mb-4 border border-gray-200 flex-row"
                  >
                    <Image
                      source={{ uri: book.image }}
                      className="w-20 h-28 rounded-lg mr-4"
                      resizeMode="cover"
                    />
                    <View className="flex-1">
                      <Text className="font-bold text-lg text-gray-800 mb-1">{book.title}</Text>
                      <Text className="text-gray-600 mb-2">by {book.author}</Text>
                      {book.description && (
                        <Text className="text-sm text-gray-500 mb-2" numberOfLines={2}>
                          {book.description}
                        </Text>
                      )}
                      <View className="flex-row items-center mb-2">
                        <View
                          className={`px-2 py-1 rounded ${
                            (book.count ?? 0) > 0 ? 'bg-green-100' : 'bg-red-100'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              (book.count ?? 0) > 0 ? 'text-green-700' : 'text-red-700'
                            }`}
                          >
                            {book.count ?? 0} available
                          </Text>
                        </View>
                      </View>
                      {book.tags && book.tags.length > 0 && (
                        <Text className="text-xs text-gray-500 mb-2">
                          Tags: {book.tags.join(', ')}
                        </Text>
                      )}
                      <View className="flex-row mt-2">
                        <TouchableOpacity
                          onPress={() => handleEdit(book)}
                          className="bg-blue-600 px-4 py-2 rounded-lg mr-2"
                        >
                          <Text className="text-white font-semibold text-sm">Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => book._id && handleDelete(book._id)}
                          className="bg-red-600 px-4 py-2 rounded-lg"
                        >
                          <Text className="text-white font-semibold text-sm">Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </RoleGuard>
  );
};

export default AdminBooks;
