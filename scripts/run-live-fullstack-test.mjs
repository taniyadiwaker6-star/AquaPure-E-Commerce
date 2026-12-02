/**
 * Orchestrates live Next.js Admin (port 3000) + Expo Mobile Web (port 8081)
 * inside `firebase emulators:exec`, seeds Firestore, runs Playwright Chrome E2E,
 * and cleans up child processes on exit.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve('..');
const adminDir = path.join(root, 'admin');
const mobileDir = path.join(root, 'mobile');
const scriptsDir = path.join(root, 'scripts');

function runSyncPromise(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, stdio: 'inherit', shell: true });
    p.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(' ')} exited ${code}`))
    );
  });
}

async function waitForHttp(url, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for server boot
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function killTree(pid) {
  if (!pid) return;
  try {
    spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore', shell: true });
  } catch {
    // Ignore
  }
}

async function main() {
  console.log('1) Seeding Firebase Auth & Firestore Emulator...');
  await runSyncPromise('node', ['seed-firestore.mjs', '--emulator'], scriptsDir);

  console.log('2) Building and starting Next.js Admin Dashboard on :3000...');
  await runSyncPromise('npm', ['run', 'build'], adminDir);
  const adminProc = spawn('npx', ['next', 'start', '-p', '3000'], {
    cwd: adminDir,
    stdio: 'pipe',
    shell: true,
  });

  console.log('3) Starting Expo Mobile App on :8081...');
  const mobileProc = spawn('npx', ['expo', 'start', '--web', '--port', '8081'], {
    cwd: mobileDir,
    stdio: 'pipe',
    shell: true,
  });

  try {
    await Promise.all([
      waitForHttp('http://127.0.0.1:3000'),
      waitForHttp('http://127.0.0.1:8081'),
    ]);
    console.log('4) Both Admin (:3000) and Mobile (:8081) are live! Running Playwright Chrome E2E...');
    await runSyncPromise('node', ['playwright-live-verify.mjs'], scriptsDir);
  } finally {
    killTree(adminProc.pid);
    killTree(mobileProc.pid);
  }
}

main().catch((err) => {
  console.error('❌ Full-stack live test failed:', err);
  process.exit(1);
});
