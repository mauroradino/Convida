'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Formulario, Texto, texto } from '@/components/Formularios';
import { repo } from '@/lib/repo';

function Pantalla() {
  const router = useRouter(), nueva = useSearchParams().has('nueva');
  const [enviado, setEnviado] = useState(false);
  if (enviado) return <main className="hoja angosta"><h1>Revisá tu correo</h1><p>Si ese correo tiene una cuenta, te llega un enlace para elegir otra contraseña.</p></main>;
  return (
    <main className="hoja angosta">
      <h1>{nueva ? 'Elegí una contraseña nueva' : 'Recuperar la contraseña'}</h1>
      {nueva
        ? <Formulario key="nueva" boton="Guardar contraseña" alEnviar={async (d) => { await repo.cambiarClave(String(d.get('clave'))); router.push('/mapa'); }}>
            <Texto label="Contraseña nueva" ayuda="Al menos 8 caracteres." name="clave" type="password" required minLength={8} autoComplete="new-password" /></Formulario>
        : <Formulario key="pedir" boton="Mandarme el enlace" alEnviar={async (d) => { await repo.pedirClaveNueva(texto(d, 'email').toLowerCase()); setEnviado(true); }}>
            <Texto label="Correo" name="email" type="email" required autoComplete="email" /></Formulario>}
    </main>
  );
}
export default function Pagina() { return <Suspense><Pantalla /></Suspense>; }
