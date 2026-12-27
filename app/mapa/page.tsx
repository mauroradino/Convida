'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MapaFundaciones } from '@/components/Mapa';
import { Plato } from '@/components/Plato';
import { FotoFundacion } from '@/components/Foto';
import { ALIMENTOS, DEPARTAMENTOS, distanciaKm, textoDistancia, type Fundacion } from '@/lib/datos';
import { repo } from '@/lib/repo';

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function PaginaMapa() {
  const [todas, setTodas] = useState<Fundacion[]>();
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');
  const [depto, setDepto] = useState('');
  const [alimento, setAlimento] = useState('');
  const [yo, setYo] = useState<[number, number] | null>(null);
  const [aviso, setAviso] = useState('');
  const [resaltada, setResaltada] = useState<string | null>(null);
  const [centro, setCentro] = useState<{ punto: [number, number]; zoom: number } | null>(null);

  useEffect(() => { repo.fundaciones().then(setTodas, (e) => setError(e.message)); }, []);

  const lista = useMemo(() => {
    const q = plano(busca.trim());
    const r = (todas ?? []).filter((f) => (!depto || f.departamento === depto) && (!alimento || f.recibe.includes(alimento)) &&
      (!q || plano(`${f.nombre} ${f.descripcion} ${f.departamento}`).includes(q)));
    return yo ? r.sort((a, b) => distanciaKm(yo, [a.lat, a.lng]) - distanciaKm(yo, [b.lat, b.lng])) : r;
  }, [todas, busca, depto, alimento, yo]);

  function ubicarme() {
    if (!navigator.geolocation) return setAviso('Este navegador no permite ubicarte. Elegí tu departamento.');
    setAviso('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p: [number, number] = [coords.latitude, coords.longitude];
        setYo(p); setDepto(''); setCentro({ punto: p, zoom: 13 });
        setAviso('De la más cercana a la más lejana.');
      },
      () => setAviso('No pudimos ubicarte. Habilitá la ubicación en el navegador o elegí tu departamento.'),
      { timeout: 10000, maximumAge: 300000 },
    );
  }
  function elegirDepto(d: string) {
    setDepto(d);
    setCentro(d ? { punto: DEPARTAMENTOS[d], zoom: 13 } : { punto: [-34.2, -68.6], zoom: 8 });
  }
  return (
    <main>
      <header className="titulo-mapa">
        <h1>Quiénes reciben comida</h1>
        <button className="boton" onClick={ubicarme}>Ver las que tengo cerca</button>
      </header>
      <section className="explorar" aria-label="Organizaciones">
        <div className="filtros">
          <input type="search" aria-label="Buscar por nombre" placeholder="Buscar por nombre" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select aria-label="Departamento" value={depto} onChange={(e) => elegirDepto(e.target.value)}>
            <option value="">Toda la provincia</option>
            {Object.keys(DEPARTAMENTOS).map((d) => <option key={d}>{d}</option>)}
          </select>
          <div className="platos" role="group" aria-label="Filtrar por alimento">
            {ALIMENTOS.map((a) => <button key={a} aria-pressed={alimento === a} onClick={() => setAlimento(alimento === a ? '' : a)}><Plato alimento={a} />{a}</button>)}
          </div>
        </div>
        <div className="tablero">
          <div className="lista">
            <p className="cuenta" role="status">{aviso || (todas ? `${lista.length} ${lista.length === 1 ? 'organización' : 'organizaciones'}` : error ? '' : 'Cargando organizaciones…')}</p>
            {error && <p className="error" role="alert">{error}</p>}
            {todas && !lista.length && <div className="vacio"><Plato />
              {todas.length ? <p>Ninguna coincide. Probá con otro departamento o alimento.</p>
                : <><p>Todavía no hay organizaciones en el mapa.</p><Link href="/registro?tipo=fundacion">Sumar la primera</Link></>}</div>}
            <ul>
              {lista.map((f) => (
                <li key={f.id} onMouseEnter={() => setResaltada(f.id)} onMouseLeave={() => setResaltada(null)}>
                  <Link href={`/fundacion/${f.id}`} onFocus={() => setResaltada(f.id)} onBlur={() => setResaltada(null)}>
                    <FotoFundacion f={f} />
                    <div><h2>{f.nombre}</h2>
                      <p>{f.departamento}{yo && <b> {textoDistancia(distanciaKm(yo, [f.lat, f.lng]))}</b>}</p>
                      <p className="recibe">{f.recibe.join(', ')}</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <MapaFundaciones fundaciones={lista} resaltada={resaltada} yo={yo} centro={centro} />
        </div>
      </section>
    </main>
  );
}
