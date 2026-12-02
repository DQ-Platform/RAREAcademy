// RARE Academy – çat bildirişləri (Web Push). Database Webhook (chat_messages INSERT) bu funksiyanı çağırır:
//  • ziyarətçi yazanda → admin cihazlarına,  • admin cavab yazanda → həmin ziyarətçinin cihazına.
// Quraşdırma: CHAT-SETUP.md (5-ci addım).
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.1';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) return new Response('forbidden', { status: 403 });
  const { record } = await req.json().catch(() => ({ record: null }));
  if (!record || record.sender === 'bot') return new Response('skip');

  let q = sb.from('chat_push_subs').select('endpoint,p256dh,auth');
  let payload;
  if (record.sender === 'visitor') {
    q = q.not('admin_id', 'is', null);
    payload = { title: 'Yeni sual — RARE Academy', body: String(record.body).slice(0, 120), url: '/admin.html#chat', tag: 'chat-' + record.thread_id };
  } else {
    q = q.eq('thread_id', record.thread_id);
    payload = { title: 'RARE Academy cavab verdi', body: String(record.body).slice(0, 120), url: '/#chat', tag: 'chat-' + record.thread_id };
  }
  const { data: subs } = await q;
  await Promise.all((subs || []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload));
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await sb.from('chat_push_subs').delete().eq('endpoint', s.endpoint);
    }
  }));
  return new Response('ok');
});
