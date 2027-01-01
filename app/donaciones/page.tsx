'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { preparar } from '@/components/Foto';
import { Alimentos as Elegir, Campo, Formulario, Texto, opcional, texto } from '@/components/Formularios';
import { Alimentos, Plato } from '@/components/Plato';
import { usePerfil } from '@/components/Sesion';
import { DIAS_PARA_CARGAR, DIAS_PARA_CONTESTAR, PUNTOS, fechaMendoza, linkWhatsapp, puedeSumar, verFecha, verPuntos, type Donacion, type Fundacion, type Perfil } from '@/lib/datos';
import { repo } from '@/lib/repo';

const falla = (e: unknown) => (e instanceof Error ? e.message : 'Algo falló. Probá de nuevo.');

/** Mis donaciones y cómo volver a pedirlas después de un cambio. */
function useDonaciones() {
  const [lista, setLista] = useState<Donacion[]>();
  const [error, setError] = useState('');
  const cargar = useCallback(() => repo.donaciones().then((l) => { setLista(l); setError(''); }, (e) => setError(falla(e))), []);
  useEffect(() => { cargar(); }, [cargar]);
  // Si un mail no salió en su momento, se vuelve a pedir al entrar.
  const faltan = lista?.some((d) => !d.avisada && !d.vencida);
  useEffect(() => { if (faltan) repo.avisar(); }, [faltan]);
  return { lista, error, cargar };
}

/** Botón que espera a que termine y muestra el error al lado. */
function Accion({ children, claro, hacer }: { children: string; claro?: boolean; hacer: () => Promise<void> }) {
  const [estado, setEstado] = useState<'espera' | { error: string } | null>(null);
  return (
    <>
      <button className={`boton chico${claro ? ' claro' : ''}`} disabled={estado === 'espera'}
        onClick={() => { setEstado('espera'); hacer().then(() => setEstado(null), (e) => setEstado({ error: falla(e) })); }}>{children}</button>
      {estado && estado !== 'espera' && <p className="error" role="alert">{estado.error}</p>}
    </>
  );
}

