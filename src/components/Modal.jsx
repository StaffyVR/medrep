import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, XCircle, CheckCircle2, X, AlertCircle, HelpCircle, Edit3 } from 'lucide-react';

const ModalContext = createContext();

export const useModal = () => useContext(ModalContext);

export const ModalProvider = ({ children }) => {
    const [modalConfig, setModalConfig] = useState(null);

    const showModal = useCallback((config) => {
        setModalConfig(config);
    }, []);

    const hideModal = useCallback(() => {
        if (modalConfig?.onCancel) modalConfig.onCancel();
        setModalConfig(null);
    }, [modalConfig]);

    const handleConfirm = (value) => {
        if (modalConfig?.onConfirm) modalConfig.onConfirm(value);
        setModalConfig(null);
    };

    const showAlert = useCallback((title, message) => {
        return new Promise((resolve) => {
            showModal({
                type: 'alert',
                title,
                message,
                onConfirm: resolve
            });
        });
    }, [showModal]);

    const showConfirm = useCallback((title, message) => {
        return new Promise((resolve) => {
            showModal({
                type: 'confirm',
                title,
                message,
                onConfirm: () => resolve(true),
                onCancel: () => resolve(false)
            });
        });
    }, [showModal]);

    const showPrompt = useCallback((title, message, defaultValue = '') => {
        return new Promise((resolve) => {
            showModal({
                type: 'prompt',
                title,
                message,
                defaultValue,
                onConfirm: (val) => resolve(val),
                onCancel: () => resolve(null)
            });
        });
    }, [showModal]);

    return (
        <ModalContext.Provider value={{ showModal, hideModal, showAlert, showConfirm, showPrompt }}>
            {children}
            <AnimatePresence>
                {modalConfig && (
                    <div style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        zIndex: 10000, display: 'flex', alignItems: 'center',
                        justifyContent: 'center', padding: '20px'
                    }}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={hideModal}
                            style={{
                                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                                background: 'rgba(0, 5, 15, 0.85)',
                                backdropFilter: 'blur(12px)'
                            }}
                        />
                        <ModalContent config={modalConfig} onConfirm={handleConfirm} onCancel={hideModal} />
                    </div>
                )}
            </AnimatePresence>
        </ModalContext.Provider>
    );
};

const ModalContent = ({ config, onConfirm, onCancel }) => {
    const [value, setValue] = React.useState(config.defaultValue || '');
    const inputRef = React.useRef(null);

    React.useEffect(() => {
        if (config.type === 'prompt' && inputRef.current) {
            inputRef.current.focus();
        }
    }, [config.type]);

    const handleConfirm = () => {
        if (config.type === 'prompt') onConfirm(value);
        else onConfirm();
    };

    const icons = {
        alert: <AlertCircle size={32} />,
        confirm: <HelpCircle size={32} />,
        prompt: <Edit3 size={32} />,
        danger: <AlertTriangle size={32} />
    };

    const iconType = config.danger ? 'danger' : (config.type || 'confirm');

    return (
        <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            className="glass-panel"
            style={{
                width: '100%',
                maxWidth: '480px',
                padding: '40px',
                position: 'relative',
                border: `1px solid ${config.danger ? 'rgba(255, 75, 75, 0.3)' : 'rgba(0, 255, 255, 0.2)'}`,
                boxShadow: `0 25px 60px rgba(0,0,0,0.6), 0 0 40px ${config.danger ? 'rgba(255, 0, 0, 0.1)' : 'rgba(0, 255, 255, 0.05)'}`,
                background: 'rgba(255, 255, 255, 0.02)'
            }}
        >
            <button
                onClick={onCancel}
                style={{
                    position: 'absolute', top: '24px', right: '24px',
                    background: 'none', border: 'none', color: 'var(--text-dim)',
                    cursor: 'pointer', opacity: 0.5
                }}
            >
                <X size={20} />
            </button>

            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
                <div style={{
                    width: '72px', height: '72px', borderRadius: '22px',
                    background: config.danger ? 'rgba(255, 75, 75, 0.1)' : 'rgba(0, 255, 255, 0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: config.danger ? '#ff4b4b' : 'var(--accent-cyan)',
                    border: `1px solid ${config.danger ? 'rgba(255, 75, 75, 0.1)' : 'rgba(0, 255, 255, 0.1)'}`
                }}>
                    {icons[iconType]}
                </div>

                <div>
                    <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '12px', color: 'white' }}>{config.title || 'Notification'}</h3>
                    <p style={{ color: 'var(--text-dim)', lineHeight: 1.6, fontSize: '1.05rem', margin: 0 }}>{config.message}</p>
                </div>

                {config.type === 'prompt' && (
                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleConfirm();
                            if (e.key === 'Escape') onCancel();
                        }}
                        className="glass-input"
                        style={{
                            width: '100%', padding: '15px', borderRadius: '12px',
                            background: 'rgba(0, 0, 0, 0.2)', border: '1px solid rgba(255, 255, 255, 0.1)',
                            color: 'white', fontSize: '1rem', marginTop: '10px'
                        }}
                    />
                )}

                <div style={{ display: 'flex', gap: '15px', width: '100%', marginTop: '20px' }}>
                    {(config.type === 'confirm' || config.type === 'prompt' || config.danger) && (
                        <button
                            className="btn-secondary"
                            style={{ flex: 1, padding: '14px', fontWeight: 600 }}
                            onClick={onCancel}
                        >
                            {config.cancelText || 'Cancel'}
                        </button>
                    )}
                    <button
                        className="btn-glow"
                        style={{
                            flex: 1, padding: '14px', fontWeight: 800,
                            background: config.danger ? 'linear-gradient(45deg, #ff4b4b, #cc0000)' : undefined,
                            boxShadow: config.danger ? '0 0 25px rgba(255, 75, 75, 0.4)' : undefined
                        }}
                        onClick={handleConfirm}
                    >
                        {config.confirmText || (config.type === 'alert' ? 'Understood' : 'Proceed')}
                    </button>
                </div>
            </div>
        </motion.div>
    );
};
