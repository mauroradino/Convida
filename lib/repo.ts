import type { DatosFundacion, FotoGaleria, Fundacion, Local, Perfil, Registro } from './datos';
import { repoDemo } from './repo-demo';
import { repoSupabase } from './repo-supabase';

/** Dueño de una foto de perfil: una ficha de organización o el perfil de un local. */
export interface ConFoto { tabla: 'fundaciones' | 'perfiles'; id: string; foto: string | null }

/** Todo lo que la app le pide a los datos. Hay dos versiones: Supabase y demo (localStorage). */
export interface Repo {
  perfil(): Promise<Perfil | null>;
  alCambiarSesion(aviso: () => void): () => void;
  /** Devuelve true si falta confirmar el correo antes de entrar. */
  registrar(r: Registro): Promise<boolean>;
  ingresar(email: string, clave: string): Promise<void>;
  salir(): Promise<void>;
  pedirClaveNueva(email: string): Promise<void>;
  /** Con la contraseña actual, primero la comprueba. Sin ella, sirve para el enlace de recuperación. */
  cambiarClave(nueva: string, actual?: string): Promise<void>;
  guardarPerfil(p: Partial<Perfil>): Promise<void>;
  fundaciones(): Promise<Fundacion[]>;
  /** Locales que eligieron aparecer en el mapa. */
  locales(): Promise<Local[]>;
  fundacion(id: string): Promise<Fundacion | null>;
  miFundacion(): Promise<Fundacion | null>;
  guardarFundacion(id: string, d: DatosFundacion & { activa: boolean }): Promise<void>;
  /** Guarda la foto de perfil nueva, o la quita si es null. Devuelve lo que quedó guardado. */
  guardarFoto(de: ConFoto, foto: Blob | null): Promise<string | null>;
  urlFoto(foto: string): string;
  /** Fotos de una organización, de la más vieja a la más nueva. */
  galeria(fundacion: string): Promise<FotoGaleria[]>;
  sumarAGaleria(fundacion: string, foto: Blob): Promise<void>;
  quitarDeGaleria(fundacion: string, nombre: string): Promise<void>;
  /** Emprendimientos que aceptaron que los contacten. Sólo los ve una fundación verificada. */
  emprendimientos(): Promise<Perfil[]>;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const ES_DEMO = process.env.NEXT_PUBLIC_DEMO === '1' || !url || !clave;
export const repo: Repo = ES_DEMO ? repoDemo() : repoSupabase(url!, clave!);
