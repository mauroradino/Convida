import { MAX_GALERIA, type Categoria, type Fundacion, type Perfil } from './datos';
import type { Repo } from './repo';

// Organizaciones y emprendimientos ficticios para probar la app. Ninguno existe.
type Ej = [string, string, string, string | null, number, number, number, string[], boolean, string, boolean];
const EJEMPLOS: Ej[] = [
  ['Comedor Los Álamos', 'Cocinamos de lunes a viernes para familias del barrio. Lo que más nos sirve es verdura para la olla y pan para la merienda.', 'Las Heras', 'Calle Ejemplo 120', -32.846, -68.836, 85, ['Frutas y verduras', 'Panificados', 'Carnes'], true, 'Lunes a viernes de 8 a 13', true],
  ['Merendero La Acequia', 'Damos la merienda tres tardes por semana y apoyo escolar. Recibimos facturas, tortas, leche y fruta.', 'Guaymallén', 'Calle Ejemplo 455', -32.893, -68.781, 40, ['Panificados', 'Lácteos', 'Frutas y verduras', 'Bebidas'], false, 'Martes, jueves y sábados de 15 a 19', true],
  ['Fundación Mesa Larga', 'Repartimos viandas a la noche a personas en situación de calle. Nos sirve la comida preparada que se pueda servir el mismo día.', 'Capital', 'Calle Ejemplo 78', -32.887, -68.851, 120, ['Comida preparada', 'Panificados', 'Bebidas'], true, 'Todos los días de 18 a 22', true],
  ['Hogar Piedemonte', 'Hogar convivencial. Por cuidado de quienes viven acá mostramos sólo la zona; coordinamos por WhatsApp.', 'Godoy Cruz', null, -32.94, -68.87, 18, ['Carnes', 'Lácteos', 'Almacén'], true, 'Coordinar antes', true],
  ['Copa de Leche El Parral', 'Un grupo de vecinas que prepara desayuno y merienda en el salón de la unión vecinal.', 'Maipú', 'Calle Ejemplo 910', -32.979, -68.787, 55, ['Lácteos', 'Panificados', 'Almacén'], false, 'Lunes, miércoles y viernes de 7 a 11', false],
  ['Asociación Manos del Este', 'Armamos bolsones semanales para familias rurales. Recibimos alimentos secos y fruta de estación.', 'San Martín', 'Calle Ejemplo 33', -33.083, -68.468, 60, ['Almacén', 'Frutas y verduras'], false, 'Sábados de 9 a 13', false],
  ['Comedor Sosneado', 'Almuerzo de fin de semana para chicos y personas mayores del barrio.', 'San Rafael', 'Calle Ejemplo 640', -34.612, -68.338, 70, ['Comida preparada', 'Carnes', 'Frutas y verduras'], true, 'Viernes de 16 a 20, sábados y domingos de 9 a 14', true],
];
const CATEGORIA: Categoria[] = ['comedor', 'merendero', 'fundacion', 'fundacion', 'merendero', 'fundacion', 'comedor'];
// El último valor es dónde queda: dirección (null = sólo la zona), latitud y longitud.
const DONANTES: [string, string, string, string, string[], string, [string | null, number, number]][] = [
  ['Panadería La Tahona', 'Panadería o pastelería', 'Godoy Cruz', 'Julia (ejemplo)', ['Panificados'], 'Suele quedarnos pan y facturas al cierre, cerca de las 20.', ['Calle Ejemplo 210', -32.925, -68.84]],
  ['Rotisería Doña Ema', 'Rotisería o viandas', 'Guaymallén', 'Ema (ejemplo)', ['Comida preparada'], 'Entre 10 y 15 porciones los viernes a la noche.', [null, -32.9, -68.8]],
  ['Verdulería El Surco', 'Verdulería', 'Las Heras', 'Raúl (ejemplo)', ['Frutas y verduras'], 'Verdura madura, ideal para cocinar en el día.', ['Calle Ejemplo 88', -32.857, -68.83]],
];
interface Cuenta { email: string; perfil: Perfil }
interface Base { cuentas: Cuenta[]; sesion: string | null; fundaciones: Fundacion[]; galerias: Record<string, Record<string, string>> }
const SIN_MAPA = { en_mapa: false, direccion: null, lat: null, lng: null, ubicacion_aproximada: false };

const inicial = (): Base => ({
  sesion: null,
  cuentas: [
    ...EJEMPLOS.map((e, i): Cuenta => ({ email: `ejemplo${i + 1}@example.org`, perfil: { id: `u${i + 1}`, tipo: 'fundacion', nombre: e[0],
      emprendimiento: null, rubro: null, departamento: e[2], telefono: `261000000${i + 1}`, ofrece: [], nota: null, visible: false, ...SIN_MAPA, foto: null } })),
    ...DONANTES.map((d, i): Cuenta => ({ email: `emprendimiento${i + 1}@example.org`, perfil: { id: `d${i + 1}`, tipo: 'individual', nombre: d[3],
      emprendimiento: d[0], rubro: d[1], departamento: d[2], telefono: `261000001${i + 1}`, ofrece: d[4], nota: d[5], visible: true,
      en_mapa: true, direccion: d[6][0], lat: d[6][1], lng: d[6][2], ubicacion_aproximada: !d[6][0], foto: null } })),
  ],
  fundaciones: EJEMPLOS.map((e, i) => ({
    id: `f${i + 1}`, usuario_id: `u${i + 1}`, foto: null, nombre: e[0], categoria: CATEGORIA[i], descripcion: e[1], departamento: e[2], direccion: e[3],
    lat: e[4], lng: e[5], ubicacion_aproximada: !e[3], personas: e[6], recibe: e[7], tiene_frio: e[8], horarios: e[9],
    contacto: 'Contacto de ejemplo', whatsapp: `261000000${i + 1}`, email: `ejemplo${i + 1}@example.org`, instagram: null,
    verificada: e[10], activa: true,
  })),
  galerias: {},
});

