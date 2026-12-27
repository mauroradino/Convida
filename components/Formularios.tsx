'use client';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { ALIMENTOS, DEPARTAMENTOS, RUBROS, normalizarCelular, verCelular, type DatosFundacion, type Perfil } from '@/lib/datos';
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

/** Maneja envío, espera y error. El trabajo recibe los datos del formulario. */
export function Formulario({ boton, alEnviar, children, className }: {
  boton: string; alEnviar: (d: FormData) => Promise<void>; children: ReactNode; className?: string;
}) {
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(''); setEnviando(true);
    try { await alEnviar(new FormData(e.currentTarget)); }
    catch (x) { setError(x instanceof Error ? x.message : 'Algo falló. Probá de nuevo.'); }
    finally { setEnviando(false); }
  }
  return (
    <form onSubmit={enviar} className={className}>
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="boton" disabled={enviando}>{enviando ? 'Un momento…' : boton}</button>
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

const Alimentos = ({ name, marcados, label }: { name: string; marcados?: string[]; label: string }) => (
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
  return (
    <>
      <fieldset>
        <legend>Quién sos</legend>
        <Texto label="Tu nombre" name="nombre" required minLength={2} maxLength={120} autoComplete="name" defaultValue={p?.nombre} />
        <Texto label="Nombre del emprendimiento" ayuda="Dejalo vacío si donás a título personal." name="emprendimiento" maxLength={120} autoComplete="organization" defaultValue={p?.emprendimiento ?? ''} />
        <Campo label="Rubro">{(id) => (
          <select id={id} name="rubro" required defaultValue={p?.rubro ?? ''}>
            <option value="" disabled>Elegí uno</option>
            {RUBROS.map((r) => <option key={r}>{r}</option>)}
          </select>)}</Campo>
        <Departamento valor={p?.departamento ?? undefined} />
        <Texto label="Celular con WhatsApp" name="telefono" type="tel" required autoComplete="tel" placeholder="261 555 1234" defaultValue={p?.telefono ? verCelular(p.telefono) : ''} />
      </fieldset>
      <fieldset>
        <legend>Qué comida solés tener</legend>
        <Alimentos name="ofrece" label="Alimentos que solés tener" marcados={p?.ofrece} />
        <Campo label="Cuándo y cuánto" ayuda="Por ejemplo: pan y facturas al cierre, cerca de las 20.">{(id, a) =>
          <textarea id={id} aria-describedby={a} name="nota" rows={3} maxLength={400} defaultValue={p?.nota ?? ''} />}</Campo>
        <label className="tilde"><input type="checkbox" name="visible" defaultChecked={p?.visible} />
          <span>Quiero que las fundaciones me puedan escribir<small>Sólo las verificadas ven tu nombre y tu WhatsApp. Si no lo marcás, nadie los ve.</small></span></label>
      </fieldset>
    </>
  );
}
export const leerIndividual = (d: FormData) => ({
  nombre: texto(d, 'nombre'), emprendimiento: opcional(d, 'emprendimiento'), rubro: texto(d, 'rubro'),
  departamento: texto(d, 'departamento'), telefono: celular(d, 'telefono'), ofrece: d.getAll('ofrece').map(String),
  nota: opcional(d, 'nota'), visible: d.get('visible') === 'on',
});

export function CamposFundacion({ f }: { f?: DatosFundacion }) {
  const [punto, setPunto] = useState<[number, number] | null>(f ? [f.lat, f.lng] : null);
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
    <>
      <fieldset>
        <legend>La organización</legend>
        <Texto label="Nombre" name="nombre" required minLength={2} maxLength={120} autoComplete="organization" defaultValue={f?.nombre} />
        <Campo label="Qué hacen" ayuda="A quiénes acompañan y qué comida les sirve más.">{(id, a) =>
          <textarea id={id} aria-describedby={a} name="descripcion" required minLength={10} maxLength={800} rows={4} defaultValue={f?.descripcion} />}</Campo>
        <Texto label="Personas que comen ahí" ayuda="Un número aproximado ayuda a calcular cantidades." name="personas" type="number" min={1} max={100000} defaultValue={f?.personas ?? ''} />
      </fieldset>

      <fieldset>
        <legend>Dónde están</legend>
        <Departamento valor={depto} alCambiar={(d) => { setDepto(d); setPunto(DEPARTAMENTOS[d]); }} />
        <label className="tilde">
          <input type="checkbox" name="aproximada" checked={aproximada} onChange={(e) => setAproximada(e.target.checked)} />
          <span>Mostrar sólo la zona<small>Para hogares o refugios. No guardamos la dirección y el punto se corre hasta 1 km.</small></span>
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
      </fieldset>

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
export function leerFundacion(d: FormData): DatosFundacion {
  if (!d.get('lat')) throw new Error('Falta marcar la ubicación en el mapa.');
  const recibe = d.getAll('recibe').map(String);
  if (!recibe.length) throw new Error('Marcá al menos un tipo de alimento que reciben.');
  const instagram = texto(d, 'instagram').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (instagram && !/^[\w.]{1,30}$/.test(instagram)) throw new Error('Revisá el usuario de Instagram.');
  const aproximada = d.get('aproximada') === 'on';
  // Dos decimales equivalen a cerca de 1 km: el punto exacto nunca sale de este navegador.
  const n = (k: string) => (aproximada ? Math.round(Number(d.get(k)) * 100) / 100 : Number(d.get(k)));
  const [lat, lng] = [n('lat'), n('lng')];
  if (lat < -37.7 || lat > -31.9 || lng < -70.7 || lng > -66.4) throw new Error('El punto quedó fuera de Mendoza. Ubicalo de nuevo en el mapa.');
  return {
    nombre: texto(d, 'nombre'), descripcion: texto(d, 'descripcion'), departamento: texto(d, 'departamento'),
    direccion: aproximada ? null : texto(d, 'direccion'), lat, lng, ubicacion_aproximada: aproximada,
    personas: Number(d.get('personas')) || null, recibe, tiene_frio: d.get('tiene_frio') === 'on',
    horarios: opcional(d, 'horarios'), contacto: opcional(d, 'contacto'), whatsapp: celular(d, 'whatsapp'),
    email: opcional(d, 'email_publico'), instagram: instagram || null,
  };
}
