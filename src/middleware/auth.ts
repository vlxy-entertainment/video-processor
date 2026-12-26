import { Context } from 'hono';
import { supabase } from '@/config/supabase';

// @ts-ignore
export function authGuard(c: Context, next: any) {
  // รับ JWT จาก header Authorization: Bearer <token>
  const authHeader = c.req.header('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  if (!token) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  // ใช้ supabase client เพื่อตรวจสอบ token
  supabase.auth.getUser(token).then(({ data, error }) => {
    if (error || !data.user) {
      return c.json({ error: 'Invalid token' }, 401);
    }
    // เก็บข้อมูล user ไว้ใน context เพื่อใช้ในรอบถัดไป
    c.set('user', data.user);
    return next();
  }).catch(() => {
    // authentication error, return unauthorized
    return c.json({ error: 'Auth error' }, 500);
  });
}
