import type { SupabaseClient } from '@supabase/supabase-js';
import type { Transporter } from 'nodemailer';
import { DIAS_PARA_CONTESTAR, PUNTOS, verFecha } from './datos';

// Sólo servidor: usa la clave secreta de Supabase y la cuenta de Gmail.
export interface Config { sb: SupabaseClient; correo: Pick<Transporter, 'sendMail'>; de: string; administrador: string; sitio: string }
interface Fila {
  id: string; fecha: string; alimentos: string[]; detalle: string | null; foto: string; estado: string; local_id: string;
  perfiles: { emprendimiento: string }; fundaciones: { nombre: string; usuario_id: string };
}

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LETRA = "font-family:'Instrument Sans',Helvetica,Arial,sans-serif;color:#3a1b45;";
const TITULO = "margin:0;font-family:'Gabarito','Trebuchet MS',Helvetica,Arial,sans-serif;font-weight:900;color:#3a1b45;";

function cuerpo(titulo: string, renglones: string[], enlace: { texto: string; url: string }) {
  return {
    text: [titulo, ...renglones, `${enlace.texto}: ${enlace.url}`].join('\n\n'),
    html: `<!DOCTYPE html><html lang="es-AR"><body style="margin:0;padding:24px 12px;background:#f3eef5;">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:560px;margin:0 auto;border:2px solid #3a1b45;border-radius:20px;border-collapse:separate;overflow:hidden;">
<tr><td bgcolor="#ffb454" style="padding:26px 32px;"><p style="${TITULO}font-size:22px;padding-bottom:16px;">Convidá</p><h1 style="${TITULO}font-size:30px;line-height:1.1;">${escapar(titulo)}</h1></td></tr>
<tr><td style="padding:28px 32px 32px;${LETRA}font-size:17px;line-height:1.5;">${renglones.map((r) => `<p style="margin:0 0 16px;">${escapar(r)}</p>`).join('')}
<a href="${escapar(enlace.url)}" style="display:inline-block;margin-top:6px;padding:14px 28px;background:#3a1b45;color:#ffffff;font-weight:700;text-decoration:none;border-radius:28px;">${escapar(enlace.texto)}</a></td></tr></table></body></html>`,
  };
}

/** Manda los mails que falten de las donaciones de esta persona. Devuelve cuántos no salieron. */
export async function mandarAvisos(quien: string, c: Config): Promise<number> {
  const campos = 'id, fecha, alimentos, detalle, foto, estado, local_id, perfiles!inner(emprendimiento), fundaciones!inner(nombre, usuario_id)';
  const desde = new Date(Date.now() - DIAS_PARA_CONTESTAR * 864e5).toISOString();
  const buscar = (estado: string, columna: string) => c.sb.from('donaciones').select(campos).eq('estado', estado).is(columna, null).gt('creado', desde).limit(10);
  const [cargadas, confirmadasLocal, confirmadasOrg] = await Promise.all([
    buscar('pendiente', 'aviso_carga').eq('local_id', quien),
    buscar('confirmada', 'aviso_confirmada').eq('local_id', quien),
    buscar('confirmada', 'aviso_confirmada').eq('fundaciones.usuario_id', quien),
  ]);
  const error = cargadas.error ?? confirmadasLocal.error ?? confirmadasOrg.error;
  if (error) throw new Error(error.message);

  let fallaron = 0;
  for (const d of [...cargadas.data!, ...confirmadasLocal.data!, ...confirmadasOrg.data!] as unknown as Fila[]) {
    const columna = d.estado === 'pendiente' ? 'aviso_carga' : 'aviso_confirmada';
    // Se marca antes de mandar: si llegan dos pedidos juntos, sale un solo mail.
    const { data: tomada } = await c.sb.from('donaciones').update({ [columna]: new Date().toISOString() }).eq('id', d.id).is(columna, null).select('id');
    if (!tomada?.length) continue;
    try { await (d.estado === 'pendiente' ? pedirConfirmacion(d, c) : contarConfirmada(d, c)); }
    catch (e) {
      fallaron++;
      console.error('No salió el aviso de una donación:', e instanceof Error ? e.message : e);
      await c.sb.from('donaciones').update({ [columna]: null }).eq('id', d.id);
    }
  }
  return fallaron;
}

const queDono = (d: Fila) => `${d.alimentos.join(', ')}${d.detalle ? ` (${d.detalle})` : ''}`;

async function pedirConfirmacion(d: Fila, c: Config) {
  const { data, error } = await c.sb.auth.admin.getUserById(d.fundaciones.usuario_id);
  if (error || !data.user.email) throw new Error('La organización no tiene correo.');
  const titulo = `¿Recibieron esta donación de ${d.perfiles.emprendimiento}?`;
  await c.correo.sendMail({
    from: { name: 'Convidá', address: c.de }, to: data.user.email, subject: titulo,
    ...cuerpo(titulo, [
      `${d.perfiles.emprendimiento} cargó en Convidá que le donó a ${d.fundaciones.nombre} el ${verFecha(d.fecha)}: ${queDono(d)}.`,
      `Entrá con tu cuenta para ver la foto y decir si la recibieron. Tienen ${DIAS_PARA_CONTESTAR} días.`,
    ], { texto: 'Ver y confirmar', url: `${c.sitio}/donaciones` }),
  });
}

async function contarConfirmada(d: Fila, c: Config) {
  const { data: foto, error } = await c.sb.storage.from('donaciones').download(d.foto);
  const titulo = `${d.fundaciones.nombre} confirmó una donación de ${d.perfiles.emprendimiento}`;
  await c.correo.sendMail({
    from: { name: 'Convidá', address: c.de }, to: c.administrador, subject: titulo,
    ...cuerpo(titulo, [
      `Qué donó: ${queDono(d)}.`, `Cuándo: ${verFecha(d.fecha)}.`, `${d.perfiles.emprendimiento} sumó ${PUNTOS} puntos.`,
      error ? 'No pudimos adjuntar la foto. Buscala en Supabase, en Storage > donaciones.' : 'La foto va adjunta.',
    ], { texto: 'Ver el podio', url: `${c.sitio}/podio` }),
    attachments: error ? [] : [{ filename: `donacion-${d.fecha}.jpg`, content: Buffer.from(await foto.arrayBuffer()), contentType: 'image/jpeg' }],
  });
}
