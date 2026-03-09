import { spawn } from 'child_process';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const pidFile = path.join(rootDir, 'server', '.medrep.pid');

// Function to get local network IP address
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    const addresses = [];
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (let i = 0; i < iface.length; i++) {
            const alias = iface[i];
            if (alias.family === 'IPv4' && !alias.internal && !alias.address.startsWith('169.254')) {
                addresses.push(alias.address);
            }
        }
    }
    // Prioritize addresses starting with 192.168, 10., or 172.
    return addresses.find(ip => ip.startsWith('192.168') || ip.startsWith('10.') || ip.startsWith('172.')) || addresses[0] || 'localhost';
}

// Parse arguments
const args = process.argv.slice(2);
let host = 'localhost';
let publicIP = '127.0.0.1';
let mode = 'Local';
const isShh = args.includes('--shh');

if (args.includes('-internal')) {
    publicIP = getLocalIP();
    host = '0.0.0.0';
    mode = 'Internal (Local Network)';
} else if (args.includes('-external')) {
    publicIP = getLocalIP();
    host = '0.0.0.0';
    mode = 'External (Wide Access)';
}

// Manual host override (e.g., for AWS Elastic IP)
const hostIdx = args.indexOf('-host');
if (hostIdx !== -1 && args[hostIdx + 1]) {
    publicIP = args[hostIdx + 1];
    host = '0.0.0.0'; // Bind to all interfaces if a host is specified
    mode = 'Manual (Custom Host/IP)';
}

// Handle --shh (Background Mode)
if (isShh && !process.env.__SHH_ACTIVE) {
    console.log(`\n🤫 Shh! Starting TRIFINITY EMS in background mode...`);
    console.log(`   You can safely close this terminal once the system is up.`);

    // On Linux/macOS, we use detached: true and stdio: ignore.
    // We also want to ensure the child is in its own process group.
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args.filter(a => a !== '--shh')], {
        detached: true,
        stdio: 'ignore',
        env: { ...process.env, __SHH_ACTIVE: 'true' },
        // On Windows, detached: true is enough. On Linux, it puts it in a new session.
    });

    // Write PID file for the background process
    fs.writeFileSync(pidFile, child.pid.toString());

    child.unref();
    process.exit(0);
}

// Cleanup PID file on exit if not in background mode
if (!isShh) {
    process.on('SIGINT', () => {
        if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
        process.exit();
    });
}

console.log(`\n=========================================`);
console.log(`🚀 TRIFINITY EMS System Starting...${isShh ? ' (Background Mode)' : ''}`);
console.log(`📡 Mode: ${mode}`);
console.log(`🔗 IP: ${publicIP}`);
console.log(`=========================================\n`);

// Environment variables for the processes
const env = {
    ...process.env,
    VITE_API_BASE_URL: `http://${publicIP}:5000`,
    PORT: '5000'
};

// Launch using concurrently
console.log(`🚀 Launching services...\n`);

const child = spawn('npx', [
    'concurrently',
    `\"vite --host ${host}\"`,
    '\"node server/index.cjs\"'
], {
    cwd: rootDir,
    stdio: isShh ? 'ignore' : 'inherit',
    env: env,
    shell: true
});

child.on('error', (err) => {
    console.error('Failed to start processes:', err);
});
