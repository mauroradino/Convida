'use client';
import Link from 'next/link';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { contenido, useSinGuardar } from '@/lib/cambios';
import { ALIMENTOS, CLASES, DEPARTAMENTOS, RUBROS, normalizarCelular, verCelular, type Categoria, type DatosFundacion, type Perfil, type Ubicacion } from '@/lib/datos';
import { repo } from '@/lib/repo';
import { MapaPunto } from './Mapa';
import { Plato } from './Plato';

export function Campo({ label, ayuda, children }: { label: string; ayuda?: string; children: (id: string, ayudaId?: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      {ayuda && <p className="ayuda" id={`${id}-a`}>{ayuda}</p>}
      {children(id, ayuda ? `${id}-a` : undefined)}
    </div>
  );
}
type Entrada = React.InputHTMLAttributes<HTMLInputElement> & { label: string; ayuda?: string };
export const Texto = ({ label, ayuda, ...p }: Entrada) => (
  <Campo label={label} ayuda={ayuda}>{(id, a) => <input id={id} aria-describedby={a} {...p} />}</Campo>
);

/** Maneja envío, espera y error. El trabajo recibe los datos del formulario.
    Con exito, muestra ese texto al guardar y avisa mientras haya cambios sin guardar. */
export function Formulario({ boton, alEnviar, children, className, exito }: {
  boton: string; alEnviar: (d: FormData) => Promise<void>; children: ReactNode; className?: string; exito?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { sucio, guardado } = useSinGuardar(form, !!exito);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError(''); setListo(false); setEnviando(true);
    try { await alEnviar(datos); if (exito) { guardado(contenido(datos)); setListo(true); } }
    catch (x) { setError(x instanceof Error ? x.message : 'Algo falló. Probá de nuevo.'); }
    finally { setEnviando(false); }
  }
  return (
    <form ref={form} onSubmit={enviar} className={className}>
      {children}
      {listo && !sucio && <p className="ok" role="status">{exito}</p>}
      {error && !sucio && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={enviando}>{enviando ? 'Un momento…' : boton}</button>
      {sucio && <div className="sin-guardar">
        {error ? <p className="error" role="alert">{error}</p> : <p role="status">Tenés cambios sin guardar</p>}
        <button className="boton chico" disabled={enviando}>{enviando ? 'Un momento…' : 'Guardar'}</button>
      </div>}
    </form>
  );
}

export const texto = (d: FormData, k: string) => String(d.get(k) ?? '').trim();
export const opcional = (d: FormData, k: string) => texto(d, k) || null;
export function celular(d: FormData, k: string) {
  const n = normalizarCelular(texto(d, k));
  if (!n) throw new Error('Revisá el celular: tiene que tener código de área y número, por ejemplo 261 555 1234.');
  return n;
}

export const Alimentos = ({ name, marcados, label }: { name: string; marcados?: string[]; label: string }) => (
  <div className="opciones" role="group" aria-label={label}>
    {ALIMENTOS.map((a) => <label key={a}><input type="checkbox" name={name} value={a} defaultChecked={marcados?.includes(a)} /><span><Plato alimento={a} />{a}</span></label>)}
  </div>
);

export const Departamento = ({ valor, alCambiar }: { valor?: string; alCambiar?: (d: string) => void }) => (
  <Campo label="Departamento">{(id) => (
    <select id={id} name="departamento" required defaultValue={valor ?? ''} onChange={(e) => alCambiar?.(e.target.value)}>
      <option value="" disabled>Elegí uno</option>
      {Object.keys(DEPARTAMENTOS).map((d) => <option key={d}>{d}</option>)}
    </select>)}</Campo>
);

export function CamposIndividual({ p }: { p?: Perfil }) {
  const [rubro, setRubro] = useState(p?.rubro ?? '');
  // Quien ya tenía cuenta aparece en el mapa sólo si lo marca.
  const [enMapa, setEnMapa] = useState(p ? p.en_mapa : true);
  const puedeEnMapa = rubro !== 'Particular';
  return (
    <>
      <fieldset>
        <legend>Quién sos</legend>
        <Texto label="Tu nombre" name="nombre" required minLength={2} maxLength={120} autoComplete="name" defaultValue={p?.nombre} />
        <Texto label="Nombre del emprendimiento" ayuda="Dejalo vacío si donás a título personal." name="emprendimiento" maxLength={120} autoComplete="organization" defaultValue={p?.emprendimiento ?? ''} />
        <Campo label="Rubro">{(id) => (
          <select id={id} name="rubro" required value={rubro} onChange={(e) => setRubro(e.target.value)}>
            <option value="" disabled>Elegí uno</option>
            {RUBROS.map((r) => <option key={r}>{r}</option>)}
          </select>)}</Campo>
        <Texto label="Celular con WhatsApp" name="telefono" type="tel" required autoComplete="tel" placeholder="261 555 1234" defaultValue={p?.telefono ? verCelular(p.telefono) : ''} />
      </fieldset>
      <CamposUbicacion titulo="Dónde estás" u={p} conMapa={puedeEnMapa && enMapa} ayudaZona="Si cocinás en tu casa. No guardamos la dirección y el punto se corre hasta 1 km.">
        {puedeEnMapa && <label className="tilde"><input type="checkbox" name="en_mapa" checked={enMapa} onChange={(e) => setEnMapa(e.target.checked)} />
          <span>Mostrar mi local en el mapa<small>Cualquiera ve el nombre del emprendimiento, el rubro, la ubicación, la foto y qué comida solés tener. Tu nombre y tu celular no se muestran ahí.</small></span></label>}
      </CamposUbicacion>
      <fieldset>
        <legend>Qué comida solés tener</legend>
        <Alimentos name="ofrece" label="Alimentos que solés tener" marcados={p?.ofrece} />
        <Campo label="Cuándo y cuánto" ayuda="Por ejemplo: pan y facturas al cierre, cerca de las 20.">{(id, a) =>
          <textarea id={id} aria-describedby={a} name="nota" rows={3} maxLength={400} defaultValue={p?.nota ?? ''} />}</Campo>
        <label className="tilde"><input type="checkbox" name="visible" defaultChecked={p?.visible} />
          <span>Quiero que las fundaciones me puedan escribir<small>Sólo las verificadas ven tu nombre y tu WhatsApp. Si no lo marcás, nadie los ve.</small></span></label>
        {puedeEnMapa && <label className="tilde"><input type="checkbox" name="en_podio" defaultChecked={p ? p.en_podio : true} />
          <span>Mostrar mi local en el podio de donaciones<small>Cualquiera ve el nombre del emprendimiento, el rubro, el departamento, la foto y tus puntos. Si lo destildás, sumás igual, pero sólo los ves vos.</small></span></label>}
      </fieldset>
    </>
  );
}
export function leerIndividual(d: FormData) {
  const emprendimiento = opcional(d, 'emprendimiento'), en_mapa = d.get('en_mapa') === 'on', en_podio = d.get('en_podio') === 'on';
  if (en_mapa && !emprendimiento) throw new Error('Para aparecer en el mapa, completá el nombre del emprendimiento.');
  const donde = en_mapa ? leerUbicacion(d)
    : { departamento: texto(d, 'departamento'), direccion: null, lat: null, lng: null, ubicacion_aproximada: false };
  return {
    nombre: texto(d, 'nombre'), emprendimiento, rubro: texto(d, 'rubro'), en_mapa, ...donde,
    telefono: celular(d, 'telefono'), ofrece: d.getAll('ofrece').map(String),
    nota: opcional(d, 'nota'), visible: d.get('visible') === 'on', en_podio,
  };
}

/** Departamento y, si va al mapa, dirección y punto. children va entre los dos. */
function CamposUbicacion({ titulo, u: f, conMapa = true, ayudaZona, children }: {
  titulo: string; u?: { [K in keyof Ubicacion]: Ubicacion[K] | null }; conMapa?: boolean; ayudaZona: string; children?: ReactNode;
}) {
  const [punto, setPunto] = useState<[number, number] | null>(f?.lat != null && f.lng != null ? [f.lat, f.lng]
    : f?.departamento ? DEPARTAMENTOS[f.departamento] ?? null : null);
  const [depto, setDepto] = useState(f?.departamento ?? '');
  const [direccion, setDireccion] = useState(f?.direccion ?? '');
  const [aproximada, setAproximada] = useState(f?.ubicacion_aproximada ?? false);
  const [aviso, setAviso] = useState('');

  // Georef: servicio oficial y gratuito de direcciones de Argentina.
  async function buscar() {
    if (!direccion.trim() || !depto) return setAviso('Completá el departamento y la dirección para buscarla.');
    setAviso('Buscando…');
    try {
      const q = new URLSearchParams({ direccion, provincia: 'mendoza', departamento: depto, max: '1' });
      const r = await fetch(`https://apis.datos.gob.ar/georef/api/direcciones?${q}`);
      const u = (await r.json()).direcciones?.[0]?.ubicacion;
      if (u?.lat == null) return setAviso('No encontramos esa dirección. Tocá el mapa para marcar el lugar.');
      setPunto([u.lat, u.lon]);
      setAviso('Listo. Si el punto no quedó justo, arrastralo.');
    } catch { setAviso('No se pudo buscar. Tocá el mapa para marcar el lugar.'); }
  }
  return (
      <fieldset>
        <legend>{titulo}</legend>
        <Departamento valor={depto} alCambiar={(d) => { setDepto(d); setPunto(DEPARTAMENTOS[d]); }} />
        {children}
        {conMapa && <>
        <label className="tilde">
          <input type="checkbox" name="aproximada" checked={aproximada} onChange={(e) => setAproximada(e.target.checked)} />
          <span>Mostrar sólo la zona<small>{ayudaZona}</small></span>
        </label>
        <Campo label={aproximada ? 'Dirección (sólo para ubicar la zona)' : 'Dirección'}>{(id) => (
          <div className="fila">
            <input id={id} name="direccion" required={!aproximada} maxLength={200} value={direccion} placeholder="Calle y número"
              onChange={(e) => setDireccion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); buscar(); } }} />
            <button type="button" className="boton claro" onClick={buscar}>Buscar</button>
          </div>)}</Campo>
        <p className="ayuda" role="status">{aviso || (punto ? 'Tocá el mapa o arrastrá el punto para ajustar.' : 'Elegí el departamento para ver el mapa.')}</p>
        {punto && <>
          <div className="marco"><MapaPunto lat={punto[0]} lng={punto[1]} alMover={setPunto} /></div>
          <input type="hidden" name="lat" value={punto[0]} /><input type="hidden" name="lng" value={punto[1]} />
        </>}
        </>}
      </fieldset>
  );
}

