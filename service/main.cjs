// Reads your Vibe allowance from vibe-acp. It sends no prompt, so a read is free.
const http = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const localBin = path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'vibe-acp.exe' : 'vibe-acp');

// OpenChamber starts services without DBUS_SESSION_BUS_ADDRESS. On Linux, Vibe needs it to reach the
// keyring where `vibe --setup` saves the key.
function vibeEnv(env = process.env, platform = process.platform, uid = process.getuid?.()) {
  if (platform !== 'linux' || env.DBUS_SESSION_BUS_ADDRESS) return env;
  const bus = `${env.XDG_RUNTIME_DIR || `/run/user/${uid}`}/bus`;
  return { ...env, DBUS_SESSION_BUS_ADDRESS: `unix:path=${bus}` };
}

function readAccount(timeoutMs = 20_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(fs.existsSync(localBin) ? localBin : 'vibe-acp', [], {
      cwd: os.tmpdir(),
      env: vibeEnv(),
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
    });
    let done = false;
    const finish = (error, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      // vibe-acp.exe is a launcher on Windows; killing it alone leaves its Python child running.
      if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true });
      else child.kill();
      if (error) reject(error);
      else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error('vibe-acp did not answer in time')), timeoutMs);
    const send = (id, method, params) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    child.on('error', (error) => finish(error));
    child.on('exit', (code) => finish(new Error(`vibe-acp exited (${code})`)));
    child.stdin.on('error', () => {});

    let buffer = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      const lines = (buffer + chunk).split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        let message;
        try { message = JSON.parse(line); } catch { continue; }
        if (message.method || message.id === undefined) continue;
        if (message.error) return finish(new Error(message.error.message));
        if (message.id === 1) send(2, 'session/new', { cwd: os.tmpdir(), mcpServers: [] });
        else if (message.id === 2) send(3, '_account/read', { sessionId: message.result.sessionId });
        else if (message.id === 3) return finish(null, message.result);
      }
    });
    send(1, 'initialize', { protocolVersion: 1, clientCapabilities: {} });
  });
}

// Always configured: otherwise OpenChamber hides our message behind "add credentials in Providers".
const failure = (error) => ({ ok: false, configured: true, error, usage: null });
const SIGNED_OUT = 'Vibe is not signed in. Run: vibe --setup';
const STATUS_ERRORS = {
  missing_key: SIGNED_OUT,
  unauthorized: 'Mistral rejected the Vibe key. Run: vibe --setup',
  unavailable: 'Vibe could not read the account from Mistral. Try again later.',
};

function toUsage(account) {
  if (account?.status !== 'ready') return failure(STATUS_ERRORS[account?.status] ?? SIGNED_OUT);
  if (account.plan?.kind !== 'chat') return failure('This Vibe plan has no allowance to show.');
  const used = account.budget?.usagePercentage;
  if (typeof used !== 'number') return failure('Vibe reports no usage for this account.');
  const toWindow = (percent, resetsAt, windowSeconds) => {
    const reset = Date.parse(resetsAt ?? '');
    return { usedPercent: Math.min(100, Math.max(0, percent)), windowSeconds, resetAt: Number.isNaN(reset) ? null : reset };
  };
  const week = account.budget.windows?.find((window) => window.name === 'week');
  return {
    ok: true,
    configured: true,
    planLabel: { true: 'Pay-as-you-go on', false: 'Pay-as-you-go off' }[account.budget.paygEnabled],
    usage: {
      windows: {
        ...(week && { weekly: toWindow(week.usagePercentage, week.resetsAt, 7 * 24 * 3600) }),
        monthly: toWindow(used, account.budget.resetAt, null),
      },
    },
  };
}

async function readUsage() {
  try {
    return toUsage(await readAccount());
  } catch (error) {
    if (/sign in/i.test(error.message)) return failure(SIGNED_OUT);
    return failure(`Vibe did not answer: ${error.message}`.slice(0, 300));
  }
}

module.exports = { toUsage, readAccount, vibeEnv };

if (require.main === module) {
  const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
  const token = process.env.OPENCHAMBER_SERVICE_TOKEN;
  if (!port || !token) {
    console.error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required');
    process.exit(1);
  }
  http.createServer((req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (req.headers.authorization !== `Bearer ${token}`) return send(401, { error: 'unauthorized' });
    if (req.url === '/health') return send(200, { ok: true });
    if (req.url !== '/quota' || req.method !== 'POST') return send(404, { error: 'not-found' });
    req.resume();
    req.on('end', async () => send(200, { ok: true, data: await readUsage() }));
  }).listen(port, '127.0.0.1');
}