/** La foto de la entrega es privada: se pide un enlace que dura una hora. */
function FotoEntrega({ foto }: { foto: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => { repo.urlDonacion(foto).then(setUrl, () => {}); }, [foto]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <a className="entrega" href={url} target="_blank" rel="noreferrer"><img src={url} alt="Foto de la donación" loading="lazy" /></a> : null;
}

const Renglon = ({ d, quien, estado, children }: { d: Donacion; quien: string; estado?: string; children?: React.ReactNode }) => (
  <li>
    <h3>{quien}</h3>
    <p className="celular">{verFecha(d.fecha)}{estado && <>. <b className={`estado ${d.estado}`}>{estado}</b></>}</p>
    <Alimentos lista={d.alimentos} />
    {d.detalle && <p>{d.detalle}</p>}
    <FotoEntrega foto={d.foto} />
    {children && <div className="botones">{children}</div>}
  </li>
);

function DeLocal({ perfil }: { perfil: Perfil }) {
  const { lista, error, cargar } = useDonaciones();
  const para = useSearchParams().get('para') ?? '';
  const [orgs, setOrgs] = useState<Fundacion[]>();
  const [falloOrgs, setFalloOrgs] = useState('');
  const [veces, setVeces] = useState(0); // al cambiar, el formulario se vacía
  const [ultima, setUltima] = useState<{ org: Fundacion; fecha: string; mail: boolean }>();
  useEffect(() => {
    repo.fundaciones().then((l) => setOrgs(l.filter((f) => f.verificada && f.usuario_id)), (e) => setFalloOrgs(falla(e)));
  }, []);
  const puntos = PUNTOS * (lista?.filter((d) => d.estado === 'confirmada').length ?? 0);

  async function enviar(d: FormData) {
    const org = orgs?.find((f) => f.id === texto(d, 'fundacion'));
    const alimentos = d.getAll('alimentos').map(String), fecha = texto(d, 'fecha');
    if (!org) throw new Error('Elegí a qué organización le donaste.');
    if (!alimentos.length) throw new Error('Marcá al menos un tipo de alimento.');
    const archivo = d.get('foto');
    if (!(archivo instanceof File) || !archivo.size) throw new Error('Sumá una foto de lo que donaste.');
    const foto = await preparar(archivo, 1280, false);
    await repo.cargarDonacion({ fundacion_id: org.id, fecha, alimentos, detalle: opcional(d, 'detalle'), foto });
    setUltima({ org, fecha, mail: await repo.avisar() }); setVeces((n) => n + 1); await cargar();
  }
  const estado = (d: Donacion) => d.estado === 'confirmada' ? `Confirmada: ${verPuntos(PUNTOS)}` : d.estado === 'rechazada' ? 'No la reconocieron: no suma'
    : d.vencida ? 'Venció sin respuesta: no suma' : 'Esperando que la confirmen';
  return (
    <>
      {lista && <p className="descripcion">Tenés <b>{verPuntos(puntos)}</b>. {perfil.en_podio ? <Link href="/podio">Ver el podio</Link> : <>No aparecés en el podio; podés cambiarlo en <Link href="/mis-datos">Mis datos</Link>.</>}</p>}
      {(error || falloOrgs) && <p className="error" role="alert">{error || falloOrgs}</p>}
      {ultima && <div className="aviso" role="status">
        <p><b>Listo, la cargaste.</b> {ultima.mail ? `Le mandamos un mail a ${ultima.org.nombre} para que la confirme.` : `No pudimos mandarle el mail a ${ultima.org.nombre}. Avisales vos para que la confirmen.`} Tienen {DIAS_PARA_CONTESTAR} días para contestar. Si la confirman, sumás {PUNTOS} puntos.</p>
        <a className="boton whatsapp chico" target="_blank" rel="noreferrer" href={linkWhatsapp(ultima.org.whatsapp,
          `Hola, soy ${perfil.emprendimiento}. Cargué en Convidá la donación del ${verFecha(ultima.fecha)}. ¿La pueden confirmar? ${location.origin}/donaciones`)}>Avisarles por WhatsApp</a>
      </div>}
      {orgs && !orgs.length && <div className="vacio"><Plato /><p>Todavía no hay organizaciones verificadas que puedan confirmar donaciones.</p></div>}
      {orgs && orgs.length > 0 && <Formulario key={veces} boton="Doné" alEnviar={enviar}>
        <fieldset>
          <legend>Contanos qué donaste</legend>
          <Campo label="¿A quién le donaste?" ayuda="Aparecen las organizaciones verificadas, que son las que pueden confirmarla.">{(id, a) => (
            <select id={id} aria-describedby={a} name="fundacion" required defaultValue={orgs.some((f) => f.id === para) ? para : ''}>
              <option value="" disabled>Elegí una</option>
              {orgs.map((f) => <option key={f.id} value={f.id}>{f.nombre}, {f.departamento}</option>)}
            </select>)}</Campo>
          <Texto label="¿Qué día?" ayuda={`Hasta ${DIAS_PARA_CARGAR} días atrás. Se cuenta una por día a cada organización.`} name="fecha" type="date" required
            min={fechaMendoza(-DIAS_PARA_CARGAR)} max={fechaMendoza()} defaultValue={fechaMendoza()} />
          <Campo label="Foto de la donación" ayuda="La ven la organización y el equipo de Convidá. Mostrá la comida, sin personas.">{(id, a) =>
            <input id={id} aria-describedby={a} name="foto" type="file" accept="image/*" required />}</Campo>
          <p className="rotulo">¿Qué donaste?</p>
          <Elegir name="alimentos" label="Qué donaste" />
          <Texto label="Detalle (opcional)" ayuda="Lo ve sólo la organización, para reconocerla." name="detalle" maxLength={200} placeholder="Dos bolsas de pan" />
        </fieldset>
      </Formulario>}
      {lista && lista.length > 0 && <><h2>Lo que cargaste</h2>
        <ul className="donaciones">{lista.map((d) => <Renglon key={d.id} d={d} quien={d.fundacion} estado={estado(d)}>
          {d.estado === 'pendiente' && <Accion claro hacer={async () => { await repo.borrarDonacion(d); await cargar(); }}>Borrar</Accion>}
        </Renglon>)}</ul></>}
    </>
  );
}

function DeOrganizacion() {
  const { lista, error, cargar } = useDonaciones();
  const [mia, setMia] = useState<Fundacion | null>();
  const [fallo, setFallo] = useState('');
  useEffect(() => { repo.miFundacion().then(setMia, (e) => setFallo(falla(e))); }, []);
  if (error || fallo) return <p className="error" role="alert">{error || fallo}</p>;
  if (!lista || mia === undefined) return <p>Cargando…</p>;
  if (!mia?.verificada) return <div className="vacio"><Plato /><p>Vas a poder confirmar donaciones cuando verifiquemos tu organización. Así los puntos son de verdad.</p></div>;
  const contestar = (d: Donacion, e: 'confirmada' | 'rechazada') => async () => { await repo.contestarDonacion(d.id, e); if (e === 'confirmada') await repo.avisar(); await cargar(); };
  const pendientes = lista.filter((d) => d.estado === 'pendiente' && !d.vencida), resto = lista.filter((d) => !pendientes.includes(d));
  return (
    <>
      <p className="descripcion">Los locales cargan lo que les donaron. Si lo recibieron, confirmalo y el local suma {PUNTOS} puntos.</p>
      <h2>Para contestar</h2>
      {!pendientes.length && <div className="vacio"><Plato /><p>No tenés donaciones para contestar.</p></div>}
      <ul className="donaciones">{pendientes.map((d) => <Renglon key={d.id} d={d} quien={d.local}>
        <Accion hacer={contestar(d, 'confirmada')}>La recibimos</Accion>
        <Accion claro hacer={contestar(d, 'rechazada')}>No la recibimos</Accion>
      </Renglon>)}</ul>
      {resto.length > 0 && <><h2>Anteriores</h2>
        <ul className="donaciones">{resto.map((d) => <Renglon key={d.id} d={d} quien={d.local}
          estado={d.estado === 'confirmada' ? 'La recibieron' : d.estado === 'rechazada' ? 'No la recibieron' : 'Venció sin respuesta'}>
          {!d.vencida && <Accion claro hacer={contestar(d, d.estado === 'confirmada' ? 'rechazada' : 'confirmada')}>{d.estado === 'confirmada' ? 'Corregir: no la recibimos' : 'Corregir: la recibimos'}</Accion>}
        </Renglon>)}</ul></>}
    </>
  );
}

function Pantalla() {
  const perfil = usePerfil();
  if (perfil === undefined) return <main className="hoja angosta"><p>Cargando…</p></main>;
  if (!perfil) return <main className="hoja angosta"><h1>Ingresá para ver tus donaciones</h1><Link className="boton" href="/ingresar?volver=/donaciones">Ingresar</Link></main>;
  return (
    <main className="hoja angosta">
      <h1>Donaciones</h1>
      {perfil.tipo === 'fundacion' ? <DeOrganizacion /> : puedeSumar(perfil) ? <DeLocal perfil={perfil} />
        : <><p>Los puntos son para locales gastronómicos. Si tenés uno, completá el nombre y el rubro en Mis datos.</p><Link className="boton" href="/mis-datos">Ir a Mis datos</Link></>}
    </main>
  );
}
export default function Pagina() { return <Suspense><Pantalla /></Suspense>; }
