import type { DatosFundacion, Fundacion, Perfil, Registro } from './datos';
import { repoDemo } from './repo-demo';
import { repoSupabase } from './repo-supabase';

/** Todo lo que la app le pide a los datos. Hay dos versiones: Supabase y demo (localStorage). */
export interface Repo {
  perfil(): Promise<Perfil | null>;
  alCambiarSesion(aviso: () => void): () => void;
  /** Devuelve true si falta confirmar el correo antes de entrar. */
  registrar(r: Registro): Promise<boolean>;
  ingresar(email: string, clave: string): Promise<void>;
  salir(): Promise<void>;
  pedirClaveNueva(email: string): Promise<void>;
  cambiarClave(clave: string): Promise<void>;
  guardarPerfil(p: Partial<Perfil>): Promise<void>;
  fundaciones(): Promise<Fundacion[]>;
  fundacion(id: string): Promise<Fundacion | null>;
  miFundacion(): Promise<Fundacion | null>;
  guardarFundacion(id: string, d: DatosFundacion & { activa: boolean }): Promise<void>;
  /** Guarda la foto nueva, o la quita si es null. Devuelve lo que quedó en la ficha. */
  guardarFoto(f: Fundacion, foto: Blob | null): Promise<string | null>;
  urlFoto(foto: string): string;
  /** Emprendimientos que aceptaron que los contacten. Sólo los ve una fundación verificada. */
  emprendimientos(): Promise<Perfil[]>;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const ES_DEMO = process.env.NEXT_PUBLIC_DEMO === '1' || !url || !clave;
export const repo: Repo = ES_DEMO ? repoDemo() : repoSupabase(url!, clave!);
