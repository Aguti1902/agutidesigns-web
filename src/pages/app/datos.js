// Datos del panel: carga real desde Supabase con tiempo real (o un negocio de ejemplo en modo demo) y estadísticas.
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/oficinaSupabase';
import { DEPARTAMENTOS, DEPTO } from '../../data/oficinaSaas';

const DIA = 864e5;
// Minutos que llevaría a una persona cada tarea (para «tiempo que te ahorra», siempre marcado como estimación).
export const MINUTOS_TAREA = { atencion: 3, citas: 4, ventas: 6, redes: 20, google: 5, contenido: 90 };
export const pendiente = (e) => (e.tipo === 'aviso' || e.tipo === 'pendiente') && !e.resuelto;

// Llamada a la API de la oficina con la sesión del cliente.
export async function api(accion, cuerpo) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch(`/api/oficina/${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token || ''}` }, body: JSON.stringify(cuerpo || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Algo ha fallado. Inténtalo de nuevo.'), { datos: j });
  return j;
}

// Guarda ajustes de un departamento (en el estado y en la base de datos).
export async function guardarAjustes(o, depto, cambios) {
  const dep = o.deptos.find((d) => d.depto === depto); const nuevo = { ...(dep?.ajustes || {}), ...cambios };
  o.setEstado((s) => ({ ...s, deptos: s.deptos.map((x) => (x.depto === depto ? { ...x, ajustes: nuevo } : x)) }));
  if (!o.demo) {
    const { error } = await supabase.from('of_departamentos').update({ ajustes: nuevo }).eq('negocio_id', o.negocio.id).eq('depto', depto);
    if (error) throw new Error('No se ha podido guardar.');
  }
}


// ---------- negocio de ejemplo ----------
const DEMO_DEPTOS = ['atencion', 'citas', 'ventas', 'redes', 'google', 'contenido'];
export const DEMO_NEG = { id: '00000000-0000-4000-8000-000000000000', nombre: 'Clínica Dental de ejemplo', owner_email: 'demo@agutidesigns.io', estado: 'activo', importe_mes: 229,
  sector: 'Clínica dental', telefono: '930 000 000', direccion: 'Cornellà de Llobregat (dirección de ejemplo)', horarios: 'L-J 9:00-20:00 · V 9:00-15:00',
  precios: 'Precios de ejemplo para la demo: primera visita y revisión, consultar · limpieza dental · blanqueamiento · ortodoncia invisible (con estudio previo)', tono: 'Cercano y tranquilo, de usted si el paciente lo prefiere', instrucciones: 'No dar diagnósticos ni consejos clínicos. No preguntar síntomas.' };
const TEXTOS = {
  atencion: [['hecho', 'Ha contestado a {n} por {c} (horarios)', 'horarios'], ['hecho', 'Ha contestado a {n} por {c} (tratamientos)', 'servicios'],
    ['hecho', 'Ha contestado a {n} por {c} (precios)', 'precios'], ['hecho', 'Ha contestado a {n} por {c} (cómo llegar)', 'ubicación'],
    ['aviso', '{n} quiere hablar con la recepción sobre un presupuesto', 'otros']],
  citas: [['hecho', 'Ha recogido la petición de cita de {n}: revisión, el jueves por la tarde'], ['hecho', 'Ha enviado la confirmación de la cita a {n} por WhatsApp'], ['aviso', 'Nueva petición de cita de {n}: primera visita. Confírmala en «Citas por confirmar»']],
  ventas: [['hecho', 'Ha hecho el seguimiento del presupuesto de ortodoncia de {n}'], ['hecho', '{n} ha aceptado el presupuesto'], ['aviso', '{n} pidió presupuesto hace 3 días y no ha vuelto a escribir. Te he dejado el seguimiento listo']],
  redes: [['hecho', 'Ha publicado en Instagram: «Conoce al equipo»'], ['pendiente', 'Post listo: «5 hábitos para cuidar tus encías». Revísalo y apruébalo']],
  google: [['hecho', 'Ha respondido una reseña de 5 estrellas de {n}'], ['pendiente', 'Reseña de 3 ★ de {n}: revisa la respuesta propuesta antes de publicarla']],
  contenido: [['hecho', 'Ha publicado en tu blog «Cada cuánto hacerse una limpieza dental»'], ['hecho', 'Ha optimizado el artículo «Ortodoncia invisible: preguntas frecuentes»']],
};
const NOMBRES = ['Laura', 'Jordi', 'Núria', 'Marc', 'Ana', 'Pol', 'Marta', 'Sergi', 'Carla', 'Iván', 'Lucía', 'Àlex', 'Paula', 'David'];
const CHARLAS = [
  ['Marta Puig', 'whatsapp', [['cliente', 'Hola! Quería pedir cita para una revisión. Me iría bien el jueves por la tarde'], ['agente', '¡Hola Marta! Claro. Te confirmamos la hora del jueves en cuanto abra la recepción, mañana a primera hora 😊'], ['cliente', 'Perfecto, gracias!'], ['agente', 'A ti. Te escribimos por aquí con la confirmación.']], 'cita'],
  ['Marc', 'web', [['cliente', 'Abrís los viernes por la tarde?'], ['agente', '¡Hola Marc! Los viernes abrimos de 9:00 a 15:00. ¿Te ayudo con algo más?'], ['cliente', 'No, gracias!']], null],
  ['Núria', 'whatsapp', [['cliente', 'Bona tarda, feu ortodòncia invisible?'], ['agente', 'Bona tarda Núria! Sí, en fem. Per donar-te un pressupost cal una primera visita d’estudi. Vols que et demanem hora?']], 'presupuesto'],
  ['Pol', 'web', [['cliente', 'Dónde estáis exactamente?'], ['agente', 'Estamos en Cornellà de Llobregat. Te paso el enlace de Google Maps para llegar.']], null],
];

