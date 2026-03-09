import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Users,
    Search,
    ChevronRight,
    Shield,
    AlertCircle,
    ArrowLeft,
    Filter
} from 'lucide-react';
import { getReports } from '../utils/storage';
import { useAuth } from '../context/AuthContext';

const OtherReports = () => {
    const { user, hasPermission } = useAuth();
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [authorFilter, setAuthorFilter] = useState('all');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        const data = await getReports();
        // Filter for reports NOT authored by the current user
        const otherReports = data.filter(r => r.author !== user?.username);
        setReports(otherReports.sort((a, b) => new Date(b.updatedAt || b.timestamp) - new Date(a.updatedAt || a.timestamp)));
        setIsLoading(false);
    };

    const authors = ['all', ...new Set(reports.map(r => r.author).filter(Boolean))];

    const filteredReports = reports.filter(r => {
        const matchesSearch =
            r.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.incidentType?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.author?.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesAuthor = authorFilter === 'all' || r.author === authorFilter;

        return matchesSearch && matchesAuthor;
    });

    const formatTime = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return d.toLocaleDateString();
    };

    if (!hasPermission('reports:view_others') && user?.username !== 'admin') {
        return (
            <div style={{ padding: '60px', textAlign: 'center' }}>
                <Shield size={48} style={{ color: 'var(--accent-red)', marginBottom: '20px' }} />
                <h2>Access Restrained</h2>
                <p style={{ color: 'var(--text-dim)', maxWidth: '400px', margin: '15px auto' }}>
                    You do not have the required clearance level to view reports authored by other personnel.
                </p>
                <Link to="/" className="btn-secondary" style={{ marginTop: '20px', display: 'inline-block' }}>Return to Dashboard</Link>
            </div>
        );
    }

    return (
        <div className="fade-in" style={{ padding: '0 40px 40px 0' }}>
            <div style={{ marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '24px' }}>
                <motion.button
                    whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => window.history.back()}
                    style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        width: '48px',
                        height: '48px',
                        borderRadius: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        cursor: 'pointer',
                        backdropFilter: 'blur(10px)'
                    }}
                >
                    <ArrowLeft size={22} />
                </motion.button>
                <div>
                    <h1 className="gradient-text" style={{ fontSize: '2.8rem', marginBottom: '4px', backgroundImage: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)', fontWeight: 800 }}>Staff Archives</h1>
                    <p style={{ color: 'var(--text-dim)', fontSize: '1.1rem' }}>MedRep collective intelligence protocols active.</p>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '15px', marginBottom: '30px' }}>
                <div className="glass-card" style={{ flex: 1, padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <Search size={20} style={{ color: 'var(--text-dim)' }} />
                    <input
                        type="text"
                        placeholder="Search collective records..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', outline: 'none' }}
                    />
                </div>
                <div className="glass-card" style={{ padding: '0 15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Filter size={18} style={{ color: '#a855f7' }} />
                    <select
                        value={authorFilter}
                        onChange={(e) => setAuthorFilter(e.target.value)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'white',
                            padding: '12px 0',
                            outline: 'none',
                            cursor: 'pointer'
                        }}
                    >
                        {authors.map(a => (
                            <option key={a} value={a} style={{ background: '#1a1c1e' }}>
                                {a === 'all' ? 'All Personnel' : a}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
                {isLoading ? (
                    <div style={{ gridColumn: '1 / -1', padding: '60px', textAlign: 'center' }}>
                        <div className="loading-spinner"></div>
                        <p style={{ color: 'var(--text-dim)', marginTop: '15px' }}>Accessing secure archives...</p>
                    </div>
                ) : filteredReports.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '60px', textAlign: 'center' }}>
                        <AlertCircle size={48} style={{ color: 'var(--text-dim)', marginBottom: '20px', margin: '0 auto' }} />
                        <h3 style={{ marginTop: '15px' }}>Archive Empty</h3>
                        <p style={{ color: 'var(--text-dim)' }}>No external reports found matching your current filters.</p>
                    </div>
                ) : (
                    filteredReports.map((report, i) => (
                        <motion.div
                            key={report.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.02 }}
                        >
                            <Link to={`/report/${report.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <div className="glass-card" style={{
                                    padding: '20px',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: '15px',
                                    position: 'relative',
                                    overflow: 'hidden'
                                }}>
                                    <div style={{
                                        position: 'absolute',
                                        top: 0,
                                        right: 0,
                                        width: '4px',
                                        height: '100%',
                                        background: report.status === 'FINAL' ? 'var(--success)' : 'var(--warning)',
                                        opacity: 0.6
                                    }} />

                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{report.patientName || 'Unnamed'}</div>
                                            <span style={{
                                                fontSize: '0.7rem',
                                                padding: '3px 8px',
                                                borderRadius: '10px',
                                                background: 'rgba(255,255,255,0.05)',
                                                color: 'var(--text-dim)'
                                            }}>{report.status}</span>
                                        </div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--accent-blue)', marginBottom: '10px' }}>
                                            {report.incidentType || 'Encounter'}
                                        </div>
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        paddingTop: '15px',
                                        borderTop: '1px solid rgba(255,255,255,0.05)'
                                    }}>
                                        <div style={{
                                            width: '32px',
                                            height: '32px',
                                            borderRadius: '50%',
                                            background: 'rgba(255,255,255,0.1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.8rem',
                                            fontWeight: 700,
                                            color: '#a855f7',
                                            overflow: 'hidden'
                                        }}>
                                            {report.authorProfilePic ? (
                                                <img src={report.authorProfilePic} alt={report.author} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                report.author?.slice(0, 1).toUpperCase()
                                            )}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{report.author}</div>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{formatTime(report.updatedAt || report.createdAt)}</div>
                                        </div>
                                        <ChevronRight size={16} style={{ color: 'var(--text-dim)' }} />
                                    </div>
                                </div>
                            </Link>
                        </motion.div>
                    ))
                )}
            </div>
        </div>
    );
};

export default OtherReports;
