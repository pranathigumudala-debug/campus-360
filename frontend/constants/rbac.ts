/**
 * RBAC Types and Constants
 * Frontend role-based access control definitions
 */

export type UserRole = 'student' | 'admin' | 'vendor';

export type VendorType = 'canteen' | 'stationery' | 'bookstore' | null;

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    type?: VendorType;
    vendorId?: string | null;
    profileImage?: string;
    active: boolean;
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    token: string | null;
}

// Route permission definitions
export const ROLE_ROUTES: Record<UserRole, string[]> = {
    admin: [
        '/',
        '/admin-dashboard',
        '/admin/users',
        '/admin/vendors',
        '/admin/analytics',
        '/admin/orders',
        '/profile',
        '/login'
    ],
    vendor: [
        '/',
        '/vendor-dashboard',
        '/vendor/inventory',
        '/vendor/orders',
        '/vendor/analytics',
        '/profile',
        '/login'
    ],
    student: [
        '/',
        '/student-dashboard',
        '/(tabs)',
        '/(tabs)/canteen',
        '/(tabs)/stationery',
        '/(tabs)/library',
        '/(tabs)/office',
        '/(tabs)/cart',
        '/(tabs)/checkout',
        '/my-orders',
        '/order-details',
        '/profile',
        '/news',
        '/login',
        '/register'
    ]
};

/**
 * Check route permissions across different approaches
 */
export const routePermissions = {
    /**
     * Check if a role can access a route
     */
    canAccess: (role: UserRole, route: string): boolean => {
        return ROLE_ROUTES[role].some(r => route.startsWith(r));
    },

    /**
     * Get home route based on user role
     */
    getHomeRoute: (role: UserRole): string => {
        switch (role) {
            case 'admin':
                return '/admin-dashboard';
            case 'vendor':
                return '/vendor-dashboard';
            case 'student':
                return '/student-dashboard';
            default:
                return '/';
        }
    },

    /**
     * Redirect route for unauthorized access
     */
    getUnauthorizedRoute: (role: UserRole): string => {
        return routePermissions.getHomeRoute(role);
    }
};

/**
 * Role hierarchy (not all apps need this, but useful for admin fallback)
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
    admin: 3,
    vendor: 2,
    student: 1
};

/**
 * Role descriptions for UI
 */
export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
    admin: 'Platform Administrator',
    vendor: 'Service Provider',
    student: 'Student User'
};
