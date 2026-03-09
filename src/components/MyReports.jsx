import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    FileText,
    Search,
    ChevronRight,
    Trash2,
    Clock,
    AlertCircle,
    ArrowLeft,
    CheckCircle,
    FileEdit
} from 'lucide-react';
import { getReports, deleteReport } from '../utils/storage';
import { useModal } from './Modal';
import { useAuth } from '../context/AuthContext';

const MyReports = () => {
    const { showModal } = useModal();
    const { user } = useAuth();
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        const data = await getReports();
        // Filter for user's own reports
        const ownReports = data.filter(r => r.author === user?.username);
        setReports(ownReports.sort((a, b) => new Date(b.updatedAt || b.timestamp) - new Date(a.updatedAt || a.timestamp)));
        setIsLoading(false);
    };

    const handleDelete = (e, id) => {
        e.preventDefault();
        e.stopPropagation();

        showModal({
            title: 'Purge Personal Record?',
            message: 'Are you sure you want to permanently delete this report? This action cannot be reversed within the Nexus network.',
            confirmText: 'Purge',
            danger: true,
            onConfirm: async () => {
                const success = await deleteReport(id);
                if (success) fetchData();
            }
        });
    };

    const filteredReports = reports.filter(r =>
        r.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.incidentType?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatTime = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return d.toLocaleDateString();
    };

    return (
        <div className="fade-in" style={{ padding: '0 40px 40px 0' }}>
            <div style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                <Link to="/" className="btn-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <ArrowLeft size={20} />
                </Link>
                <div>
                    <h1 className="gradient-text" style={{ fontSize: '2.5rem', marginBottom: '5px', backgroundImage: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)' }}>Personal Gallery</h1>
                    <p style={{ color: 'var(--text-dim)' }}>Secure management of your own medical encounter data</p>
                </div>
            </div>

            <div className="glass-card" style={{ padding: '12px 25px', marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                <Search size={20} style={{ color: 'var(--accent-cyan)' }} />
                <input
                    type="text"
                    placeholder="Search your records..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'white',
                        width: '100%',
                        fontSize: '1rem',
                        outline: 'none'
                    }}
                />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '25px' }}>
                {isLoading ? (
                    <div style={{ gridColumn: '1 / -1', padding: '100px', textAlign: 'center' }}>
                        <div className="loading-spinner"></div>
                        <p style={{ color: 'var(--text-dim)', marginTop: '20px' }}>Syncing personal database...</p>
                    </div>
                ) : filteredReports.length === 0 ? (
                    <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '100px', textAlign: 'center', borderStyle: 'dashed' }}>
                        <AlertCircle size={48} style={{ color: 'var(--text-dim)', marginBottom: '20px', margin: '0 auto' }} />
                        <h3 style={{ marginBottom: '10px' }}>No records located</h3>
                        <p style={{ color: 'var(--text-dim)' }}>
                            {searchQuery ? `No reports match your current filter query.` : "You have not initialized any reports yet."}
                        </p>
                        {!searchQuery && (
                            <Link to="/create" className="btn-primary" style={{ marginTop: '25px', textDecoration: 'none', display: 'inline-block' }}>
                                Initiate Encounter
                            </Link>
                        )}
                    </div>
                ) : (
                    filteredReports.map((report, i) => (
                        <motion.div
                            key={report.id}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.03 }}
                        >
                            <Link to={`/report/${report.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <div className="glass-card item-card" style={{
                                    padding: '24px',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: '20px',
                                    position: 'relative',
                                    overflow: 'hidden',
                                    borderTop: `4px solid ${report.status === 'FINAL' ? 'var(--success)' : 'var(--warning)'}`
                                }}>
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                            <div>
                                                <div style={{ fontWeight: 800, fontSize: '1.25rem', color: '#fff' }}>{report.patientName || 'Unnamed Unit'}</div>
                                                <div style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', marginTop: '4px', fontWeight: 600 }}>
                                                    {report.incidentType || 'Encounter'}
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => handleDelete(e, report.id)}
                                                className="btn-icon"
                                                style={{
                                                    padding: '8px',
                                                    background: 'rgba(255, 75, 75, 0.05)',
                                                    color: 'var(--accent-red)',
                                                    borderRadius: '10px'
                                                }}
                                                title="Purge Record"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                            <span style={{
                                                fontSize: '0.65rem',
                                                padding: '4px 10px',
                                                borderRadius: '8px',
                                                background: report.status === 'FINAL' ? 'rgba(0, 255, 100, 0.1)' : 'rgba(255, 200, 0, 0.1)',
                                                color: report.status === 'FINAL' ? 'var(--success)' : 'var(--warning)',
                                                fontWeight: 700,
                                                letterSpacing: '0.05em'
                                            }}>{report.status}</span>
                                            {report.id.includes('v') && (
                                                <span style={{
                                                    fontSize: '0.65rem',
                                                    padding: '4px 10px',
                                                    borderRadius: '8px',
                                                    background: 'rgba(0, 100, 255, 0.1)',
                                                    color: 'var(--accent-blue)',
                                                    fontWeight: 700
                                                }}>REVISION</span>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        paddingTop: '18px',
                                        borderTop: '1px solid rgba(255,255,255,0.05)'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '10px',
                                                background: 'var(--accent-cyan)15',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'var(--accent-cyan)',
                                                overflow: 'hidden'
                                            }}>
                                                {user.profilePic ? (
                                                    <img src={user.profilePic} alt="Me" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <FileEdit size={18} />
                                                )}
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Last Access</div>
                                                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{formatTime(report.updatedAt || report.createdAt)}</div>
                                            </div>
                                        </div>
                                        <div style={{
                                            padding: '8px',
                                            background: 'rgba(255,255,255,0.03)',
                                            borderRadius: '8px',
                                            color: 'var(--text-dim)'
                                        }}>
                                            <ChevronRight size={18} />
                                        </div>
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

export default MyReports;
