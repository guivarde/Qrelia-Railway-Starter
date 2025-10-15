# Qrelia Railway Starter (2025)

- apps/web: Vite + React + TS + Tailwind (dual theme) + minimal PWA
- apps/api: Fastify (alerts, verification, tag claim)
- supabase/migration.sql: DB schema + RLS

## Deploy Steps
1) Run SQL in Supabase → `supabase/migration.sql`
2) On Railway:
   - Service: apps/api → set env: SUPABASE_URL, SUPABASE_SERVICE_ROLE, RESEND_API_KEY, TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM
   - Service: apps/web → set env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL
3) Open web URL → sign in via email → dashboard
4) Add a contact → issue verification link
5) Create tag row in Supabase (id='DEMO123', status='active', user_id='<your id>')
6) Visit /tag/DEMO123 → See public card
7) Go to /sos → send alert → check email & SMS