export function CamposFundacion({ f }: { f?: DatosFundacion }) {
  return (
    <>
      <fieldset>
        <legend>La organización</legend>
        <Texto label="Nombre" name="nombre" required minLength={2} maxLength={120} autoComplete="organization" defaultValue={f?.nombre} />
        <Campo label="Qué son" ayuda="Sirve para filtrar en el mapa.">{(id, a) => (
          <select id={id} aria-describedby={a} name="categoria" required defaultValue={f?.categoria ?? ''}>
            <option value="" disabled>Elegí una</option>
            {(['merendero', 'comedor', 'fundacion'] as Categoria[]).map((c) => <option key={c} value={c}>{CLASES[c]}</option>)}
          </select>)}</Campo>
        <Campo label="Qué hacen" ayuda="A quiénes acompañan y qué comida les sirve más.">{(id, a) =>
          <textarea id={id} aria-describedby={a} name="descripcion" required minLength={10} maxLength={800} rows={4} defaultValue={f?.descripcion} />}</Campo>
        <Texto label="Personas que comen ahí" ayuda="Un número aproximado ayuda a calcular cantidades." name="personas" type="number" min={1} max={100000} defaultValue={f?.personas ?? ''} />
      </fieldset>

      <CamposUbicacion titulo="Dónde están" u={f} ayudaZona="Para hogares o refugios. No guardamos la dirección y el punto se corre hasta 1 km." />

      <fieldset>
        <legend>Qué reciben</legend>
        <Alimentos name="recibe" label="Alimentos que reciben" marcados={f?.recibe} />
        <label className="tilde"><input type="checkbox" name="tiene_frio" defaultChecked={f?.tiene_frio} /><span>Tenemos heladera o freezer</span></label>
        <Texto label="Días y horarios para recibir" name="horarios" maxLength={200} placeholder="Lunes a viernes de 9 a 13" defaultValue={f?.horarios ?? ''} />
      </fieldset>

      <fieldset>
        <legend>Contacto</legend>
        <p className="ayuda">Estos datos aparecen en tu ficha y los puede ver cualquiera.</p>
        <Texto label="Persona de contacto" name="contacto" maxLength={120} defaultValue={f?.contacto ?? ''} />
        <Texto label="WhatsApp" name="whatsapp" type="tel" required placeholder="261 555 1234" defaultValue={f ? verCelular(f.whatsapp) : ''} />
        <Texto label="Correo público" name="email_publico" type="email" maxLength={200} defaultValue={f?.email ?? ''} />
        <Texto label="Instagram" name="instagram" maxLength={60} placeholder="@organizacion" defaultValue={f?.instagram ?? ''} />
      </fieldset>
    </>
  );
}
function leerUbicacion(d: FormData): Ubicacion {
  if (!d.get('lat')) throw new Error('Falta marcar la ubicación en el mapa.');
  const aproximada = d.get('aproximada') === 'on';
  // Dos decimales equivalen a cerca de 1 km: el punto exacto nunca sale de este navegador.
  const n = (k: string) => (aproximada ? Math.round(Number(d.get(k)) * 100) / 100 : Number(d.get(k)));
  const [lat, lng] = [n('lat'), n('lng')];
  if (lat < -37.7 || lat > -31.9 || lng < -70.7 || lng > -66.4) throw new Error('El punto quedó fuera de Mendoza. Ubicalo de nuevo en el mapa.');
  return { departamento: texto(d, 'departamento'), direccion: aproximada ? null : texto(d, 'direccion'), lat, lng, ubicacion_aproximada: aproximada };
}
export function leerFundacion(d: FormData): DatosFundacion {
  const donde = leerUbicacion(d);
  const recibe = d.getAll('recibe').map(String);
  if (!recibe.length) throw new Error('Marcá al menos un tipo de alimento que reciben.');
  const instagram = texto(d, 'instagram').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (instagram && !/^[\w.]{1,30}$/.test(instagram)) throw new Error('Revisá el usuario de Instagram.');
  return {
    nombre: texto(d, 'nombre'), categoria: texto(d, 'categoria') as Categoria, descripcion: texto(d, 'descripcion'), ...donde,
    personas: Number(d.get('personas')) || null, recibe, tiene_frio: d.get('tiene_frio') === 'on',
    horarios: opcional(d, 'horarios'), contacto: opcional(d, 'contacto'), whatsapp: celular(d, 'whatsapp'),
    email: opcional(d, 'email_publico'), instagram: instagram || null,
  };
}

