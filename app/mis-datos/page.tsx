'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CamposFundacion, CamposIndividual, Formulario, leerFundacion, leerIndividual } from '@/components/Formularios';
import { CargarFoto } from '@/components/Foto';
import { usePerfil } from '@/components/Sesion';
import type { Fundacion } from '@/lib/datos';
import { repo } from '@/lib/repo';

export default function Datos() {
  const perfil = usePerfil(), router = useRouter();
  const [f, setF] = useState<Fundacion | null>();
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState('');
  const id = perfil?.id, tipo = perfil?.tipo;
  useEffect(() => { if (id && tipo === 'fundacion') repo.miFundacion().then(setF, (e) => setError(e.message)); }, [id, tipo]);

  if (perfil === null) return <main className="hoja angosta"><h1>Ingresá para ver tus datos</h1><Link className="boton" href="/ingresar?volver=/mis-datos">Ingresar</Link></main>;
  if (!perfil || (tipo === 'fundacion' && !f)) return <main className="hoja angosta">{error ? <p className="error" role="alert">{error}</p> : <p>Cargando…</p>}</main>;

  async function guardar(d: FormData) {
    setGuardado(false);
    if (f) {
      const datos = leerFundacion(d);
      await repo.guardarFundacion(f.id, { ...datos, activa: d.get('activa') === 'on' });
      await repo.guardarPerfil({ nombre: datos.nombre, departamento: datos.departamento, telefono: datos.whatsapp });
    } else await repo.guardarPerfil(leerIndividual(d));
    setGuardado(true);
  }
  return (
    <main className="hoja angosta">
      <h1>Mis datos</h1>
      {f && <p><Link href={`/fundacion/${f.id}`}>Ver mi ficha pública</Link></p>}
      {f && <CargarFoto f={f} alCambiar={(foto) => setF({ ...f, foto })} />}
      <Formulario boton="Guardar cambios" alEnviar={guardar}>
        {f ? <><CamposFundacion f={f} />
          <label className="tilde"><input type="checkbox" name="activa" defaultChecked={f.activa} /><span>Mostrar mi ficha en el mapa<small>Destildalo si por un tiempo no pueden recibir comida.</small></span></label></>
          : <CamposIndividual p={perfil} />}
        {guardado && <p className="ok" role="status">Cambios guardados.</p>}
      </Formulario>
      <button className="boton claro" onClick={async () => { await repo.salir(); router.push('/'); }}>Cerrar sesión</button>
    </main>
  );
}
