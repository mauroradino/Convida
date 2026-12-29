'use client';
import 'leaflet/dist/leaflet.css';
import type { Circle, CircleMarker, LayerGroup, Map as MapaLeaflet, Marker } from 'leaflet';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CLASES, type Lugar } from '@/lib/datos';
import { repo } from '@/lib/repo';
import { svgPlato } from './Plato';

type Punto = [number, number];
type L = typeof import('leaflet');

/** Leaflet deja pendientes el zoom animado y el de la rueda; si terminan con el mapa ya quitado, fallan (_leaflet_pos). */
function desmontar(mapa: MapaLeaflet) {
  const interno = mapa as unknown as { _animatingZoom: boolean; scrollWheelZoom?: { _timer?: number } };
  interno._animatingZoom = false;
  clearTimeout(interno.scrollWheelZoom?._timer);
  mapa.remove();
}
/** Al recargar el código en desarrollo, los efectos pueden recibir un mapa ya quitado: ése no se usa. */
const enUso = (m: MapaLeaflet) => !!m.getPane('mapPane');

/** Crea el mapa una sola vez. Leaflet necesita window, por eso se importa en el efecto. */
function useLeaflet(centro: Punto, zoom: number) {
  const caja = useRef<HTMLDivElement>(null);
  const [listo, setListo] = useState<{ L: L; mapa: MapaLeaflet } | null>(null);
  useEffect(() => {
    let mapa: MapaLeaflet | undefined, vivo = true, ro: ResizeObserver | undefined;
    import('leaflet').then((m) => {
      if (!vivo || !caja.current) return;
      const L = (m.default ?? m) as L;
      mapa = L.map(caja.current, { zoomControl: false }).setView(centro, zoom);
      L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapa);
      ro = new ResizeObserver(() => mapa?.invalidateSize());
      ro.observe(caja.current);
      setListo({ L, mapa });
    });
    return () => { vivo = false; ro?.disconnect(); if (mapa) desmontar(mapa); setListo(null); };
    // El centro inicial se usa sólo al crear el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { caja, listo };
}
/** Un plato con punta: la foto de perfil o, si no hay, un alimento. Los negocios van con borde oliva. */
function pin(L: L, alimento?: string, foto?: string | null, negocio = false) {
  let html: string | HTMLElement = svgPlato(alimento);
  if (foto) {
    html = document.createElement('span');
    html.className = 'plato foto';
    const img = document.createElement('img');
    img.src = repo.urlFoto(foto); img.alt = '';
    html.append(img);
  }
  return L.divIcon({ className: negocio ? 'pin negocio' : 'pin', iconSize: [44, 52], iconAnchor: [22, 52], popupAnchor: [0, -50], html });
}

export function MapaLugares({ lugares, resaltada, abierta, yo, centro }: {
  /** abierta: el lugar que hay que centrar y abrir. Es un objeto para poder pedir dos veces el mismo. */
  lugares: Lugar[]; resaltada: string | null; abierta: { id: string } | null; yo: Punto | null; centro: { punto: Punto; zoom: number } | null;
}) {
  const { caja, listo } = useLeaflet([-32.915, -68.83], 12);
  const pines = useRef(new Map<string, Marker>());
  const capa = useRef<LayerGroup | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!listo || !enUso(listo.mapa)) return;
    const { L, mapa } = listo;
    const grupo = L.layerGroup().addTo(mapa);
    capa.current = grupo;
    pines.current.clear();
    for (const f of lugares) {
      const punto: Punto = [f.lat, f.lng];
      if (f.ubicacion_aproximada) L.circle(punto, { radius: 700, className: 'zona', interactive: false }).addTo(grupo);
      // El globo se arma con textContent: los nombres los escriben los usuarios.
      const globo = document.createElement('div');
      const nombre = document.createElement('strong'), clase = document.createElement('span'), zona = document.createElement('span');
      nombre.textContent = f.nombre;
      zona.textContent = f.ubicacion_aproximada ? `${f.departamento}, zona aproximada` : f.direccion ?? f.departamento;
      clase.textContent = [CLASES[f.clase], f.rubro].filter(Boolean).join(': ');
      globo.append(nombre, clase, zona);
      if (f.clase === 'negocio') {
        const ofrece = document.createElement('span');
        ofrece.textContent = `Suele tener: ${f.alimentos.join(', ').toLowerCase()}`;
        if (f.alimentos.length) globo.append(ofrece);
      } else {
        const ver = document.createElement('a');
        ver.textContent = 'Ver contacto';
        ver.href = `/fundacion/${f.id}`;
        ver.onclick = (e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); router.push(ver.href); } };
        globo.append(ver);
      }
      const m = L.marker(punto, { icon: pin(L, f.alimentos[0], f.foto, f.clase === 'negocio'), title: f.nombre, alt: f.nombre, riseOnHover: true }).bindPopup(globo).addTo(grupo);
      pines.current.set(f.id, m);
    }
    return () => { grupo.remove(); };
  }, [listo, lugares, router]);

  useEffect(() => {
    pines.current.forEach((m, id) => {
      m.getElement()?.classList.toggle('activo', id === resaltada);
      m.setZIndexOffset(id === resaltada ? 1000 : 0);
    });
  }, [resaltada, listo, lugares]);

  useEffect(() => {
    const m = abierta && pines.current.get(abierta.id);
    if (!m || !listo || !enUso(listo.mapa)) return;
    listo.mapa.setView(m.getLatLng(), Math.max(listo.mapa.getZoom(), 14), { animate: false });
    m.openPopup();
    caja.current?.scrollIntoView({ block: 'nearest' }); // en el celular el mapa queda arriba de la lista
  }, [abierta, listo, caja]);

  useEffect(() => {
    if (!listo || !yo || !enUso(listo.mapa)) return;
    const punto: CircleMarker = listo.L.circleMarker(yo, { radius: 8, className: 'yo' }).bindTooltip('Estás acá').addTo(listo.mapa);
    return () => { punto.remove(); };
  }, [listo, yo]);

  useEffect(() => { if (listo && centro && enUso(listo.mapa)) listo.mapa.setView(centro.punto, centro.zoom, { animate: false }); }, [listo, centro]);

  return <div ref={caja} className="mapa" role="region" aria-label="Mapa de organizaciones y negocios" />;
}

