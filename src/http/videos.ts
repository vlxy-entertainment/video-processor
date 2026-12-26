import { Hono } from 'hono';
import { QueueService } from '@/services/queueService';

const queueService = new QueueService();
export const videosRouter = new Hono();

// GET /api/videos – ดึงรายการวิดีโอในคิว
videosRouter.get('/', async c => {
  const items = await queueService.getQueue();
  return c.json({ items });
});
