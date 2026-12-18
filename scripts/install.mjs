#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { spawn } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

function randomHex(bytes = 48) {
  return crypto.randomBytes(bytes).toString('hex');
}

function randomPassword(bytes = 18) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function runCmd(cmd, args, cwd = ROOT_DIR) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: 'inherit', shell: false });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

async function ask(rl, label, defaultValue = '') {
  const suffix = defaultValue ? ` [${defaultValue}]` : '';
  const answer = (await rl.question(`${label}${suffix}: `)).trim();
  return answer || defaultValue;
}

async function askYesNo(rl, label, defaultYes = true) {
  const hint = defaultYes ? 'Y/n' : 'y/N';
  const answer = (await rl.question(`${label} (${hint}): `)).trim().toLowerCase();
  if (!answer) return defaultYes;
  return answer === 'y' || answer === 'yes';
}

async function waitForHealth(port, attempts = 20) {
  const url = `http://127.0.0.1:${port}/api/health`;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Retry until server is ready
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Health check did not respond at ${url}`);
}

async function main() {
  const rl = createInterface({ input, output });

  try {
    console.log('\n==============================================================');
    console.log('  The Heroes Faith Gospel Church Inc — Installation Wizard');
    console.log('==============================================================\n');

    let existingEnv = false;
    try {
      await fs.access(ENV_PATH);
      existingEnv = true;
    } catch {
      existingEnv = false;
    }

    if (existingEnv) {
      const overwrite = await askYesNo(
        rl,
        '.env already exists. Back it up to .env.bak and reconfigure?',
        false
      );
      if (!overwrite) {
        console.log('\nKeeping existing .env. Exiting wizard.');
        return;
      }
      await fs.copyFile(ENV_PATH, `${ENV_PATH}.bak`);
      console.log('Backed up existing .env -> .env.bak\n');
    }

    console.log('Select deployment mode:');
    console.log('  1) Docker Compose (VPS / Production or Local Docker) [Recommended]');
    console.log('  2) Bare-Metal Node.js + MySQL (PM2 / systemd)');
    console.log('  3) Build Tanzahost deployment archive (church-deploy.zip)\n');

    const modeChoice = await ask(rl, 'Mode (1, 2, or 3)', '1');
    const mode = modeChoice === '2' ? 'baremetal' : modeChoice === '3' ? 'tanzahost' : 'docker';

    console.log('\n--- 1. Site & Server Configuration ---');
    const port = await ask(rl, 'App Port', '4030');
    const siteUrl = await ask(rl, 'Public Site URL (e.g. https://heroesfaithgospel.org or http://localhost:4030)', `http://localhost:${port}`);
    const defaultOrigin = siteUrl.replace(/\/+$/, '');
    const clientOrigin = await ask(rl, 'Allowed CORS Origin(s) (comma-separated)', defaultOrigin);
    const isHttps = siteUrl.startsWith('https://');
    const cookieSecure = await askYesNo(rl, 'Use Secure HTTPS-only cookies (COOKIE_SECURE)?', isHttps);

    console.log('\n--- 2. Staff CMS Admin Account ---');
    const adminName = await ask(rl, 'Admin Display Name', 'The Heroes Faith Gospel Church Inc');
    const adminEmail = await ask(rl, 'Admin Login Email', 'admin@heroesfaithgospel.org');
    const adminPassword = await ask(rl, 'Admin Password (leave blank to auto-generate)', randomPassword(14));

    if (mode === 'tanzahost') {
      console.log('\n--- 3. Tanzahost Variables & Archive ---');
      const sessionSecret = randomHex(48);
      console.log('\nSet these environment variables in your Tanzahost app dashboard:');
      console.log(`  NODE_ENV=production`);
      console.log(`  COOKIE_SECURE=${cookieSecure ? 'true' : 'false'}`);
      console.log(`  CLIENT_ORIGIN=${clientOrigin}`);
      console.log(`  SITE_URL=${siteUrl}`);
      console.log(`  SESSION_SECRET=${sessionSecret}`);
      console.log(`  ADMIN_NAME=${adminName}`);
      console.log(`  ADMIN_EMAIL=${adminEmail}`);
      console.log(`  ADMIN_PASSWORD=${adminPassword}`);
      console.log('  (Attach a Tanzahost MySQL 8.4 database for automatic DB_* variables)\n');

      const buildZip = await askYesNo(rl, 'Build frontend and create church-deploy.zip now?', true);
      if (buildZip) {
        await runCmd('npm', ['run', 'build']);
        await runCmd('zip', [
          '-r',
          'church-deploy.zip',
          'package.json',
          'package-lock.json',
          'index.html',
          'vite.config.js',
          'src',
          'server',
          'public',
          'dist',
        ]);
        console.log('\nCreated church-deploy.zip ready for Tanzahost upload.');
      }
      return;
    }

    console.log('\n--- 3. MySQL 8.4 Database Configuration ---');
    const defaultDbHost = mode === 'docker' ? 'db' : '127.0.0.1';
    const mysqlHost = await ask(rl, 'MySQL Host', defaultDbHost);
    const mysqlPort = await ask(rl, 'MySQL Port', '3306');
    const mysqlDatabase = await ask(rl, 'MySQL Database Name', 'grace_harbor_church');
    const mysqlUser = await ask(rl, 'MySQL App User', 'church_user');
    const mysqlPassword = await ask(rl, 'MySQL App Password (leave blank to auto-generate)', randomPassword(18));
    const mysqlRootPassword =
      mode === 'docker'
        ? await ask(rl, 'MySQL Root Password (leave blank to auto-generate)', randomPassword(20))
        : '';
    const mysqlSsl = await askYesNo(rl, 'Require MySQL SSL (MYSQL_SSL)?', false);
    const sessionSecret = randomHex(48);

    const envLines = [
      `PORT=${port}`,
      `NODE_ENV=production`,
      `COOKIE_SECURE=${cookieSecure ? 'true' : 'false'}`,
      `CLIENT_ORIGIN=${clientOrigin}`,
      `SITE_URL=${siteUrl}`,
      '',
      `MYSQL_HOST=${mysqlHost}`,
      `MYSQL_PORT=${mysqlPort}`,
      `MYSQL_USER=${mysqlUser}`,
      `MYSQL_PASSWORD=${mysqlPassword}`,
      ...(mysqlRootPassword ? [`MYSQL_ROOT_PASSWORD=${mysqlRootPassword}`] : []),
      `MYSQL_DATABASE=${mysqlDatabase}`,
      `MYSQL_SSL=${mysqlSsl ? 'true' : 'false'}`,
      '',
      `SESSION_SECRET=${sessionSecret}`,
      '',
      `ADMIN_NAME=${adminName}`,
      `ADMIN_EMAIL=${adminEmail}`,
      `ADMIN_PASSWORD=${adminPassword}`,
      '',
    ];

    await fs.writeFile(ENV_PATH, envLines.join('\n'), { mode: 0o600 });
    console.log(`\nWrote ${ENV_PATH} (permissions 600).`);

    const runBuild = await askYesNo(rl, 'Install dependencies (npm ci) and build frontend (npm run build)?', true);
    if (runBuild) {
      await runCmd('npm', ['ci']);
      await runCmd('npm', ['run', 'build']);
    }

    if (mode === 'docker') {
      const startDocker = await askYesNo(rl, 'Start Docker containers now (docker compose up -d --build)?', true);
      if (startDocker) {
        await runCmd('docker', ['compose', 'up', '-d', '--build']);
        console.log(`\nWaiting for http://127.0.0.1:${port}/api/health ...`);
        const health = await waitForHealth(port);
        console.log('Health check passed:', JSON.stringify(health));
      }
    } else {
      console.log('\nBare-metal setup complete. Start the server with:');
      console.log('  npm start');
      console.log('or with PM2:');
      console.log('  pm2 start server/index.js --name church-app && pm2 save');
    }

    console.log('\n--- Summary ---');
    console.log(`  Site URL:    ${siteUrl}`);
    console.log(`  CMS Login:   ${siteUrl.replace(/\/+$/, '')}/admin/login`);
    console.log(`  Admin Email: ${adminEmail}`);
    console.log(`  Admin Pass:  ${adminPassword}`);
    console.log('==============================================================\n');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('\n[Installer Error]', err.message);
  process.exit(1);
});
