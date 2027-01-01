'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CamposFundacion, CamposIndividual, CambiarClave, Formulario, leerFundacion, leerIndividual } from '@/components/Formularios';
import { CargarFoto } from '@/components/Foto';
import { CargarGaleria } from '@/components/Galeria';
import { usePerfil } from '@/components/Sesion';
import { PUNTOS, puedeSumar, type Fundacion, type Perfil } from '@/lib/datos';
import { repo } from '@/lib/repo';

/** A dónde va quien entra acá sin haber iniciado sesión. */
const SIN_SESION = '/';

export default function Datos() {
  const contexto = usePerfil(), router = useRouter();
  const [leido, setLeido] = useState<Perfil | null>();
  const [enlaceVencido, setEnlaceVencido] = useState(false);
  const perfil = contexto ?? leido;
  const [f, setF] = useState<Fundacion | null>();
  const [error, setError] = useState('');
  const id = perfil?.id, tipo = perfil?.tipo;
  useEffect(() => { if (id && tipo === 'fundacion') repo.miFundacion().then(setF, (e) => setError(e.message)); }, [id, tipo]);

  // Recién ingresada la persona, el contexto todavía puede decir que no hay sesión: se confirma antes de sacarla de acá.
  useEffect(() => {
    if (contexto !== null) return;
    // El enlace vencido del mail de confirmación llega acá con #error=…: ahí sí hay que ofrecer ingresar.
    if (/[#&]error=/.test(location.hash)) { setEnlaceVencido(true); return; }
    let vigente = true;
    repo.perfil().then((p) => { if (!vigente) return; setLeido(p); if (!p) router.replace(SIN_SESION); }, (e) => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [contexto, router]);

  if (!perfil && enlaceVencido) return <main className="hoja angosta"><h1>Ingresá para ver tus datos</h1><Link className="boton" href="/ingresar?volver=/mis-datos">Ingresar</Link></main>;
  if (!perfil || (tipo === 'fundacion' && !f)) return <main className="hoja angosta">{error ? <p className="error" role="alert">{error}</p> : <p>Cargando…</p>}</main>;

  async function guardar(d: FormData) {
    if (f) {
      const datos = leerFundacion(d);
      await repo.guardarFundacion(f.id, { ...datos, activa: d.get('activa') === 'on' });
      await repo.guardarPerfil({ nombre: datos.nombre, departamento: datos.departamento, telefono: datos.whatsapp });
    } else await repo.guardarPerfil(leerIndividual(d));
  }
  return (
    <main className="hoja angosta">
      <h1>Mis datos</h1>
      {f && <p><Link href={`/fundacion/${f.id}`}>Ver mi ficha pública</Link></p>}
      {puedeSumar(perfil) && <section className="aviso" aria-label="Donaciones">
        <p><b>¿Donaste comida?</b> Contanos a quién. Cuando te lo confirmen, sumás {PUNTOS} puntos.</p>
        <Link className="boton" href="/donaciones">Doné</Link>
      </section>}
      {f ? <>
        <CargarFoto de={{ tabla: 'fundaciones', id: f.id, foto: f.foto }} alimento={f.recibe[0]} ayuda="Se ve en el mapa, en la lista y en tu ficha."
          alCambiar={(foto) => setF((x) => x && { ...x, foto })} />
        <CargarGaleria id={f.id} nombre={f.nombre} />
      </> : <CargarFoto de={{ tabla: 'perfiles', id: perfil.id, foto: perfil.foto }} alimento={perfil.ofrece[0]}
        ayuda="Se ve en el mapa y en el podio, si elegiste aparecer, y en la lista que ven las fundaciones verificadas." />}
      <Formulario boton="Guardar cambios" alEnviar={guardar} exito="Cambios guardados.">
        {f ? <><CamposFundacion f={f} />
          <label className="tilde"><input type="checkbox" name="activa" defaultChecked={f.activa} /><span>Mostrar mi ficha en el mapa<small>Destildalo si por un tiempo no pueden recibir comida.</small></span></label></>
          : <CamposIndividual p={perfil} />}
      </Formulario>
      <CambiarClave />
      <button className="boton claro" data-sale onClick={async () => { await repo.salir(); router.push('/'); }}>Cerrar sesión</button>
    </main>
  );
}
