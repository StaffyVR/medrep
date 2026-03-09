import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { API_URLS } from '../config';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchFreshUser = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) return;
        try {
            const res = await fetch(`${API_URLS.auth}/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const freshData = await res.json();
                setUser(prev => {
                    if (JSON.stringify(prev) !== JSON.stringify(freshData)) {
                        localStorage.setItem('user', JSON.stringify(freshData));
                        return freshData;
                    }
                    return prev;
                });
            } else if (res.status === 401 || res.status === 403) {
                logout();
            }
        } catch (err) {
            console.error('Failed to sync session data', err);
        }
    }, []);

    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        if (savedUser && token) {
            setUser(JSON.parse(savedUser));
            fetchFreshUser();
        }
        setLoading(false);

        // Fetch updates in real-time
        const intervalId = setInterval(fetchFreshUser, 3000);
        return () => clearInterval(intervalId);
    }, [fetchFreshUser]);

    const login = async (username, password) => {
        const response = await fetch(`${API_URLS.auth}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            setUser(data.user);
            return { success: true };
        } else {
            return { success: false, message: data.message };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    const register = async (username, password) => {
        const response = await fetch(`${API_URLS.auth}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            return { success: true, message: data.message };
        } else {
            return { success: false, message: data.message };
        }
    };

    const hasPermission = (permission) => {
        if (user?.role === 'ADMIN') return true;
        return user?.permissions?.includes(permission);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, register, hasPermission, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
