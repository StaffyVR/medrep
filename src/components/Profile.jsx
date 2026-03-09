import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Key, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_URLS } from '../config';

const Profile = () => {
    const { user } = useAuth();
    const [passwords, setPasswords] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });

    const handleChange = (e) => {
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ type: '', message: '' });

        if (passwords.newPassword !== passwords.confirmPassword) {
            setStatus({ type: 'error', message: 'New passwords do not match' });
            return;
        }

        if (passwords.newPassword.length < 4) {
            setStatus({ type: 'error', message: 'Password must be at least 4 characters' });
            return;
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.auth}/profile`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword: passwords.currentPassword,
                    newPassword: passwords.newPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                setStatus({ type: 'success', message: 'Password updated successfully' });
                setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
            } else {
                setStatus({ type: 'error', message: data.message || 'Update failed' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: 'Connection error' });
        } finally {
            setLoading(false);
        }
    };

    const [avatarUrl, setAvatarUrl] = useState(user?.profilePic || '');

    const handleAvatarSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.auth}/profile-avatar`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ profilePic: avatarUrl })
            });

            if (response.ok) {
                setStatus({ type: 'success', message: 'Profile picture updated successfully (Reload to see changes)' });
            } else {
                setStatus({ type: 'error', message: 'Failed to update avatar' });
            }
        } catch (err) {
            setStatus({ type: 'error', message: 'Connection error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ maxWidth: '600px', margin: '40px auto' }}
        >
            <div className="glass-panel" style={{ padding: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '40px' }}>
                    <div className="glass-card" style={{ width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--accent-cyan)' }}>
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            <User size={32} color="var(--accent-cyan)" />
                        )}
                    </div>
                    <div>
                        <h1 className="gradient-text" style={{ fontSize: '2rem', margin: 0 }}>MedRep Profile</h1>
                        <p style={{ color: 'var(--text-dim)', margin: '5px 0 0 0' }}>Trifinity EMS Personnel ID: {user?.id?.toUpperCase()}</p>
                    </div>
                </div>

                <div className="glass-card" style={{ padding: '25px', marginBottom: '30px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                            <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginBottom: '5px' }}>Identity Verification</p>
                            <p style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>{user?.username || 'Staff Member'}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <p style={{ color: 'var(--text-dim)', fontSize: '0.8rem', marginBottom: '5px' }}>Authorization Level</p>
                            <span style={{
                                padding: '4px 12px',
                                borderRadius: '20px',
                                background: 'rgba(0,200,255,0.1)',
                                color: 'var(--accent-cyan)',
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                border: '1px solid rgba(0,200,255,0.2)'
                            }}>
                                {user?.role || 'VIEWER'}
                            </span>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleAvatarSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '40px', paddingBottom: '30px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <label style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Profile Picture URL</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <input
                            type="text"
                            value={avatarUrl}
                            onChange={(e) => setAvatarUrl(e.target.value)}
                            className="form-input"
                            placeholder="Enter image URL..."
                            style={{ flex: 1 }}
                        />
                        <button type="submit" className="btn-glow" style={{ padding: '0 20px' }}>Update Image</button>
                    </div>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Provide a secure URL for your personnel avatar.</p>
                </form>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                    <h3 style={{ fontSize: '1rem', color: 'var(--text-dim)', marginBottom: '-10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Key size={16} /> Update Access Password
                    </h3>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Current Password</label>
                        <input
                            type="password"
                            name="currentPassword"
                            value={passwords.currentPassword}
                            onChange={handleChange}
                            required
                            className="form-input"
                            placeholder="••••••••"
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>New Password</label>
                            <input
                                type="password"
                                name="newPassword"
                                value={passwords.newPassword}
                                onChange={handleChange}
                                required
                                className="form-input"
                                placeholder="••••••••"
                            />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Confirm Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={passwords.confirmPassword}
                                onChange={handleChange}
                                required
                                className="form-input"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    {status.message && (
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="glass-card"
                            style={{
                                padding: '15px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                background: status.type === 'success' ? 'rgba(0,255,100,0.05)' : 'rgba(255,75,75,0.05)',
                                color: status.type === 'success' ? '#00ff64' : '#ff4b4b',
                                border: `1px solid ${status.type === 'success' ? 'rgba(0,255,100,0.2)' : 'rgba(255,75,75,0.2)'}`
                            }}
                        >
                            {status.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                            <span style={{ fontSize: '0.9rem' }}>{status.message}</span>
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-glow"
                        style={{ padding: '15px', marginTop: '10px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
                    >
                        {loading ? 'Nexus Updating...' : (
                            <><Save size={18} /> Seal New Credentials</>
                        )}
                    </button>
                </form>
            </div>
        </motion.div>
    );
};

export default Profile;
