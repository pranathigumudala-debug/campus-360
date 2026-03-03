import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { Platform } from 'react-native';
import { API_URL } from '@/config/api';

// Set a global timeout for all axios requests (15 seconds; avoids timeouts on slow networks or cold backend)
axios.defaults.timeout = 15000;

export type UserRole = 'student' | 'admin' | 'vendor';
export type VendorType = 'canteen' | 'stationery' | 'bookstore' | null;

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    type?: VendorType;
    vendorId?: string | null;
}

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    token: string | null;
    
    login: (email: string, password: string) => Promise<boolean>;
    register: (name: string, email: string, password: string, role?: string, type?: string) => Promise<boolean>;
    logout: () => void;
    getAuthHeader: () => { Authorization: string } | {};
    loadUser: (authHeader: Record<string, string>) => Promise<void>;
    refreshToken: () => Promise<boolean>;
    verifyToken: () => Promise<void>;
}

const zustandStorage = {
    getItem: async (name: string): Promise<string | null> => {
        if (Platform.OS === 'web') {
            return localStorage.getItem(name);
        } else {
            return await SecureStore.getItemAsync(name);
        }
    },
    setItem: async (name: string, value: string): Promise<void> => {
        if (Platform.OS === 'web') {
            localStorage.setItem(name, value);
        } else {
            await SecureStore.setItemAsync(name, value);
        }
    },
    removeItem: async (name: string): Promise<void> => {
        if (Platform.OS === 'web') {
            localStorage.removeItem(name);
        } else {
            await SecureStore.deleteItemAsync(name);
        }
    },
};

const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,
            token: null,
            
            login: async (email, password) => {
                set({ isLoading: true, error: null });
                
                try {
                    const apiUrl = `${API_URL}/auth/login`;
                    console.log('Attempting login to:', apiUrl, 'with email:', email);
                    
                    const response = await axios.post(apiUrl, {
                        email,
                        password
                    });
                    
                    const { user, token } = response.data;
                    
                    set({
                        user,
                        token,
                        isAuthenticated: true,
                        isLoading: false
                    });
                    
                    return true;
                } catch (error: any) {
                    let errorMessage = 'Invalid email or password';
                    
                    // Extract error message from API response
                    if (error.response?.data?.message) {
                        errorMessage = error.response.data.message;
                    } else if (error.message) {
                        errorMessage = error.message;
                    }
                    
                    console.log('Login error:', errorMessage);
                    
                    set({ 
                        error: errorMessage, 
                        isLoading: false,
                        isAuthenticated: false,
                        user: null,
                        token: null
                    });
                    
                    return false;
                }
            },
            
            register: async (name, email, password, role, type) => {
                set({ isLoading: true, error: null });
                
                try {
                    const response = await axios.post(`${API_URL}/auth/register`, {
                        name,
                        email,
                        password,
                        role,
                        type
                    });
                    
                    const { user, token } = response.data;
                    
                    set({
                        user,
                        token,
                        isAuthenticated: true,
                        isLoading: false
                    });
                    
                    return true;
                } catch (error) {
                    set({ 
                        error: 'Registration failed', 
                        isLoading: false 
                    });
                    
                    return false;
                }
            },
            
            logout: () => {
                set({ 
                    user: null, 
                    token: null,
                    isAuthenticated: false 
                });
            },
            
            getAuthHeader: () => {
                const { token } = get();
                return token ? { Authorization: `Bearer ${token}` } : {};
            },

            loadUser: async (authHeader) => {
                set({ isLoading: true, error: null });
                try {
                    const response = await axios.get(`${API_URL}/auth/me`, {
                        headers: authHeader,
                    });
                    set({
                        user: response.data,
                        isAuthenticated: true,
                        isLoading: false,
                    });
                } catch (error) {
                    set({
                        user: null,
                        isAuthenticated: false,
                        isLoading: false,
                        error: 'Failed to load user',
                    });
                }
            },

            verifyToken: async () => {
                const { token } = get();
                if (!token) return;
                
                try {
                    const response = await axios.post(`${API_URL}/verify_token`, { token });
                    const { user, newToken } = response.data;
                    set({ user, token: newToken, isAuthenticated: true, error: null });
                } catch (error) {
                    set({ 
                        user: null, 
                        token: null, 
                        isAuthenticated: false,
                        error: 'Session expired. Please login again.'
                    });
                }
            },

            refreshToken: async () => {
                const { token } = get();
                if (!token) return false;

                try {
                    const response = await axios.post(`${API_URL}/verify_token`, { token });
                    const { user, newToken } = response.data;
                    set({ user, token: newToken, isAuthenticated: true });
                    return true;
                } catch (error) {
                    set({ user: null, token: null, isAuthenticated: false });
                    return false;
                }
            }
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => zustandStorage),
        }
    )
);

export default useAuthStore;
