import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    ChevronLeft,
    Activity,
    Clock,
    Lock,
    Unlock,
    Edit3,
    FileText,
    DollarSign,
    MapPin,
    Calendar,
    AlertTriangle,
    BadgeCheck,
    User,
    FileCheck,
    Trash2,
    Image as ImageIcon,
    Share2
} from 'lucide-react';
import { getReport, getSharedReport, saveReport, deleteReport } from '../utils/storage';
import { useNotification } from './Notification';
import { useModal } from './Modal';
import { useAuth } from '../context/AuthContext';

const ReportDetail = ({ adminMode }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { showNotification } = useNotification();
    const { showModal } = useModal();
    const { user } = useAuth();
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const data = adminMode ? await getReport(id) : await getSharedReport(id);
            if (data) {
                setReport(data);
            } else {
                navigate('/search');
            }
            setIsLoading(false);
        };
        fetchData();
    }, [id, navigate]);

    const handleUnlock = async () => {
        const updated = { ...report, status: 'TEMP' };
        const result = await saveReport(updated);
        if (result) {
            setReport(result);
            showNotification('Report unlocked successfully.', 'success');
        } else {
            showNotification('Failed to unlock record on host server.', 'error');
        }
    };

    const handleLock = async () => {
        const updated = { ...report, status: 'FINAL' };
        const result = await saveReport(updated);
        if (result) {
            setReport(result);
            showNotification('Report locked and finalized.', 'success');
        } else {
            showNotification('Failed to lock record.', 'error');
        }
    };

    const handleShare = () => {
        // If in admin mode, generate a patient-safe /view/ URL
        let url = window.location.href;
        if (adminMode) {
            url = url.replace('/report/', '/view/');
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(() => {
                showNotification('Link copied to clipboard! Ready to share with patient.', 'success');
            }).catch(() => {
                showNotification('Failed to copy link.', 'error');
            });
        } else {
            // Fallback for older browsers or non-secure contexts
            const textArea = document.createElement("textarea");
            textArea.value = url;
            // Avoid scrolling to bottom
            textArea.style.top = "0";
            textArea.style.left = "0";
            textArea.style.position = "fixed";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();

            try {
                const successful = document.execCommand('copy');
                if (successful) {
                    showNotification('Link copied to clipboard! Ready to share with patient.', 'success');
                } else {
                    showNotification('Failed to copy link.', 'error');
                }
            } catch (err) {
                showNotification('Failed to copy link.', 'error');
            }

            document.body.removeChild(textArea);
        }
    };

    const handleDelete = () => {
        showModal({
            title: 'Purge Medical Record?',
            message: 'This will permanently remove the incident data from the host database. This action is IRREVERSIBLE.',
            confirmText: 'Purge Record',
            danger: true,
            onConfirm: async () => {
                const success = await deleteReport(id);
                if (success) {
                    showNotification('Record purged from host database.', 'success');
                    navigate('/search');
                } else {
                    showNotification('Failed to delete record.', 'error');
                }
            }
        });
    };

    if (isLoading) return (
        <div style={{ padding: '100px', textAlign: 'center' }}>
            <Activity size={40} className="floating" style={{ color: 'var(--accent-cyan)', marginBottom: '20px' }} />
            <p style={{ color: 'var(--text-dim)', letterSpacing: '0.1em' }}>RETRIVING ENCRYPTED DATA...</p>
        </div>
    );

    if (!report) return null;

    const isLocked = report.status === 'FINAL';

    return (
        <div className="fade-in report-container" style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '100px' }}>
            <div className="no-print" style={{ marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {(adminMode || user) && (
                        <button className="btn-secondary" onClick={() => navigate('/')} style={{ padding: '10px 20px' }}>
                            <ChevronLeft size={18} /> Back to Dashboard
                        </button>
                    )}
                    {adminMode ? (
                        <>
                            {!isLocked && (
                                <button className="btn-glow" onClick={() => navigate(`/edit/${id}`)} style={{ padding: '10px 20px', background: 'rgba(0, 243, 255, 0.1)', borderColor: 'var(--accent-cyan)' }}>
                                    <Edit3 size={18} /> Edit Draft
                                </button>
                            )}
                        </>
                    ) : (
                        <div style={{ padding: '10px 20px', color: 'var(--accent-cyan)', fontWeight: 700, letterSpacing: '0.1em' }}>
                            OFFICIAL MEDICAL RECORD
                        </div>
                    )}
                </div>
                <div style={{ display: 'flex', gap: '15px' }}>
                    <button
                        className="btn-glow"
                        onClick={handleShare}
                        style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Share2 size={18} /> Share Medical Report
                    </button>
                    {adminMode && (
                        <>
                            {isLocked ? (
                                <button
                                    className="btn-glow"
                                    onClick={handleUnlock}
                                    style={{ padding: '10px 20px', color: 'var(--warning)' }}
                                >
                                    <Unlock size={18} /> Unlock Data
                                </button>
                            ) : (
                                <button
                                    className="btn-glow"
                                    onClick={handleLock}
                                    style={{ padding: '10px 20px', color: 'var(--success)' }}
                                >
                                    <Lock size={18} /> Lock & Finalize
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            <div className="glass-panel" style={{ padding: '60px' }}>
                {/* SOP THEMED PRINT TEMPLATE */}
                <div className="print-only report-print-container">
                    <div className="print-content">
                        <div className="print-header">
                            <h1 className="print-title">TRIFINITY EMS</h1>
                            <div className="print-subtitle">OPERATIONAL MANUAL</div>
                        </div>

                        <div className="print-section-header">
                            <div className="print-section-title">SECTION 6: PERSONAL FILES & REPORTING</div>
                        </div>

                        <div style={{ padding: '0 20px', color: 'white', marginBottom: '20px', fontSize: '11pt' }}>
                            Every personnel member must maintain a Personal File for Duty Logs and Medical Reports.
                        </div>

                        <div className="cyan-text" style={{ padding: '0 20px', marginBottom: '10px', fontSize: '12pt' }}>
                            6.2 MEDICAL REPORT FORMAT (POST TO PERSONAL FILE)
                        </div>

                        <div className="sop-data-box">
                            <div>Patients name: [{report.patientName}] | Type of incident: [{report.incidentType}]</div>
                            <div>Cause of injuries: [{report.causeOfInjuries || 'N/A'}] | Injuries: [{report.injuriesSustained || 'N/A'}]</div>
                            <div>Witnesses: [{report.witnesses || 'None'}] | EMS staff: [{report.emsStaff}] | PD staff: [{report.pdStaff || 'None'}]</div>
                            <div>Time and Date of Scene: [{new Date(report.sceneTime).toLocaleString()}] | Amount Due: [$ {report.amountDue || '0'}]</div>
                            <div style={{ marginTop: '10px', color: '#bd00ff', fontSize: '10pt', fontWeight: 800 }}>*X-Ray and Injury imagery MUST be attached.</div>
                        </div>

                        <div className="print-section-header">
                            <div className="print-section-title">SECTION 2: TREATMENT LOG & INTERVENSIONS</div>
                        </div>

                        <div style={{ padding: '25px', color: 'white', border: '1px solid rgba(0, 174, 239, 0.4)', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                            <div className="cyan-text" style={{ fontSize: '11pt', marginBottom: '12px', letterSpacing: '0.1em' }}>PRIMARY TREATMENT PROTOCOLS</div>
                            <div style={{ lineHeight: '1.8', fontSize: '11pt' }}>{report.treatmentProvided || 'No interventions recorded.'}</div>
                        </div>

                        <div className="print-section-header">
                            <div className="print-section-title">OPERATIONAL TIMELINE</div>
                        </div>
                        <div style={{ padding: '0 20px' }}>
                            {report.timeline?.length > 0 ? report.timeline.map((event, i) => (
                                <div key={i} style={{ display: 'flex', gap: '30px', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                                    <span className="cyan-text" style={{ minWidth: '100px', fontWeight: 900 }}>{event.time}</span>
                                    <span style={{ color: 'white', fontSize: '11pt' }}>{event.activity}</span>
                                </div>
                            )) : <div style={{ color: 'rgba(255,255,255,0.4)' }}>No operational timeline logged.</div>}
                        </div>

                        <div style={{ marginTop: '80px', borderTop: '2px solid #00AEEF', paddingTop: '30px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24pt', fontWeight: 900, color: 'rgba(255,255,255,0.05)', letterSpacing: '0.5em' }}>TRIFINITY</div>
                        </div>
                    </div>
                </div>

                {/* SCREEN VIEW (GLASS UI) */}
                <div className="no-print">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '20px' }} className="report-header-flex">
                        <div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '12px' }}>Patient Name</div>
                            <h1 style={{ fontSize: '3.5rem' }} className="gradient-text">{report.patientName}</h1>
                            <div style={{ display: 'flex', gap: '24px', marginTop: '20px' }}>
                                <span style={{ color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                                    <Calendar size={18} /> {new Date(report.sceneTime).toLocaleString()}
                                </span>
                                <span style={{ color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Activity size={18} /> {report.incidentType}
                                </span>
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '12px' }}>Authorized Officer</div>
                            <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{report.emsStaff}</div>
                            <div style={{ color: 'var(--accent-cyan)', fontSize: '0.85rem', marginTop: '8px', fontWeight: 600 }}>TRIFINITY MEDICAL DIVISION</div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
                        <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                            <div className="form-label"><AlertTriangle size={12} /> Primary Cause</div>
                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{report.causeOfInjuries || 'NOT SPECIFIED'}</div>
                        </div>
                        <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                            <div className="form-label"><MapPin size={12} /> Disposition</div>
                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{report.transported === 'Yes' ? 'TRANSPORTED' : 'SCENE TREATMENT'}</div>
                        </div>
                        <div className="glass-card" style={{ padding: '15px', textAlign: 'center' }}>
                            <div className="form-label"><BadgeCheck size={12} /> Outcome</div>
                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{report.hospitalOutcome?.toUpperCase()}</div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '30px', marginBottom: '30px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <section>
                                <h3 style={{ marginBottom: '10px', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <FileText size={18} /> Assessment Findings
                                </h3>
                                <div className="glass-card" style={{ padding: '15px', minHeight: '80px', lineHeight: '1.5', fontSize: '0.9rem' }}>
                                    {report.injuriesSustained || 'No findings recorded.'}
                                </div>
                            </section>
                            <section>
                                <h3 style={{ marginBottom: '10px', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Activity size={18} /> Intervention Log
                                </h3>
                                <div className="glass-card" style={{ padding: '15px', minHeight: '80px', lineHeight: '1.5', fontSize: '0.9rem' }}>
                                    {report.treatmentProvided || 'No interventions recorded.'}
                                </div>
                            </section>
                        </div>

                        <section style={{ gridColumn: 'span 2' }}>
                            <h3 style={{ marginBottom: '20px', color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Clock size={18} /> Detailed Operational Timeline
                            </h3>
                            <div className="glass-card" style={{ padding: '30px', position: 'relative', minHeight: '300px' }}>
                                <div className="central-timeline-wrapper">
                                    <div className="central-timeline-line" />
                                    {report.timeline?.length > 0 ? report.timeline.map((event, i) => (
                                        <div key={i} className={`central-timeline-item fade-in ${i % 2 === 0 ? 'left' : 'right'}`}>
                                            <div className="timeline-dot" />
                                            <div className="timeline-arrow" />
                                            <div className="timeline-card">
                                                <span className="timeline-time">{event.time}</span>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    {event.activity && <span style={{ color: '#eee', lineHeight: '1.5' }}>{event.activity}</span>}
                                                    {event.image && (
                                                        <motion.div
                                                            whileHover={{ scale: 1.02 }}
                                                            style={{
                                                                borderRadius: '12px',
                                                                overflow: 'hidden',
                                                                border: '1px solid rgba(255,255,255,0.1)',
                                                                cursor: 'pointer'
                                                            }}
                                                            onClick={() => showModal({
                                                                title: 'Event Detail',
                                                                message: <img src={event.image} alt="Event" style={{ width: '100%', borderRadius: '12px' }} />,
                                                                confirmText: 'Close',
                                                                onConfirm: () => { }
                                                            })}
                                                        >
                                                            <img src={event.image} alt="Event" style={{ width: '100%', display: 'block' }} />
                                                        </motion.div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )) : (
                                        <div style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '40px' }}>
                                            No timeline logged for this encounter.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>

                        {report.images?.length > 0 && (
                            <section style={{ gridColumn: 'span 2' }}>
                                <h3 style={{ marginBottom: '20px', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ImageIcon size={18} /> Visual Evidence Archive
                                </h3>
                                <div className="glass-card" style={{ padding: '25px' }}>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                                        {report.images.map((img, idx) => (
                                            <motion.div
                                                key={idx}
                                                whileHover={{ scale: 1.02 }}
                                                style={{
                                                    width: '200px',
                                                    height: '150px',
                                                    borderRadius: '16px',
                                                    overflow: 'hidden',
                                                    border: '1px solid rgba(255,255,255,0.1)',
                                                    boxShadow: '0 10px 20px rgba(0,0,0,0.3)',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={() => showModal({
                                                    title: 'Evidence Preview',
                                                    message: <img src={img} alt="Evidence" style={{ width: '100%', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }} />,
                                                    confirmText: 'Close',
                                                    onConfirm: () => { }
                                                })}
                                            >
                                                <img src={img} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </motion.div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '30px',
                        paddingTop: '40px',
                        borderTop: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <div>
                            <div className="form-label">Billing Structure</div>
                            <div style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '8px' }}>
                                <DollarSign size={24} style={{ verticalAlign: 'middle', marginTop: '-4px', color: 'var(--success)' }} />
                                {report.amountDue || '0.00'}
                            </div>
                        </div>
                        <div>
                            <div className="form-label">Law Enforcement Contacts</div>
                            <div style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600, marginTop: '8px' }}>{report.pdStaff || 'None recorded'}</div>
                        </div>
                        <div>
                            <div className="form-label">Active Classifications</div>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                                {report.tags?.map(tag => (
                                    <span key={tag} style={{
                                        background: 'rgba(255,255,255,0.05)',
                                        color: 'var(--accent-cyan)',
                                        padding: '6px 14px',
                                        borderRadius: '10px',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        border: '1px solid rgba(0, 243, 255, 0.1)'
                                    }}>{tag}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div >
        </div >
    );
};

export default ReportDetail;
