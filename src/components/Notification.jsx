import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

const NotificationContext = createContext();

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);

    const showNotification = useCallback((message, type = 'info') => {
        const id = Math.random().toString(36).substr(2, 9);
        setNotifications(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 5000);
    }, []);

    const removeNotification = (id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    return (
        <NotificationContext.Provider value={{ showNotification }}>
            {children}
            <div style={{
                position: 'fixed',
                bottom: '30px',
                right: '30px',
                zIndex: 9999,
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                pointerEvents: 'none'
            }}>
                <AnimatePresence>
                    {notifications.map(n => (
                        <motion.div
                            key={n.id}
                            initial={{ opacity: 0, x: 50, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 20, scale: 0.95 }}
                            style={{
                                background: 'var(--glass-bg)',
                                backdropFilter: 'blur(20px)',
                                border: `1px solid ${n.type === 'success' ? 'var(--success)' :
                                    n.type === 'error' ? 'var(--error)' :
                                        'rgba(255,255,255,0.1)'
                                    }`,
                                padding: '16px 24px',
                                borderRadius: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '15px',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                                pointerEvents: 'auto',
                                minWidth: '300px'
                            }}
                        >
                            {n.type === 'success' && <CheckCircle color="var(--success)" size={20} />}
                            {n.type === 'error' && <AlertCircle color="var(--error)" size={20} />}
                            {n.type === 'info' && <Info color="var(--accent-cyan)" size={20} />}

                            <div style={{ flex: 1, fontSize: '0.9rem', fontWeight: 600 }}>{n.message}</div>

                            <button
                                onClick={() => removeNotification(n.id)}
                                className="btn-icon"
                                style={{ width: '28px', height: '28px', border: 'none', background: 'rgba(255,255,255,0.05)' }}
                            >
                                <X size={14} />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </NotificationContext.Provider>
    );
};
