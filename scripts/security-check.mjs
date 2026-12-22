import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

const PORT = Number(process.env.SECURITY_TEST_PORT) || 5200 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;

let failures = 0;
let checks = 0;
function check(condition, label, detail = '') {
  checks += 1;
  if (condition) {
    console.log(`ok ${checks} - ${label}`);
  } else {
    failures += 1;
    console.error(`FAIL ${checks} - ${label}${detail ? ` (${detail})` : ''}`);
  }
}

function raw({ path = '/', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(
      { host: '127.0.0.1', port: PORT, path, headers },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () =>
          resolve({ status: res.statusCode, headers: res.headers, body }),
        );
      },
    );
    req.on('error', reject);
    req.end();
  });
}

async function waitForServer() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const response = await fetch(BASE, { redirect: 'manual' });
      if (response.ok) return;
    } catch {
      /* retry */
    }
    await delay(100);
  }
  throw new Error('server did not start');
}

const child = spawn(process.execPath, ['serve.mjs'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (chunk) => {
  serverLog += chunk;
});
child.stderr.on('data', (chunk) => {
  serverLog += chunk;
});

try {
  await waitForServer();

  const home = await raw({
    path: '/',
    headers: { Host: `127.0.0.1:${PORT}` },
  });
  check(home.status === 200, 'index is served over loopback');
  check(
    /default-src 'self'/.test(home.headers['content-security-policy'] ?? ''),
    'CSP is present',
  );
  check(
    home.headers['x-frame-options'] === 'DENY',
    'X-Frame-Options: DENY',
  );
  check(
    home.headers['x-content-type-options'] === 'nosniff',
    'X-Content-Type-Options: nosniff',
  );
  check(
    home.headers['referrer-policy'] === 'no-referrer',
    'Referrer-Policy: no-referrer',
  );
  check(
    !home.headers['access-control-allow-origin'],
    'no wildcard CORS header',
  );

  for (const path of ['/.sakana/history.jsonl', '/.gitignore', '/.env']) {
    const response = await raw({
      path,
      headers: { Host: `127.0.0.1:${PORT}` },
    });
    check(response.status === 403, `dotfile is blocked: ${path}`);
  }

  const traversal = await raw({
    path: '/../etc/passwd',
    headers: { Host: `127.0.0.1:${PORT}` },
  });
  check(
    traversal.status === 403 || traversal.status === 404,
    'path traversal is rejected',
  );

  const forgedHost = await raw({
    path: '/',
    headers: { Host: 'evil.example' },
  });
  check(forgedHost.status === 403, 'forged Host is rejected');

  const js = await raw({
    path: '/src/app.js',
    headers: { Host: `127.0.0.1:${PORT}` },
  });
  check(js.status === 200, 'module is served');
  check(
    /javascript/.test(js.headers['content-type'] ?? ''),
    'module has a JavaScript content type',
  );

  check(
    home.body.includes('Content-Security-Policy'),
    'HTML also carries a CSP meta tag',
  );
} catch (error) {
  failures += 1;
  console.error(`FAIL - security check could not run: ${error.message}`);
} finally {
  child.kill('SIGTERM');
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    delay(1500),
  ]);
  if (!child.killed) child.kill('SIGKILL');
}

if (failures) {
  console.error(`\n${failures} security check(s) failed.`);
  if (serverLog) console.error(serverLog);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${checks} security checks passed.`);
}
