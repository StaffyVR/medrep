import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, User, ChevronRight } from 'lucide-react';
import { useAuth, RANKS } from '../hooks/useAuth';

const Login = () => {
    const { login } = useAuth();
    const [username, setUsername] = useState('');
    const [rank, setRank] = useState(RANKS.EMS);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (username.trim()) {
            login(username, rank);
        }
    };

    return (
        <div className="login-container" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            padding: '20px'
        }}>
            <motion.div
                className="glass-panel"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                style={{
                    width: '100%',
                    maxWight: '400px',
                    padding: '40px',
                    textAlign: 'center'
                }}
            >
                <div style={{ marginBottom: '30px' }}>
                    <motion.div
                        initial={{ rotate: -10 }}
                        animate={{ rotate: 0 }}
                        style={{
                            width: '80px',
                            height: '80px',
                            background: 'rgba(0, 243, 255, 0.1)',
                            borderRadius: '20px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '20px',
                            border: '1px solid rgba(0, 243, 255, 0.3)'
                        }}
                    >
                        <Shield size={40} color="#00f3ff" />
                    </motion.div>
                    <h1 className="gradient-text">TRIFINITY EMS</h1>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginTop: '10px' }}>
                        Medical Reporting System
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ textAlign: 'left' }}>
                        <label className="form-label">Username</label>
                        <div style={{ position: 'relative' }}>
                            <User size={18} style={{ position: 'absolute', left: '14px', top: '12px', color: 'var(--text-dim)' }} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Enter your name"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                style={{ paddingLeft: '45px' }}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ textAlign: 'left' }}>
                        <label className="form-label">Duty Rank</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div
                                className={`glass-card ${rank === RANKS.EMS ? 'active-rank' : ''}`}
                                onClick={() => setRank(RANKS.EMS)}
                                style={{
                                    padding: '12px',
                                    cursor: 'pointer',
                                    textAlign: 'center',
                                    background: rank === RANKS.EMS ? 'rgba(0, 243, 255, 0.1)' : 'rgba(255,255,255,0.03)',
                                    borderColor: rank === RANKS.EMS ? '#00f3ff' : 'rgba(255,255,255,0.05)'
                                }}
                            >
                                EMS
                            </div>
                            <div
                                className={`glass-card ${rank === RANKS.COMMAND ? 'active-rank' : ''}`}
                                onClick={() => setRank(RANKS.COMMAND)}
                                style={{
                                    padding: '12px',
                                    cursor: 'pointer',
                                    textAlign: 'center',
                                    background: rank === RANKS.COMMAND ? 'rgba(189, 0, 255, 0.1)' : 'rgba(255,255,255,0.03)',
                                    borderColor: rank === RANKS.COMMAND ? '#bd00ff' : 'rgba(255,255,255,0.05)'
                                }}
                            >
                                Command
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '20px' }}>
                        Login <ChevronRight size={18} />
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

export default Login;
