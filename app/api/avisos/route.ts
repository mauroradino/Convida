import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { mandarAvisos } from '@/lib/avisos';

export const maxDuration = 60;

/** Manda los mails pendientes de las donaciones de quien lo pide. No recibe datos: sólo mira su sesión. */
export async function POST(pedido: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secreta = process.env.SUPABASE_SECRET_KEY?.trim();
  const user = process.env.GMAIL_USUARIO?.trim(), administrador = process.env.AVISOS_A?.trim();
  const pass = process.env.GMAIL_CLAVE?.replace(/\s/g, ''); // Google la muestra con espacios
  if (!url || !secreta || !user || !pass || !administrador) return Response.json({ error: 'Falta configurar los mails.' }, { status: 503 });

  const token = pedido.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return Response.json({ error: 'Falta la sesión.' }, { status: 401 });
  const sb = createClient(url, secreta, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: 'La sesión no es válida.' }, { status: 401 });

  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const correo = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 });
  try {
    const fallaron = await mandarAvisos(data.user.id, {
      sb, correo, de: user, administrador, sitio: dominio ? `https://${dominio}` : new URL(pedido.url).origin,
    });
    return Response.json({ fallaron }, { status: fallaron ? 502 : 200 });
  } catch (e) {
    console.error('Avisos de donaciones:', e instanceof Error ? e.message : e);
    return Response.json({ error: 'No se pudieron mandar los avisos.' }, { status: 500 });
  } finally { correo.close(); }
}