function generarDemo() {
  let s = 1902; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ahora = Date.now(); const ev = []; let id = 1;
  const porDia = { atencion: 15, citas: 6, ventas: 3, redes: 2.6, google: 1.4, contenido: 0.12 };
  const horaAt = () => { const x = r(); return x < 0.42 ? 9 + r() * 5 : x < 0.84 ? 16 + r() * 5 : x < 0.95 ? 21 + r() * 3 : 7 + r() * 2; };
  for (let d = 59; d >= 0; d--) {
    const base = new Date(ahora - d * DIA); base.setHours(0, 0, 0, 0);
    const dow = base.getDay(); const factor = (dow === 0 ? 0.35 : dow === 6 ? 0.8 : 1) * (1 + (59 - d) * 0.006);
    for (const dep of DEMO_DEPTOS) {
      const n = Math.round(porDia[dep] * factor * (0.6 + r() * 0.8));
      for (let k = 0; k < n; k++) {
        const t = base.getTime() + (dep === 'atencion' ? horaAt() : 9 + r() * 11) * 36e5; if (t > ahora) continue;
        const raros = TEXTOS[dep].filter((x) => x[0] !== 'hecho'); const normales = TEXTOS[dep].filter((x) => x[0] === 'hecho');
        const lista = raros.length && r() < (dep === 'redes' ? 0.12 : 0.05) ? raros : normales; let pick = lista[Math.floor(r() * lista.length)];
        const canal = r() < 0.72 ? 'WhatsApp' : 'el chat de la web';
        const detalle = dep === 'atencion' ? { canal: canal === 'WhatsApp' ? 'whatsapp' : 'web', ms: Math.round(2500 + r() * 6000), tema: pick[2] }
          : dep === 'google' ? (pick[0] === 'pendiente' ? { accion: 'responder_resena', estrellas: 3, original: 'Muy amables, pero tuve que esperar casi media hora aunque tenía cita.', texto: 'Hola, gracias por contárnoslo y perdona la espera: no es lo normal y lo estamos revisando para que no vuelva a pasar. Nos alegra que el trato fuera bueno. ¡Hasta la próxima revisión!' }
            : { estrellas: r() < 0.85 ? 5 : 4, texto: '¡Muchas gracias por tu reseña! Nos alegra mucho que te sintieras bien atendido. ¡Hasta la próxima revisión!' })
          : dep === 'redes' && pick[0] === 'pendiente' ? { accion: 'publicar', texto: 'Cuidar las encías también es cuidar tu sonrisa 🦷 Te dejamos 5 hábitos fáciles para el día a día. Pide tu revisión por WhatsApp. #Cornellà #clinicadental' }
          : dep === 'ventas' ? { resultado: pick[1].includes('aceptado') ? 'ganado' : 'abierto' } : {};
        if (dep === 'redes' && pick[0] === 'hecho') { const f = ['historia', 'historia', 'post', 'historia', 'historia', 'carrusel', 'historia', 'historia', 'post', 'historia', 'historia'][id % 11]; detalle.formato = f; pick = ['hecho', { historia: 'Ha subido una historia a Instagram', post: 'Ha publicado un post en Instagram', carrusel: 'Ha publicado un carrusel en Instagram' }[f]]; }
        ev.push({ id: id++, depto: dep, tipo: pick[0], creado: new Date(t).toISOString(), resuelto: d > 1, texto: pick[1].replace('{n}', NOMBRES[Math.floor(r() * NOMBRES.length)]).replace('{c}', canal), detalle });
      }
    }
  }
  return ev.sort((a, b) => (a.creado < b.creado ? 1 : -1));
}

