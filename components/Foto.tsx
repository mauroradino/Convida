'use client';
import { useState, type ChangeEvent } from 'react';
import type { Fundacion } from '@/lib/datos';
import { repo } from '@/lib/repo';
import { Plato } from './Plato';

/** La foto de la organización servida en un plato o, si no tiene, un alimento que recibe. */
export function FotoFundacion({ f }: { f: Fundacion }) {
  if (!f.foto) return <Plato alimento={f.recibe[0]} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="plato foto"><img src={repo.urlFoto(f.foto)} alt="" /></span>;
}

/** Recorta al centro en un cuadrado de 512 px. Al redibujar se pierden los datos ocultos, como el GPS. */
async function preparar(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo).catch(() => { throw new Error('No pudimos leer esa imagen. Probá con un archivo JPG o PNG.'); });
  const lado = Math.min(img.width, img.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 512;
  const c = lienzo.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 512, 512);
  img.close();
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la foto. Probá con otra.'))), 'image/jpeg', 0.85));
}

export function CargarFoto({ f, alCambiar }: { f: Fundacion; alCambiar: (foto: string | null) => void }) {
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function guardar(archivo: File | null) {
    setError(''); setOcupado(true);
    try { alCambiar(await repo.guardarFoto(f, archivo && await preparar(archivo))); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar la foto. Probá de nuevo.'); }
    finally { setOcupado(false); }
  }
  function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (archivo) guardar(archivo);
  }
  return (
    <section className="cargar-foto" aria-label="Foto de perfil">
      <FotoFundacion f={f} />
      <div>
        <h2>Foto de perfil</h2>
        <p className="ayuda" role="status">{ocupado ? 'Guardando la foto…' : f.foto ? 'Se ve en el mapa, en la lista y en tu ficha.' : 'Puede ser el logo o una foto del lugar. La recortamos en círculo.'}</p>
        <div className="botones">
          <label className="boton chico elegir">{f.foto ? 'Cambiar foto' : 'Elegir foto'}<input type="file" accept="image/*" onChange={elegir} disabled={ocupado} aria-label={f.foto ? 'Cambiar foto' : 'Elegir foto'} /></label>
          {f.foto && <button type="button" className="boton chico claro" disabled={ocupado} onClick={() => guardar(null)}>Quitar foto</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
