import Link from 'next/link';
export default function NoEncontrada() {
  return <main className="hoja angosta"><h1>Esta página no existe</h1><Link className="boton" href="/mapa">Ir al mapa</Link></main>;
}
