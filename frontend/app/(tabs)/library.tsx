import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, Alert, Image, TouchableOpacity, ScrollView, RefreshControl, Linking, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useAuthStore from '@/store/authStore';
import { useRouter } from 'expo-router';
import RoleGuard from '@/components/RoleGuard';
import { API_URL } from '@/config/api';

type Book = {
  _id: string;
  title: string;
  author: string;
  image: string;
  available: boolean;
  count: number;
  borrowedDate?: Date;
  returnDate?: Date;
  deadline?: Date;
  pdfUrl?: string;
  tags?: string[];
};

const Library = () => {
  const { getAuthHeader, user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'vendor') {
      router.replace('/admin-dashboard');
    }
  }, [user]);

  const [books, setBooks] = useState<Book[]>([]);
  const [borrowedBooks, setBorrowedBooks] = useState<Book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | 'available' | 'borrowed'>('all');
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['50%', '90%'], []);

  const fetchBooks = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/books`, {
        headers: getAuthHeader(),
      });
      const booksWithAvailability: Book[] = response.data.map((book: any) => ({
        ...book,
        available: book.available ?? (book.count ?? 0) > 0,
      }));
      setBooks(booksWithAvailability);
    } catch (err) {
      console.error('Error fetching books:', err);
      Alert.alert('Error', 'Failed to load books');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeader]);

  const fetchBorrowedBooks = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/books/borrowed`, {
        headers: getAuthHeader(),
      });
      const borrowed: Book[] = response.data.map((book: any) => ({
        ...book,
        available: false,
      }));
      setBorrowedBooks(borrowed);
    } catch (err) {
      console.error('Error fetching borrowed books:', err);
      // Don't block the page; borrowed list will just appear empty
    }
  }, [getAuthHeader]);

  useEffect(() => {
    fetchBooks();
    fetchBorrowedBooks();
  }, [fetchBooks, fetchBorrowedBooks]);

  useEffect(() => {
    const source = filterCategory === 'borrowed' ? borrowedBooks : books;
    let filtered = source;

    if (searchQuery) {
      filtered = filtered.filter(
        (book) =>
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterCategory === 'available') {
      filtered = filtered.filter((book) => book.available);
    } else if (filterCategory === 'borrowed') {
      filtered = filtered.filter((book) => !book.available);
    }

    setFilteredBooks(filtered);
  }, [searchQuery, filterCategory, books, borrowedBooks]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([fetchBooks(), fetchBorrowedBooks()]).finally(() =>
      setRefreshing(false),
    );
  }, [fetchBooks, fetchBorrowedBooks]);

  const handleBorrowBook = async (bookId: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/books/borrow/${bookId}`,
        {},
        { headers: getAuthHeader() }
      );
      Alert.alert('Success', response.data?.message || 'Book borrowed successfully');
      bottomSheetRef.current?.close();
      fetchBooks();
      fetchBorrowedBooks();
      setSelectedBook(null);
    } catch (err: any) {
      const status = err.response?.status;
      const data = err.response?.data;
      let msg = data?.message || err.message || 'Failed to borrow book';
      if (!err.response) msg = 'Cannot reach server. Check if backend is running and API URL is correct.';
      console.error('Borrow error:', { status, data, message: err.message, code: err.code });
      Alert.alert('Error', msg);
    }
  };

  const handleReturnBook = async (bookId: string) => {
    try {
      const response = await axios.post(
        `${API_URL}/books/return/${bookId}`,
        {},
        { headers: getAuthHeader() }
      );
      Alert.alert('Success', response.data?.message || 'Book returned successfully');
      bottomSheetRef.current?.close();
      fetchBooks();
      fetchBorrowedBooks();
      setSelectedBook(null);
    } catch (err: any) {
      console.error('Return error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to return book';
      Alert.alert('Error', errorMessage);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#4A9D5B" />
      </SafeAreaView>
    );
  }

  return (
    <RoleGuard allowedRoles={['student']}>
      <SafeAreaView className="flex-1 bg-gray-50">
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <View className="px-4 py-6">
            <Text className="text-3xl font-extrabold mb-3 text-black tracking-tight border-b border-gray-300 pb-2">Library</Text>
            <Text className="text-sm text-gray-600 mb-4">
              Browse and borrow books from our library collection
            </Text>

            {/* Search Bar */}
            <View className="mb-4 flex-row items-center bg-white rounded-lg px-3 py-2 border border-gray-300">
              <MaterialCommunityIcons name="magnify" size={20} color="#999" />
              <TextInput
                className="flex-1 ml-2 text-gray-800"
                placeholder="Search books..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Filter Buttons */}
            <View className="flex-row gap-2 mb-4">
              {(['all', 'available', 'borrowed'] as const).map((category) => (
                <TouchableOpacity
                  key={category}
                  className={`px-4 py-2 rounded-lg ${
                    filterCategory === category ? 'bg-green-700' : 'bg-gray-300'
                  }`}
                  onPress={() => setFilterCategory(category)}
                >
                  <Text
                    className={`capitalize font-semibold ${
                      filterCategory === category ? 'text-white' : 'text-gray-700'
                    }`}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Books Grid */}
            <View>
              {filteredBooks.length > 0 ? (
                filteredBooks.map((book) => (
                  <TouchableOpacity
                    key={book._id}
                    className="mb-4 p-3 bg-white rounded-lg border border-gray-200 flex-row"
                    onPress={() => {
                      setSelectedBook(book);
                      bottomSheetRef.current?.expand();
                    }}
                  >
                    <Image
                      source={{ uri: book.image }}
                      className="w-16 h-20 rounded mr-3"
                    />
                    <View className="flex-1">
                      <Text className="font-bold text-gray-800 mb-1">{book.title}</Text>
                      <Text className="text-sm text-gray-600 mb-2">{book.author}</Text>
                      <View className="flex-row items-center">
                        <View
                          className={`px-2 py-1 rounded ${
                            book.available ? 'bg-green-100' : 'bg-red-100'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold ${
                              book.available ? 'text-green-700' : 'text-red-700'
                            }`}
                          >
                            {book.available ? 'Available' : 'Unavailable'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text className="text-center text-gray-500 mt-8">No books found</Text>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Bottom Sheet for Book Details */}
        {selectedBook && (
          <BottomSheet ref={bottomSheetRef} snapPoints={snapPoints}>
            <BottomSheetView className="flex-1 p-4">
              <View className="items-center mb-4">
                <Image
                  source={{ uri: selectedBook.image }}
                  className="w-24 h-32 rounded-lg mb-4"
                />
                <Text className="text-2xl font-bold text-gray-800">
                  {selectedBook.title}
                </Text>
                <Text className="text-lg text-gray-600 mt-2">
                  {selectedBook.author}
                </Text>
              </View>

              <View className="mb-4">
                <Text className="text-sm font-semibold text-gray-700 mb-2">
                  Description
                </Text>
                <Text className="text-sm text-gray-600">
                  {selectedBook.tags ? selectedBook.tags.join(', ') : 'No tags available'}
                </Text>
              </View>

              <TouchableOpacity
                className={`p-3 rounded-lg ${
                  selectedBook.available ? 'bg-green-700' : 'bg-blue-700'
                }`}
                onPress={() => {
                  if (selectedBook.available) {
                    handleBorrowBook(selectedBook._id);
                  } else {
                    handleReturnBook(selectedBook._id);
                  }
                }}
              >
                <Text className="text-white text-center font-bold">
                  {selectedBook.available ? 'Borrow Book' : 'Return Book'}
                </Text>
              </TouchableOpacity>
            </BottomSheetView>
          </BottomSheet>
        )}
      </SafeAreaView>
    </RoleGuard>
  );
};

export default Library;
