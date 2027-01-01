'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FotoPerfil } from '@/components/Foto';
import { Plato } from '@/components/Plato';
import { usePerfil } from '@/components/Sesion';
import { PUNTOS, puedeSumar, verPuntos, type PuestoPodio } from '@/lib/datos';
import { repo } from '@/lib/repo';

export default function Podio() {
  const perfil = usePerfil();
  const [delMes, setDelMes] = useState(true);
  const [lista, setLista] = useState<PuestoPodio[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let vigente = true; // si cambian de vista antes de que llegue, se descarta
    setLista(undefined); setError('');
    repo.podio(delMes).then((l) => { if (vigente) setLista(l); }, (e) => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [delMes]);

  return (
    <main className="hoja angosta">
      <h1>El podio de los que convidan</h1>
      <p className="descripcion">Cada donación que confirma la organización que la recibió suma {PUNTOS} puntos, sin importar la cantidad.</p>
      <div className="clases" role="group" aria-label="Período">
        <button aria-pressed={delMes} onClick={() => setDelMes(true)}>Este mes</button>
        <button aria-pressed={!delMes} onClick={() => setDelMes(false)}>Histórico</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!lista && !error && <p>Cargando…</p>}
      {lista && !lista.length && <div className="vacio"><Plato /><p>{delMes ? 'Todavía no hay puntos este mes. El primer lugar está libre.' : 'Todavía no hay puntos. El primer lugar está libre.'}</p></div>}
      {lista && lista.length > 0 && <ol className="podio">
        {lista.map((p, i) => (
          <li key={`${p.nombre}-${i}`} data-puesto={p.puesto}>
            <span className="puesto"><span className="oculto">Puesto </span>{p.puesto}</span>
            <FotoPerfil foto={p.foto} />
            <div><h2>{p.nombre}</h2><p>{[p.rubro, p.departamento].filter(Boolean).join(' en ')}</p></div>
            <b>{verPuntos(p.puntos)}</b>
          </li>))}
      </ol>}
      {perfil && puedeSumar(perfil) && !perfil.en_podio && <p>Tu local no aparece acá porque está oculto. Podés cambiarlo en <Link href="/mis-datos">Mis datos</Link>.</p>}
      {perfil === null && <p>¿Tenés un local y donás comida? <Link href="/registro?tipo=individual">Registralo</Link> para sumar puntos.</p>}
      {perfil && puedeSumar(perfil) && <Link className="boton" href="/donaciones">Doné</Link>}
    </main>
  );
}
