import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  getOrCreateUser,
  listAdmissionsForUser,
  listHifzLogsForFirebaseUid,
  listInvoicesForFirebaseUid,
  listOrganizationsAndBranches,
  listSqlCourses,
} from './src/db/queries.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const isProd = process.env['NODE_ENV'] === 'production';
  const port = Number(process.env['PORT'] || 3000);

  app.use(express.json({ limit: '2mb' }));

  // Authenticated profile sync & read routes backed by Cloud SQL (PostgreSQL)
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const user = await getOrCreateUser(uid, email, name);
      res.json({ user });
    } catch (error: unknown) {
      console.error('Failed to sync user profile:', error);
      const message = error instanceof Error ? error.message : 'Failed to load profile';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/tenant/directory', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const data = await listOrganizationsAndBranches();
      res.json(data);
    } catch (error: unknown) {
      console.error('Failed to fetch tenant directory:', error);
      const message = error instanceof Error ? error.message : 'Failed to load tenant directory';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/courses', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const rows = await listSqlCourses();
      res.json({ courses: rows });
    } catch (error: unknown) {
      console.error('Failed to fetch courses:', error);
      const message = error instanceof Error ? error.message : 'Failed to load courses';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/my/admissions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);
      const rows = await listAdmissionsForUser(uid);
      res.json({ admissions: rows });
    } catch (error: unknown) {
      console.error('Failed to fetch user admissions:', error);
      const message = error instanceof Error ? error.message : 'Failed to load admissions';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/my/hifz-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);
      const rows = await listHifzLogsForFirebaseUid(uid);
      res.json({ logs: rows });
    } catch (error: unknown) {
      console.error('Failed to fetch Hifz logs:', error);
      const message = error instanceof Error ? error.message : 'Failed to load Hifz logs';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/my/invoices', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);
      const rows = await listInvoicesForFirebaseUid(uid);
      res.json({ invoices: rows });
    } catch (error: unknown) {
      console.error('Failed to fetch invoices:', error);
      const message = error instanceof Error ? error.message : 'Failed to load invoices';
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    process.env['DISABLE_HMR'] = 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Serve a WebSocket-free /@vite/client shim in dev middleware mode so proxied
    // environments never attempt a failing ws://...:24678 HMR connection.
    const viteClientShim = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`;
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').set('Cache-Control', 'no-store').send(viteClientShim);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
