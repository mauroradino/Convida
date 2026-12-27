import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/gabarito';
import '@fontsource-variable/instrument-sans';
import './globals.css';
import { Sesion } from '@/components/Sesion';

export const metadata: Metadata = {
  title: { default: 'Convidá: comida para donar en Mendoza', template: '%s | Convidá' },
  description: 'Encontrá comedores, merenderos y fundaciones cerca tuyo en Mendoza y escribiles directo para donarles comida.',
};
export const viewport: Viewport = { themeColor: '#ffb454' };
export default function Layout({ children }: { children: React.ReactNode }) {
  // Algunas extensiones del navegador agregan atributos a <html> antes de que cargue React; no es un error de la app.
  return <html lang="es-AR" suppressHydrationWarning><body><Sesion>{children}</Sesion></body></html>;
}
