import { createClient } from '@supabase/supabase-js';
import type { Fundacion, Perfil } from './datos';
import type { Repo } from './repo';

const MENSAJES: [RegExp, string][] = [
  [/invalid login/i, 'El correo o la contraseña no coinciden.'],
  [/already registered/i, 'Ese correo ya tiene una cuenta. Probá ingresar.'],
  [/not confirmed/i, 'Falta confirmar tu correo. Buscá el mensaje que te mandamos.'],
  [/password should|weak/i, 'La contraseña es muy débil. Usá al menos 8 caracteres.'],
  [/email rate limit/i, 'Ya se mandaron todos los correos que el servicio permite por hora. Tu cuenta no se creó; probá de nuevo más tarde.'],
  [/rate limit|security purposes/i, 'Hubo demasiados intentos seguidos. Esperá un minuto y probá de nuevo.'],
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
      return () => data.subscription.unsubscribe();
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
    async cambiarClave(password) { controlar((await sb.auth.updateUser({ password })).error); },
    async guardarPerfil(p) { controlar((await sb.from('perfiles').update(p).eq('id', await miId())).error); },
    async fundaciones() {
      const { data, error } = await sb.from('fundaciones').select('*').eq('activa', true).order('nombre');
      controlar(error);
      return (data ?? []) as Fundacion[];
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
    async guardarFoto(f, foto) {
      const ruta = foto && `${await miId()}/${Date.now()}.jpg`; // nombre nuevo cada vez: evita ver la anterior en caché
      if (foto && ruta) controlar((await fotos.upload(ruta, foto, { contentType: 'image/jpeg', cacheControl: '31536000' })).error);
      const { error } = await sb.from('fundaciones').update({ foto: ruta }).eq('id', f.id);
      if (error && ruta) await fotos.remove([ruta]);
      controlar(error);
      if (f.foto) await fotos.remove([f.foto]);
      return ruta;
    },
    urlFoto: (foto) => fotos.getPublicUrl(foto).data.publicUrl,
    async emprendimientos() {
      const { data, error } = await sb.from('perfiles').select('*').eq('tipo', 'individual').eq('visible', true).order('departamento');
      controlar(error);
      return (data ?? []) as Perfil[];
    },
  };
}
