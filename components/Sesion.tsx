'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Perfil } from '@/lib/datos';
import { ES_DEMO, repo } from '@/lib/repo';

/** undefined = todavía cargando; null = sin sesión */
const Contexto = createContext<Perfil | null | undefined>(undefined);
export const usePerfil = () => useContext(Contexto);

export function Sesion({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>();
  useEffect(() => {
    const cargar = () => repo.perfil().then(setPerfil, () => setPerfil(null));
    cargar();
    return repo.alCambiarSesion(cargar);
  }, []);
  const ruta = usePathname();
  const actual = (r: string) => (ruta === r ? 'page' : undefined);
  return (
    <Contexto.Provider value={perfil}>
      {ES_DEMO && <p className="demo">Modo demo: todas las organizaciones son ficticias.</p>}
      <header className="barra">
        <Link href="/" className="marca">
          <picture>
            {/* En el celular va sólo el símbolo, para que el menú entre en un renglón. */}
            <source media="(max-width: 34rem)" srcSet="/logo-simbolo.svg" width={450} height={450} />
            <img src="/logo.svg" alt="Convidá" width={1970} height={440} />
          </picture>
        </Link>
        <nav aria-label="Principal">
          <Link href="/mapa" aria-current={actual('/mapa')}>Mapa</Link>
          <Link href="/podio" aria-current={actual('/podio')}>Podio</Link>
          {perfil === null && <>
            <Link href="/ingresar" aria-current={actual('/ingresar')}>Ingresar</Link>
            <Link href="/registro" className="boton chico">Registrarme</Link>
          </>}
          {perfil && <>
            {perfil.tipo === 'fundacion' && <Link href="/emprendimientos" aria-current={actual('/emprendimientos')}>Quiénes donan</Link>}
            <Link href="/donaciones" aria-current={actual('/donaciones')}>Donaciones</Link>
            <Link href="/mis-datos" aria-current={actual('/mis-datos')}>Mis datos</Link>
          </>}
        </nav>
      </header>
      {children}
      <footer className="pie">
        <p>Convidá sólo pone en contacto a quien tiene comida con quien la necesita. No recibe dinero ni interviene en las entregas.</p>
        <img src="/logo-damasco.svg" alt="" width={1970} height={440} />
      </footer>
    </Contexto.Provider>
  );
}
