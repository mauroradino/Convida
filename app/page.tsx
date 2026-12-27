'use client';
import Link from 'next/link';
import { Mesa, svgPlato } from '@/components/Plato';
import { usePerfil } from '@/components/Sesion';

/** Plato dentro de una ilustración: x e y son el centro, r el radio. */
const Servido = ({ x, y, r, alimento }: { x: number; y: number; r: number; alimento: string }) => (
  <g transform={`translate(${x - r} ${y - r}) scale(${r / 24})`} dangerouslySetInnerHTML={{ __html: svgPlato(alimento).replace(/<\/?svg[^>]*>/g, '') }} />
);
const Pin = (p: { x: number; y: number; r: number; alimento: string }) => (
  <><path d={`M${p.x - p.r * 0.35} ${p.y + p.r * 0.9}h${p.r * 0.7}l${-p.r * 0.35} ${p.r * 0.5}Z`} fill="#3a1b45" /><Servido {...p} /></>
);

const PASOS = [
  {
    titulo: 'Buscás en el mapa', texto: 'Ves qué organizaciones tenés cerca y filtrás por departamento o por la comida que tenés.',
    dibujo: <><path fill="#f3eef5" d="M0 0h360v220H0z" /><path fill="#dbe0c3" d="M232 0h90l-34 84-78-16ZM0 150l70 18-14 52H0Z" />
      <path d="M-10 62 370 128M96-10 66 230M210-10l-32 240M-10 176l380 26M300-10l-26 240" stroke="#fff" strokeWidth="13" />
      <Pin x={80} y={76} r={24} alimento="Panificados" /><Pin x={286} y={142} r={24} alimento="Lácteos" /><Pin x={186} y={96} r={42} alimento="Comida preparada" /></>,
  },
  {
    titulo: 'Mirás qué necesita', texto: 'Cada ficha cuenta a quiénes acompañan, qué alimentos reciben, en qué horario y si tienen heladera.',
    dibujo: <><path fill="#ffb454" d="M0 0h360v220H0z" /><path fill="#fff" d="M40 74h280v146H40z" /><rect x="136" y="92" width="150" height="16" rx="8" fill="#3a1b45" /><rect x="136" y="118" width="96" height="10" rx="5" fill="#dccfe1" />
      <Servido x={88} y={82} r={36} alimento="Frutas y verduras" /><Servido x={84} y={174} r={22} alimento="Frutas y verduras" /><Servido x={142} y={174} r={22} alimento="Panificados" /><Servido x={200} y={174} r={22} alimento="Carnes" /></>,
  },
  {
    titulo: 'Le escribís directo', texto: 'El botón de WhatsApp ya trae el mensaje armado. Cómo y cuándo se entrega lo arreglan entre ustedes.',
    dibujo: <><path fill="#dbe0c3" d="M0 0h360v220H0z" /><path fill="#55621a" d="M64 30h238a18 18 0 0 1 18 18v52l14 20-32-4H64a18 18 0 0 1-18-18V48a18 18 0 0 1 18-18Z" />
      <text fill="#fff" fontSize="18" fontWeight="600" fontFamily="'Instrument Sans Variable', sans-serif"><tspan x="66" y="66">Hola, tengo comida para</tspan><tspan x="66" y="92">donar. ¿La pueden recibir?</tspan></text>
      <path fill="#fff" d="M62 138h118a16 16 0 0 1 16 16v20a16 16 0 0 1-16 16H62l-28 4 12-20v-20a16 16 0 0 1 16-16Z" /><text x="66" y="170" fill="#3a1b45" fontSize="18" fontWeight="600" fontFamily="'Instrument Sans Variable', sans-serif">¡Sí, gracias!</text></>,
  },
];

export default function Inicio() {
  const perfil = usePerfil();
  return (
    <main>
      <section className="portada">
        <div className="portada-texto">
          <h1>Unimos la comida que sobra con quien la necesita</h1>
          <p>Convidá es un mapa de comedores, merenderos y fundaciones de Mendoza, para que los emprendimientos gastronómicos los encuentren y les donen comida.</p>
          <Link className="boton" href="/mapa">Abrir el mapa</Link>
        </div>
        <Mesa />
      </section>

      <section className="pasos-seccion">
        <h2>Cómo funciona</h2>
        <ol className="pasos">
          {PASOS.map((p) => <li key={p.titulo}><svg viewBox="0 0 360 220" fill="none" aria-hidden="true">{p.dibujo}</svg><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}
        </ol>
      </section>

      {!perfil && <section className="publicos">
        <div>
          <h2>Tengo un emprendimiento gastronómico</h2>
          <p>Contá qué comida te suele quedar y cuándo. Si querés, las fundaciones verificadas también te pueden escribir a vos.</p>
          <Link className="boton" href="/registro?tipo=individual">Registrar mi emprendimiento</Link>
        </div>
        <div>
          <h2>Soy parte de una fundación</h2>
          <p>Aparecé en el mapa con tu foto, lo que reciben y tus horarios, para que quienes tienen comida sepan cómo ayudarlos.</p>
          <Link className="boton" href="/registro?tipo=fundacion">Sumar mi organización</Link>
        </div>
      </section>}

      <section className="preguntas">
        <h2>Lo que conviene saber</h2>
        <dl>
          <div><dt>¿Se puede donar dinero?</dt><dd>No. Convidá es sólo para donar comida y no recibe ni mueve plata.</dd></div>
          <div><dt>¿Quién lleva la comida?</dt><dd>Lo acuerdan quien dona y quien recibe. Convidá los pone en contacto y no interviene en la entrega.</dd></div>
          <div><dt>¿Necesito una cuenta para buscar?</dt><dd>No. El mapa y los contactos de las organizaciones están abiertos. La cuenta sirve para que te encuentren a vos.</dd></div>
          <div><dt>¿Cómo sé si una organización es confiable?</dt><dd>Las que revisamos dicen “Organización verificada”. Si todavía no lo está, la ficha te avisa para que confirmes los datos antes de llevar algo.</dd></div>
        </dl>
        <Link className="boton" href="/mapa">Abrir el mapa</Link>
      </section>
    </main>
  );
}
