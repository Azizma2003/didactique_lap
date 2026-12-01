import { spawn, spawnSync, type ChildProcess } from 'child_process';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const PYTHON_PORT = process.env.DIDACTIC_BACKEND_PORT || '8001';
const PYTHON_ORIGIN = `http://127.0.0.1:${PYTHON_PORT}`;

let pythonProc: ChildProcess | null = null;

function resolvePythonCommand(): { cmd: string; prefixArgs: string[] } {
  const candidates: Array<{ cmd: string; prefixArgs: string[] }> = process.platform === 'win32'
    ? [
        { cmd: 'python', prefixArgs: [] },
        { cmd: 'py', prefixArgs: ['-3'] },
        { cmd: 'python3', prefixArgs: [] },
      ]
    : [
        { cmd: 'python3', prefixArgs: [] },
        { cmd: 'python', prefixArgs: [] },
      ];

  for (const candidate of candidates) {
    const check = spawnSync(candidate.cmd, [...candidate.prefixArgs, '--version'], {
      stdio: 'ignore',
    });
    if (check.status === 0) {
      return candidate;
    }
  }
  return { cmd: process.platform === 'win32' ? 'python' : 'python3', prefixArgs: [] };
}

function startPythonBackend(): ChildProcess {
  const { cmd, prefixArgs } = resolvePythonCommand();
  const proc = spawn(cmd, [...prefixArgs, 'backend/app.py'], {
    cwd: __dirname,
    env: {
      ...process.env,
      DIDACTIC_BACKEND_HOST: '127.0.0.1',
      DIDACTIC_BACKEND_PORT: PYTHON_PORT,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  proc.stdout?.on('data', (chunk) => {
    process.stdout.write(`[python-api] ${chunk}`);
  });
  proc.stderr?.on('data', (chunk) => {
    process.stderr.write(`[python-api] ${chunk}`);
  });
  proc.on('exit', (code) => {
    console.error(`[python-api] exited with code ${code}`);
  });
  return proc;
}

async function waitForPythonHealth(timeoutMs = 10000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${PYTHON_ORIGIN}/api/health`);
      if (res.ok) return;
    } catch {
      // Backend still starting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Le backend Python DIDACTIC LAB na pas démarré dans le délai imparti.');
}

async function startServer() {
  pythonProc = startPythonBackend();
  await waitForPythonHealth();

  const app = express();
  app.use(express.raw({ type: '*/*', limit: '2mb' }));

  app.use('/api', async (req, res) => {
    try {
      const targetUrl = `${PYTHON_ORIGIN}${req.originalUrl}`;
      const headers: Record<string, string> = {};
      if (req.headers['content-type']) {
        headers['Content-Type'] = String(req.headers['content-type']);
      }
      if (req.headers['authorization']) {
        headers['Authorization'] = String(req.headers['authorization']);
      }
      const method = req.method.toUpperCase();
      const hasBody = method !== 'GET' && method !== 'HEAD' && Buffer.isBuffer(req.body) && req.body.length > 0;

      const upstream = await fetch(targetUrl, {
        method,
        headers,
        body: hasBody ? req.body : undefined,
      });

      const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
      const disposition = upstream.headers.get('content-disposition');
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      if (disposition) {
        res.setHeader('Content-Disposition', disposition);
      }
      const arrayBuf = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuf));
    } catch (err) {
      res.status(502).json({
        error: 'Passerelle API indisponible',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`DIDACTIC LAB actif sur http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close();
    if (pythonProc && !pythonProc.killed) {
      pythonProc.kill('SIGTERM');
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error(err);
  if (pythonProc && !pythonProc.killed) {
    pythonProc.kill('SIGTERM');
  }
  process.exit(1);
});
