import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';

/**
 * Redirect /vendor/dashboard to main vendor dashboard (index).
 * Keeps a single source of truth for the vendor dashboard UI.
 */
export default function VendorDashboardRedirect() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/vendor');
    }, [router]);

    return null;
}
