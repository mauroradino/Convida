'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MapaPunto } from '@/components/Mapa';
import { FotoPerfil } from '@/components/Foto';
import { VerGaleria } from '@/components/Galeria';
import { Alimentos } from '@/components/Plato';
import { usePerfil } from '@/components/Sesion';
import { linkWhatsapp, puedeSumar, verCelular, type Fundacion } from '@/lib/datos';
import { repo } from '@/lib/repo';

export default function Ficha() {
  const { id } = useParams<{ id: string }>();
  const perfil = usePerfil();
  const [f, setF] = useState<Fundacion | null>();
  const [error, setError] = useState('');
  useEffect(() => { repo.fundacion(id).then(setF, (e) => setError(e.message)); }, [id]);
  if (error) return <main className="hoja"><p className="error" role="alert">{error}</p></main>;
  if (f === undefined) return <main className="hoja"><p>Cargando ficha…</p></main>;
  if (!f) return <main className="hoja angosta"><h1>Esta ficha no está disponible</h1><p>Puede que la organización la haya ocultado.</p><Link className="boton" href="/mapa">Volver al mapa</Link></main>;

  const quien = perfil?.tipo === 'individual' ? `, soy ${perfil.emprendimiento || perfil.nombre}` : '';
  const saludo = `Hola${quien}. Los encontré en Convidá y tengo comida para donar. ¿La pueden recibir?`;
  return (
    <main>
      <header className="cabecera">
        <FotoPerfil foto={f.foto} alimento={f.recibe[0]} />
        <div>
          <Link href="/mapa">Volver al mapa</Link>
          <h1>{f.nombre}</h1>
          <p>{f.departamento}, Mendoza</p>
        </div>
      </header>
      <div className="hoja ficha">
        <aside className="contacto">
          <h2>Contacto</h2>
          {f.contacto && <p>{f.contacto}</p>}
          <a className="boton whatsapp" href={linkWhatsapp(f.whatsapp, saludo)} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
          <dl>
            <div><dt>Celular</dt><dd><a href={`tel:+549${f.whatsapp}`}>{verCelular(f.whatsapp)}</a></dd></div>
            {f.email && <div><dt>Correo</dt><dd><a href={`mailto:${f.email}`}>{f.email}</a></dd></div>}
            {f.instagram && <div><dt>Instagram</dt><dd><a href={`https://www.instagram.com/${f.instagram}/`} target="_blank" rel="noreferrer">@{f.instagram}</a></dd></div>}
          </dl>
          <p className={f.verificada ? 'sello si' : 'sello'}>{f.verificada ? 'Organización verificada' : 'Sin verificar todavía. Confirmá los datos antes de llevar algo.'}</p>
          {perfil && puedeSumar(perfil) && f.verificada && f.usuario_id && <Link href={`/donaciones?para=${f.id}`}>Ya les doné: sumar mis puntos</Link>}
          {perfil?.id && perfil.id === f.usuario_id && <Link href="/mis-datos">Editar mi ficha</Link>}
        </aside>
        <div>
          <p className="descripcion">{f.descripcion}</p>
          <h2>Qué reciben</h2>
          <Alimentos lista={f.recibe} />
          <dl>
            {f.horarios && <div><dt>Cuándo</dt><dd>{f.horarios}</dd></div>}
            {f.personas && <div><dt>Cuántos comen ahí</dt><dd>Unas {f.personas.toLocaleString('es-AR')} personas</dd></div>}
            <div><dt>Frío</dt><dd>{f.tiene_frio ? 'Tienen heladera o freezer' : 'No tienen heladera'}</dd></div>
          </dl>
          <VerGaleria id={f.id} nombre={f.nombre} />
          <h2>Dónde están</h2>
          <p>{f.ubicacion_aproximada ? 'El mapa muestra sólo la zona. Pedí la dirección al escribirles.' : <>{f.direccion}, {f.departamento}. <a href={`https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`} target="_blank" rel="noreferrer">Cómo llegar</a></>}</p>
          <div className="marco"><MapaPunto lat={f.lat} lng={f.lng} alimento={f.recibe[0]} foto={f.foto} aproximada={f.ubicacion_aproximada} /></div>
        </div>
      </div>
    </main>
  );
}