// Métricas, vídeos, material, competencia y chat del negocio de ejemplo (datos ilustrativos de la demo).
function demoMarketing(ahora) {
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const dia = (k) => new Date(ahora - k * DIA).toISOString().slice(0, 10);
  const serieWeb = Array.from({ length: 28 }, (_, i) => { const d = new Date(ahora - (27 - i) * DIA); const f = d.getDay() === 0 ? 0.55 : d.getDay() === 6 ? 0.8 : 1; const u = Math.round((38 + i * 0.9) * f * (0.8 + r() * 0.4)); return { fecha: dia(27 - i), usuarios: u, sesiones: Math.round(u * 1.25), vistas: Math.round(u * 2.6) }; });
  const seguidores = Array.from({ length: 28 }, (_, i) => ({ negocio_id: DEMO_NEG.id, fuente: 'instagram', fecha: dia(27 - i), datos: { seguidores: 1840 + i * 6 + Math.round(r() * 5) } }));
  const metricas = [
    { fuente: 'web', fecha: dia(0), datos: { serie: serieWeb, canales: [{ canal: 'Organic Search', sesiones: 612 }, { canal: 'Direct', sesiones: 298 }, { canal: 'Organic Social', sesiones: 214 }, { canal: 'Referral', sesiones: 61 }],
      paginas: [{ ruta: '/', vistas: 1180 }, { ruta: '/ortodoncia-invisible', vistas: 512 }, { ruta: '/blog/cada-cuanto-limpieza-dental', vistas: 344 }, { ruta: '/contacto', vistas: 206 }, { ruta: '/implantes', vistas: 188 }] } },
    { fuente: 'google_busqueda', fecha: dia(0), datos: { sitio: 'clinica-ejemplo.es', serie: serieWeb.map((x) => ({ fecha: x.fecha, clics: Math.round(x.usuarios * 0.45), impresiones: Math.round(x.usuarios * 9) })),
      busquedas: [['dentista cornellà', 142, 2310, 3.2], ['clinica dental cornella', 98, 640, 2.1], ['ortodoncia invisible cornellà', 41, 880, 5.8], ['dentista cerca de mí', 37, 1920, 8.4], ['limpieza dental cornellà', 22, 610, 6.9], ['implantes dentales baix llobregat', 14, 420, 9.7], ['dentista urgencias cornellà', 9, 380, 12.3]].map(([q, clics, impresiones, posicion]) => ({ q, clics, impresiones, posicion })) } },
    { fuente: 'instagram', fecha: dia(0), datos: { usuario: 'clinicadental.ejemplo', seguidores: 2011, publicaciones: 214, alcance: serieWeb.map((x) => ({ fecha: x.fecha, valor: Math.round(x.usuarios * 7.5) })),
      posts: [['Conoce al equipo 🦷', 312, 41], ['Feliz semana desde la clínica', 188, 22], ['5 hábitos para cuidar tus encías', 264, 35], ['Reel: así es una limpieza dental', 540, 63]].map(([texto, likes, comentarios], i) => ({ texto, likes, comentarios, fecha: new Date(ahora - (i * 3 + 1) * DIA).toISOString(), tipo: i === 3 ? 'VIDEO' : 'IMAGE' })) } },
    { fuente: 'facebook', fecha: dia(0), datos: { pagina: 'Clínica Dental de ejemplo', seguidores: 860 } },
    ...seguidores,
  ];
  const videos = [
    { id: 'v1', titulo: 'Cada cuánto hacerse una limpieza dental', estado: 'guion', voz: 'nova', estilo: 'cercano', creado: new Date(ahora - 5 * 36e5).toISOString(),
      guion: { gancho: '¿Cada cuánto hay que hacerse una limpieza dental? Te lo contamos en 30 segundos.', escenas: [{ voz: 'Lo habitual es una vez al año, pero lo decide tu dentista en la revisión.', texto: 'Una vez al año, en general', imagen: 'Gabinete de la clínica' }, { voz: 'Ven a la revisión y te decimos lo que necesitas.', texto: 'Pide tu revisión', imagen: 'Recepción de la clínica' }], cierre: 'Pide cita por WhatsApp.', texto_post: 'Tu sonrisa te lo agradecerá 🦷 #Cornellà #clinicadental' } },
    { id: 'v3', titulo: 'Conoce al equipo', estado: 'publicado', voz: 'shimmer', estilo: 'cercano', creado: new Date(ahora - 6 * DIA).toISOString(), guion: { gancho: 'Te presentamos a quien te atiende en la clínica.', escenas: [] } },
  ];
  const material = [['Logo de la clínica', 'logo'], ['Fachada', 'foto'], ['Equipo 2026', 'foto'], ['Recepción', 'foto']]
    .map(([nombre, tipo], i) => ({ id: `m${i}`, nombre, tipo, creado: new Date(ahora - (i + 1) * 3 * DIA).toISOString(), url: null }));
  const competidores = [['Clínica dental A (ejemplo)', 4.5, 212, null], ['Clínica dental B (ejemplo)', 4.7, 389, null], ['Clínica dental C (ejemplo)', 4.1, 96, null]]
    .map(([nombre, nota, resenas, web], i) => ({ id: `k${i}`, nombre, nota, resenas, web, direccion: 'Cornellà de Llobregat', datos: { publica: ['3 posts/semana en Instagram', 'Sin blog', 'Responde pocas reseñas'][i] } }));
  const chat = [
    { id: 1, de: 'tu', texto: '¿Qué habéis hecho hoy?', creado: new Date(ahora - 50 * 60e3).toISOString() },
    { id: 2, de: 'equipo', texto: 'Hoy hemos atendido a 14 pacientes por WhatsApp y el chat, recogido 3 peticiones de cita (están en «Citas por confirmar») y respondido 2 reseñas de 5 ★. Tienes un post listo para revisar.', creado: new Date(ahora - 49 * 60e3).toISOString() },
  ];
  return { metricas, videos, material, competidores, chat };
}

