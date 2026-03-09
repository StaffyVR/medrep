// TRIFINITY EMS v2.5.1 - Liquid Glass Design System
import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FilePlus,
  Users,
  User as UserIcon,
  Activity,
  LogOut,
  ShieldAlert,
  FileText
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import ReportWizard from './components/ReportWizard';
import ReportDetail from './components/ReportDetail';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import AdminDashboard from './components/admin/AdminDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './components/Notification';
import { ModalProvider } from './components/Modal';
import Profile from './components/Profile';
import MyReports from './components/MyReports';
import OtherReports from './components/OtherReports';

const Navigation = () => {
  const location = useLocation();
  const { user, logout, hasPermission } = useAuth();

  if (!user) return null;

  const canAccessAdmin = hasPermission('admin:manage_users') || hasPermission('admin:manage_roles');

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard', permission: null },
    { path: '/my-reports', icon: <FileText size={20} />, label: 'Personal Gallery', permission: null },
    { path: '/other-reports', icon: <Users size={20} />, label: 'Staff Archives', permission: 'reports:view_others' },
    { path: '/create', icon: <FilePlus size={20} />, label: 'Initiate Report', permission: 'reports:create' },
    { path: '/admin', icon: <ShieldAlert size={20} />, label: 'System Admin', permission: canAccessAdmin ? null : 'hide_admin_link' },
  ];

  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <nav
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      className={`glass-panel app-nav ${isExpanded ? 'expanded' : ''}`}
      style={{
        position: 'fixed',
        left: '20px',
        top: '50%',
        transform: 'translateY(-50%)',
        width: isExpanded ? '260px' : '80px',
        padding: '30px 0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: isExpanded ? 'flex-start' : 'center',
        gap: '25px',
        zIndex: 100,
        transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        overflow: 'hidden',
        boxShadow: isExpanded ? '20px 0 50px rgba(0,0,0,0.3)' : 'none'
      }}
    >
      <div style={{
        color: 'var(--accent-cyan)',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        paddingLeft: isExpanded ? '25px' : '0'
      }}>
        <Activity size={32} />
        {isExpanded && <span style={{ fontWeight: 800, fontSize: '1.4rem', letterSpacing: '0.1em' }} className="gradient-text">MEDREP</span>}
      </div>

      {navItems.filter(item => {
        if (item.path === '/admin') return canAccessAdmin;
        return !item.permission || hasPermission(item.permission);
      }).map((item) => (
        <Link
          key={item.path}
          to={item.path}
          style={{ textDecoration: 'none', width: '100%' }}
        >
          <motion.div
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            style={{
              color: location.pathname === item.path ? 'var(--accent-cyan)' : 'var(--text-dim)',
              padding: '12px 25px',
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              width: '100%',
              background: location.pathname === item.path ? 'rgba(0, 255, 255, 0.08)' : 'transparent',
              borderLeft: location.pathname === item.path ? '3px solid var(--accent-cyan)' : '3px solid transparent',
              transition: 'all 0.3s'
            }}
            whileHover={{
              background: 'rgba(255, 255, 255, 0.05)',
              x: 5,
              color: 'white'
            }}
            whileTap={{ scale: 0.98 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', minWidth: '30px', justifyContent: 'center' }}>
              {item.icon}
            </div>
            {isExpanded && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                style={{ fontSize: '0.95rem', fontWeight: 500, whiteSpace: 'nowrap' }}
              >
                {item.label}
              </motion.span>
            )}
          </motion.div>
        </Link>
      ))}

      <div style={{ marginTop: 'auto', width: '100%' }}>
        <button
          onClick={logout}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-dim)',
            cursor: 'pointer',
            padding: '15px 25px',
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            width: '100%',
            transition: 'color 0.3s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ff4b4b'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-dim)'}
        >
          <div style={{ display: 'flex', alignItems: 'center', minWidth: '30px', justifyContent: 'center' }}>
            <LogOut size={20} />
          </div>
          {isExpanded && <span className="nav-text" style={{ fontSize: '0.95rem' }}>Disconnect</span>}
        </button>
      </div>
    </nav>
  );
};

const Header = () => {
  const { user } = useAuth();
  return (
    <header className="app-header" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      padding: '20px 40px 20px 120px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      zIndex: 90
    }}>
      <div className="header-logo">
        <h2 className="gradient-text" style={{ fontSize: '1.2rem', letterSpacing: '0.1em' }}>TRIFINITY EMS</h2>
      </div>
      {user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.username}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', textTransform: 'uppercase' }}>
              {user.role} ACCESS
            </div>
          </div>
          <Link to="/profile" className="glass-card" style={{ padding: '4px', borderRadius: '50%', color: 'inherit', display: 'flex', overflow: 'hidden', width: '36px', height: '36px', alignItems: 'center', justifyContent: 'center' }}>
            {user.profilePic ? (
              <img src={user.profilePic} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
            ) : (
              <UserIcon size={20} />
            )}
          </Link>
        </div>
      )}
    </header>
  );
};

const ProtectedRouteAdmin = ({ children }) => {
  const { user, loading, hasPermission } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;

  // Requires either manage_users or manage_roles
  if (!hasPermission('admin:manage_users') && !hasPermission('admin:manage_roles')) {
    return <Navigate to="/" />;
  }
  return children;
};

const ProtectedRoute = ({ children, permission }) => {
  const { user, loading, hasPermission } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (permission && !hasPermission(permission)) return <Navigate to="/" />;

  return children;
};

function AppContent() {
  const location = useLocation();
  const isSharedView = location.pathname.startsWith('/view/');

  return (
    <>
      <div className="bg-container">
        <div className="bg-shape shape-1" />
        <div className="bg-shape shape-2" />
        <div className="bg-shape shape-3" />
      </div>

      {!isSharedView && <Navigation />}
      <Header />

      <main className={`app-main ${isSharedView ? 'shared-view' : ''}`} style={{
        paddingLeft: isSharedView ? '40px' : '120px',
        paddingTop: '100px',
        minHeight: '100vh',
        paddingRight: isSharedView ? '40px' : '40px'
      }}>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/create" element={
              <ProtectedRoute permission="reports:create">
                <ReportWizard />
              </ProtectedRoute>
            } />
            <Route path="/edit/:id" element={
              <ProtectedRoute permission="reports:edit">
                <ReportWizard />
              </ProtectedRoute>
            } />
            <Route path="/edit/:id" element={
              <ProtectedRoute permission="reports:edit">
                <ReportWizard />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <ProtectedRouteAdmin>
                <AdminDashboard />
              </ProtectedRouteAdmin>
            } />
            <Route path="/report/:id" element={
              <ProtectedRoute>
                <ReportDetail adminMode={true} />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            <Route path="/my-reports" element={
              <ProtectedRoute>
                <MyReports />
              </ProtectedRoute>
            } />
            <Route path="/other-reports" element={
              <ProtectedRoute>
                <OtherReports />
              </ProtectedRoute>
            } />
            <Route path="/view/:id" element={<ReportDetail adminMode={false} />} />
          </Routes>
        </AnimatePresence>
      </main>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <ModalProvider>
          <AppContent />
        </ModalProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
