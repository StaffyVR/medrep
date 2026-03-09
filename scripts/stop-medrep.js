import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const pidFile = path.join(rootDir, 'server', '.medrep.pid');

const isWin = os.platform() === 'win32';

console.log(`\n=========================================`);
console.log(`🛑 Stopping TRIFINITY EMS System...`);
console.log(`=========================================\n`);

let stopped = false;

// 1. Try to stop via PID file
if (fs.existsSync(pidFile)) {
    try {
        const pid = fs.readFileSync(pidFile, 'utf8').trim();
        console.log(`📍 Found running system with PID: ${pid}`);

        if (isWin) {
            // Kill the process tree (Windows)
            try {
                execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' });
                console.log(`✅ System process and children terminated (Windows).`);
                stopped = true;
            } catch (e) {
                console.log(`ℹ️ Process ${pid} might already be stopped.`);
            }
        } else {
            // Kill the process group (Linux/macOS)
            try {
                // Negative PID kills the entire process group
                process.kill(-pid, 'SIGTERM');
                console.log(`✅ System process group terminated (Linux/macOS).`);
                stopped = true;
            } catch (e) {
                // Fallback to individual kill if group kill fails
                try {
                    process.kill(pid, 'SIGTERM');
                    console.log(`✅ System process terminated (Linux/macOS).`);
                    stopped = true;
                } catch (e2) {
                    console.log(`ℹ️ Process ${pid} might already be stopped.`);
                }
            }
        }

        if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
    } catch (err) {
        console.error(`❌ Error reading PID file: ${err.message}`);
    }
}

// 2. Fallback: Check common ports 5000 and 5173
if (!stopped) {
    console.log(`🔍 Checking for processes on common ports...`);
    const ports = [5000, 5173];

    for (const port of ports) {
        try {
            if (isWin) {
                const output = execSync(`netstat -ano | findstr :${port} | findstr LISTENING`, { encoding: 'utf8' });
                if (output) {
                    const lines = output.trim().split('\n');
                    for (const line of lines) {
                        const parts = line.trim().split(/\s+/);
                        const pid = parts[parts.length - 1];
                        if (pid && pid !== '0') {
                            console.log(`📍 Found process ${pid} on port ${port}. Terminating (Windows)...`);
                            execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' });
                            stopped = true;
                        }
                    }
                }
            } else {
                // Linux/macOS fallback using fuser or lsof
                try {
                    execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' });
                    console.log(`📍 Found process on port ${port}. Terminating with fuser (Linux/macOS)...`);
                    stopped = true;
                } catch (e) {
                    try {
                        execSync(`lsof -t -i:${port} | xargs kill -9`, { stdio: 'ignore' });
                        console.log(`📍 Found process on port ${port}. Terminating with lsof (Linux/macOS)...`);
                        stopped = true;
                    } catch (e2) {
                        // Port might not be in use or no process found
                    }
                }
            }
        } catch (e) {
            // Port might not be in use or command failed
        }
    }
}

if (stopped) {
    console.log(`\n🎉 TRIFINITY EMS stopped successfully.`);
} else {
    console.log(`\nℹ️ No running TRIFINITY EMS processes were found.`);
}
console.log(`=========================================\n`);
