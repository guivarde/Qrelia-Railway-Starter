import Fastify from 'fastify';
import cors from 'fastify-cors';
import { createClient } from '@supabase/supabase-js';

const {
  PORT = 8080,
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE,
  RESEND_API_KEY,
  TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE");
  process.exit(1);
}

const app = Fastify({ logger: true });
app.register(cors, { origin: true });

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);
const b64 = (s)=>Buffer.from(s).toString('base64');

app.get('/health', async ()=>({ ok: true }));

app.post('/contacts/issue-token', async (req, reply)=>{
  try {
    const { contact_id, send = true } = req.body || {};
    if (!contact_id) return reply.code(400).send({ error: 'contact_id required' });
    const token = crypto.randomUUID();
    const { data, error } = await admin.from('contacts').update({ verify_token: token }).eq('id', contact_id).select('channel,value').single();
    if (error) throw error;
    const verifyLink = `${req.protocol}://${req.headers.host}/verify/contact?token=${encodeURIComponent(token)}&decision=YES`;

    if (send && data) {
      if (data.channel === 'email' && RESEND_API_KEY) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: 'alerts@qrelia.app', to: data.value, subject: 'Confirm emergency contact', text: `Click YES: ${verifyLink}` })
        });
      }
      if (data.channel === 'sms' && TWILIO_SID && TWILIO_TOKEN && TWILIO_FROM) {
        await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`, {
          method: 'POST',
          headers: { 'Authorization': `Basic ${b64(`${TWILIO_SID}:${TWILIO_TOKEN}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ From: TWILIO_FROM, To: data.value, Body: `Qrelia: Reply YES to confirm. Or: ${verifyLink}` })
        });
      }
    }
    await admin.from('audit_logs').insert({ actor: 'system', action: 'issue_contact_token', meta: { contact_id } });
    return { ok: true, token, verifyLink };
  } catch (e) {
    req.log.error(e);
    return reply.code(500).send({ error: 'internal' });
  }
});

app.get('/verify/contact', async (req, reply)=>{
  try {
    const token = req.query.token;
    const decision = String(req.query.decision||'').toUpperCase();
    if (!token || !['YES','NO'].includes(decision)) return reply.code(400).send('Bad request');
    const { data, error } = await admin.from('contacts').select('id').eq('verify_token', token).single();
    if (error || !data) return reply.code(404).send('Not found');
    await admin.from('contacts').update({ is_verified: decision === 'YES' }).eq('id', data.id);
    await admin.from('audit_logs').insert({ actor: 'system', action: 'verify_contact', meta: { contact_id: data.id, decision } });
    return reply.type('text/html').send('<h3>Thanks! Your response was recorded.</h3>');
  } catch (e) {
    req.log.error(e);
    return reply.code(500).send('Internal');
  }
});

app.post('/tags/claim', async (req, reply)=>{
  try {
    const { tag_id, activation_token, user_id } = req.body || {};
    if (!tag_id || !activation_token || !user_id) return reply.code(400).send({ error: 'Missing fields' });
    const { data: tag, error } = await admin.from('tags').select('id,status').eq('id', tag_id).eq('activation_token', activation_token).single();
    if (error || !tag) return reply.code(400).send({ error: 'Invalid tag or token' });
    if (tag.status !== 'unclaimed') return reply.code(400).send({ error: 'Tag already claimed' });
    await admin.from('tags').update({ user_id, status: 'active' }).eq('id', tag_id);
    await admin.from('audit_logs').insert({ actor: user_id, action: 'claim_tag', meta: { tag_id } });
    return { ok: true };
  } catch (e) {
    req.log.error(e);
    return reply.code(500).send({ error: 'internal' });
  }
});

app.post('/alerts/send', async (req, reply)=>{
  try {
    const { tag_id, location } = req.body || {};
    if (!tag_id) return reply.code(400).send({ error: 'tag_id required' });
    const { data: tag } = await admin.from('tags').select('id,user_id,status').eq('id', tag_id).single();
    if (!tag || tag.status !== 'active') return reply.code(404).send({ error: 'Tag not active' });

    const { data: profile } = await admin.from('profiles').select('full_name,blood_type,allergies,emergency_note').eq('id', tag.user_id).single();
    const { data: contacts } = await admin.from('contacts').select('*').eq('user_id', tag.user_id).eq('is_verified', true);

    const emergencyLink = `https://app.qrelia.com/tag/${encodeURIComponent(tag_id)}`;
    const text = `Qrelia SOS for ${profile?.full_name || 'user'}.
Allergies: ${profile?.allergies || 'N/A'}.
Note: ${profile?.emergency_note || 'N/A'}.
Location: ${location?.lat ? `${location.lat},${location.lng}` : 'Unknown'}.
Open: ${emergencyLink}`;

    if (RESEND_API_KEY) {
      await Promise.all(contacts.filter(c=>c.channel==='email').map(c =>
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: 'alerts@qrelia.app', to: c.value, subject: 'Qrelia SOS', text })
        })
      ));
    }
    if (TWILIO_SID && TWILIO_TOKEN && TWILIO_FROM) {
      await Promise.all(contacts.filter(c=>c.channel==='sms').map(c =>
        fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`, {
          method: 'POST',
          headers: { 'Authorization': `Basic ${b64(`${TWILIO_SID}:${TWILIO_TOKEN}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ From: TWILIO_FROM, To: c.value, Body: text })
        })
      ));
    }

    await admin.from('audit_logs').insert({ actor: 'system', action: 'send_alert', meta: { tag_id, location } });
    return { ok: true };
  } catch (e) {
    req.log.error(e);
    return reply.code(500).send({ error: 'internal' });
  }
});

app.listen({ port: Number(PORT), host: '0.0.0.0' });