/** Pide la contraseña actual, así nadie la cambia desde una sesión que quedó abierta. */
export function CambiarClave() {
  const [veces, setVeces] = useState(0); // al cambiar, el formulario se vacía
  return (
    <section aria-label="Contraseña">
      <Formulario key={veces} boton="Cambiar contraseña" alEnviar={async (d) => {
        const nueva = String(d.get('nueva'));
        if (nueva !== String(d.get('repetida'))) throw new Error('Las dos contraseñas nuevas no coinciden.');
        await repo.cambiarClave(nueva, String(d.get('actual')));
        setVeces((n) => n + 1);
      }}>
        <fieldset>
          <legend>Contraseña</legend>
          {veces > 0 && <p className="ok" role="status">Listo, ya cambiaste tu contraseña.</p>}
          <Texto label="Contraseña actual" name="actual" type="password" required autoComplete="current-password" />
          <Texto label="Contraseña nueva" ayuda="Al menos 8 caracteres." name="nueva" type="password" required minLength={8} autoComplete="new-password" />
          <Texto label="Repetí la contraseña nueva" name="repetida" type="password" required minLength={8} autoComplete="new-password" />
        </fieldset>
      </Formulario>
      <p>¿No te acordás de la actual? <Link href="/recuperar">Pedí un enlace por correo</Link></p>
    </section>
  );
}
