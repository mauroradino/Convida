import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Convidá', short_name: 'Convidá', lang: 'es-AR', start_url: '/mapa', display: 'standalone',
    background_color: '#ffffff', theme_color: '#ffb454', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] };
}
