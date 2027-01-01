import { createClient } from '@supabase/supabase-js';
import { MAX_GALERIA, type Donacion, type Fundacion, type Local, type Perfil, type PuestoPodio } from './datos';
import type { Repo } from './repo';

const MENSAJES: [RegExp, string][] = [
  [/invalid login/i, 'El correo o la contraseña no coinciden.'],
  [/already registered/i, 'Ese correo ya tiene una cuenta. Probá ingresar.'],
  [/not confirmed/i, 'Falta confirmar tu correo. Buscá el mensaje que te mandamos.'],
  [/different from the old/i, 'La contraseña nueva tiene que ser distinta de la actual.'],
  [/current password/i, 'La contraseña actual no es correcta.'],
  [/password should|weak/i, 'La contraseña es muy débil. Usá al menos 8 caracteres.'],
  [/email rate limit/i, 'Ya se mandaron todos los correos que el servicio permite por hora. Tu cuenta no se creó; probá de nuevo más tarde.'],
  [/rate limit|security purposes/i, 'Hubo demasiados intentos seguidos. Esperá un minuto y probá de nuevo.'],
  [/resource already exists/i, 'Se cruzó con otra foto que se estaba subiendo. Probá de nuevo.'],
  [/una_por_dia/i, 'Ya cargaste una donación a esa organización ese día. Se cuenta una por día.'],
  [/fetch/i, 'No hay conexión. Revisá internet y probá de nuevo.'],
  [/row-level security/i, 'Tu cuenta no tiene permiso para hacer esto.'],
];
function controlar(error: { message: string } | null) {
  if (!error) return;
  throw new Error(MENSAJES.find(([r]) => r.test(error.message))?.[1] ?? `No se pudo completar: ${error.message}`);
}