export function MapaPunto({ lat, lng, alimento, foto, aproximada, alMover }: { lat: number; lng: number; alimento?: string; foto?: string | null; aproximada?: boolean; alMover?: (p: Punto) => void }) {
  const { caja, listo } = useLeaflet([lat, lng], aproximada ? 13 : 15);
  const mover = useRef(alMover);
  mover.current = alMover;
  const marca = useRef<Marker | Circle | null>(null);
  const editable = !!alMover;

  useEffect(() => {
    if (!listo || !enUso(listo.mapa)) return;
    const { L, mapa } = listo;
    if (aproximada && !editable) marca.current = L.circle([lat, lng], { radius: 700, className: 'zona' }).addTo(mapa);
    else {
      const m = L.marker([lat, lng], { icon: pin(L, alimento, foto), draggable: editable, title: editable ? 'Arrastrá para ajustar' : '', alt: 'Ubicación' }).addTo(mapa);
      if (editable) {
        m.on('dragend', () => { const p = m.getLatLng(); mover.current?.([p.lat, p.lng]); });
        mapa.on('click', (e) => mover.current?.([e.latlng.lat, e.latlng.lng]));
      }
      marca.current = m;
    }
    return () => { marca.current?.remove(); mapa.off('click'); };
    // lat y lng se actualizan en el efecto de abajo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, aproximada, editable, alimento, foto]);

  useEffect(() => {
    if (!listo || !enUso(listo.mapa)) return;
    marca.current?.setLatLng([lat, lng]);
    listo.mapa.panTo([lat, lng]);
  }, [listo, lat, lng]);

  return <div ref={caja} className="mapa" role="region" aria-label={editable ? 'Mapa para marcar la ubicación' : 'Ubicación en el mapa'} />;
}
