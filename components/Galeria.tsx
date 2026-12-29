'use client';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { MAX_GALERIA, type FotoGaleria } from '@/lib/datos';
import { repo } from '@/lib/repo';
import { preparar } from './Foto';

const Imagen = ({ foto, alt }: { foto: FotoGaleria; alt: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <a href={foto.url} target="_blank" rel="noreferrer"><img src={foto.url} alt={alt} loading="lazy" /></a>
);

/** Fotos en la ficha pública. Si no hay o no cargan, la ficha se ve igual que antes. */
export function VerGaleria({ id, nombre }: { id: string; nombre: string }) {
  const [fotos, setFotos] = useState<FotoGaleria[]>([]);
  useEffect(() => { repo.galeria(id).then(setFotos, () => setFotos([])); }, [id]);
  if (!fotos.length) return null;
  return <><h2>Fotos</h2><ul className="galeria">{fotos.map((f, i) => <li key={f.url}><Imagen foto={f} alt={`Foto ${i + 1} de ${nombre}`} /></li>)}</ul></>;
}

export function CargarGaleria({ id, nombre }: { id: string; nombre: string }) {
  const [fotos, setFotos] = useState<FotoGaleria[]>();
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState('');
  const cargar = useCallback(() => repo.galeria(id).then(setFotos), [id]);
  useEffect(() => { cargar().catch((e) => setError(e.message)); }, [cargar]);

  async function hacer(aviso: string, tarea: () => Promise<void>) {
    setError(''); setOcupado(aviso);
    try { await tarea(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Algo falló. Probá de nuevo.'); }
    // Aunque algo falle, muestra lo que quedó guardado.
    await cargar().catch(() => {});
    setOcupado('');
  }
  const libres = MAX_GALERIA - (fotos?.length ?? 0);
  function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...e.target.files ?? []];
    e.target.value = '';
    if (!archivos.length) return;
    hacer('Subiendo…', async () => {
      for (const a of archivos.slice(0, libres)) await repo.sumarAGaleria(id, await preparar(a, 1280, false));
      if (archivos.length > libres) throw new Error(`Se pueden tener hasta ${MAX_GALERIA} fotos, así que no subimos todas.`);
    });
  }
  return (
    <section className="cargar-galeria" aria-label="Fotos del lugar y las actividades">
      <h2>Fotos del lugar y las actividades</h2>
      <p className="ayuda">Hasta {MAX_GALERIA}. Las ve cualquiera en tu ficha. Si aparecen personas, pediles permiso antes; si son chicos, a su familia.</p>
      {fotos && fotos.length > 0 && <ul className="galeria">
        {fotos.map((f, i) => (
          <li key={f.url}><Imagen foto={f} alt={`Foto ${i + 1} de ${nombre}`} />
            <button type="button" className="boton chico claro" disabled={!!ocupado} aria-label={`Quitar foto ${i + 1}`}
              onClick={() => hacer('Quitando…', () => repo.quitarDeGaleria(id, f.nombre))}>Quitar</button></li>))}
      </ul>}
      <div className="botones">
        {fotos && libres > 0 && <label className="boton chico elegir">Sumar fotos<input type="file" accept="image/*" multiple onChange={elegir} disabled={!!ocupado} aria-label="Sumar fotos" /></label>}
      </div>
      <p className="ayuda" role="status">{ocupado || (fotos ? `${fotos.length} de ${MAX_GALERIA} fotos` : error ? '' : 'Cargando…')}</p>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
