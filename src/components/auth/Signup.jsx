import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { UserPlus, Lock, Activity, User } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const Signup = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        const result = await register(username, password);
        if (result.success) {
            setMessage(result.message);
            setUsername('');
            setPassword('');
            setConfirmPassword('');
        } else {
            setError(result.message);
        }
    };

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '80vh',
            padding: '20px'
        }}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel"
                style={{
                    width: '100%',
                    maxWidth: '400px',
                    padding: '40px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '25px',
                    textAlign: 'center'
                }}
            >
                <div style={{ color: 'var(--accent-cyan)', display: 'flex', justifyContent: 'center' }}>
                    <Activity size={48} />
                </div>
                <div>
                    <h2 className="gradient-text" style={{ fontSize: '2rem', marginBottom: '10px' }}>MedRep Registration</h2>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>Initialize your Trifinity EMS personnel profile</p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ position: 'relative' }}>
                        <User size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)' }} />
                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="glass-card"
                            style={{
                                width: '100%',
                                padding: '15px 15px 15px 45px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: 'white',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <Lock size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)' }} />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="glass-card"
                            style={{
                                width: '100%',
                                padding: '15px 15px 15px 45px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: 'white',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <Lock size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)' }} />
                        <input
                            type="password"
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="glass-card"
                            style={{
                                width: '100%',
                                padding: '15px 15px 15px 45px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: 'white',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>

                    {error && (
                        <div style={{ color: '#ff4b4b', fontSize: '0.85rem', backgroundColor: 'rgba(255, 75, 75, 0.1)', padding: '10px', borderRadius: '8px' }}>
                            {error}
                        </div>
                    )}

                    {message && (
                        <div style={{ color: 'var(--accent-cyan)', fontSize: '0.85rem', backgroundColor: 'rgba(0, 242, 255, 0.1)', padding: '10px', borderRadius: '8px' }}>
                            {message}
                        </div>
                    )}

                    <motion.button
                        whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(0,242,255,0.2)' }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        className="glass-card"
                        style={{
                            padding: '15px',
                            background: 'linear-gradient(135deg, rgba(0,242,255,0.2), rgba(0,102,255,0.2))',
                            border: '1px solid var(--accent-cyan)',
                            color: 'var(--accent-cyan)',
                            fontWeight: 600,
                            cursor: 'pointer',
                            marginTop: '10px'
                        }}
                    >
                        Register
                    </motion.button>
                </form>

                <div style={{ fontSize: '0.9rem', color: 'var(--text-dim)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--accent-cyan)', textDecoration: 'none', fontWeight: 600 }}>Sign In</Link>
                </div>
            </motion.div>
        </div>
    );
};

export default Signup;
