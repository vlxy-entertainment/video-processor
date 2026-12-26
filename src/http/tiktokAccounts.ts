import { Hono } from 'hono';
import { supabase } from '@/config/supabase';
import { TiktokAccountService } from '@/services/tiktokAccountService';

const service = new TiktokAccountService();
export const accountsRouter = new Hono();

// GET /api/tiktok/accounts – ดึงรายการบัญชี TikTok ที่-active
accountsRouter.get('/', async c => {
  const accounts = await service.getActiveAccounts();
  return c.json({ accounts });
});

// POST /api/tiktok/accounts – เพิ่มบัญชีใหม่
accountsRouter.post('/', async c => {
  const { name, aadvid, csrftoken } = (await c.req.json()) as { name: string; aadvid: string; csrftoken: string; };
  const { error } = await supabase.from('tiktok_accounts').insert({ name, aadvid, csrftoken, status: 'active' });
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ success: true });
});

// PUT /api/tiktok/accounts/:id – อัปเดตบัญชี (csrftoken หรือ status)
accountsRouter.put('/:id', async c => {
  const { id } = c.req.param() as { id: string };
  const { csrftoken, status } = (await c.req.json()) as { csrftoken: string; status: string; };
  const { error } = await supabase
    .from('tiktok_accounts')
    .update({ csrftoken, status, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ success: true });
});

// DELETE /api/tiktok/accounts/:id – ลบบัญชี
accountsRouter.delete('/:id', async c => {
  const { id } = c.req.param() as { id: string };
  const { error } = await supabase.from('tiktok_accounts').delete().eq('id', id);
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ success: true });
});
