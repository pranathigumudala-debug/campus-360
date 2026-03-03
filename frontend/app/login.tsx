import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import useAuthStore from '@/store/authStore';
import { API_URL } from '@/config/api';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [selectedRole, setSelectedRole] = useState<'student' | 'vendor' | 'admin'>('student');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuthStore();
    const router = useRouter();

    const validateEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleLogin = async () => {
        // Clear previous errors
        setError('');

        // Validation
        if (!email.trim()) {
            setError('Email is required');
            return;
        }

        if (!validateEmail(email)) {
            setError('Please enter a valid email address');
            return;
        }

        if (!password.trim()) {
            setError('Password is required');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters long');
            return;
        }

        setIsLoading(true);

        const trimmedEmail = email.trim();
        const trimmedPassword = password.trim();

        try {
            const success = await login(trimmedEmail, trimmedPassword);
            if (success) {
                router.replace('/');
            } else {
                let message = useAuthStore.getState().error || 'Invalid email or password';
                if (message.includes('timeout') || message.toLowerCase().includes('network error')) {
                    message = `Cannot reach server at ${API_URL}. Make sure the backend is running and reachable from your device.`;
                }
                setError(message);
            }
        } catch (err) {
            let message = useAuthStore.getState().error || 'An error occurred during login. Please try again.';
            if (message.includes('timeout') || message.toLowerCase().includes('network error')) {
                message = `Cannot reach server at ${API_URL}. Make sure the backend is running and reachable from your device.`;
            }
            setError(message);
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const roles = [
        { key: 'student', label: 'Student', icon: 'user' },
        { key: 'vendor', label: 'Vendor', icon: 'shopping-cart' },
        { key: 'admin', label: 'Admin', icon: 'shield' }
    ] as const;

    return (
        <SafeAreaView className="flex-1 bg-gradient-to-br from-green-50 to-green-100">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1"
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View className="flex-1 justify-center items-center px-4">
                        {/* Logo Section */}
                        <View className="items-center mb-8">
                            <View className="w-32 h-32 mb-6 bg-green-600 rounded-full justify-center items-center shadow-lg">
                                <FontAwesome name="graduation-cap" size={80} color="white" />
                            </View>
                            <Text className="text-3xl font-bold text-green-800 mb-2">Campus 360</Text>
                            <Text className="text-base text-green-600 text-center">Your one-stop campus solution</Text>
                        </View>

                        {/* Main Card */}
                        <View className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 border border-green-100">
                            {/* Role Selection */}
                            <View className="mb-6">
                                <Text className="text-gray-700 text-center mb-3 font-semibold">Select Your Role</Text>
                                <View className="flex-row justify-center space-x-2">
                                    {roles.map((role) => (
                                        <TouchableOpacity
                                            key={role.key}
                                            onPress={() => setSelectedRole(role.key)}
                                            className={`flex-1 py-3 px-4 rounded-lg border-2 items-center ${
                                                selectedRole === role.key
                                                    ? 'border-green-600 bg-green-50'
                                                    : 'border-gray-200 bg-gray-50'
                                            }`}
                                        >
                                            <FontAwesome
                                                name={role.icon as any}
                                                size={16}
                                                color={selectedRole === role.key ? '#166534' : '#6B7280'}
                                            />
                                            <Text className={`text-xs font-medium mt-1 ${
                                                selectedRole === role.key ? 'text-green-800' : 'text-gray-600'
                                            }`}>
                                                {role.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Email Input */}
                            <View className="mb-4">
                                <Text className="text-gray-700 mb-2 ml-1 font-medium">Email Address</Text>
                                <View className="relative">
                                    <TextInput
                                        className={`bg-gray-50 px-4 py-3 pr-12 rounded-xl text-gray-800 border-2 ${
                                            error && !email ? 'border-red-300' : 'border-gray-200 focus:border-green-500'
                                        }`}
                                        placeholder="Enter your email"
                                        value={email}
                                        onChangeText={(text) => {
                                            setEmail(text);
                                            if (error) setError('');
                                        }}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoComplete="email"
                                    />
                                    <View className="absolute right-3 top-3">
                                        <FontAwesome name="envelope" size={18} color="#9CA3AF" />
                                    </View>
                                </View>
                            </View>

                            {/* Password Input */}
                            <View className="mb-4">
                                <Text className="text-gray-700 mb-2 ml-1 font-medium">Password</Text>
                                <View className="relative">
                                    <TextInput
                                        className={`bg-gray-50 px-4 py-3 pr-12 rounded-xl text-gray-800 border-2 ${
                                            error && !password ? 'border-red-300' : 'border-gray-200 focus:border-green-500'
                                        }`}
                                        placeholder="Enter your password"
                                        value={password}
                                        onChangeText={(text) => {
                                            setPassword(text);
                                            if (error) setError('');
                                        }}
                                        secureTextEntry={!showPassword}
                                        autoComplete="password"
                                    />
                                    <TouchableOpacity
                                        onPress={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-3"
                                    >
                                        <FontAwesome
                                            name={showPassword ? "eye-slash" : "eye"}
                                            size={18}
                                            color="#9CA3AF"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Remember Me & Forgot Password */}
                            <View className="flex-row justify-between items-center mb-6">
                                <TouchableOpacity
                                    onPress={() => setRememberMe(!rememberMe)}
                                    className="flex-row items-center"
                                >
                                    <View className={`w-5 h-5 rounded border-2 mr-2 items-center justify-center ${
                                        rememberMe ? 'border-green-600 bg-green-600' : 'border-gray-300'
                                    }`}>
                                        {rememberMe && (
                                            <FontAwesome name="check" size={10} color="white" />
                                        )}
                                    </View>
                                    <Text className="text-gray-600 text-sm">Remember Me</Text>
                                </TouchableOpacity>

                                <TouchableOpacity onPress={() => router.push('/forgot-password')}>
                                    <Text className="text-green-600 text-sm font-medium">Forgot Password?</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Error Message */}
                            {error ? (
                                <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                                    <Text className="text-red-600 text-center text-sm">{error}</Text>
                                </View>
                            ) : null}

                            {/* Login Button */}
                            <TouchableOpacity
                                className={`bg-green-600 py-4 rounded-xl shadow-md ${
                                    isLoading ? 'opacity-70' : 'active:bg-green-700'
                                }`}
                                onPress={handleLogin}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <View className="flex-row items-center justify-center">
                                        <ActivityIndicator color="white" size="small" />
                                        <Text className="text-white text-center font-semibold ml-2">Signing In...</Text>
                                    </View>
                                ) : (
                                    <Text className="text-white text-center font-semibold text-lg">Sign In</Text>
                                )}
                            </TouchableOpacity>

                            {/* Register Link */}
                            <View className="mt-6 pt-4 border-t border-gray-200">
                                <TouchableOpacity
                                    onPress={() => router.push('/register')}
                                    className="flex-row items-center justify-center"
                                >
                                    <Text className="text-gray-600">Don't have an account? </Text>
                                    <Text className="text-green-600 font-semibold">Sign Up</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Footer */}
                        <Text className="text-xs text-center text-gray-400 mt-8">© 2024 Campus 360. All rights reserved.</Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

export default Login;
