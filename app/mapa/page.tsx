'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MapaLugares } from '@/components/Mapa';
import { Plato } from '@/components/Plato';
import { FotoPerfil } from '@/components/Foto';
import { ALIMENTOS, CLASES, DEPARTAMENTOS, FILTROS, distanciaKm, lugarDeFundacion, lugarDeLocal, textoDistancia, type Lugar } from '@/lib/datos';
import { repo } from '@/lib/repo';

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function PaginaMapa() {
  const [organizaciones, setOrganizaciones] = useState<Lugar[]>();
  const [locales, setLocales] = useState<Lugar[]>();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number] | null>(null);
  const [abierta, setAbierta] = useState<{ id: string } | null>(null);
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');
  const [depto, setDepto] = useState('');
  const [alimento, setAlimento] = useState('');
  const [yo, setYo] = useState<[number, number] | null>(null);
  const [aviso, setAviso] = useState('');
  const [resaltada, setResaltada] = useState<string | null>(null);
  const [centro, setCentro] = useState<{ punto: [number, number]; zoom: number } | null>(null);

  // Se piden por separado: si una de las dos falla, la otra se ve igual.
  useEffect(() => {
    const falla = (e: Error) => setError(e.message);
    repo.fundaciones().then((l) => setOrganizaciones(l.map(lugarDeFundacion)), falla);
    repo.locales().then((l) => setLocales(l.map(lugarDeLocal)), falla);
  }, []);
  const todos = useMemo(() => (organizaciones || locales ? [...organizaciones ?? [], ...locales ?? []] : undefined), [organizaciones, locales]);

  const lista = useMemo(() => {
    const q = plano(busca.trim());
    const r = (todos ?? []).filter((f) => (!filtro || filtro.clases.includes(f.clase)) && (!depto || f.departamento === depto) && (!alimento || f.alimentos.includes(alimento)) &&
      (!q || plano(`${f.nombre} ${f.descripcion} ${f.departamento}`).includes(q)));
    return yo ? r.sort((a, b) => distanciaKm(yo, [a.lat, a.lng]) - distanciaKm(yo, [b.lat, b.lng])) : r;
  }, [todos, filtro, busca, depto, alimento, yo]);

  function ubicarme() {
    if (!navigator.geolocation) return setAviso('Este navegador no permite ubicarte. Elegí tu departamento.');
    setAviso('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p: [number, number] = [coords.latitude, coords.longitude];
        setYo(p); setDepto(''); setCentro({ punto: p, zoom: 13 });
        setAviso('Del más cercano al más lejano.');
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
        <h1>Quiénes reciben y quiénes donan</h1>
        <button className="boton" onClick={ubicarme}>Ver lo que tengo cerca</button>
      </header>
      <section className="explorar" aria-label="Organizaciones y negocios">
        <div className="clases" role="group" aria-label="Qué ver en el mapa">
          <button aria-pressed={!filtro} onClick={() => setFiltro(null)}>Todo</button>
          {FILTROS.map((x) => <button key={x.nombre} className={x.clases[0]} aria-pressed={filtro === x} onClick={() => setFiltro(x)}>{x.nombre}</button>)}
        </div>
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
            <p className="cuenta" role="status">{aviso || (todos ? `${lista.length} ${lista.length === 1 ? 'lugar' : 'lugares'}` : error ? '' : 'Cargando el mapa…')}</p>
            {error && <p className="error" role="alert">{error}</p>}
            {todos && !lista.length && <div className="vacio"><Plato />
              {todos.length ? <p>Nada coincide. Probá con otra categoría, departamento o alimento.</p>
                : <><p>Todavía no hay nadie en el mapa.</p><Link href="/registro">Sumarme</Link></>}</div>}
            <ul>
              {lista.map((f) => {
                const foco = { onFocus: () => setResaltada(f.id), onBlur: () => setResaltada(null) };
                const contenido = <>
                  <FotoPerfil foto={f.foto} alimento={f.alimentos[0]} />
                  <div><h2>{f.nombre}</h2>
                    <p>{f.rubro ?? CLASES[f.clase]} en {f.departamento}{yo && <b> {textoDistancia(distanciaKm(yo, [f.lat, f.lng]))}</b>}</p>
                    {f.alimentos.length > 0 && <p className="recibe">{f.clase === 'negocio' ? 'Suele tener' : 'Recibe'}: {f.alimentos.join(', ').toLowerCase()}</p>}</div>
                </>;
                return (
                  <li key={f.id} onMouseEnter={() => setResaltada(f.id)} onMouseLeave={() => setResaltada(null)}>
                    {/* Los negocios no tienen ficha pública: al tocarlos se abren en el mapa. */}
                    {f.clase === 'negocio' ? <button type="button" onClick={() => setAbierta({ id: f.id })} {...foco}>{contenido}</button>
                      : <Link href={`/fundacion/${f.id}`} {...foco}>{contenido}</Link>}
                  </li>);
              })}
            </ul>
          </div>
          <MapaLugares lugares={lista} resaltada={resaltada} abierta={abierta} yo={yo} centro={centro} />
        </div>
      </section>
    </main>
  );
}
