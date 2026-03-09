import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, CheckCircle, XCircle, Key, Plus, Trash2, ChevronLeft, Image as ImageIcon, Save, AlertTriangle } from 'lucide-react';
import { useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../components/Modal';
import { API_URLS } from '../../config';

const AVAILABLE_PERMISSIONS = [
    { id: 'reports:search', label: 'Search Database' },
    { id: 'reports:create', label: 'Create Reports' },
    { id: 'reports:edit', label: 'Edit Reports' },
    { id: 'reports:delete', label: 'Delete Reports' },
    { id: 'reports:temp_save', label: 'Temporary Save' },
    { id: 'reports:view_others', label: 'View Lower Reports' },
    { id: 'reports:view_higher', label: 'View Higher Reports' },
    { id: 'admin:manage_users', label: 'Manage Users' },
    { id: 'admin:manage_roles', label: 'Manage Roles' }
];

const AdminDashboard = () => {
    const { hasPermission } = useAuth();
    const { showAlert, showConfirm, showPrompt } = useModal();
    const hasUsersPerm = hasPermission('admin:manage_users');
    const hasRolesPerm = hasPermission('admin:manage_roles');

    const [activeTab, setActiveTab] = useState(hasUsersPerm ? 'users' : 'roles');
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedUser, setSelectedUser] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const hiddenFileInput = useRef(null);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            const headers = { 'Authorization': `Bearer ${token} ` };

            const [usersRes, rolesRes] = await Promise.all([
                fetch(`${API_URLS.admin}/users`, { headers }),
                fetch(`${API_URLS.admin}/roles`, { headers })
            ]);

            const usersData = await usersRes.json();
            const rolesData = await rolesRes.json();

            if (usersRes.ok && rolesRes.ok) {
                setUsers(usersData.filter(u => u.username !== 'admin'));
                setRoles(rolesData.sort((a, b) => (b.rank || 1) - (a.rank || 1)));
            } else {
                setError(usersData.message || rolesData.message);
            }
        } catch (err) {
            setError('Failed to fetch system data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const updateUser = async (userId, updates) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.admin}/users/${userId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updates)
            });
            if (response.ok) {
                const refreshedUser = await response.json();
                if (selectedUser && selectedUser.id === userId) {
                    setSelectedUser(refreshedUser);
                }
                fetchData();
                if (updates.password) {
                    showAlert('Success', 'Password updated successfully.');
                }
            } else {
                showAlert('Error', 'Failed to update personnel.');
            }
        } catch (err) {
            showAlert('System Error', 'Failed to update personnel records.');
        }
    };

    const deleteUser = async (userId) => {
        if (!await showConfirm('Personnel Termination', 'Are you sure you want to delete this personnel account? This action cannot be undone.')) return;
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.admin}/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                if (selectedUser && selectedUser.id === userId) setSelectedUser(null);
                fetchData();
            } else {
                const data = await response.json();
                showAlert('Operation Blocked', data.message || 'Failed to delete user');
            }
        } catch (err) {
            showAlert('System Error', 'Failed to delete user');
        }
    };

    const handleAdminImageUpload = (userId, e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                updateUser(userId, { profilePic: ev.target.result });
            };
            reader.readAsDataURL(file);
        }
    };

    const updateRole = async (roleId, updates) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.admin}/roles/${roleId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updates)
            });
            if (response.ok) fetchData();
        } catch (err) {
            showAlert('System Error', 'Failed to update protocol definition.');
        }
    };

    const createRole = async () => {
        const name = await showPrompt('New Protocol', 'Enter the designation for this access level:');
        if (!name) return;
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.admin}/roles`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name, permissions: [], rank: 10 })
            });
            if (response.ok) fetchData();
        } catch (err) {
            showAlert('Operation Failed', 'Could not establish new access protocol.');
        }
    };

    const deleteRole = async (roleId) => {
        if (!await showConfirm('Secure Deletion', 'Are you sure you want to decommission this access protocol?')) return;
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URLS.admin}/roles/${roleId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) fetchData();
        } catch (err) {
            showAlert('System Error', 'Failed to remove protocol.');
        }
    };

    const togglePermission = (role, permId) => {
        const newPermissions = role.permissions.includes(permId)
            ? role.permissions.filter(p => p !== permId)
            : [...role.permissions, permId];

        setRoles(roles.map(r => r.id === role.id ? { ...r, permissions: newPermissions } : r));
        updateRole(role.id, { permissions: newPermissions });
    };

    const [draggedRoleId, setDraggedRoleId] = useState(null);
    const [editingRankId, setEditingRankId] = useState(null);
    const [editingRankVal, setEditingRankVal] = useState('');

    const handleDragStart = (e, roleId) => {
        setDraggedRoleId(roleId);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragOver = (e, targetRoleId) => {
        e.preventDefault();
        if (draggedRoleId === targetRoleId) return;

        const draggedIndex = roles.findIndex(r => r.id === draggedRoleId);
        const targetIndex = roles.findIndex(r => r.id === targetRoleId);

        let newRoles = [...roles];
        newRoles.splice(draggedIndex, 1);
        newRoles.splice(targetIndex, 0, roles[draggedIndex]);

        setRoles(newRoles);
    };

    const handleDragEnd = () => {
        setDraggedRoleId(null);
        const roleIds = roles.map(r => r.id);

        fetch(`${API_URLS.admin}/roles/reorder`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ roleIds })
        }).then(() => fetchData());
    };

    if (loading) return (
        <div style={{ height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                style={{ width: '40px', height: '40px', border: '3px solid rgba(0,242,255,0.1)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%' }}
            />
        </div>
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ padding: '0 40px 40px 0' }}
        >
            {/* Header Section */}
            <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                    <h1 className="gradient-text" style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '8px', letterSpacing: '-0.02em' }}>Command Bridge</h1>
                    <p style={{ color: 'var(--text-dim)', fontSize: '1.1rem' }}>Orchestrate personnel access and system hierarchy</p>
                </div>

                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.03)', padding: '6px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)' }}>
                    {hasUsersPerm && (
                        <button
                            onClick={() => setActiveTab('users')}
                            style={{
                                padding: '10px 24px',
                                borderRadius: '12px',
                                fontSize: '0.9rem',
                                fontWeight: 600,
                                transition: 'all 0.3s ease',
                                border: 'none',
                                cursor: 'pointer',
                                background: activeTab === 'users' ? 'var(--accent-cyan)' : 'transparent',
                                color: activeTab === 'users' ? '#000' : 'var(--text-dim)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <Users size={18} /> Personnel
                        </button>
                    )}
                    {hasRolesPerm && (
                        <button
                            onClick={() => setActiveTab('roles')}
                            style={{
                                padding: '10px 24px',
                                borderRadius: '12px',
                                fontSize: '0.9rem',
                                fontWeight: 600,
                                transition: 'all 0.3s ease',
                                border: 'none',
                                cursor: 'pointer',
                                background: activeTab === 'roles' ? 'var(--accent-cyan)' : 'transparent',
                                color: activeTab === 'roles' ? '#000' : 'var(--text-dim)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            <Key size={18} /> Protocols
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="glass-panel" style={{ padding: '20px', color: '#ff4b4b', marginBottom: '30px', border: '1px solid rgba(255,75,75,0.2)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <XCircle size={20} /> {error}
                </div>
            )}

            <AnimatePresence mode="wait">
                {activeTab === 'users' ? (
                    selectedUser ? (
                        <motion.div
                            key="manage_user"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '30px' }}>
                                <button className="btn-secondary" onClick={() => { setSelectedUser(null); setNewPassword(''); }} style={{ padding: '10px 20px' }}>
                                    <ChevronLeft size={18} /> Back to Roster
                                </button>
                                <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Managing <span className="gradient-text">{selectedUser.username}</span></h2>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '30px' }}>
                                {/* Left Column: Identity & Access */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                                    <div className="glass-card" style={{ padding: '30px', textAlign: 'center' }}>
                                        <div style={{ margin: '0 auto 20px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', border: '2px solid rgba(0,243,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                            {selectedUser.profilePic ? (
                                                <img src={selectedUser.profilePic} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <Users size={40} color="var(--accent-cyan)" />
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                                            <input type="file" ref={hiddenFileInput} style={{ display: 'none' }} accept="image/*" onChange={(e) => handleAdminImageUpload(selectedUser.id, e)} />
                                            <button className="btn-secondary" onClick={() => hiddenFileInput.current.click()} style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
                                                <ImageIcon size={14} style={{ marginRight: '6px' }} /> Update Image
                                            </button>
                                            {selectedUser.profilePic && (
                                                <button className="btn-secondary" onClick={() => updateUser(selectedUser.id, { profilePic: '' })} style={{ padding: '8px 16px', fontSize: '0.8rem', color: '#ff4b4b', borderColor: 'rgba(255,75,75,0.2)' }}>
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '30px' }}>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            <label style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-cyan)', letterSpacing: '0.1em' }}>ASSIGNED PROTOCOL (ROLE)</label>
                                            <select
                                                value={selectedUser.role}
                                                onChange={(e) => updateUser(selectedUser.id, { role: e.target.value })}
                                                className="form-input"
                                                style={{ marginTop: '10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }}
                                            >
                                                {roles.map(r => <option key={r.id} value={r.name} style={{ background: '#1a1c1e' }}>{r.name}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column: Security & Danger */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                                    <div className="glass-card" style={{ padding: '30px' }}>
                                        <h3 style={{ marginBottom: '20px', color: 'var(--text-dim)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Key size={18} /> Update Security Credentials
                                        </h3>
                                        <div style={{ display: 'flex', gap: '15px' }}>
                                            <input
                                                type="password"
                                                placeholder="Enter new password"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                className="form-input"
                                                style={{ flex: 1, background: 'rgba(0,0,0,0.2)' }}
                                            />
                                            <button
                                                className="btn-glow"
                                                onClick={() => {
                                                    if (!newPassword) return;
                                                    updateUser(selectedUser.id, { password: newPassword });
                                                    setNewPassword('');
                                                }}
                                                style={{ padding: '0 20px', background: 'var(--accent-cyan)', color: '#000' }}
                                            >
                                                <Save size={18} style={{ marginRight: '8px' }} /> Update
                                            </button>
                                        </div>
                                    </div>

                                    <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,75,75,0.2)' }}>
                                        <h3 style={{ marginBottom: '20px', color: '#ff4b4b', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <AlertTriangle size={18} /> Danger Zone
                                        </h3>
                                        <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '20px' }}>
                                            Permanently eradicate this personnel record. This will instantly revoke all access privileges.
                                        </p>
                                        <button
                                            onClick={() => deleteUser(selectedUser.id)}
                                            style={{
                                                background: 'rgba(255,75,75,0.1)', border: '1px solid rgba(255,75,75,0.3)', color: '#ff4b4b',
                                                padding: '12px 24px', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.3s'
                                            }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,75,75,0.2)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,75,75,0.1)'}
                                        >
                                            <Trash2 size={18} /> Terminate Personnel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="usersGrid"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}
                        >
                            {users.map((user) => (
                                <motion.div
                                    key={user.id}
                                    layout
                                    initial={{ scale: 0.95, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="glass-card"
                                    style={{
                                        padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)'
                                    }}
                                >
                                    <div style={{ position: 'absolute', top: 0, right: 0, width: '100%', height: '2px', background: user.status === 'APPROVED' ? 'var(--success)' : user.status === 'REJECTED' ? 'var(--error)' : 'var(--warning)', opacity: 0.5 }} />

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                        <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 8px 16px rgba(0,0,0,0.2)' }}>
                                            {user.profilePic ? (<img src={user.profilePic} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />) : (<Users size={24} color="var(--accent-cyan)" />)}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'white' }}>{user.username}</div>
                                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: user.status === 'APPROVED' ? 'var(--success)' : user.status === 'REJECTED' ? 'var(--error)' : 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '2px' }}>
                                                {user.status} • {user.role}
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                        {(user.status === 'PENDING' || user.status === 'REJECTED') && (
                                            <motion.button onClick={() => updateUser(user.id, { status: 'APPROVED' })} style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(0,255,100,0.05)', border: '1px solid rgba(0,255,100,0.2)', cursor: 'pointer', color: '#00ff64', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700 }}>
                                                <CheckCircle size={16} /> APPROVE
                                            </motion.button>
                                        )}
                                        <motion.button onClick={() => setSelectedUser(user)} className="btn-glow" style={{ flex: 2, padding: '10px', borderRadius: '10px', background: 'rgba(0, 243, 255, 0.1)', color: 'var(--accent-cyan)', border: '1px solid var(--accent-cyan)', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            MANAGE PERSONNEL
                                        </motion.button>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )
                ) : (
                    <motion.div
                        key="roles"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '30px' }}>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={createRole}
                                className="btn-glow"
                                style={{
                                    padding: '12px 30px',
                                    borderRadius: '12px',
                                    fontSize: '0.85rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    boxShadow: '0 0 20px rgba(0,242,255,0.2)',
                                    background: 'var(--accent-cyan)',
                                    color: '#000'
                                }}
                            >
                                <Plus size={18} /> NEW ACCESS PROTOCOL
                            </motion.button>
                        </div>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
                            gap: '24px'
                        }}>
                            {roles.map(role => (
                                <motion.div
                                    key={role.id}
                                    layoutId={role.id}
                                    className="glass-card"
                                    draggable={true}
                                    onDragStart={(e) => handleDragStart(e, role.id)}
                                    onDragOver={(e) => handleDragOver(e, role.id)}
                                    onDragEnd={handleDragEnd}
                                    style={{
                                        padding: '24px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '20px',
                                        cursor: 'grab',
                                        background: draggedRoleId === role.id ? 'rgba(0,242,255,0.05)' : 'rgba(255,255,255,0.02)',
                                        border: draggedRoleId === role.id ? '2px dashed var(--accent-cyan)' : '1px solid rgba(255,255,255,0.06)',
                                        opacity: draggedRoleId === role.id ? 0.6 : 1,
                                        boxShadow: draggedRoleId === role.id ? '0 0 30px rgba(0,242,255,0.1)' : 'none'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <div>
                                            <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: 'white', letterSpacing: '-0.01em' }}>{role.name}</h3>

                                            <div style={{ marginTop: '10px' }}>
                                                {editingRankId === role.id ? (
                                                    <input
                                                        type="number"
                                                        autoFocus
                                                        value={editingRankVal}
                                                        onChange={(e) => setEditingRankVal(e.target.value)}
                                                        onBlur={() => {
                                                            const val = parseInt(editingRankVal);
                                                            if (val > 0 && val < 100) {
                                                                setRoles(roles.map(r => r.id === role.id ? { ...r, rank: val } : r));
                                                                updateRole(role.id, { rank: val });
                                                            }
                                                            setEditingRankId(null);
                                                        }}
                                                        onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                                                        style={{
                                                            width: '80px', padding: '6px 12px', borderRadius: '8px',
                                                            background: 'rgba(0,242,255,0.1)', border: '1px solid var(--accent-cyan)',
                                                            color: 'white', fontSize: '0.8rem', textAlign: 'center', outline: 'none',
                                                            fontWeight: 700
                                                        }}
                                                        min="1" max="99"
                                                    />
                                                ) : (
                                                    <div
                                                        title="Click to redefine hierarchy rank"
                                                        onClick={(e) => { e.stopPropagation(); setEditingRankId(role.id); setEditingRankVal(String(role.rank || 1)); }}
                                                        style={{
                                                            background: 'rgba(255,255,255,0.05)',
                                                            padding: '4px 14px',
                                                            borderRadius: '8px',
                                                            fontSize: '0.75rem',
                                                            cursor: 'text',
                                                            color: 'var(--accent-cyan)',
                                                            fontWeight: 800,
                                                            border: '1px solid rgba(0,242,255,0.1)',
                                                            display: 'inline-block'
                                                        }}
                                                    >
                                                        PRIORITY: {role.rank || 1}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <motion.button
                                            whileHover={{ scale: 1.1, color: '#ff4b4b' }}
                                            onClick={(e) => { e.stopPropagation(); deleteRole(role.id); }}
                                            style={{ background: 'rgba(255,75,75,0.05)', border: '1px solid rgba(255,75,75,0.1)', color: 'rgba(255,75,75,0.6)', cursor: 'pointer', padding: '8px', borderRadius: '10px' }}
                                        >
                                            <Trash2 size={18} />
                                        </motion.button>
                                    </div>

                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(2, 1fr)',
                                        gap: '10px',
                                        padding: '15px',
                                        background: 'rgba(0,0,0,0.1)',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(255,255,255,0.03)'
                                    }}>
                                        {AVAILABLE_PERMISSIONS.map(perm => (
                                            <motion.label
                                                key={perm.id}
                                                whileHover={{ background: 'rgba(255,255,255,0.03)' }}
                                                onClick={(e) => e.stopPropagation()}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                    fontSize: '0.75rem',
                                                    color: role.permissions.includes(perm.id) ? 'white' : 'var(--text-dim)',
                                                    cursor: 'pointer',
                                                    padding: '6px 8px',
                                                    borderRadius: '6px',
                                                    border: role.permissions.includes(perm.id) ? '1px solid rgba(0,242,255,0.15)' : '1px solid transparent',
                                                    transition: 'all 0.2s ease'
                                                }}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={role.permissions.includes(perm.id)}
                                                    onChange={() => togglePermission(role, perm.id)}
                                                    style={{
                                                        accentColor: 'var(--accent-cyan)',
                                                        width: '14px',
                                                        height: '14px'
                                                    }}
                                                />
                                                {perm.label}
                                            </motion.label>
                                        ))}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default AdminDashboard;
