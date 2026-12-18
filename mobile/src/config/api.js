import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Automatically detect local machine IP from Expo server, fallback to static IP
const hostUri = Constants.expoConfig && Constants.expoConfig.hostUri;
const DEV_LAN_IP = hostUri ? hostUri.split(':')[0] : '192.168.1.24';

// Use localhost for Web, and LAN IP for mobile devices
const DEFAULT_HOST = Platform.OS === 'web' ?
    'http://localhost:3000' :
    `http://${DEV_LAN_IP}:3000`;

export const DEFAULT_API_BASE = `${DEFAULT_HOST}/api/v1`;

export const getFullMediaUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${DEFAULT_HOST}${path.startsWith('/') ? '' : '/'}${path}`;
};

const API_BASE_KEY = '@malaz_api_base_url';
const TOKEN_KEY = '@malaz_auth_token';
const REFRESH_TOKEN_KEY = '@malaz_refresh_token';
const USER_KEY = '@malaz_current_user';

export const getApiBaseUrl = async() => {
    try {
        // In development, prefer dynamic Expo host IP unless explicitly overridden
        if (__DEV__) {
            return DEFAULT_API_BASE;
        }
        const saved = await AsyncStorage.getItem(API_BASE_KEY);
        return saved || DEFAULT_API_BASE;
    } catch {
        return DEFAULT_API_BASE;
    }
};

export const setApiBaseUrl = async(url) => {
    try {
        await AsyncStorage.setItem(API_BASE_KEY, url);
    } catch (e) {
        console.error('Error saving API base URL', e);
    }
};

export const resetApiBaseUrl = async() => {
    try {
        await AsyncStorage.removeItem(API_BASE_KEY);
    } catch (e) {
        console.error('Error resetting API base URL', e);
    }
};

export const getStoredToken = async() => {
    try {
        return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
};

export const storeAuthSession = async(token, user, refreshToken = null) => {
    try {
        if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
        if (user) await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
        if (refreshToken) await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch (e) {
        console.error('Error storing session', e);
    }
};

export const clearAuthSession = async() => {
    try {
        await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY]);
    } catch (e) {
        console.error('Error clearing session', e);
    }
};

export const getStoredUser = async() => {
    try {
        const str = await AsyncStorage.getItem(USER_KEY);
        return str ? JSON.parse(str) : null;
    } catch {
        return null;
    }
};

// Convert technical errors and HTTP status codes into friendly user-facing messages
export const getFriendlyErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
    if (!error) return fallback;

    const rawMsg = typeof error === 'string' ? error : (error.message || '');
    const status = error?.status;

    if (
        error?.name === 'AbortError' ||
        status === 408 ||
        rawMsg.toLowerCase().includes('timeout') ||
        rawMsg.toLowerCase().includes('canceled')
    ) {
        return 'The request took too long. Please check your internet connection and try again.';
    }

    if (
        rawMsg.toLowerCase().includes('network request failed') ||
        rawMsg.toLowerCase().includes('failed to fetch') ||
        rawMsg.toLowerCase().includes('network error')
    ) {
        return 'Unable to connect to the server. Please check your internet connection and try again.';
    }

    if (status === 401) {
        return rawMsg && !rawMsg.toLowerCase().includes('status 401')
            ? rawMsg
            : 'Your session has expired. Please sign in again.';
    }

    if (status === 403) {
        return rawMsg && !rawMsg.toLowerCase().includes('status 403')
            ? rawMsg
            : 'You do not have permission to perform this action.';
    }

    if (status === 404) {
        return rawMsg && !rawMsg.toLowerCase().includes('status 404')
            ? rawMsg
            : 'The requested information could not be found.';
    }

    if (status === 413) {
        return 'The selected file is too large. Please choose a file smaller than 5 MB.';
    }

    if (status >= 500) {
        return 'We are experiencing a temporary server issue. Please try again in a moment.';
    }

    if (!rawMsg || rawMsg.startsWith('Request failed with status') || rawMsg.includes('JSON Parse error')) {
        return fallback;
    }

    return rawMsg;
};

// Generic API request function
export const apiRequest = async(endpoint, options = {}) => {
    const baseUrl = await getApiBaseUrl();
    const token = await getStoredToken();
    const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;

    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

    try {
        const response = await fetch(url, {
            ...options,
            headers,
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const rawErrorMsg = (data && data.message) || `Request failed with status ${response.status}`;
            const friendlyMsg = getFriendlyErrorMessage({ message: rawErrorMsg, status: response.status });
            const err = new Error(friendlyMsg);
            err.status = response.status;
            err.data = data;
            throw err;
        }

        return data;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError' || (error.message && error.message.includes('canceled'))) {
            const timeoutError = new Error('The request took too long. Please check your internet connection and try again.');
            timeoutError.status = 408;
            throw timeoutError;
        }
        if (error.message && (error.message.includes('Network request failed') || error.message.includes('Failed to fetch'))) {
            const netError = new Error('Unable to connect to the server. Please check your internet connection and try again.');
            netError.status = 0;
            throw netError;
        }
        throw error;
    }
};