export type Tipo = 'fundacion' | 'individual';

export interface Perfil {
  id: string; tipo: Tipo; nombre: string; emprendimiento: string | null;
  rubro: string | null; departamento: string | null; telefono: string | null;
  ofrece: string[]; nota: string | null; visible: boolean;
}
export interface DatosFundacion {
  nombre: string; descripcion: string; departamento: string; direccion: string | null;
  lat: number; lng: number; ubicacion_aproximada: boolean; personas: number | null;
  recibe: string[]; tiene_frio: boolean; horarios: string | null; contacto: string | null;
  whatsapp: string; email: string | null; instagram: string | null;
}
export interface Fundacion extends DatosFundacion {
  id: string; usuario_id: string | null; foto: string | null; verificada: boolean; activa: boolean;
}
export interface Registro {
  email: string; clave: string; tipo: Tipo; nombre: string; emprendimiento?: string | null; rubro?: string | null;
  departamento: string; telefono: string; ofrece?: string[]; nota?: string | null; visible?: boolean;
  fundacion?: DatosFundacion;
}

/** Departamentos de Mendoza con un punto de referencia para centrar el mapa. */
export const DEPARTAMENTOS: Record<string, [number, number]> = {
  'Capital': [-32.8895, -68.8458], 'General Alvear': [-34.977, -67.691], 'Godoy Cruz': [-32.928, -68.848],
  'Guaymallén': [-32.899, -68.79], 'Junín': [-33.146, -68.478], 'La Paz': [-33.461, -67.55],
  'Las Heras': [-32.851, -68.828], 'Lavalle': [-32.722, -68.595], 'Luján de Cuyo': [-33.037, -68.878],
  'Maipú': [-32.983, -68.791], 'Malargüe': [-35.475, -69.585], 'Rivadavia': [-33.191, -68.461],
  'San Carlos': [-33.773, -69.047], 'San Martín': [-33.081, -68.471], 'San Rafael': [-34.617, -68.33],
  'Santa Rosa': [-33.253, -68.15], 'Tunuyán': [-33.577, -69.02], 'Tupungato': [-33.365, -69.147],
};
export const ALIMENTOS = ['Comida preparada', 'Panificados', 'Frutas y verduras', 'Lácteos', 'Carnes', 'Almacén', 'Bebidas'];
export const RUBROS = ['Restaurante', 'Bar o café', 'Panadería o pastelería', 'Rotisería o viandas', 'Catering o eventos',
  'Food truck', 'Verdulería', 'Almacén o mercado', 'Bodega', 'Hotel', 'Particular', 'Otro'];

export function distanciaKm(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const textoDistancia = (km: number) =>
  km < 1 ? `a ${Math.max(100, Math.round(km * 10) * 100)} m` : `a ${km.toLocaleString('es-AR', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;

/** Celular argentino guardado como 10 dígitos (código de área + número). */
export const linkWhatsapp = (celular: string, texto?: string) =>
  `https://wa.me/549${celular}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
export const verCelular = (c: string) => `${c.slice(0, 3)} ${c.slice(3, 6)}-${c.slice(6)}`;

/** Acepta "+54 9 261 555-1234", "0261 15 555 1234" o "2615551234". */
export function normalizarCelular(texto: string): string | null {
  let n = texto.replace(/\D/g, '');
  if (n.length > 11 && n.startsWith('54')) n = n.slice(2);
  if (n.length === 11 && n.startsWith('9')) n = n.slice(1);
  n = n.replace(/^0/, '');
  if (n.length === 12) n = n.replace(/^(\d{3,4})15(\d{6,7})$/, (_, a, b) => a + b);
  return n.length === 10 ? n : null;
}
