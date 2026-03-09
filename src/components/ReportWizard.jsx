import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Activity,
    Clock,
    ChevronRight,
    ChevronLeft,
    Save,
    CheckCircle,
    Plus,
    Trash2,
    Calendar,
    AlertTriangle,
    Tag as TagIcon,
    Shield,
    MapPin,
    Image as ImageIcon,
    X,
    FilePlus
} from 'lucide-react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { saveReport, getReport, deleteReport } from '../utils/storage';
import { useNotification } from './Notification';
import { useModal } from './Modal';
import { useAuth } from '../context/AuthContext';

const TAGS = ['GSW', 'MVA', 'Fall', 'Burn', 'Surgery', 'Overdose', 'Stabbing', 'Cardiac', 'Blunt Force Trauma', 'Stab'];
const INCIDENT_TYPES = ['Medical Emergency', 'Trauma Case', 'Cardiac Arrest', 'Respiratory Distress', 'Altered Mental Status', 'Other'];
const ReportWizard = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const { showNotification } = useNotification();
    const { showModal } = useModal();
    const { hasPermission } = useAuth();
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(!!id);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        patientName: '',
        incidentType: INCIDENT_TYPES[0],
        emsStaff: '',
        causeOfInjuries: '',
        injuriesSustained: '',
        treatmentProvided: '',
        transported: 'No',
        hospitalOutcome: 'Admitted',
        sceneTime: new Date().toISOString().slice(0, 16),
        amountDue: '',
        witnesses: '',
        pdStaff: '',
        notes: '',
        tags: [],
        images: []
    });

    const [timeline, setTimeline] = useState([]);
    const [newEvent, setNewEvent] = useState({ time: '', activity: '', image: null });
    const eventImageInputRef = useRef(null);

    useEffect(() => {
        if (id) {
            const loadData = async () => {
                const data = await getReport(id);
                if (data) {
                    setFormData(data);
                    setTimeline(data.timeline || []);
                } else {
                    showNotification('Failed to load mission data.', 'error');
                    navigate('/');
                }
                setIsLoading(false);
            };
            loadData();
        }
    }, [id, navigate, showNotification]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggleTag = (tag) => {
        setFormData(prev => ({
            ...prev,
            tags: prev.tags.includes(tag)
                ? prev.tags.filter(t => t !== tag)
                : [...prev.tags, tag]
        }));
    };

    const addTimelineEvent = () => {
        if (newEvent.time && (newEvent.activity || newEvent.image)) {
            setTimeline(prev => [...prev, { ...newEvent, id: Date.now() }].sort((a, b) => a.time.localeCompare(b.time)));
            setNewEvent({ time: '', activity: '', image: null });
        }
    };

    const handleEventImageUpload = (files) => {
        const file = files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                setNewEvent(prev => ({ ...prev, image: e.target.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const removeTimelineEvent = (id) => {
        setTimeline(prev => prev.filter(e => e.id !== id));
    };

    const handleFiles = (files) => {
        const fileList = Array.from(files);
        fileList.forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    setFormData(prev => ({
                        ...prev,
                        images: [...prev.images, e.target.result]
                    }));
                };
                reader.readAsDataURL(file);
            }
        });
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files);
        }
    };

    const removeImage = (index) => {
        setFormData(prev => ({
            ...prev,
            images: prev.images.filter((_, i) => i !== index)
        }));
    };

    const handleDelete = () => {
        showModal({
            title: 'Delete Medical Report?',
            message: 'This will permanently remove the incident data from the host database. This action is IRREVERSIBLE.',
            confirmText: 'Delete Report',
            danger: true,
            onConfirm: async () => {
                const success = await deleteReport(id);
                if (success) {
                    showNotification('Record deleted from host database.', 'success');
                    navigate('/');
                } else {
                    showNotification('Failed to delete record.', 'error');
                }
            }
        });
    };

    const handleFinalSubmit = async (status) => {
        if (!formData.patientName || !formData.emsStaff) {
            showNotification('Personnel ID and Patient ID are required protocols.', 'error');
            return;
        }

        setIsSubmitting(true);
        const report = {
            ...formData,
            id: id || undefined,
            timeline,
            status,
            timestamp: formData.timestamp || new Date().toISOString()
        };

        const result = await saveReport(report);

        if (result && !result.error) {
            showNotification(`Mission report for ${formData.patientName} uploaded to archives.`, 'success');
            navigate('/');
        } else {
            const msg = result?.error || 'Failed to sync with Staff Archives.';
            showNotification(msg, 'error');
            setIsSubmitting(false);
        }
    };

    const nextStep = () => setStep(s => Math.min(s + 1, 3));
    const prevStep = () => setStep(s => Math.max(s - 1, 1));

    if (isLoading) return (
        <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                style={{ width: '50px', height: '50px', border: '4px solid rgba(0,243,255,0.1)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%' }}
            />
            <p style={{ color: 'var(--accent-cyan)', letterSpacing: '0.2em', fontSize: '0.8rem', fontWeight: 700 }}>SYNCING MISSION INTEL...</p>
        </div>
    );

    const stepInfo = [
        { title: 'Intel', subtitle: 'Biometrics & Case ID', icon: <User size={18} /> },
        { title: 'Timeline', subtitle: 'Event Log & Evidence', icon: <Clock size={18} /> },
        { title: 'Analysis', subtitle: 'Diagnostics & Outcome', icon: <Activity size={18} /> }
    ];

    return (
        <div className="fade-in" style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 40px 100px 0' }}>
            {/* Mission Briefing Header */}
            <div style={{ marginBottom: '50px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '25px' }}>
                    <div style={{ position: 'relative', width: '64px', height: '64px' }}>
                        <motion.div
                            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            style={{ position: 'absolute', inset: -8, borderRadius: '50%', background: 'var(--accent-cyan)', filter: 'blur(15px)' }}
                        />
                        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '50%', border: '2px solid var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)' }}>
                            <FilePlus size={28} color="var(--accent-cyan)" />
                        </div>
                    </div>
                    <div>
                        <h1 className="gradient-text" style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '4px', letterSpacing: '-0.03em' }}>
                            {id ? 'Modify Protocol' : 'Initiate Mission'}
                        </h1>
                        <p style={{ color: 'var(--text-dim)', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Shield size={14} color="var(--accent-cyan)" /> MedRep Deployment Protocol Active
                        </p>
                    </div>
                </div>

                {/* Tactical Progress Indicator */}
                <div style={{ display: 'flex', gap: '30px' }}>
                    {stepInfo.map((info, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '15px', opacity: step === i + 1 ? 1 : 0.4, transition: 'all 0.4s' }}>
                            <div style={{
                                width: '36px', height: '36px', borderRadius: '10px',
                                background: step === i + 1 ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)',
                                color: step === i + 1 ? '#000' : 'white',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                border: step === i + 1 ? 'none' : '1px solid rgba(255,255,255,0.1)',
                                boxShadow: step === i + 1 ? '0 0 20px rgba(0,243,255,0.3)' : 'none'
                            }}>
                                {info.icon}
                            </div>
                            <div style={{ display: 'none' }}> {/* Responsive hide */}
                                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{info.title}</div>
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{info.subtitle}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={step}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -20, opacity: 0 }}
                    transition={{ duration: 0.4, ease: "circOut" }}
                >
                    {step === 1 && (
                        <div className="glass-panel" style={{ padding: '50px', border: '1px solid rgba(255,255,255,0.05)', position: 'relative', overflow: 'hidden' }}>
                            <div style={{ position: 'absolute', top: 0, right: 0, padding: '20px', background: 'rgba(0,243,255,0.03)', borderBottomLeftRadius: '20px', borderLeft: '1px solid rgba(0,243,255,0.1)', borderBottom: '1px solid rgba(0,243,255,0.1)', fontSize: '0.7rem', fontWeight: 800, color: 'var(--accent-cyan)', letterSpacing: '0.1em' }}>SECTION 01: INTEL</div>

                            <h2 style={{ marginBottom: '40px', fontSize: '1.5rem', fontWeight: 700, color: 'white', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <div style={{ width: '8px', height: '24px', background: 'var(--accent-cyan)', borderRadius: '4px' }} />
                                Patient Intel & Biometrics
                            </h2>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '40px' }}>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>PATIENT IDENTIFIER *</label>
                                    <input name="patientName" value={formData.patientName} onChange={handleChange} className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px 20px', fontSize: '1rem' }} placeholder="Full Name or Unknown Male/Female" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>PERSONNEL ID *</label>
                                    <input name="emsStaff" value={formData.emsStaff} onChange={handleChange} className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px 20px', fontSize: '1rem' }} placeholder="MedRep Unit / Badge" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>MISSION TYPE</label>
                                    <select name="incidentType" value={formData.incidentType} onChange={handleChange} className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px 20px', fontSize: '1rem', cursor: 'pointer' }}>
                                        {INCIDENT_TYPES.map(t => <option key={t} value={t} style={{ background: '#1a1c1e' }}>{t}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>TIMESTAMP OF ENCOUNTER</label>
                                    <input type="datetime-local" name="sceneTime" value={formData.sceneTime} onChange={handleChange} className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px 20px', fontSize: '1rem' }} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>SUPPORT PERSONNEL (PD)</label>
                                    <input name="pdStaff" value={formData.pdStaff} onChange={handleChange} className="form-input" placeholder="Unit/Badge" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>WITNESS DATA</label>
                                    <input name="witnesses" value={formData.witnesses} onChange={handleChange} className="form-input" placeholder="Contact/Names" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }} />
                                </div>
                            </div>

                            <div className="form-group" style={{ marginTop: '40px' }}>
                                <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)', marginBottom: '15px' }}>TACTICAL CLASSIFICATIONS</label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                                    {TAGS.map(tag => (
                                        <motion.button
                                            key={tag}
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => toggleTag(tag)}
                                            style={{
                                                padding: '10px 20px',
                                                borderRadius: '12px',
                                                fontSize: '0.85rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                transition: 'all 0.3s',
                                                background: formData.tags.includes(tag) ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.03)',
                                                color: formData.tags.includes(tag) ? '#000' : 'var(--text-dim)',
                                                border: formData.tags.includes(tag) ? 'none' : '1px solid rgba(255,255,255,0.08)',
                                                boxShadow: formData.tags.includes(tag) ? '0 0 15px rgba(0,243,255,0.2)' : 'none'
                                            }}
                                        >
                                            {tag}
                                        </motion.button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="glass-panel" style={{ padding: '50px', border: '1px solid rgba(255,255,255,0.05)', position: 'relative' }}>
                            <div style={{ position: 'absolute', top: 0, right: 0, padding: '20px', background: 'rgba(0,180,255,0.03)', borderBottomLeftRadius: '20px', borderLeft: '1px solid rgba(0,180,255,0.1)', borderBottom: '1px solid rgba(0,180,255,0.1)', fontSize: '0.7rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.1em' }}>SECTION 02: TIMELINE</div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px' }}>
                                <div>
                                    <h2 style={{ marginBottom: '10px', fontSize: '1.5rem', fontWeight: 700, color: 'white', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                        <div style={{ width: '8px', height: '24px', background: 'var(--accent-blue)', borderRadius: '4px' }} />
                                        Tactical Event Log
                                    </h2>
                                    <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>Chronological logging of operational milestones</p>
                                </div>
                                <button
                                    onClick={() => fileInputRef.current.click()}
                                    className="btn-glow"
                                    style={{ background: 'rgba(255,255,255,0.05)', color: 'white', padding: '10px 20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', fontSize: '0.85rem' }}
                                >
                                    <ImageIcon size={16} style={{ marginRight: '8px' }} /> Evidence Photos
                                </button>
                                <input type="file" ref={fileInputRef} multiple accept="image/*" onChange={(e) => handleFiles(e.target.files)} style={{ display: 'none' }} />
                            </div>

                            {/* Evidence Grid */}
                            {formData.images.length > 0 && (
                                <div style={{
                                    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                                    gap: '15px', marginBottom: '40px', padding: '20px',
                                    background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)'
                                }}>
                                    {formData.images.map((img, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                                            style={{ position: 'relative', aspectRatio: '1/1', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}
                                        >
                                            <img src={img} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            <button
                                                onClick={() => removeImage(idx)}
                                                style={{ position: 'absolute', top: '5px', right: '5px', width: '24px', height: '24px', borderRadius: '6px', background: 'rgba(255,75,75,0.8)', border: 'none', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            {/* Event Entry Bridge */}
                            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '25px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '40px', display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <label style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.05em' }}>TIME</label>
                                    <input type="time" value={newEvent.time} onChange={e => setNewEvent(p => ({ ...p, time: e.target.value }))} className="form-input" style={{ width: '120px', background: 'rgba(0,0,0,0.2)' }} />
                                </div>
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <label style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.05em' }}>EVENT INTEL</label>
                                    <input value={newEvent.activity} onChange={e => setNewEvent(p => ({ ...p, activity: e.target.value }))} className="form-input" style={{ background: 'rgba(0,0,0,0.2)' }} placeholder="Describe the milestone or action..." onKeyPress={e => e.key === 'Enter' && addTimelineEvent()} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <label style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.05em' }}>MEDIA</label>
                                    <div style={{ display: 'flex', gap: '10px' }}>
                                        <input type="file" ref={eventImageInputRef} accept="image/*" onChange={(e) => handleEventImageUpload(e.target.files)} style={{ display: 'none' }} />
                                        <button
                                            onClick={() => eventImageInputRef.current.click()}
                                            style={{
                                                width: '45px', height: '45px', borderRadius: '10px',
                                                background: newEvent.image ? 'var(--accent-blue)' : 'rgba(255,255,255,0.05)',
                                                border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                overflow: 'hidden'
                                            }}
                                        >
                                            {newEvent.image ? <img src={newEvent.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageIcon size={20} color="var(--accent-blue)" />}
                                        </button>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                            onClick={addTimelineEvent}
                                            style={{ height: '45px', padding: '0 20px', borderRadius: '10px', background: 'var(--accent-blue)', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                                        >
                                            Log Event <Plus size={18} />
                                        </motion.button>
                                    </div>
                                </div>
                            </div>

                            {/* Active Log Display */}
                            <div style={{ position: 'relative', paddingLeft: '30px', borderLeft: '2px solid rgba(255,255,255,0.05)' }}>
                                {timeline.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                                        {timeline.map((event, idx) => (
                                            <motion.div
                                                key={event.id}
                                                initial={{ x: -20, opacity: 0 }}
                                                animate={{ x: 0, opacity: 1 }}
                                                style={{ position: 'relative' }}
                                            >
                                                <div style={{ position: 'absolute', left: '-38px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', borderRadius: '50%', background: 'var(--accent-blue)', border: '4px solid #141618', boxShadow: '0 0 10px rgba(0,180,255,0.5)' }} />
                                                <div className="glass-card" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                    <div style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
                                                        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-blue)', fontFamily: 'monospace' }}>{event.time}</div>
                                                        <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '25px' }}>
                                                            {event.activity && <div style={{ fontSize: '1rem', color: 'white' }}>{event.activity}</div>}
                                                            {event.image && <img src={event.image} style={{ height: '60px', borderRadius: '6px', marginTop: '10px', border: '1px solid rgba(255,255,255,0.1)' }} />}
                                                        </div>
                                                    </div>
                                                    <button onClick={() => removeTimelineEvent(event.id)} style={{ background: 'none', border: 'none', color: 'rgba(255,75,75,0.4)', cursor: 'pointer' }}><Trash2 size={18} /></button>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                ) : (
                                    <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-dim)', background: 'rgba(255,255,255,0.02)', borderRadius: '20px', border: '2px dashed rgba(255,255,255,0.05)' }}>
                                        No combat events recorded. MedRep logs currently clear.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="glass-panel" style={{ padding: '50px', border: '1px solid rgba(255,255,255,0.05)', position: 'relative' }}>
                            <div style={{ position: 'absolute', top: 0, right: 0, padding: '20px', background: 'rgba(168,85,247,0.03)', borderBottomLeftRadius: '20px', borderLeft: '1px solid rgba(168,85,247,0.1)', borderBottom: '1px solid rgba(168,85,247,0.1)', fontSize: '0.7rem', fontWeight: 800, color: 'var(--accent-purple)', letterSpacing: '0.1em' }}>SECTION 03: ANALYSIS</div>

                            <h2 style={{ marginBottom: '40px', fontSize: '1.5rem', fontWeight: 700, color: 'white', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <div style={{ width: '8px', height: '24px', background: 'var(--accent-purple)', borderRadius: '4px' }} />
                                Post-Encounter Diagnostics
                            </h2>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '40px' }}>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-purple)' }}>INJURY DIAGNOSTICS</label>
                                    <textarea name="injuriesSustained" value={formData.injuriesSustained} onChange={handleChange} className="form-input" style={{ height: '160px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px', lineHeight: '1.6' }} placeholder="Detail observed injuries and severity..." />
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-purple)' }}>PROTOCOLS & INTERVENTIONS</label>
                                    <textarea name="treatmentProvided" value={formData.treatmentProvided} onChange={handleChange} className="form-input" style={{ height: '160px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', padding: '15px', lineHeight: '1.6' }} placeholder="Detail life-saving measures and meds administered..." />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '40px' }}>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>BILLING CLEARANCE ($)</label>
                                    <div style={{ position: 'relative' }}>
                                        <div style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', fontWeight: 900, color: 'var(--accent-cyan)' }}>$</div>
                                        <input type="number" name="amountDue" value={formData.amountDue} onChange={handleChange} className="form-input" style={{ paddingLeft: '45px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', fontSize: '1.1rem' }} placeholder="0.00" />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-purple)' }}>TRANSPORTATION STATUS</label>
                                    <div style={{ display: 'flex', gap: '15px' }}>
                                        {['Yes', 'No'].map(v => (
                                            <motion.button
                                                key={v}
                                                whileHover={{ scale: 1.02 }}
                                                onClick={() => setFormData(prev => ({ ...prev, transported: v }))}
                                                style={{
                                                    flex: 1, padding: '15px', borderRadius: '12px', cursor: 'pointer', fontWeight: 700,
                                                    background: formData.transported === v ? 'var(--accent-purple)' : 'rgba(255,255,255,0.03)',
                                                    color: formData.transported === v ? 'white' : 'var(--text-dim)',
                                                    border: formData.transported === v ? 'none' : '1px solid rgba(255,255,255,0.08)'
                                                }}
                                            >
                                                {v === 'Yes' ? 'Hospital Transported' : 'On-Scene Clearance'}
                                            </motion.button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent-purple)' }}>FINAL DISPOSITION</label>
                                <select name="hospitalOutcome" value={formData.hospitalOutcome} onChange={handleChange} className="form-input" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', fontSize: '1rem', cursor: 'pointer' }}>
                                    <option value="Admitted" style={{ background: '#1a1c1e' }}>Patient Admitted to Advanced Care</option>
                                    <option value="Treated & Released" style={{ background: '#1a1c1e' }}>Patient Treated & On-Scene Release</option>
                                    <option value="Deceased" style={{ background: '#1a1c1e' }}>FATALITY - Deceased (SOP Active)</option>
                                    <option value="Refused Care" style={{ background: '#1a1c1e' }}>AMA - Refused Medical Intervention</option>
                                </select>
                            </div>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>

            <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
                    <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-dim)', fontSize: '0.9rem', fontWeight: 600 }}>
                        ABORT MISSION
                    </Link>
                    {id && (
                        <button
                            onClick={handleDelete}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'rgba(255, 77, 77, 0.6)',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                padding: '5px 10px',
                                borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
                                transition: 'all 0.3s'
                            }}
                            onMouseEnter={(e) => e.target.style.color = 'var(--error)'}
                            onMouseLeave={(e) => e.target.style.color = 'rgba(255, 77, 77, 0.6)'}
                        >
                            DELETE REPORT
                        </button>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '20px' }}>
                    {step > 1 && (
                        <button onClick={prevStep} className="btn-secondary" style={{ padding: '12px 25px', borderRadius: '14px' }}>
                            <ChevronLeft size={18} /> Previous Phase
                        </button>
                    )}

                    {step < 3 ? (
                        <button onClick={nextStep} className="btn-glow" style={{ padding: '12px 40px', borderRadius: '14px', minWidth: '200px' }}>
                            Next Phase <ChevronRight size={20} />
                        </button>
                    ) : (
                        <button
                            onClick={() => handleFinalSubmit('FINAL')}
                            disabled={isSubmitting}
                            className="btn-glow"
                            style={{
                                background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-blue) 100%)',
                                padding: '12px 40px', borderRadius: '14px', minWidth: '250px',
                                boxShadow: '0 0 30px rgba(0,243,255,0.4)', color: '#000'
                            }}
                        >
                            {isSubmitting ? 'UPLOADING...' : 'ARCHIVE REPORT'} <Save size={18} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};


export default ReportWizard;
