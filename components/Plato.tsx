// Cada alimento es un plato visto desde arriba. Es la imagen que une mapa, lista y portada.
export const DIBUJOS: Record<string, string> = {
  'Comida preparada': '<circle cx="24" cy="24" r="14" fill="#d9381e"/><circle cx="19" cy="20" r="4" fill="#ffb454"/><circle cx="29" cy="22" r="3.500" fill="#7c8b22"/><circle cx="22" cy="30" r="3.500" fill="#7c8b22"/><circle cx="30" cy="30" r="3" fill="#ffb454"/>',
  'Panificados': '<g transform="rotate(-35 24 24)"><rect x="8" y="16" width="32" height="16" rx="8" fill="#c97a2b"/><path d="m16 19 3 10m4-10 3 10m4-10 3 10" stroke="#ffe3b8" stroke-width="2.500" stroke-linecap="round"/></g>',
  'Frutas y verduras': '<circle cx="21" cy="26" r="11" fill="#d9381e"/><path d="m21 22-6-4m6 4-1-8m1 8 7-4" stroke="#5a6817" stroke-width="3.200" stroke-linecap="round"/><circle cx="34" cy="31" r="6" fill="#ffb454"/>',
  'Lácteos': '<path d="M9 31 28 13c6 1 10 7 11 18Z" fill="#ffd257"/><path d="M9 31h30v4H9Z" fill="#e8a92e"/><circle cx="26" cy="24" r="2.800" fill="#e8a92e"/><circle cx="32" cy="28" r="1.800" fill="#e8a92e"/><circle cx="20" cy="28" r="1.600" fill="#e8a92e"/>',
  'Carnes': '<path d="M12 17c6-8 22-6 25 5 2 9-6 9-10 12-6 4-14 1-15-5-1-4-3-7 0-12Z" fill="#f6c7ba"/><path d="M15 19c5-6 17-4 19 4 1 6-5 6-9 9-4 2-9 0-9-5 0-3-3-5-1-8Z" fill="#a82a22"/><circle cx="21" cy="22" r="3" fill="#fff"/>',
  'Almacén': '<circle cx="24" cy="24" r="14" fill="#6d4526"/><circle cx="24" cy="24" r="11" fill="#e9c58f"/><g fill="#9a5f2a"><circle cx="20" cy="19" r="2"/><circle cx="27" cy="18" r="2"/><circle cx="31" cy="24" r="2"/><circle cx="24" cy="25" r="2"/><circle cx="17" cy="26" r="2"/><circle cx="21" cy="31" r="2"/><circle cx="28" cy="30" r="2"/></g>',
  'Bebidas': '<circle cx="24" cy="24" r="13" fill="#bcd8ea"/><circle cx="24" cy="24" r="10" fill="#f59a23"/><path d="M24 24 17 31a10 10 0 0 0 14 0Z" fill="#ffd08a"/><path d="m27 21 9-11" stroke="#d9381e" stroke-width="3" stroke-linecap="round"/>',
};
const plato = (dibujo: string) => `<circle cx="24" cy="24" r="23" fill="#fff" stroke="#3a1b45" stroke-width="1.500"/><circle cx="24" cy="24" r="17.500" fill="#f3eef5"/>${dibujo}`;
export const svgPlato = (alimento?: string) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none">${plato(DIBUJOS[alimento ?? ''] ?? '')}</svg>`;

export const Plato = ({ alimento, className = '' }: { alimento?: string; className?: string }) => (
  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={`plato ${className}`} dangerouslySetInnerHTML={{ __html: plato(DIBUJOS[alimento ?? ''] ?? '') }} />
);
export const Alimentos = ({ lista }: { lista: string[] }) => (
  <ul className="alimentos">{lista.map((a) => <li key={a}><Plato alimento={a} />{a}</li>)}</ul>
);

/** Mesa larga vista desde arriba. Hay un lugar vacío: el que falta servir. */
export function Mesa() {
  const lugar = (x: number, y: number, a?: string) => (
    <g key={`${x}${y}`}>
      <g transform={`translate(${x} ${y})`}>
        <path d="M-68-30v60M68-30v24m0 0v36" stroke="#3a1b45" strokeWidth="5" strokeLinecap="round" /><path d="M-76-30v14q8 8 16 0v-14" stroke="#3a1b45" strokeWidth="3" strokeLinecap="round" />
        <g transform="translate(-54 -54) scale(2.25)" dangerouslySetInnerHTML={{ __html: plato(DIBUJOS[a ?? ''] ?? '') }} />
      </g>
    </g>);
  const xs = [130, 330, 530, 730, 930];
  return (
    <svg className="mesa" viewBox="0 0 1040 440" fill="none" aria-hidden="true" preserveAspectRatio="xMinYMid slice">
      <defs><pattern id="mantel" width="44" height="44" patternUnits="userSpaceOnUse"><path fill="#fff" d="M0 0h44v44H0z" /><path fill="#7c8b22" fillOpacity=".28" d="M0 0h22v44H0z" /><path fill="#7c8b22" fillOpacity=".28" d="M0 0h44v22H0z" /></pattern></defs>
      {xs.map((x) => <g key={x} fill="#3a1b45"><rect x={x - 48} y="8" width="96" height="60" rx="20" /><rect x={x - 48} y="372" width="96" height="60" rx="20" /></g>)}
      <rect x="24" y="44" width="1100" height="352" rx="28" fill="url(#mantel)" stroke="#3a1b45" strokeWidth="3" />
      {['Frutas y verduras', 'Comida preparada', 'Lácteos', 'Panificados', 'Carnes'].map((a, i) => lugar(xs[i], 128, a))}
      {['Panificados', undefined, 'Bebidas', 'Almacén', 'Frutas y verduras'].map((a, i) => lugar(xs[i], 312, a))}
    </svg>
  );
}
