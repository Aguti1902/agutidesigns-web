// Fondo del hero de la landing dental: la oficina 3D en clave de clínica (recepción, citas, pacientes), sin marca
// de ningún cliente. La cámara la recorre sola. Actividad ilustrativa: no muestra datos reales.
import { useEffect, useRef } from 'react';
import { montarOficina } from './oficinaPanel';

const LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="220"><text x="512" y="150" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="120" letter-spacing="6" fill="#ffffff">TU CLÍNICA</text></svg>');

const MARCA_CLINICA = {
  tema: 'clinica', acento: 0x0f766e, acentoCss: '#2dd4bf', inicial: 'C', pantallaA: '#0b1f2a', pantallaB: '#0f766e',
  placa: 'DIRECCIÓN', ceo: 'Dirección', nombres: { ceo: 'Dirección' }, logo: LOGO, lema: 'ODONTOLOGÍA · IMPLANTES · ORTODONCIA', pantalla: 'TU CLÍNICA · EN DIRECTO',
  pizarra: ['Hoy en la clínica', '+ respuestas = + citas'],
  deptos: { direccion: 'Dirección', ventas: 'Citas', marketing: 'Google y redes', clientes: 'Pacientes', finanzas: 'Presupuestos' },
  charla: [
    ['webleads', 'ceo', 'Petición de cita nueva: revisión, jueves tarde.'],
    ['cs', 'todos', 'Paciente atendido a las 23:40 por WhatsApp.'],
    ['seo', 'ceo', 'Respuesta a la reseña de hoy lista para revisar.'],
    ['seguimiento', 'ceo', 'Seguimiento del presupuesto de ortodoncia enviado.'],
    ['ceo', 'todos', 'Foco de hoy: que ningún paciente se quede sin respuesta.'],
  ],
};

export default function ClinicaHero3D({ onListo }) {
  const ref = useRef(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let desmontar = null;
    try { desmontar = montarOficina(host, { quieto, marca: MARCA_CLINICA }); } catch { desmontar = null; }
    if (desmontar) requestAnimationFrame(() => onListo?.());
    return () => desmontar?.();
  }, [onListo]);
  return <div ref={ref} className="oh-lienzo" aria-hidden="true" />;
}
