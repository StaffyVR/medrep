require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs-extra');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, 'data', 'reports.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const ROLES_FILE = path.join(__dirname, 'data', 'roles.json');
const JWT_SECRET = process.env.JWT_SECRET || 'dev_local_secret';
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
    console.error("CRITICAL: JWT_SECRET environment variable is missing!");
}

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));

// Logger middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Helper to read data
const readData = async (file) => {
    try {
        if (!await fs.exists(file)) {
            await fs.ensureDir(path.dirname(file));
            await fs.writeJson(file, []);
            return [];
        }
        return await fs.readJson(file);
    } catch (err) {
        console.error(`Error reading ${file}:`, err);
        return [];
    }
};

// Helper to write data
const writeData = async (file, data) => {
    try {
        await fs.writeJson(file, data, { spaces: 2 });
    } catch (err) {
        console.error(`Error writing ${file}:`, err);
        throw err;
    }
};

// Initialize Roles if not exists
const initRoles = async () => {
    const roles = await readData(ROLES_FILE);
    if (roles.length === 0) {
        const defaultRoles = [
            { id: 'role_viewer', name: 'VIEWER', rank: 1, permissions: ['reports:search'] }
        ];
        await writeData(ROLES_FILE, defaultRoles);
        console.log("Default roles initialized.");
    }
};

// Initialize Admin if not exists
const initAdmin = async () => {
    await initRoles();
    const users = await readData(USERS_FILE);
    const adminExists = users.find(u => u.username === 'admin');

    // Default hash for "0000"
    const adminHash = '$2b$10$Bzig2AQ7FL/bEvxVZjZBLe2Djx7v0G3ZiuVFfxtTDbXX3f1Cu5vNi';

    if (!adminExists) {
        users.push({
            id: 'admin_1',
            username: 'admin',
            password: adminHash,
            role: 'SUPERADMIN',
            status: 'APPROVED',
            createdAt: new Date().toISOString()
        });
        await writeData(USERS_FILE, users);
        console.log("Admin account initialized with default '0000' hash.");
    }
};

initAdmin();

// Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'No token provided' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid or expired token' });
        req.user = user;
        next();
    });
};

const authorizePermission = (permission) => {
    return async (req, res, next) => {
        if (req.user.username === 'admin') return next();

        const roles = await readData(ROLES_FILE);
        const userRole = roles.find(r => r.name === req.user.role);

        if (!userRole || !userRole.permissions.includes(permission)) {
            return res.status(403).json({ message: `Access denied: missing permission ${permission}` });
        }
        next();
    };
};

const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (req.user.username === 'admin') return next();
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied: insufficient permissions' });
        }
        next();
    };
};

// Auth Endpoints
app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const users = await readData(USERS_FILE);
        const user = users.find(u => u.username === req.user.username);

        if (!user || user.status !== 'APPROVED') {
            return res.status(403).json({ message: 'Account not active' });
        }

        const roles = await readData(ROLES_FILE);
        const userRole = roles.find(r => r.name === user.role);

        // Hardcoded admin permissions
        const permissions = user.username === 'admin'
            ? ['reports:search', 'reports:create', 'reports:edit', 'reports:delete', 'reports:temp_save', 'reports:view_others', 'reports:view_higher', 'admin:manage_users', 'admin:manage_roles']
            : (userRole ? userRole.permissions : []);

        res.json({
            id: user.id,
            username: user.username,
            role: user.username === 'admin' ? 'SUPERADMIN' : user.role,
            profilePic: user.profilePic || '',
            permissions
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch session', error: err.message });
    }
});

app.patch('/api/auth/profile-avatar', authenticateToken, async (req, res) => {
    try {
        const { profilePic } = req.body;
        const users = await readData(USERS_FILE);
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({ message: 'User not found' });
        }

        users[userIndex].profilePic = profilePic;
        users[userIndex].updatedAt = new Date().toISOString();

        await writeData(USERS_FILE, users);
        res.json({ message: 'Avatar updated successfully', profilePic });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update avatar', error: err.message });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = await readData(USERS_FILE);

        if (users.find(u => u.username === username)) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: Math.random().toString(36).substr(2, 9),
            username,
            password: hashedPassword,
            role: 'VIEWER', // Default role
            status: 'PENDING', // Awaiting admin approval
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        await writeData(USERS_FILE, users);
        res.status(201).json({ message: 'User registered, awaiting approval' });
    } catch (err) {
        res.status(500).json({ message: 'Registration failed', error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = await readData(USERS_FILE);
        const user = users.find(u => u.username === username);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        if (user.status !== 'APPROVED') {
            return res.status(403).json({ message: 'Account pending approval' });
        }

        const roles = await readData(ROLES_FILE);
        const userRole = roles.find(r => r.name === user.role);

        // Hardcoded admin permissions
        const permissions = user.username === 'admin'
            ? ['reports:search', 'reports:create', 'reports:edit', 'reports:delete', 'reports:temp_save', 'reports:view_others', 'reports:view_higher', 'admin:manage_users', 'admin:manage_roles']
            : (userRole ? userRole.permissions : []);

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.username === 'admin' ? 'SUPERADMIN' : user.role, permissions },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.username === 'admin' ? 'SUPERADMIN' : user.role,
                profilePic: user.profilePic || '',
                permissions
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Login failed', error: err.message });
    }
});

