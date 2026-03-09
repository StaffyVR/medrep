import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    Plus,
    FileText,
    Clock,
    ChevronRight,
    AlertCircle,
    Search,
    Trash2,
    Activity,
    User,
    CheckCircle,
    Users
} from 'lucide-react';
import { getReports, deleteReport } from '../utils/storage';
import { useModal } from './Modal';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const { showModal } = useModal();
    const { user, hasPermission } = useAuth();
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        const data = await getReports();
        setReports(data.sort((a, b) => new Date(b.updatedAt || b.timestamp) - new Date(a.updatedAt || a.timestamp)));
        setIsLoading(false);
    };

    const handleDelete = (e, id) => {
        e.preventDefault();
        e.stopPropagation();

        showModal({
            title: 'Delete Report?',
            message: 'Are you sure you want to permanently delete this report?',
            confirmText: 'Delete',
            danger: true,
            onConfirm: async () => {
                const success = await deleteReport(id);
                if (success) fetchData();
            }
        });
    };

    const myReports = reports.filter(r => r.author === user?.username);
    const tempReports = reports.filter(r => r.status === 'TEMP');

    // Last 24 hours of activity
    const last24h = reports.filter(r => {
        const t = new Date(r.updatedAt || r.createdAt);
        return (Date.now() - t.getTime()) < 86400000;
    }).length;

    const stats = [
        { label: 'Visible Reports', value: reports.length, icon: <FileText size={20} />, color: 'var(--accent-cyan)' },
        { label: 'My Reports', value: myReports.length, icon: <User size={20} />, color: 'var(--accent-blue)' },
        { label: 'Unsaved Drafts', value: tempReports.length, icon: <Clock size={20} />, color: 'var(--warning)' },
        { label: 'Updated (24h)', value: last24h, icon: <Activity size={20} />, color: 'var(--success)' },
    ];

    const formatTime = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        const diff = Math.floor((Date.now() - d) / 60000);
        if (diff < 1) return 'just now';
        if (diff < 60) return `${diff}m ago`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
        return d.toLocaleDateString();
    };

    return (
        <div className="fade-in" style={{ padding: '0 40px 40px 0' }}>
            <div style={{ marginBottom: '40px' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>
                        Med<span className="gradient-text">Rep</span>
                    </h1>
                    <p style={{ color: 'var(--text-dim)' }}>Authorized Personnel Command Center | Trifinity EMS</p>
                </div>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '20px',
                marginBottom: '40px'
            }}>
                {stats.map((stat, i) => (
                    <motion.div
                        key={stat.label}
                        className="glass-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        style={{ padding: '24px' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                            <div style={{ color: stat.color, padding: '10px', background: `${stat.color}18`, borderRadius: '12px' }}>
                                {stat.icon}
                            </div>
                        </div>
                        <div style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '5px' }}>{stat.value}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            {stat.label}
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px' }}>
                <section>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '1.2rem' }}>Recent Active Records</h3>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <Link to="/my-reports" className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.8rem', textDecoration: 'none' }}>
                                My Gallery
                            </Link>
                            {hasPermission('reports:view_others') && (
                                <Link to="/other-reports" className="btn-secondary" style={{ padding: '8px 16px', fontSize: '0.8rem', textDecoration: 'none' }}>
                                    Staff Archives
                                </Link>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {isLoading ? (
                            <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
                                <p style={{ color: 'var(--text-dim)' }}>Syncing Nexus data...</p>
                            </div>
                        ) : reports.length === 0 ? (
                            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', borderStyle: 'dashed' }}>
                                <AlertCircle size={40} style={{ color: 'var(--text-dim)', marginBottom: '15px' }} />
                                <p style={{ color: 'var(--text-dim)' }}>No active records found.</p>
                            </div>
                        ) : (
                            reports.slice(0, 5).map((report, i) => (
                                <motion.div
                                    key={report.id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <Link to={`/report/${report.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                        <div className="glass-card" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                <div style={{
                                                    width: '6px', height: '6px', borderRadius: '50%',
                                                    background: report.status === 'FINAL' ? 'var(--success)' : 'var(--warning)',
                                                    flexShrink: 0
                                                }} />
                                                <div>
                                                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{report.patientName || 'Unnamed'}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                                                        {report.author === user?.username ? 'Your Report' : `By ${report.author}`} · {report.incidentType || 'Encounter'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                                                    {formatTime(report.updatedAt || report.createdAt)}
                                                </span>
                                                <ChevronRight size={14} style={{ color: 'var(--text-dim)', opacity: 0.5 }} />
                                            </div>
                                        </div>
                                    </Link>
                                </motion.div>
                            ))
                        )}
                        {reports.length > 5 && (
                            <div style={{ textAlign: 'center', marginTop: '10px' }}>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                                    Viewing 5 of {reports.length} total reports.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                <section>
                    <div style={{ marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Protocol Actions</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {hasPermission('reports:create') && (
                            <Link to="/create" className="action-card">
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <div className="action-card-icon"><Plus size={22} /></div>
                                    <div className="action-card-text">
                                        <div className="action-card-title" style={{ fontSize: '1rem' }}>Initiate Report</div>
                                        <div className="action-card-desc">Start new patient encounter</div>
                                    </div>
                                </div>
                                <ChevronRight size={18} style={{ opacity: 0.3 }} />
                            </Link>
                        )}

                        <Link to="/my-reports" className="action-card">
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div className="action-card-icon" style={{ color: 'var(--accent-blue)', background: 'rgba(0, 100, 255, 0.1)' }}>
                                    <FileText size={22} />
                                </div>
                                <div className="action-card-text">
                                    <div className="action-card-title" style={{ fontSize: '1rem' }}>Personal Gallery</div>
                                    <div className="action-card-desc">View and manage your {myReports.length} records</div>
                                </div>
                            </div>
                            <ChevronRight size={18} style={{ opacity: 0.3 }} />
                        </Link>

                        {hasPermission('reports:view_others') && (
                            <Link to="/other-reports" className="action-card">
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <div className="action-card-icon" style={{ color: 'var(--accent-purple)', background: 'rgba(189, 0, 255, 0.1)' }}>
                                        <Users size={22} />
                                    </div>
                                    <div className="action-card-text">
                                        <div className="action-card-title" style={{ fontSize: '1rem' }}>Nexus Archives</div>
                                        <div className="action-card-desc">Browse reports from other staff</div>
                                    </div>
                                </div>
                                <ChevronRight size={18} style={{ opacity: 0.3 }} />
                            </Link>
                        )}

                        <Link to="/profile" className="action-card">
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div className="action-card-icon" style={{ color: 'var(--accent-cyan)', background: 'rgba(0, 255, 255, 0.1)' }}>
                                    <User size={22} />
                                </div>
                                <div className="action-card-text">
                                    <div className="action-card-title" style={{ fontSize: '1rem' }}>My Credentials</div>
                                    <div className="action-card-desc">Manage your security profile</div>
                                </div>
                            </div>
                            <ChevronRight size={18} style={{ opacity: 0.3 }} />
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Dashboard;

