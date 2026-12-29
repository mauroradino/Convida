'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { CamposFundacion, CamposIndividual, Formulario, Texto, leerFundacion, leerIndividual, texto } from '@/components/Formularios';
import { Plato } from '@/components/Plato';
import type { Registro, Tipo } from '@/lib/datos';
import { repo } from '@/lib/repo';
import { rutaVolver } from '@/lib/volver';

function Pantalla() {
  const q = useSearchParams(), router = useRouter();
  const pedido = q.get('tipo');
  const [tipo, setTipo] = useState<Tipo | null>(pedido === 'fundacion' || pedido === 'individual' ? pedido : null);
  const [confirmar, setConfirmar] = useState('');

  async function enviar(d: FormData) {
    const cuenta = { email: texto(d, 'email').toLowerCase(), clave: String(d.get('clave')) };
    let r: Registro;
    if (tipo === 'fundacion') {
      const fundacion = leerFundacion(d);
      r = { ...cuenta, tipo, nombre: fundacion.nombre, departamento: fundacion.departamento, telefono: fundacion.whatsapp, fundacion };
    } else r = { ...cuenta, tipo: 'individual', ...leerIndividual(d) };
    if (await repo.registrar(r)) setConfirmar(cuenta.email);
    else router.push(rutaVolver(q, tipo === 'fundacion' ? '/mis-datos' : '/mapa'));
  }
  if (confirmar) return <main className="hoja angosta"><h1>Confirmá tu correo</h1><p>Te mandamos un enlace a <b>{confirmar}</b>. Abrilo para activar la cuenta. Si no aparece, mirá en correo no deseado.</p><p>Cuando confirmes, vas a poder sumar {tipo === 'fundacion' ? 'fotos de tu organización' : 'la foto de tu local'}.</p></main>;
  return (
    <main className="hoja angosta">
      <h1>Crear cuenta</h1>
      <div className="tipos" role="radiogroup" aria-label="Tipo de cuenta">
        <label><input type="radio" name="tipo" checked={tipo === 'individual'} onChange={() => setTipo('individual')} />
          <Plato alimento="Panificados" /><span><b>Individual</b>Tengo un emprendimiento gastronómico o comida para donar.</span></label>
        <label><input type="radio" name="tipo" checked={tipo === 'fundacion'} onChange={() => setTipo('fundacion')} />
          <Plato /><span><b>Fundación</b>Somos un comedor, merendero u organización que la recibe.</span></label>
      </div>
      {tipo && <Formulario key={tipo} boton="Crear cuenta" alEnviar={enviar}>
        {tipo === 'fundacion' ? <CamposFundacion /> : <CamposIndividual />}
        <fieldset>
          <legend>Para ingresar</legend>
          <Texto label="Correo" name="email" type="email" required autoComplete="email" />
          <Texto label="Contraseña" ayuda="Al menos 8 caracteres." name="clave" type="password" required minLength={8} autoComplete="new-password" />
        </fieldset>
      </Formulario>}
      <p>¿Ya tenés cuenta? <Link href="/ingresar">Ingresar</Link></p>
    </main>
  );
}
export default function Pagina() { return <Suspense><Pantalla /></Suspense>; }
