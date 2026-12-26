import { Hono } from 'hono';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { uploadRouter } from './upload';
import { authRouter } from './auth';
import { accountsRouter } from './tiktokAccounts';
import { videosRouter } from './videos';

const httpApp = new Hono();

// Health check สำหรับ Fly.io
httpApp.get('/health', c => c.json({ status: 'ok' }));

// Auth routes
httpApp.route('/auth', authRouter);

// TikTok accounts routes
httpApp.route('/api/tiktok/accounts', accountsRouter);

// Videos queue routes
httpApp.route('/api/videos', videosRouter);

// Upload endpoint (มีอยู่แล้ว)
httpApp.route('/upload', uploadRouter);

// เสิร์ฟหน้าแรก (index.html) สำหรับผู้ใช้ที่เชื่อมต่อ
httpApp.get('/', async c => {
  try {
    const html = await readFile(path.join(process.cwd(), 'public', 'index.html'), 'utf-8');
    return c.html(html);
  } catch {
    return c.html('<h1>TikTok Video Uploader</h1><p>Upload page not found.</p>');
  }
});

export { httpApp };
