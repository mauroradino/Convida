/** Sólo acepta rutas internas, para que ?volver= no pueda mandar a otro sitio. */
export function rutaVolver(q: { get(k: string): string | null }, defecto = '/mapa') {
  const v = q.get('volver');
  return v && /^\/[a-z0-9]/i.test(v) ? v : defecto;
}
