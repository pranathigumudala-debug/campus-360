import { Href } from "expo-router";

type HomeMenuOptions = {
    name: string;
    icon: string;
    color: string;
    url: Href;
}

export const VENDOR_NAMES: Record<string, string> = {
    'canteen': 'Canteen',
    'stationery': 'Stationery',
    'office': 'Office Services',
    'default': 'Campus Store'
};

/** Map frontend vendor type to backend API value (backend uses canteen | stationery). */
export function getVendorTypeForApi(type: string | undefined): 'canteen' | 'stationery' {
    if (type === 'stationery') return 'stationery';
    if (type === 'canteen') return 'canteen';
    // Default to canteen for unknown types or undefined
    return 'canteen';
}

export const studentOptions: Record<string, HomeMenuOptions> = {
    canteen: {
        name: 'Canteen',
        icon: 'https://icons.veryicon.com/png/o/object/downstairs-buffet/canteen-1.png',
        color: '#1E3A8A',
        url: '/canteen',
    },
    stationery: {
        name: 'Stationery',
        icon: 'https://icons.veryicon.com/png/o/education-technology/multicolor-education-icon2/stationery-20.png',
        color: '#1E3A8A',
        url: '/stationery',
    },
    library: {
        name: 'Library',
        icon: 'https://icons.veryicon.com/png/o/miscellaneous/color-icon-library/library-126.png',
        color: '#1E3A8A',
        url: '/library',
    },
    office: {
        name: 'Office',
        icon: 'https://cdn-icons-png.flaticon.com/512/3033/3033337.png',
        color: '#1E3A8A',
        url: '/office',
    },
    orders: {
        name: 'Orders',
        icon: 'https://cdn-icons-png.flaticon.com/512/190/190411.png',
        color: '#1E3A8A',
        url: '/my-orders',
    },
};

export const vendorOptions: Record<string, HomeMenuOptions> = {
    vendor: {
        name: 'Vendor Dashboard',
        icon: 'https://cdn-icons-png.flaticon.com/512/4990/4990829.png',
        color: '#1E3A8A',
        url: '/vendor',
    }
};
export const adminOptions: Record<string, HomeMenuOptions> = {
    admin: {
        name: 'Admin Dashboard',
        icon: 'https://cdn-icons-png.flaticon.com/512/8644/8644456.png',
        color: '#1E3A8A',
        url: '/admin/dashboard',
    },
    vendors: {
        name: 'Vendor Management',
        icon: 'https://cdn-icons-png.flaticon.com/512/1995/1995467.png',
        color: '#1E3A8A',
        url: '/admin-vendors',
    },
    news: {
        name: 'News & Announcements',
        icon: 'https://cdn-icons-png.flaticon.com/512/2965/2965879.png',
        color: '#1E3A8A',
        url: '/admin/news',
    },
    libraryBooks: {
        name: 'Library Books',
        icon: 'https://icons.veryicon.com/png/o/miscellaneous/color-icon-library/library-126.png',
        color: '#1E3A8A',
        url: '/admin-books',
    },
};

export const EXTERNAL_LINKS = [
    {
        name: 'Netra',
        icon: 'https://images.weserv.nl/?url=kmit-netra.teleuniv.in/assets/sanjaya_about-DDG5ALmJ.png',
        url: 'http://kmit-netra.teleuniv.in',
    },
    {
        name: 'Sanjaya',
        icon: 'https://images.weserv.nl/?url=kmit-netra.teleuniv.in/assets/sanjaya_about-DDG5ALmJ.png',
        url: 'http://kmit-sanjaya.teleuniv.in',
    },
    {
        name: 'Tesseract',
        icon: 'https://tesseractonline.com/favicon-orange.png',
        url: 'https://tesseractonline.com',
    },
    {
        name: 'KMIT',
        icon: 'https://kmit.in/favicon.ico',
        url: 'https://kmit.in',
    },
    {
        name: 'KMIT Alumni',
        icon: 'https://media.almabaseapp.com/268/meta/KMIT.png',
        url: 'https://alumni.kmit.in',
    },
    {
        name: 'Telescope',
        icon: 'https://kmit.in/favicon.ico',
        url: 'http://kmitonline.com/login/index.php',
    },
    {
        name: 'Alumnx',
        icon: 'https://alumnx.com/logo.png',
        url: 'https://play.google.com/store/apps/details?id=com.alumnx.app&hl=en_IN&pli=1',
    },
];