app.patch('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const users = await readData(USERS_FILE);
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = users[userIndex];

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect current password' });
        }

        // Hash and save new password
        user.password = await bcrypt.hash(newPassword, 10);
        user.updatedAt = new Date().toISOString();

        await writeData(USERS_FILE, users);
        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update profile', error: err.message });
    }
});

// Admin User Management Endpoints
app.get('/api/admin/users', authenticateToken, authorizePermission('admin:manage_users'), async (req, res) => {
    const users = await readData(USERS_FILE);
    // Don't send passwords
    const sanitizedUsers = users.map(({ password, ...u }) => u);
    res.json(sanitizedUsers);
});

app.patch('/api/admin/users/:id', authenticateToken, authorizePermission('admin:manage_users'), async (req, res) => {
    try {
        const users = await readData(USERS_FILE);
        const index = users.findIndex(u => u.id === req.params.id);

        if (index >= 0) {
            // Prevent changing own role or status for the primary admin if needed
            let updateData = { ...req.body };
            if (updateData.password) {
                updateData.password = await bcrypt.hash(updateData.password, 10);
            }
            users[index] = { ...users[index], ...updateData };
            await writeData(USERS_FILE, users);
            const { password, ...updatedUser } = users[index];
            res.json(updatedUser);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Update failed', error: err.message });
    }
});

app.delete('/api/admin/users/:id', authenticateToken, authorizePermission('admin:manage_users'), async (req, res) => {
    try {
        const users = await readData(USERS_FILE);
        const userToDelete = users.find(u => u.id === req.params.id);

        if (!userToDelete) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Prevent deleting the primary admin
        if (userToDelete.username === 'admin') {
            return res.status(403).json({ message: 'Cannot delete primary admin account' });
        }

        const filteredUsers = users.filter(u => u.id !== req.params.id);
        await writeData(USERS_FILE, filteredUsers);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Delete failed', error: err.message });
    }
});

// Admin Roles Management Endpoints
app.get('/api/admin/roles', authenticateToken, authorizePermission('admin:manage_roles'), async (req, res) => {
    const roles = await readData(ROLES_FILE);
    res.json(roles);
});

app.post('/api/admin/roles', authenticateToken, authorizePermission('admin:manage_roles'), async (req, res) => {
    try {
        const roles = await readData(ROLES_FILE);
        const newRole = {
            id: Math.random().toString(36).substr(2, 9),
            ...req.body
        };
        roles.push(newRole);
        await writeData(ROLES_FILE, roles);
        res.status(201).json(newRole);
    } catch (err) {
        res.status(500).json({ message: 'Role creation failed', error: err.message });
    }
});

app.patch('/api/admin/roles/:id', authenticateToken, authorizePermission('admin:manage_roles'), async (req, res) => {
    try {
        const roles = await readData(ROLES_FILE);
        const index = roles.findIndex(r => r.id === req.params.id);
        if (index >= 0) {
            roles[index] = { ...roles[index], ...req.body };
            await writeData(ROLES_FILE, roles);
            res.json(roles[index]);
        } else {
            res.status(404).json({ message: 'Role not found' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Update failed', error: err.message });
    }
});

app.delete('/api/admin/roles/:id', authenticateToken, authorizePermission('admin:manage_roles'), async (req, res) => {
    try {
        const roles = await readData(ROLES_FILE);
        const filtered = roles.filter(r => r.id !== req.params.id);
        await writeData(ROLES_FILE, filtered);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Delete failed', error: err.message });
    }
});

app.put('/api/admin/roles/reorder', authenticateToken, authorizePermission('admin:manage_roles'), async (req, res) => {
    try {
        const { roleIds } = req.body;
        const roles = await readData(ROLES_FILE);

        const updatedRoles = roles.map(role => {
            if (role.name === 'ADMIN') return { ...role, rank: 100 };
            const index = roleIds.indexOf(role.id);
            if (index !== -1) {
                return { ...role, rank: 99 - index };
            }
            return role;
        });

        updatedRoles.sort((a, b) => b.rank - a.rank);

        await writeData(ROLES_FILE, updatedRoles);
        res.json(updatedRoles);
    } catch (err) {
        res.status(500).json({ message: 'Reorder failed', error: err.message });
    }
});

// Report Endpoints (Protected with permission-based checks)
app.get('/api/reports', authenticateToken, async (req, res) => {
    try {
        const reports = await readData(DATA_FILE);
        const users = await readData(USERS_FILE);

        // Join author profiles
        const reportsWithProfiles = reports.map(r => {
            const authorData = users.find(u => u.username === r.author);
            return {
                ...r,
                authorProfilePic: authorData ? (authorData.profilePic || '') : ''
            };
        });

        if (req.user.username === 'admin') {
            const sorted = [
                ...reportsWithProfiles.filter(r => r.author === req.user.username),
                ...reportsWithProfiles.filter(r => r.author !== req.user.username)
            ];
            return res.json(sorted);
        }

        const roles = await readData(ROLES_FILE);
        const userRole = roles.find(r => r.name === req.user.role);
        const userRank = userRole?.rank || 1;
        const canViewLower = req.user.permissions.includes('reports:view_others');
        const canViewHigher = req.user.permissions.includes('reports:view_higher');

        const passes = (r) => {
            if (r.author === req.user.username) return true;

            const authorData = users.find(u => u.username === r.author);
            const authorRoleObj = roles.find(ur => ur.name === (authorData ? authorData.role : null));
            const authorRank = authorRoleObj ? (authorRoleObj.rank || 1) : 1;

            if (canViewLower && authorRank < userRank) return true;
            if (canViewHigher && authorRank <= userRank) return true;

            return false;
        };

        const filteredReports = reportsWithProfiles.filter(passes);

        // Own reports first
        const sorted = [
            ...filteredReports.filter(r => r.author === req.user.username),
            ...filteredReports.filter(r => r.author !== req.user.username)
        ];

        res.json(sorted);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch reports', error: err.message });
    }
});

app.get('/api/reports/:id', authenticateToken, async (req, res) => {
    try {
        const reports = await readData(DATA_FILE);
        const users = await readData(USERS_FILE);
        const report = reports.find(r => r.id === req.params.id);

        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }

        const reportWithProfile = (() => {
            const authorData = users.find(u => u.username === report.author);
            return {
                ...report,
                authorProfilePic: authorData ? (authorData.profilePic || '') : ''
            };
        })();

        if (req.user.username === 'admin' || report.author === req.user.username) {
            return res.json(reportWithProfile);
        }

        const roles = await readData(ROLES_FILE);
        const userRole = roles.find(r => r.name === req.user.role);

        const userRank = userRole?.rank || 1;

        const canViewLower = req.user.permissions.includes('reports:view_others');
        const canViewHigher = req.user.permissions.includes('reports:view_higher');

        const authorUser = users.find(u => u.username === report.author);
        const authorRoleObj = roles.find(ur => ur.name === (authorUser ? authorUser.role : null));
        const authorRank = authorRoleObj ? (authorRoleObj.rank || 1) : 1;

        if ((canViewLower && authorRank < userRank) || (canViewHigher && authorRank <= userRank)) {
            return res.json(report);
        }

        res.status(403).json({ message: 'Access denied: insufficient rank to view this report' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch report', error: err.message });
    }
});

app.get('/api/view/:id', async (req, res) => {
    try {
        const reports = await readData(DATA_FILE);
        const users = await readData(USERS_FILE);
        const report = reports.find(r => r.id === req.params.id);

        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }

        const reportWithProfile = (() => {
            const authorData = users.find(u => u.username === report.author);
            return {
                ...report,
                authorProfilePic: authorData ? (authorData.profilePic || '') : ''
            };
        })();

        res.json(reportWithProfile);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch report', error: err.message });
    }
});

app.post('/api/reports', authenticateToken, authorizePermission('reports:create'), async (req, res) => {
    try {
        const status = req.body.status;
        if (status === 'TEMP' && req.user.username !== 'admin' && !req.user.permissions.includes('reports:temp_save')) {
            return res.status(403).json({ message: 'Access denied: missing permission reports:temp_save' });
        }

        const reports = await readData(DATA_FILE);
        const newReport = {
            ...req.body,
            id: Math.random().toString(36).substr(2, 9),
            author: req.user.username,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        reports.push(newReport);
        await writeData(DATA_FILE, reports);
        res.status(201).json(newReport);
    } catch (err) {
        res.status(500).json({ message: 'Failed to save report', error: err.message });
    }
});

app.patch('/api/reports/:id', authenticateToken, authorizePermission('reports:edit'), async (req, res) => {
    try {
        const status = req.body.status;
        if (status === 'TEMP' && req.user.username !== 'admin' && !req.user.permissions.includes('reports:temp_save')) {
            return res.status(403).json({ message: 'Access denied: missing permission reports:temp_save' });
        }

        const reports = await readData(DATA_FILE);
        const index = reports.findIndex(r => r.id === req.params.id);
        if (index >= 0) {
            reports[index] = {
                ...reports[index],
                ...req.body,
                updatedAt: new Date().toISOString()
            };
            await writeData(DATA_FILE, reports);
            res.json(reports[index]);
        } else {
            res.status(404).json({ message: 'Report not found' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Failed to update report', error: err.message });
    }
});

app.delete('/api/reports/:id', authenticateToken, authorizePermission('reports:delete'), async (req, res) => {
    try {
        const reports = await readData(DATA_FILE);
        const filtered = reports.filter(r => r.id !== req.params.id);
        await writeData(DATA_FILE, filtered);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete report', error: err.message });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRIFINITY EMS Server running on port ${PORT} (0.0.0.0)`);
});
