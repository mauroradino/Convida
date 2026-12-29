'use client';
import { useState, type ChangeEvent } from 'react';
import { repo, type ConFoto } from '@/lib/repo';
import { Plato } from './Plato';

/** La foto de perfil servida en un plato o, si no hay, un alimento. */
export function FotoPerfil({ foto, alimento }: { foto: string | null; alimento?: string }) {
  if (!foto) return <Plato alimento={alimento} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="plato foto"><img src={repo.urlFoto(foto)} alt="" /></span>;
}

/** Redibuja la imagen y la pasa a JPG. Así se pierden los datos ocultos, como el GPS.
    La de perfil se recorta al centro en un cuadrado; la de galería entra completa en esa medida. */
export async function preparar(archivo: File, medida: number, cuadrada: boolean): Promise<Blob> {
  const img = await createImageBitmap(archivo).catch(() => { throw new Error('No pudimos leer esa imagen. Probá con un archivo JPG o PNG.'); });
  const lado = Math.min(img.width, img.height);
  const [ancho, alto] = cuadrada ? [lado, lado] : [img.width, img.height];
  const escala = cuadrada ? medida / lado : Math.min(1, medida / Math.max(ancho, alto));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(ancho * escala)); lienzo.height = Math.max(1, Math.round(alto * escala));
  const c = lienzo.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, lienzo.width, lienzo.height);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, (img.width - ancho) / 2, (img.height - alto) / 2, ancho, alto, 0, 0, lienzo.width, lienzo.height);
  img.close();
  // Storage acepta hasta 1 MB: si una foto con mucho detalle se pasa, baja la calidad.
  for (const calidad of [0.85, 0.65, 0.45]) {
    const b = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', calidad));
    if (b && b.size <= 1048576) return b;
  }
  throw new Error('No se pudo preparar la foto. Probá con otra.');
}

export function CargarFoto({ de, alimento, ayuda, alCambiar }: { de: ConFoto; alimento?: string; ayuda: string; alCambiar?: (foto: string | null) => void }) {
  const { foto } = de;
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function guardar(archivo: File | null) {
    setError(''); setOcupado(true);
    try { const nueva = await repo.guardarFoto(de, archivo && await preparar(archivo, 512, true)); alCambiar?.(nueva); }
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
      <FotoPerfil foto={foto} alimento={alimento} />
      <div>
        <h2>Foto de perfil</h2>
        <p className="ayuda" role="status">{ocupado ? 'Guardando la foto…' : foto ? ayuda : 'Puede ser el logo o una foto del lugar. La recortamos en círculo.'}</p>
        <div className="botones">
          <label className="boton chico elegir">{foto ? 'Cambiar foto' : 'Elegir foto'}<input type="file" accept="image/*" onChange={elegir} disabled={ocupado} aria-label={foto ? 'Cambiar foto' : 'Elegir foto'} /></label>
          {foto && <button type="button" className="boton chico claro" disabled={ocupado} onClick={() => guardar(null)}>Quitar foto</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