export function repoSupabase(url: string, clave: string): Repo {
  const sb = createClient(url, clave);
  const fotos = sb.storage.from('fotos');
  const galeria = sb.storage.from('galeria');
  const entregas = sb.storage.from('donaciones');
  // Guardar datos no cambia la sesión, así que hay que avisar aparte para que la app vuelva a leer el perfil.
  const avisos = new Set<() => void>();
  const avisar = () => avisos.forEach((f) => f());
  async function verGaleria(fundacion: string) {
    const { data, error } = await galeria.list(fundacion, { limit: 100 });
    controlar(error);
    return (data ?? []).filter((a) => /^[1-6]\.jpg$/.test(a.name))
      .sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''));
  }
  const miId = async () => (await sb.auth.getSession()).data.session?.user.id;
  return {
    async perfil() {
      const id = await miId();
      if (!id) return null;
      const { data, error } = await sb.from('perfiles').select('*').eq('id', id).maybeSingle();
      controlar(error);
      return data as Perfil | null;
    },
    alCambiarSesion(aviso) {
      // setTimeout: supabase-js pide no consultar datos dentro de este aviso.
      const { data } = sb.auth.onAuthStateChange(() => { setTimeout(aviso, 0); });
      avisos.add(aviso);
      return () => { avisos.delete(aviso); data.subscription.unsubscribe(); };
    },
    async registrar({ email, clave: password, ...datos }) {
      const { data, error } = await sb.auth.signUp({
        email, password, options: { data: datos, emailRedirectTo: `${location.origin}/mis-datos` },
      });
      controlar(error);
      return !data.session;
    },
    async ingresar(email, password) { controlar((await sb.auth.signInWithPassword({ email, password })).error); },
    async salir() { controlar((await sb.auth.signOut()).error); },
    async pedirClaveNueva(email) {
      controlar((await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/recuperar?nueva=1` })).error);
    },
    async cambiarClave(password, actual) {
      if (actual !== undefined) {
        const email = (await sb.auth.getSession()).data.session?.user.email;
        if (!email) throw new Error('Tu sesión se cerró. Ingresá de nuevo.');
        const { error } = await sb.auth.signInWithPassword({ email, password: actual });
        if (error && /invalid login/i.test(error.message)) throw new Error('La contraseña actual no es correcta.');
        controlar(error);
      }
      // Supabase también exige la actual si está activado "Require current password".
      controlar((await sb.auth.updateUser({ password, current_password: actual })).error);
    },
    async guardarPerfil(p) { controlar((await sb.from('perfiles').update(p).eq('id', await miId())).error); avisar(); },
    async fundaciones() {
      const { data, error } = await sb.from('fundaciones').select('*').eq('activa', true).order('nombre');
      controlar(error);
      return (data ?? []) as Fundacion[];
    },
    async locales() {
      const { data, error } = await sb.rpc('locales_en_mapa');
      controlar(error);
      return (data ?? []) as Local[];
    },
    async fundacion(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await sb.from('fundaciones').select('*').eq('id', id).maybeSingle();
      controlar(error);
      return data as Fundacion | null;
    },
    async miFundacion() {
      const id = await miId();
      if (!id) return null;
      const { data, error } = await sb.from('fundaciones').select('*').eq('usuario_id', id).maybeSingle();
      controlar(error);
      return data as Fundacion | null;
    },
    async guardarFundacion(id, d) { controlar((await sb.from('fundaciones').update(d).eq('id', id)).error); },
    async guardarFoto(de, foto) {
      const ruta = foto && `${await miId()}/${Date.now()}.jpg`; // nombre nuevo cada vez: evita ver la anterior en caché
      if (foto && ruta) controlar((await fotos.upload(ruta, foto, { contentType: 'image/jpeg', cacheControl: '31536000' })).error);
      const { error } = await sb.from(de.tabla).update({ foto: ruta }).eq('id', de.id);
      if (error && ruta) await fotos.remove([ruta]);
      controlar(error);
      if (de.foto) await fotos.remove([de.foto]);
      if (de.tabla === 'perfiles') avisar();
      return ruta;
    },
    urlFoto: (foto) => fotos.getPublicUrl(foto).data.publicUrl,
    async galeria(fundacion) {
      // El lugar 1 a 6 se reusa; ?v= evita ver la foto anterior en caché.
      return (await verGaleria(fundacion)).map((a) => ({
        nombre: a.name, url: `${galeria.getPublicUrl(`${fundacion}/${a.name}`).data.publicUrl}?v=${Date.parse(a.created_at ?? '') || 0}`,
      }));
    },
    async sumarAGaleria(fundacion, foto) {
      const usados = (await verGaleria(fundacion)).map((a) => a.name);
      const libre = Array.from({ length: MAX_GALERIA }, (_, i) => `${i + 1}.jpg`).find((n) => !usados.includes(n));
      if (!libre) throw new Error(`Ya tenés ${MAX_GALERIA} fotos. Quitá una para sumar otra.`);
      controlar((await galeria.upload(`${fundacion}/${libre}`, foto, { contentType: 'image/jpeg', cacheControl: '3600' })).error);
    },
    async quitarDeGaleria(fundacion, nombre) {
      const { data, error } = await galeria.remove([`${fundacion}/${nombre}`]);
      controlar(error);
      if (!data?.length) throw new Error('Esa foto ya no estaba. Actualizá la página.');
    },
    async emprendimientos() {
      const { data, error } = await sb.from('perfiles').select('*').eq('tipo', 'individual').eq('visible', true).order('departamento');
      controlar(error);
      return (data ?? []) as Perfil[];
    },
    async donaciones() {
      const { data, error } = await sb.rpc('mis_donaciones');
      controlar(error);
      return (data ?? []) as Donacion[];
    },
    async cargarDonacion({ foto, ...d }) {
      const ruta = `${await miId()}/${Date.now()}.jpg`;
      controlar((await entregas.upload(ruta, foto, { contentType: 'image/jpeg' })).error);
      const { error } = await sb.from('donaciones').insert({ ...d, foto: ruta });
      if (error) await entregas.remove([ruta]);
      controlar(error);
    },
    async avisar() {
      const token = (await sb.auth.getSession()).data.session?.access_token;
      if (!token) return false;
      const r = await fetch('/api/avisos', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
      return !!r?.ok;
    },
    async urlDonacion(foto) {
      const { data, error } = await entregas.createSignedUrl(foto, 3600);
      controlar(error);
      return data!.signedUrl;
    },
    async contestarDonacion(id, estado) {
      const { data, error } = await sb.from('donaciones').update({ estado }).eq('id', id).select('id');
      controlar(error);
      if (!data?.length) throw new Error('Esta donación ya no se puede contestar. Actualizá la página.');
    },
    async borrarDonacion(d) {
      const { data, error } = await sb.from('donaciones').delete().eq('id', d.id).select('id');
      controlar(error);
      if (!data?.length) throw new Error('Ya la contestaron, así que no se puede borrar. Actualizá la página.');
      await entregas.remove([d.foto]);
    },
    async podio(delMes) {
      const { data, error } = await sb.rpc('podio', { del_mes: delMes });
      controlar(error);
      return (data ?? []) as PuestoPodio[];
    },
  };
}