const LLAVE = 'convida-demo-4';
let memoria: Base | null = null;
function leer(): Base {
  if (memoria) return memoria;
  try { memoria = JSON.parse(localStorage.getItem(LLAVE) ?? 'null'); } catch { /* sin almacenamiento */ }
  return (memoria ??= inicial());
}
const oyentes = new Set<() => void>();
function guardar(sesion = false) {
  try { localStorage.setItem(LLAVE, JSON.stringify(memoria)); } catch { /* sigue en memoria */ }
  if (sesion) oyentes.forEach((f) => f());
}
const aTexto = (b: Blob) => new Promise<string>((ok) => { const l = new FileReader(); l.onload = () => ok(String(l.result)); l.readAsDataURL(b); });
const nuevoId = () => Math.random().toString(36).slice(2, 10);

export function repoDemo(): Repo {
  const yo = () => leer().cuentas.find((c) => c.perfil.id === leer().sesion)?.perfil ?? null;
  const mia = () => leer().fundaciones.find((f) => f.usuario_id === leer().sesion && f.usuario_id) ?? null;
  return {
    async perfil() { const p = yo(); return p && { ...p }; },
    alCambiarSesion(f) { oyentes.add(f); return () => { oyentes.delete(f); }; },
    async registrar(r) {
      const b = leer();
      if (b.cuentas.some((c) => c.email === r.email)) throw new Error('Ese correo ya tiene una cuenta. Probá ingresar.');
      const id = nuevoId(); // la contraseña no se guarda en modo demo
      b.cuentas.push({ email: r.email, perfil: { id, tipo: r.tipo, nombre: r.nombre, emprendimiento: r.emprendimiento ?? null, rubro: r.rubro ?? null,
        departamento: r.departamento, telefono: r.telefono, ofrece: r.ofrece ?? [], nota: r.nota ?? null, visible: r.visible ?? false,
        en_mapa: r.en_mapa ?? false, direccion: r.direccion ?? null, lat: r.lat ?? null, lng: r.lng ?? null,
        ubicacion_aproximada: r.ubicacion_aproximada ?? false, foto: null } });
      if (r.fundacion) b.fundaciones.push({ ...r.fundacion, id: nuevoId(), usuario_id: id, foto: null, verificada: false, activa: true });
      b.sesion = id; guardar(true);
      return false;
    },
    async ingresar(email) {
      const c = leer().cuentas.find((x) => x.email === email);
      if (!c) throw new Error('No hay una cuenta demo con ese correo.');
      leer().sesion = c.perfil.id; guardar(true);
    },
    async salir() { leer().sesion = null; guardar(true); },
    async pedirClaveNueva() { throw new Error('En modo demo no hace falta: entrás con el correo y cualquier contraseña.'); },
    async cambiarClave() {},
    async guardarPerfil(p) { Object.assign(yo()!, p); guardar(true); },
    async fundaciones() { return leer().fundaciones.filter((f) => f.activa).sort((a, b) => a.nombre.localeCompare(b.nombre)); },
    async locales() {
      return leer().cuentas.map((c) => c.perfil).filter((p) => p.en_mapa).map((p) => ({
        id: p.id, nombre: p.emprendimiento!, rubro: p.rubro, departamento: p.departamento!, direccion: p.direccion,
        lat: p.lat!, lng: p.lng!, ubicacion_aproximada: p.ubicacion_aproximada, ofrece: p.ofrece, foto: p.foto,
      }));
    },
    async fundacion(id) { return leer().fundaciones.find((f) => f.id === id && (f.activa || f === mia())) ?? null; },
    async miFundacion() { const f = mia(); return f && { ...f }; },
    async guardarFundacion(id, d) {
      const f = leer().fundaciones.find((x) => x.id === id)!;
      if (f.nombre !== d.nombre) f.verificada = false;
      Object.assign(f, d); guardar();
    },
    async guardarFoto(de, foto) {
      const url = foto && await aTexto(foto);
      if (de.tabla === 'perfiles') yo()!.foto = url; else leer().fundaciones.find((x) => x.id === de.id)!.foto = url;
      guardar(true);
      return url;
    },
    async galeria(id) { return Object.entries(leer().galerias[id] ?? {}).map(([nombre, url]) => ({ nombre, url })); },
    async sumarAGaleria(id, foto) {
      const g = (leer().galerias[id] ??= {});
      if (Object.keys(g).length >= MAX_GALERIA) throw new Error(`Ya tenés ${MAX_GALERIA} fotos. Quitá una para sumar otra.`);
      g[`${nuevoId()}.jpg`] = await aTexto(foto); guardar();
    },
    async quitarDeGaleria(id, nombre) { delete leer().galerias[id]?.[nombre]; guardar(); },
    urlFoto: (foto) => foto,
    async emprendimientos() {
      return mia()?.verificada ? leer().cuentas.map((c) => c.perfil).filter((p) => p.tipo === 'individual' && p.visible) : [];
    },
  };
}
