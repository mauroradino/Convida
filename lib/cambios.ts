import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

const PREGUNTA = 'Tenés cambios sin guardar. Si salís ahora, se pierden. ¿Salir igual?';
/** Lo que se guardaría si se enviara el formulario ahora. */
export const contenido = (d: FormData) => JSON.stringify([...d].map(([k, v]) => [k, String(v)]));

/** Dice si el formulario tiene algo distinto de lo guardado. Si se vuelve todo como estaba, deja de avisar. */
export function useSinGuardar(form: RefObject<HTMLFormElement | null>, activo: boolean) {
  const [sucio, setSucio] = useState(false);
  const base = useRef('');
  const comparar = useCallback(() => { if (form.current) setSucio(contenido(new FormData(form.current)) !== base.current); }, [form]);
  useEffect(() => {
    const f = form.current;
    if (!activo || !f) return;
    base.current = contenido(new FormData(f));
    const luego = () => { setTimeout(comparar, 0); }; // espera a que se dibujen los campos que aparecen o se van
    f.addEventListener('input', luego);
    f.addEventListener('change', luego);
    // El punto del mapa va en campos ocultos, que cambian sin avisar.
    const cambios = new MutationObserver(comparar);
    cambios.observe(f, { subtree: true, attributes: true, attributeFilter: ['value'] });
    return () => { f.removeEventListener('input', luego); f.removeEventListener('change', luego); cambios.disconnect(); };
  }, [form, activo, comparar]);
  const guardado = useCallback((lo: string) => { base.current = lo; comparar(); }, [comparar]);
  usePreguntarAlSalir(sucio);
  return { sucio, guardado };
}

/** Pregunta antes de cerrar la pestaña, tocar un enlace, volver atrás o usar un botón con data-sale. */
function usePreguntarAlSalir(activo: boolean) {
  useEffect(() => {
    if (!activo) return;
    let acepto = false; // para no preguntar dos veces por la misma salida
    const preguntar = () => (acepto = window.confirm(PREGUNTA));
    const alCerrar = (e: BeforeUnloadEvent) => { if (!acepto) e.preventDefault(); };
    const alTocar = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('a[href], [data-sale]');
      if (!el || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (el instanceof HTMLAnchorElement && (el.target === '_blank' || el.pathname === location.pathname && el.host === location.host)) return;
      if (!preguntar()) { e.preventDefault(); e.stopPropagation(); }
    };
    // Atrás y adelante. Sólo en navegadores con Navigation API; en los demás no se puede frenar.
    const nav = (window as unknown as { navigation?: EventTarget }).navigation;
    const alVolver = (ev: Event) => {
      const e = ev as Event & { navigationType: string; destination: { sameDocument: boolean } };
      if (e.navigationType === 'traverse' && e.destination.sameDocument && e.cancelable && !acepto && !preguntar()) e.preventDefault();
    };
    window.addEventListener('beforeunload', alCerrar);
    window.addEventListener('click', alTocar, true);
    nav?.addEventListener('navigate', alVolver);
    return () => {
      window.removeEventListener('beforeunload', alCerrar);
      window.removeEventListener('click', alTocar, true);
      nav?.removeEventListener('navigate', alVolver);
    };
  }, [activo]);
}
