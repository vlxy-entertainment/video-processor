import { Hono } from 'hono';
import { supabase } from '@/config/supabase';

export const authRouter = new Hono();

// POST /auth/login  –  ล็อกอินด้วยอีเมล/รหัสผ่าน
authRouter.post('/login', async c => {
  const { email, password } = (await c.req.json()) as { email: string; password: string; };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return c.json({ error: error.message }, 400);
  return c.json({ session: data.session });
});

// POST /auth/logout –  ออกจากระบบ
authRouter.post('/logout', async c => {
  await supabase.auth.signOut();
  return c.json({ success: true });
});

// GET /auth/me –  ดึงข้อมูลผู้ใช้ปัจจุบัน (ต้องส่ง token มาใน header)
authRouter.get('/me', async c => {
  // สมมติว่า token ถูกส่งมาใน header Authorization: Bearer <token>
  const authHeader = c.req.header('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  if (!token) return c.json({ error: 'Unauthorized' }, 401);
  const { data, error } = await supabase.auth.getUser(token);
  if (error) return c.json({ error: error.message }, 401);
  return c.json({ user: data.user });
});
