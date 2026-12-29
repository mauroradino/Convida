'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alimentos, Plato } from '@/components/Plato';
import { FotoPerfil } from '@/components/Foto';
import { usePerfil } from '@/components/Sesion';
import { linkWhatsapp, verCelular, type Fundacion, type Perfil } from '@/lib/datos';
import { repo } from '@/lib/repo';

export default function Emprendimientos() {
  const perfil = usePerfil();
  const [mia, setMia] = useState<Fundacion | null>();
  const [lista, setLista] = useState<Perfil[]>();
  const [error, setError] = useState('');
  const esFundacion = perfil?.tipo === 'fundacion';
  useEffect(() => {
    if (esFundacion) Promise.all([repo.miFundacion(), repo.emprendimientos()]).then(([f, l]) => { setMia(f); setLista(l); }, (e) => setError(e.message));
  }, [esFundacion]);

  if (perfil === undefined) return <main className="hoja"><p>Cargando…</p></main>;
  if (!esFundacion) return <main className="hoja angosta"><h1>Esta lista es para fundaciones</h1><p>Muestra los emprendimientos que quieren que les escriban.</p><Link className="boton" href={perfil ? '/mapa' : '/ingresar?volver=/emprendimientos'}>{perfil ? 'Ir al mapa' : 'Ingresar'}</Link></main>;
  return (
    <main className="hoja">
      <h1>Quiénes donan</h1>
      <p className="descripcion">Emprendimientos que quieren que las fundaciones les escriban.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!lista && !error && <p>Cargando…</p>}
      {mia && !mia.verificada && <div className="vacio"><Plato /><p>Vas a ver esta lista cuando verifiquemos tu organización. Así cuidamos los celulares de quienes donan. Mientras tanto, tu ficha ya está en el mapa.</p><Link href={`/fundacion/${mia.id}`}>Ver mi ficha</Link></div>}
      {mia?.verificada && lista && !lista.length && <div className="vacio"><Plato /><p>Todavía no se sumó ningún emprendimiento.</p></div>}
      <ul className="donantes">
        {lista?.map((p) => {
          const nombre = p.emprendimiento || p.nombre;
          return (
            <li key={p.id}>
              {p.foto && <FotoPerfil foto={p.foto} />}
              <h2>{nombre}</h2>
              <p>{[p.rubro, p.departamento].filter(Boolean).join(' en ')}</p>
              {p.ofrece.length > 0 && <Alimentos lista={p.ofrece} />}
              {p.nota && <p>{p.nota}</p>}
              {p.telefono && <a className="boton whatsapp" href={linkWhatsapp(p.telefono, `Hola ${p.nombre}, somos ${perfil.nombre}. Vimos en Convidá que suelen tener comida para donar.`)} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>}
              {p.telefono && <p className="celular">{p.nombre}, {verCelular(p.telefono)}</p>}
            </li>);
        })}
      </ul>
    </main>
  );
}
