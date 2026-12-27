'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Formulario, Texto, texto } from '@/components/Formularios';
import { ES_DEMO, repo } from '@/lib/repo';
import { rutaVolver } from '@/lib/volver';

function Pantalla() {
  const router = useRouter(), q = useSearchParams();
  return (
    <main className="hoja angosta">
      <h1>Ingresar</h1>
      {ES_DEMO && <p>Para ver el lado de una fundación en la demo, entrá con <b>ejemplo1@example.org</b> y cualquier contraseña.</p>}
      <Formulario boton="Ingresar" alEnviar={async (d) => {
        await repo.ingresar(texto(d, 'email').toLowerCase(), String(d.get('clave')));
        router.push(rutaVolver(q));
      }}>
        <Texto label="Correo" name="email" type="email" required autoComplete="email" />
        <Texto label="Contraseña" name="clave" type="password" required autoComplete="current-password" />
      </Formulario>
      <p><Link href="/recuperar">Olvidé mi contraseña</Link></p>
      <p>¿No tenés cuenta? <Link href="/registro">Registrarme</Link></p>
    </main>
  );
}
export default function Pagina() { return <Suspense><Pantalla /></Suspense>; }