export function estadoDemo() {
  const eventos = generarDemo(); const ahora = Date.now();
  const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  const uso = {};
  for (const d of DEMO_DEPTOS) { const u = eventos.filter((e) => e.depto === d && new Date(e.creado) >= mes).length; uso[d] = { unidades_mes: u, cupo: DEPTO[d].cupo.n, pct: Math.min(0.95, (u / DEPTO[d].cupo.n) * 0.9) }; }
  uso.redes = { unidades_mes: 78, cupo: DEPTO.redes.cupo.n, pct: 0.85 }; // en la demo, Redes está cerca de su límite para enseñar la ampliación
  const conversaciones = CHARLAS.map(([nombre, canal, msgs, necesita], i) => ({
    id: `c${i}`, canal, nombre, contacto: canal === 'whatsapp' ? `34600${100000 + i}` : `web${i}`, estado: 'agente', necesita, leido: i > 1, tema: necesita || 'otros',
    ultimo: new Date(ahora - (i * 23 + 4) * 60000).toISOString(),
    mensajes: msgs.map(([de, texto], k) => ({ id: `m${i}-${k}`, de, texto, creado: new Date(ahora - (i * 23 + 4 + (msgs.length - k) * 2) * 60000).toISOString() })),
  }));
  const d = (dias, h = 10) => { const x = new Date(ahora + dias * 864e5); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  const hace = (min) => new Date(ahora - min * 60e3).toISOString();
  const citas = [
    { id: 'ci1', nombre: 'Marta Puig', canal: 'whatsapp', contacto: '34600100000', motivo: 'Revisión', servicio: null, cuando_texto: 'el jueves por la tarde', estado: 'pendiente', conversacion_id: 'c0', creado: hace(9 * 60) },
    { id: 'ci2', nombre: 'Jordi Serra', canal: 'whatsapp', contacto: '34600100007', motivo: 'Primera visita', servicio: 'Ortodoncia invisible', cuando_texto: 'cualquier mañana de la semana que viene', estado: 'pendiente', creado: hace(52) },
    { id: 'ci3', nombre: 'Carla Vidal', canal: 'web', motivo: 'Limpieza', cuando_texto: 'viernes antes de las 12', estado: 'pendiente', creado: hace(14) },
    { id: 'ci4', nombre: 'Àlex Roca', canal: 'whatsapp', contacto: '34600100009', motivo: 'Cambio de cita', cuando_texto: 'pasar la del martes a otro día', estado: 'propuesta', propuesta: d(2, 17), creado: hace(26 * 60) },
    ...Array.from({ length: 34 }, (_, i) => {
      const dias = 1 + (i * 0.85); const espera = [18, 35, 52, 70, 95, 130, 40, 25, 210, 60][i % 10];
      const creado = ahora - dias * 864e5; const n = ['Laura', 'Iván', 'Paula', 'Sergi', 'Ana', 'Pol', 'Núria', 'David', 'Lucía', 'Marc'][i % 10];
      const fecha = new Date(creado + (2 + (i % 5)) * 864e5); fecha.setHours(9 + (i % 9), i % 2 ? 30 : 0, 0, 0);
      return { id: `cx${i}`, nombre: n, canal: i % 3 ? 'whatsapp' : 'web', motivo: ['Revisión', 'Limpieza', 'Primera visita', 'Revisión', 'Cambio de cita'][i % 5], fecha: fecha.toISOString(), estado: i % 7 === 6 ? 'cancelada' : fecha.getTime() < ahora ? 'hecha' : 'confirmada', creado: new Date(creado).toISOString(), confirmada_en: i % 7 === 6 ? null : new Date(creado + espera * 60e3).toISOString() };
    }),
  ];
  const leads = [
    { id: 'l1', nombre: 'Núria', canal: 'whatsapp', interes: 'Ortodoncia invisible (pide primera visita de estudio)', importe: null, etapa: 'nuevo', conversacion_id: 'c2', creado: d(0) },
    { id: 'l2', nombre: 'Paula', canal: 'web', interes: 'Presupuesto de implante', importe: null, etapa: 'presupuesto', creado: d(-3) },
    { id: 'l3', nombre: 'Marc G.', canal: 'whatsapp', interes: 'Blanqueamiento', importe: null, etapa: 'contactado', creado: d(-1) },
    { id: 'l4', nombre: 'Sergi', canal: 'web', interes: 'Ortodoncia invisible', importe: null, etapa: 'ganado', creado: d(-9) },
  ];
  const facturas = [0, 1, 2].map((i) => { const f = new Date(); f.setMonth(f.getMonth() - i, 3); return { id: `f${i}`, numero: `${2690 - i * 9}`, fecha: f.toISOString().slice(0, 10), concepto: 'Oficina de IA · plan mensual (ejemplo)', base: 129, iva: 27.09, retencion: 19.35, total: 136.74, estado: 'pagada' }; });
  const extras = demoMarketing(ahora);
  // Piezas de demo que esperan tu decisión: artículo, vídeo y seguimiento con mensaje listo.
  eventos.unshift(
    { id: 'p-post', depto: 'redes', tipo: 'pendiente', creado: new Date(ahora - 2 * 36e5).toISOString(), resuelto: false, texto: 'Post listo para el viernes: «5 hábitos para cuidar tus encías». Revísalo y apruébalo',
      detalle: { accion: 'publicar', red: 'instagram', dia: 'viernes', idea_imagen: 'Foto del equipo en la recepción con luz natural', texto: 'Cuidar las encías también es cuidar tu sonrisa 🦷 Te dejamos 5 hábitos fáciles para el día a día. Y una vez al año, revisión. Pide cita por WhatsApp. #Cornellà #clinicadental' } },
    { id: 'p-seg', depto: 'ventas', tipo: 'pendiente', creado: new Date(ahora - 7 * 36e5).toISOString(), resuelto: false, texto: 'Paula pidió presupuesto de un implante hace 3 días y no ha vuelto a escribir. Te he dejado el mensaje de seguimiento listo',
      detalle: { accion: 'seguimiento', conversacion: 'c2', texto: '¡Hola Paula! ¿Pudiste mirar el presupuesto? Si tienes cualquier duda, te reservamos un momento con el doctor para comentarlo, sin compromiso.' } },
  );
  // ?nombre=… cambia el nombre del negocio de la demo (para enseñarla con el nombre de quien la mira).
  const nombreDemo = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('nombre')?.trim().slice(0, 40) : '';
  return { cargando: false, sesion: null, negocio: nombreDemo ? { ...DEMO_NEG, nombre: nombreDemo } : DEMO_NEG, eventos, uso, conversaciones, citas, leads, facturas, bolsas: [], ...extras,
    deptos: DEMO_DEPTOS.map((d) => ({ depto: d, cupo_n: DEPTO[d].cupo.n, activo: true, ajustes: d === 'citas' ? { servicios: 'Primera visita · 30 min\nRevisión · 20 min\nLimpieza · 45 min\nBlanqueamiento · 1 h', programa: 'gesden', franjas: 'Lunes y miércoles de 16:00 a 19:00\nViernes de 9:00 a 13:00', recepcion_email: 'recepcion@clinica-ejemplo.es', recordatorio: 'programa' } : { revisar: d === 'redes' } })),
    agentes: Object.fromEntries(DEMO_DEPTOS.map((d) => [d, { estado: 'disponible', tarea: 'Esperando la siguiente tarea', actualizado: new Date().toISOString() }])),
    conocimiento: [{ id: 'k1', tipo: 'nota', respuesta: 'El 8 de diciembre la clínica está cerrada.', hasta: '2026-12-08' }, { id: 'k2', tipo: 'faq', pregunta: '¿Se puede pagar a plazos?', respuesta: 'Sí, en tratamientos de ortodoncia e implantes. Te lo explicamos en la primera visita.' },
      { id: 'k3', tipo: 'servicio', titulo: 'Primera visita', respuesta: 'Exploración y explicación del tratamiento. Sin compromiso.', datos: { precio: 'consultar', duracion: '30 min' } },
      { id: 'k4', tipo: 'servicio', titulo: 'Limpieza dental', respuesta: '', datos: { precio: 'consultar', duracion: '45 min' } },
      { id: 'k6', tipo: 'politica', titulo: 'Cambios y cancelaciones', respuesta: 'Avísanos con 24 h para dar el hueco a otro paciente.' },
      { id: 'k7', tipo: 'politica', titulo: 'Lo que nunca hace el asistente', respuesta: 'No da diagnósticos ni consejos clínicos y no pregunta síntomas. Ante una urgencia, pide que llamen a la clínica o al 112.' }],
    conexiones: [{ herramienta: 'whatsapp', estado: 'conectada', cuenta: '+34 930 000 000' }, { herramienta: 'google_business', estado: 'conectada', cuenta: 'Clínica Dental de ejemplo' },
      { herramienta: 'instagram', estado: 'conectada', cuenta: '@clinicadental.ejemplo' }, { herramienta: 'google_analytics', estado: 'conectada', cuenta: 'clinica-ejemplo.es' }] };
}

// ---------- carga real con tiempo real ----------
const VACIO = { cargando: true, sesion: null, negocio: null, deptos: [], uso: {}, eventos: [], conexiones: [], agentes: {}, conversaciones: [], conocimiento: [], citas: [], leads: [], facturas: [], metricas: [], videos: [], material: [], competidores: [], chat: [], bolsas: [] };
export function useOficina(demo) {
  const [estado, setEstado] = useState(() => (demo ? estadoDemo() : VACIO));
  useEffect(() => {
    if (demo) return undefined;
    let canal; let vivo = true;
    async function cargar(sesion) {
      if (!sesion) { setEstado({ ...VACIO, cargando: false }); return; }
      const { data: negs } = await supabase.from('of_negocios').select('*').order('created_at', { ascending: false }).limit(1);
      const negocio = negs?.[0] || null;
      if (!negocio) { setEstado({ ...VACIO, cargando: false, sesion }); return; }
      const id = negocio.id; const desde = new Date(Date.now() - 60 * DIA).toISOString();
      const [dep, uso, ev, con, ag, conv, con2, ci, le, fa, me, vi, ma, co, ch, bo] = await Promise.all([
        supabase.from('of_departamentos').select('*').eq('negocio_id', id).eq('activo', true),
        supabase.from('of_uso_mes').select('*').eq('negocio_id', id),
        supabase.from('of_actividad').select('*').eq('negocio_id', id).gte('creado', desde).order('creado', { ascending: false }).limit(5000),
        supabase.from('of_conexiones').select('herramienta, estado, cuenta, created_at').eq('negocio_id', id),
        supabase.from('of_agentes').select('*').eq('negocio_id', id),
        supabase.from('of_conversaciones').select('*').eq('negocio_id', id).order('ultimo', { ascending: false }).limit(150),
        supabase.from('of_conocimiento').select('id,created_at,tipo,pregunta,respuesta,hasta,titulo,url,archivo,datos').eq('negocio_id', id).order('created_at', { ascending: false }),
        supabase.from('of_citas').select('*').eq('negocio_id', id).order('creado', { ascending: false }).limit(300),
        supabase.from('of_leads').select('*').eq('negocio_id', id).order('actualizado', { ascending: false }).limit(300),
        supabase.from('of_facturas').select('*').eq('negocio_id', id).order('fecha', { ascending: false }).limit(100),
        supabase.from('of_metricas').select('*').eq('negocio_id', id).gte('fecha', new Date(Date.now() - 90 * DIA).toISOString().slice(0, 10)).order('fecha', { ascending: false }).limit(1000),
        supabase.from('of_videos').select('*').eq('negocio_id', id).order('creado', { ascending: false }).limit(100),
        supabase.from('of_material').select('*').eq('negocio_id', id).order('creado', { ascending: false }).limit(500),
        supabase.from('of_competidores').select('*').eq('negocio_id', id).order('resenas', { ascending: false }),
        supabase.from('of_chat').select('*').eq('negocio_id', id).order('creado', { ascending: false }).limit(60),
        supabase.from('of_bolsas').select('*').eq('negocio_id', id).order('creado', { ascending: false }).limit(50),
      ]);
      if (!vivo) return;
      const orden = DEPARTAMENTOS.map((d) => d.id);
      setEstado({ cargando: false, sesion, negocio, eventos: ev.data || [], conexiones: con.data || [], conversaciones: conv.data || [], conocimiento: con2.data || [],
        citas: ci.data || [], leads: le.data || [], facturas: fa.data || [], metricas: me.data || [], videos: vi.data || [], material: ma.data || [], competidores: co.data || [], chat: (ch.data || []).reverse(),
        agentes: Object.fromEntries((ag.data || []).map((a) => [a.depto, a])),
        deptos: (dep.data || []).sort((a, b) => orden.indexOf(a.depto) - orden.indexOf(b.depto)),
        uso: Object.fromEntries((uso.data || []).map((u) => [u.depto, { unidades_mes: u.unidades_mes, cupo: u.cupo_n, pct: u.tokens_mes ? u.tokens_usados / u.tokens_mes : 0 }])), bolsas: bo.data || [] });
      const f = `negocio_id=eq.${id}`;
      canal = supabase.channel(`oficina-${id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_actividad', filter: f }, (p) => setEstado((e) => ({ ...e,
          eventos: p.eventType === 'INSERT' ? [p.new, ...e.eventos] : e.eventos.map((x) => (x.id === p.new.id ? p.new : x)) })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_agentes', filter: f }, (p) => setEstado((e) => ({ ...e, agentes: { ...e.agentes, [p.new.depto]: p.new } })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_conversaciones', filter: f }, (p) => setEstado((e) => ({ ...e,
          conversaciones: [p.new, ...e.conversaciones.filter((c) => c.id !== p.new.id)].sort((a, b) => (a.ultimo < b.ultimo ? 1 : -1)) })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_citas', filter: f }, (p) => setEstado((e) => ({ ...e, citas: [p.new, ...e.citas.filter((c) => c.id !== p.new.id)] })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_leads', filter: f }, (p) => setEstado((e) => ({ ...e, leads: [p.new, ...e.leads.filter((c) => c.id !== p.new.id)] })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_videos', filter: f }, (p) => setEstado((e) => ({ ...e, videos: [p.new, ...e.videos.filter((c) => c.id !== p.new.id)] })))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'of_chat', filter: f }, (p) => setEstado((e) => ({ ...e, chat: e.chat.some((c) => c.id === p.new.id) ? e.chat : [...e.chat, p.new] })))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'of_facturas', filter: f }, (p) => setEstado((e) => ({ ...e, facturas: [p.new, ...e.facturas.filter((c) => c.id !== p.new.id)] })))
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'of_negocios', filter: `id=eq.${id}` }, (p) => setEstado((e) => ({ ...e, negocio: { ...e.negocio, ...p.new } })))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'of_mensajes', filter: f }, (p) => setEstado((e) => ({ ...e, ultimoMensaje: p.new })))
        .subscribe();
    }
    supabase.auth.getSession().then(({ data }) => cargar(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') cargar(s); });
    return () => { vivo = false; sub.subscription.unsubscribe(); if (canal) supabase.removeChannel(canal); };
  }, [demo]);
  return [estado, setEstado];
}

// ---------- estadísticas ----------
const util = (e) => e.tipo !== 'sistema';
function resumen(evs) {
  const por = (d) => evs.filter((e) => e.depto === d && e.tipo !== 'aviso');
  const at = por('atencion'); const ms = at.map((e) => e.detalle?.ms).filter(Boolean);
  const res = evs.filter((e) => e.depto === 'google').map((e) => e.detalle?.estrellas).filter(Boolean);
  const fuera = at.filter((e) => { const f = new Date(e.creado); const h = f.getHours() + f.getMinutes() / 60; return f.getDay() === 0 || h < 9.5 || h >= 20; }).length;
  return {
    total: evs.filter((e) => e.tipo !== 'aviso').length, conversaciones: at.length, citas: por('citas').length, ventas: por('ventas').length,
    publicaciones: por('redes').length, google: por('google').length, articulos: por('contenido').length, avisos: evs.filter((e) => e.tipo === 'aviso').length,
    minutos: evs.filter((e) => e.tipo !== 'aviso').reduce((s, e) => s + (MINUTOS_TAREA[e.depto] || 0), 0),
    respuesta: ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length / 1000 : null,
    estrellas: res.length ? res.reduce((a, b) => a + b, 0) / res.length : null, resenas: res.length,
    ganados: evs.filter((e) => e.depto === 'ventas' && e.detalle?.resultado === 'ganado').length, fuera,
    canales: { whatsapp: at.filter((e) => e.detalle?.canal === 'whatsapp').length, web: at.filter((e) => e.detalle?.canal === 'web').length },
  };
}

export function estadisticas(eventos, dias, deptos) {
  const ahora = Date.now(); const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
  const ini = hoy0.getTime() - (dias - 1) * DIA; const iniPrev = ini - dias * DIA;
  const ts = (e) => new Date(e.creado).getTime();
  const act = eventos.filter((e) => util(e) && ts(e) >= ini && ts(e) <= ahora);
  const prev = eventos.filter((e) => util(e) && ts(e) >= iniPrev && ts(e) < ini);
  const serie = Array.from({ length: dias }, (_, i) => ({ fecha: new Date(ini + i * DIA), total: 0, ...Object.fromEntries(deptos.map((d) => [d, 0])) }));
  const calor = Array.from({ length: 7 }, () => Array(24).fill(0)); const temas = {};
  for (const e of act) {
    if (e.tipo === 'aviso') continue;
    const i = Math.floor((ts(e) - ini) / DIA); if (serie[i]) { serie[i].total++; serie[i][e.depto] = (serie[i][e.depto] || 0) + 1; }
    if (e.depto === 'atencion') { const f = new Date(e.creado); calor[(f.getDay() + 6) % 7][f.getHours()]++; if (e.detalle?.tema) temas[e.detalle.tema] = (temas[e.detalle.tema] || 0) + 1; }
  }
  const hoy = resumen(eventos.filter((e) => util(e) && ts(e) >= hoy0.getTime()));
  return { serie, calor, hoy, porDepto: deptos.map((d) => ({ depto: d, n: act.filter((e) => e.depto === d && e.tipo !== 'aviso').length })),
    temas: Object.entries(temas).sort((a, b) => b[1] - a[1]), act: resumen(act), prev: resumen(prev), hayPrev: prev.length > 0 };
}
export const variacion = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);

// Última fila de una fuente de métricas (o null) y la serie de un campo a lo largo de los días.
export const metrica = (o, fuente) => (o.metricas || []).find((m) => m.fuente === fuente)?.datos || null;
export const historico = (o, fuente, campo) => (o.metricas || []).filter((m) => m.fuente === fuente && m.datos?.[campo] != null).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).map((m) => ({ fecha: m.fecha, valor: m.datos[campo] }));

// Cupo efectivo del mes (con ampliaciones) y lo usado.
export const cupoDe = (o, depto) => { const dep = o.deptos.find((d) => d.depto === depto); const u = o.uso[depto] || {}; const total = u.cupo || dep?.cupo_n || 1; return { usado: u.unidades_mes || 0, total, pct: Math.min(1.2, (u.unidades_mes || 0) / total) }; };
