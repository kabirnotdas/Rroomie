// Sends the emails that the database says are due. The database calls this every few minutes.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@7';

import { write } from './write.ts';

const env = (name: string) => Deno.env.get(name) ?? '';

Deno.serve(async (request) => {
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const key = request.headers.get('x-alert-key') ?? '';
  const { data: allowed } = await db.rpc('is_alert_key', { key });
  if (!allowed) return new Response('Refused', { status: 403 });

  const from = env('GMAIL_ADDRESS');
  const port = Number(env('SMTP_PORT') || 465);
  const mail = nodemailer.createTransport({
    host: env('SMTP_HOST') || 'smtp.gmail.com',
    port,
    secure: port === 465,
    // Google shows app passwords with spaces. They aren't part of the password.
    auth: { user: from, pass: env('GMAIL_APP_PASSWORD').replaceAll(' ', '') },
  });
  try {
    // Checks the login first, so no email is marked as sent if Gmail refuses it.
    await mail.verify();
  } catch {
    return new Response('Gmail login failed', { status: 502 });
  }
  const { data, error } = await db.rpc('take_alerts', { key });
  if (error) return new Response('Could not read the alerts', { status: 500 });

  let sent = 0;
  for (const alert of data) {
    try {
      await mail.sendMail({ from: { name: 'Roomie', address: from }, to: alert.email, ...write(alert) });
      sent += 1;
    } catch {
      console.error(`One ${alert.kind} email could not be sent`); // no addresses in the logs
    }
  }
  return Response.json({ due: data.length, sent });
});
