// Landing de la Oficina de IA solo para clínicas dentales (dental.agutidesigns.io).
// Copia aparte del producto general con el mismo diseño que agutidesigns.io/oficina-ia, que no se toca.
import { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { ArrowRight, Check, CalendarCheck, CalendarClock, MessageCircle, Star, MapPin, Share2, FileText, ShieldCheck, Lock, Server, UserCheck, Ban, Bell, Clock3, ChevronDown, Headphones, Bot, PenLine, LayoutDashboard } from 'lucide-react';
import Configurador from '../components/oficina/Configurador';
import { DEPARTAMENTOS, PRECIO_SUELTO, precioOficina, DIAS_PRUEBA } from '../data/oficinaSaas';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CookieBanner from '../components/ui/LazyCookieBanner';
import { Process, Faq, LeadSection } from '../components/site/Sections';
import useSeo from '../hooks/useSeo';
import '../components/oficina/Oficina3D.css';
import { useAparecer, useSalidaHero, FraseScroll, RompeElNo, Balanza, Cierre, BotonFlotante } from '../components/oficina/Animado';
import '../components/oficina/Animado.css';
import { AgentesIlustrados, Cinta, PanelEnVivo, DiaEnLaOficina, IlClientes, IlGoogle, IlVentas, IlContenido } from '../components/oficina/Ilustraciones';
import '../components/oficina/Ilustraciones.css';
import { VELA_IA } from '../data/casosIA';
import { VELA } from '../data/caseStudy';
import { Cuenta } from './CasoIA';
import { urlPanel } from '../lib/panelRuta';
import './CasoIA.css';
import './OficinaIA.css';
import './OficinaDental.css';

const Oficina3D = lazy(() => import('../components/oficina/Oficina3D'));
import TodoLoQueHace from '../components/oficina/TodoLoQueHace';
const ClinicaHero3D = lazy(() => import('../components/oficina/ClinicaHero3D'));

const PACK = ['atencion', 'citas', 'google'];
const PRECIO_PACK = precioOficina(PACK.length);

const SEO = {
  title: 'Oficina de IA para clínicas dentales: WhatsApp 24 h, citas y Google | Agutidesigns',
  description: `Tu clínica dental atiende por WhatsApp las 24 horas, recoge las peticiones de cita para que la recepción las confirme y cuida tu ficha de Google. Mantienes tu número y tu programa de citas. Desde ${PRECIO_SUELTO} €/mes.`,
};


const PROGRAMAS = [
  { n: 'Google Calendar', modo: 'Conexión directa', on: true, d: 'La Oficina lee tus huecos y apunta en tu calendario cada cita que confirmas.' },
  { n: 'Agenda del panel', modo: 'Incluida', on: true, d: 'Si no usas programa de citas, las llevas en el propio panel de la Oficina.' },
  { n: 'Gesden (G5 y ONE)', modo: 'La recepción confirma', on: false, d: 'Sin conexión directa por ahora. La Oficina recoge la petición y la recepción la mete en Gesden y la confirma en el panel.' },
  { n: '¿Otro programa?', modo: 'La recepción confirma', on: false, d: 'Funciona igual que con Gesden. Antes de empezar te decimos con claridad qué se puede conectar y qué no.' },
];


const GESDEN = [
  { I: MessageCircle, t: 'WhatsApp atendido las 24 horas', d: 'Gesden no contesta a tus pacientes por WhatsApp. La Oficina sí, también de noche y en fin de semana.' },
  { I: Star, t: 'Reseñas y ficha de Google', d: 'Responde reseñas y cuida tu ficha para que te encuentren al buscar dentista en tu zona.' },
  { I: Share2, t: 'Redes sociales', d: 'Prepara las publicaciones de la clínica y te las deja para que las apruebes.' },
  { I: FileText, t: 'Seguimiento de presupuestos', d: 'Recuerda a quien pidió presupuesto y no volvió, para que no se pierda ese tratamiento.' },
];

const DATOS = [
  { I: Server, t: 'Dónde se guardan', d: 'En una base de datos propia de esta versión para clínicas, en servidores de la Unión Europea. La IA que redacta las respuestas es Claude, de Anthropic, que trabaja como subencargado con cláusulas contractuales tipo de la UE y no usa tus datos para entrenar.' },
  { I: UserCheck, t: 'Quién los ve', d: 'Tu clínica, desde su panel. Agutidesigns solo accede para darte soporte y mantener el servicio, como recoge el contrato.' },
  { I: FileText, t: 'Contrato de encargado del tratamiento', d: 'Lo firmamos antes de empezar (art. 28 del RGPD). Tu clínica sigue siendo la responsable de los datos de sus pacientes.' },
  { I: Lock, t: 'Solo lo necesario', d: 'Para una cita basta con nombre, teléfono, motivo administrativo y preferencia de horario. No guardamos historias clínicas.' },
];

const NUNCA = ['No diagnostica', 'No da consejos clínicos', 'No pregunta síntomas ni hace triaje', 'No da precios que no hayas fijado tú', 'Ante una urgencia, pide que llamen a la clínica o al 112'];

const OBJECIONES = [
  { pero: 'Usamos Gesden y no se puede conectar', resp: 'No hace falta. Con Gesden funciona en modo «la recepción confirma»: la Oficina recoge la petición por WhatsApp y la recepción la confirma en el panel con un clic.', si: 'Lo que Gesden no hace (WhatsApp 24 h, reseñas, redes y presupuestos) lo cubre la Oficina.', ojo: 'Hasta que haya conexión directa, alguien de recepción tiene que confirmar cada cita.' },
  { pero: 'No quiero cambiar de número de WhatsApp', resp: 'No lo cambias. Conectamos tu número con la opción oficial de Meta que deja usar la app de WhatsApp Business y la Oficina a la vez.', si: 'Sigues viendo las conversaciones en el móvil de la clínica y puedes entrar en cualquiera.', ojo: 'Tiene que ser WhatsApp Business, no el WhatsApp normal. Si usas el normal, te ayudamos a pasarte sin perder el número.' },
  { pero: 'Son datos de pacientes', resp: 'Por eso firmamos contrato de encargado del tratamiento y la IA solo recoge lo necesario para la cita. Nunca pregunta síntomas ni da consejos clínicos.', si: 'Te lo dejamos todo por escrito antes de empezar.', ojo: 'La clínica sigue siendo la responsable de los datos: decide qué se responde y qué no.' },
  { pero: 'Mis pacientes prefieren llamar', resp: 'Los que llaman siguen llamando. La Oficina atiende a los que escriben, sobre todo fuera de horario, cuando hoy nadie contesta.', si: 'Recepción deja de responder lo mismo por WhatsApp diez veces al día.', ojo: 'La Oficina no atiende llamadas de teléfono.' },
  { pero: 'Es caro', resp: `El paquete para clínicas (Atención, Citas y Google) cuesta ${PRECIO_PACK} € al mes, con la IA incluida y sin puesta en marcha.`, si: `Puedes empezar con un solo departamento por ${PRECIO_SUELTO} € y añadir más cuando quieras.`, ojo: 'Cada departamento tiene un cupo al mes. Te avisamos al 80 % y nunca te cobramos de más sin que lo sepas.' },
];

const FAQ = [
  { q: '¿Con qué programas de citas se conecta?', a: 'Hoy, de forma directa, con Google Calendar, y también puedes llevar las citas en la agenda del propio panel. Con Gesden y con el resto funciona en modo «la recepción confirma»: la Oficina recoge la petición y la recepción la confirma en el panel.' },
  { q: '¿Mantengo mi número de WhatsApp?', a: 'Sí. Conectamos tu número de WhatsApp Business con la opción oficial de Meta para usar la app del móvil y la Oficina a la vez. Si usas el WhatsApp normal, te ayudamos a pasarte a Business sin perder el número.' },
  { q: '¿La IA pregunta por los síntomas?', a: 'No. Solo recoge datos administrativos para la cita: nombre, teléfono, motivo (primera visita, revisión, cambio o cancelación) y preferencia de horario. No diagnostica, no aconseja y no hace triaje. Si alguien describe una urgencia, le pide que llame a la clínica o al 112.' },
  { q: '¿Quién manda los recordatorios, la Oficina o Gesden?', a: 'El que elijas, nunca los dos. Se elige en el panel con un interruptor.' },
  { q: '¿Puedo probarlo gratis?', a: `Sí. El plan mensual tiene ${DIAS_PRUEBA} días gratis. Te pedimos la tarjeta, pero no se cobra nada hasta el día ${DIAS_PRUEBA + 1}, y si cancelas antes no pagas nada.` },
  { q: '¿Hay permanencia?', a: 'No. Pagas cada mes y puedes añadir o quitar departamentos, o darte de baja, desde tu panel.' },
  { q: '¿Qué ve la recepción?', a: 'Una bandeja con las citas por confirmar, los botones «Confirmada» y «Otra hora», y las conversaciones completas por si quiere entrar en alguna.' },
];

const jsonLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Service', name: 'Oficina de IA para clínicas dentales', serviceType: 'Atención por WhatsApp, gestión de citas y Google para clínicas dentales', provider: { '@type': 'Organization', name: 'Agutidesigns', url: 'https://agutidesigns.io' }, areaServed: 'ES', url: 'https://dental.agutidesigns.io/',
      offers: [{ '@type': 'Offer', name: 'Atención + Citas + Google', price: String(PRECIO_PACK), priceCurrency: 'EUR' }] },
    { '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ],
});


const ICONOS = { atencion: Headphones, citas: CalendarCheck, ventas: Bot, redes: Share2, google: MapPin, contenido: PenLine };
const PILLARS = DEPARTAMENTOS.map((d) => ({ Icon: ICONOS[d.id], t: d.nombre, d: d.que }));
const GESDEN_IL = GESDEN.map(({ I, t, d }) => ({ Icon: I, t, d }));

const ROTA = ['contestan WhatsApp a las 23:40', 'recogen peticiones de cita', 'avisan a la recepción', 'responden tus reseñas', 'cuidan tu ficha de Google', 'siguen tus presupuestos'];

// Agentes de la escena 3D, en clave de clínica.
const AGENTES_DENTAL = [
  { id: 'atencion', nombre: 'Atención', color: '#0047ff', tareas: ['Contestando a un paciente a las 23:40', 'Explicando el horario de la clínica', 'Pasando una urgencia a la clínica'], que: 'Contesta por WhatsApp y por la web, de día y de noche: horarios, tratamientos y los precios que ha fijado la clínica. Nunca pregunta síntomas.' },
  { id: 'citas', nombre: 'Citas', color: '#0f766e', tareas: ['Recogiendo una petición de cita', 'Avisando a la recepción', 'Enviando la confirmación al paciente'], que: 'Recoge nombre, teléfono, motivo y preferencia de hora, la deja en «Citas por confirmar» y manda la confirmación cuando la recepción pulsa el botón.' },
  { id: 'google', nombre: 'Google', color: '#e0a100', tareas: ['Preparando la respuesta a una reseña', 'Publicando en la ficha de Google', 'Revisando horarios de la ficha'], que: 'Mantiene la ficha de Google al día y prepara las respuestas a las reseñas con el tono de la clínica.' },
  { id: 'ventas', nombre: 'Presupuestos', color: '#7a5cc6', tareas: ['Siguiendo un presupuesto de ortodoncia', 'Preparando el mensaje para tu OK', 'Anotando quién quiere llamada'], que: 'Hace el seguimiento de quien pidió presupuesto y no volvió a escribir, con el mensaje que tú apruebas.' },
  { id: 'redes', nombre: 'Redes', color: '#ec6746', tareas: ['Preparando el post de la semana', 'Dejando el carrusel para revisar', 'Programando la publicación'], que: 'Prepara las publicaciones de la clínica y te las deja listas para aprobar.' },
];

const PANEL_DENTAL = {
  barra: 'Panel de la clínica',
  titulo: ['Lo que entra cada día,', 'en una sola pantalla.'],
  kpis: [['Peticiones de cita esta semana', 38, '', 'por WhatsApp y web', '#3d7bff'], ['Confirmadas por recepción', 34, '', '89 %', '#3ee0a1'], ['Fuera de horario', 14, '', 'antes, sin respuesta', '#ff7a68'], ['Tiempo medio en confirmar', 42, ' min', 'en horario', '#e5fc63']],
  area: ['Peticiones de la semana', 'al día'],
  semana: [4, 6, 5, 7, 8, 3, 5],
  donut: ['Motivo de la cita', 5, 'motivos'],
  reparto: [['Revisión', 34, '#3d7bff'], ['Primera visita', 26, '#3ee0a1'], ['Limpieza', 18, '#ff7a68'], ['Cambio de hora', 14, '#b48cff'], ['Otros', 8, '#ffc65c']],
  ahora: ['Agentes ahora', '3 de 5 trabajando'],
  estado: [['Atención', 'Trabajando', 78, '#3d7bff'], ['Citas', 'Trabajando', 66, '#3ee0a1'], ['Google', 'En cola', 35, '#ffc65c'], ['Presupuestos', 'Trabajando', 52, '#b48cff']],
  feed: [
    ['Citas', 'Petición nueva: revisión, jueves por la tarde', '#0f766e'],
    ['Atención', 'Ha contestado el horario del sábado', '#0047ff'],
    ['Citas', 'Recepción ha confirmado la cita de las 10:30', '#0f766e'],
    ['Google', 'Respuesta a una reseña lista para revisar', '#c98a00'],
    ['Presupuestos', 'Seguimiento de una ortodoncia enviado', '#8a6bff'],
    ['Atención', 'Urgencia: le ha pedido que llame a la clínica', '#e2553f'],
  ],
  aprobar: ['Marta Puig · Revisión · jueves tarde', 'Otra hora', 'Confirmada'],
  nota: 'Ilustración del panel con datos de ejemplo. Cada clínica tiene el suyo, con sus pacientes.',
};

const DIA_DENTAL = [
  { h: 'A las 23:40', t: 'Un paciente escribe', d: 'El agente contesta, resuelve la duda y recoge la petición de cita sin preguntar síntomas.', Il: IlClientes },
  { h: 'A las 9:00', t: 'La recepción confirma', d: 'Abre «Citas por confirmar», la apunta en su programa y pulsa «Confirmada». El paciente recibe el WhatsApp.', Il: IlVentas },
  { h: 'A mediodía', t: 'Reseñas respondidas', d: 'Las respuestas a las reseñas de Google quedan listas con el tono de la clínica. Las delicadas, para ti.', Il: IlGoogle },
  { h: 'Por la tarde', t: 'Presupuestos que no se enfrían', d: 'Quien pidió presupuesto de un implante y no volvió recibe un seguimiento que tú has aprobado.', Il: IlContenido },
  { h: 'Al cerrar', t: 'Todo en el panel', d: 'Ves las peticiones del día, las confirmadas y lo que queda pendiente para mañana.', Il: IlClientes },
];

const VENTAJAS = ['Contesta también de noche y en fin de semana', 'Sin cambiar de número ni de programa de citas', 'Nunca pregunta síntomas ni hace triaje', 'La recepción confirma cada cita con un clic', 'Sin puesta en marcha ni permanencia', 'Datos de pacientes por escrito, en la UE'];
const DESVENTAJAS = ['Con Gesden, la recepción confirma cada cita a mano', 'No atiende llamadas de teléfono', 'Cada departamento tiene un cupo al mes', 'Al principio conviene revisar lo que contesta', 'Necesitas WhatsApp Business, no el normal'];
const TABLA = {
  cols: ['Oficina de IA', 'Más horas de recepción', 'Seguir como ahora'],
  filas: [
    ['Coste', `${PRECIO_PACK} €/mes el paquete`, 'Sueldo + Seguridad Social', 'Pacientes que no vuelven'],
    ['WhatsApp fuera de horario', true, 'Solo en su jornada', false],
    ['Reseñas de Google respondidas', true, 'Si hay tiempo', 'Cuando puedes'],
    ['Seguimiento de presupuestos', true, 'Depende', false],
    ['Todo visible en un panel', true, false, false],
    ['Trato humano en lo clínico', 'Lo hace tu equipo', true, true],
  ],
};

const CONFIRMA = [
  { t: 'El paciente escribe', d: 'Por WhatsApp o por la web. El agente resuelve dudas y recoge nombre, teléfono, motivo y cuándo le va bien.' },
  { t: 'Aviso a la recepción', d: 'La petición entra en «Citas por confirmar» y la recepción recibe el aviso por correo.' },
  { t: 'Un clic en el panel', d: 'La recepción la apunta en Gesden (u otro programa) y pulsa «Confirmada», u «Otra hora» con su propuesta.' },
  { t: 'El paciente, confirmado', d: 'Recibe la confirmación por WhatsApp al momento. Tú ves cuánto tardáis de media en confirmar.' },
];

const ALTA = [
  { t: 'Elige el paquete', d: `Atención + Citas + Google por ${PRECIO_PACK} €/mes, o los departamentos que quieras. ${DIAS_PRUEBA} días gratis.` },
  { t: 'Cuéntale cómo es tu clínica', d: 'Horarios, tratamientos, precios que quieres dar y el correo de la recepción para los avisos.' },
  { t: 'Conecta tu WhatsApp Business', d: 'Con tu número de siempre. Si usas Google Calendar, lo conectas también.' },
  { t: 'La recepción confirma', d: 'Las peticiones llegan a «Citas por confirmar» y el paciente recibe la confirmación al momento.' },
];

function HeroDental() {
  const [listo, setListo] = useState(false);
  const [i, setI] = useState(0);
  const marcarListo = useCallback(() => setListo(true), []);
  const hRef = useRef(null);
  useSalidaHero(hRef);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % ROTA.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <header ref={hRef} className={`oh od-oh ${listo ? 'oh--listo' : ''}`}>
      <Suspense fallback={null}><ClinicaHero3D onListo={marcarListo} /></Suspense>
      <div className="oh-velo" aria-hidden="true" />
      <div className="ag-wrap oh-wrap">
        <p className="oh-live"><i aria-hidden="true" /> Oficina de IA · para clínicas dentales</p>
        <h1 className="oh-h1">
          <span className="oh-l"><span>Tu clínica</span></span>
          <span className="oh-l"><span>contesta también</span></span>
          <span className="oh-l"><span><em>de noche</em></span></span>
        </h1>
        <p className="oh-rota" aria-live="off">
          <span className="oh-rota__fijo">Agentes que</span>{' '}
          <span className="oh-rota__caja">
            {ROTA.map((t, n) => <span key={t} className={`oh-rota__w ${n === i ? 'is-on' : ''}`} aria-hidden={n !== i}>{t}</span>)}
          </span>
        </p>
        <p className="oh-lead">Atiende a los pacientes que escriben por WhatsApp, deja sus peticiones de cita listas para que la recepción las confirme con un clic y cuida tu ficha de Google. Con tu número y tu programa de citas de siempre, también Gesden.</p>
        <div className="ag-actions oh-actions">
          <a href="#demo" className="ag-btn ag-btn--primary">Ver una demo de 20 minutos</a>
          <a href="#precios" className="ag-btn oh-btn-ghost">Empezar {DIAS_PRUEBA} días gratis</a>
        </div>
        <ul className="oh-trust">
          <li><Check size={16} /> No se cobra hasta el día {DIAS_PRUEBA + 1}</li>
          <li><Check size={16} /> Sin permanencia</li>
          <li><Check size={16} /> Nunca pregunta síntomas</li>
        </ul>
      </div>
      <p className="oh-pie">Escena ilustrativa de una oficina de IA para una clínica · actividad de ejemplo</p>
      <a href="#caso" className="oh-baja" aria-label="Seguir bajando"><ChevronDown size={22} /></a>
    </header>
  );
}

function CasoVela() {
  const c = VELA_IA;
  return (
    <section className="ce od-ce" id="caso">
      <div className="ag-wrap">
        <div className="ce-head">
          <p className="pv-k">Caso real · clínicas dentales</p>
          <h2 className="pv-h">No es una promesa.<br /><span>Ya funciona en una clínica dental.</span></h2>
        </div>
        <a href="https://agutidesigns.io/casos/vela-segala" target="_blank" rel="noopener noreferrer" className={`ce-card ce-card--${c.slug} od-ce__card`}>
          <div className="od-ce__izq">
            <div className="ce-logo"><img src={c.logo} alt={c.nombre} width="400" height="150" /></div>
            <p className="ce-sector">{c.sector}</p>
            <h3>{c.titular}</h3>
            <p className="ce-txt">{c.resumen}</p>
            <span className="ce-ver">Ver el caso y su oficina 3D <ArrowRight size={18} /></span>
          </div>
          <div className="od-ce__der">
            <div><p className="ce-num"><Cuenta {...c.cifra} /></p><p className="ce-num-l">{c.cifra.l}</p></div>
            <div><p className="ce-num"><Cuenta {...c.cifra2} /></p><p className="ce-num-l">{c.cifra2.l}</p></div>
            <ul className="od-ce__stats">{VELA.stats.filter((s) => !/20\.000|80/.test(s.v)).map((s) => <li key={s.l}><b>{s.v}</b> {s.l}</li>)}</ul>
            <p className="od-ce__nota">Cifras facilitadas por la clínica.</p>
          </div>
        </a>
      </div>
    </section>
  );
}

function OficinaInteractiva() {
  const [sel, setSel] = useState(0);
  const elegir = useCallback((i) => setSel(i), []);
  const a = AGENTES_DENTAL[sel];
  return (
    <section className="ag-section ag-section--white" id="oficina-3d">
      <div className="ag-wrap">
        <div className="ag-head ag-head--split">
          <h2 className="ag-h2">Entra en la oficina de tu clínica</h2>
          <p className="ag-lead">Cada agente en su mesa, con su tarea, y todo lo que hacen llega al panel de la recepción. Gírala y toca a cualquier agente.</p>
        </div>
        <div className="o3-grid">
          <Suspense fallback={<div className="o3-lienzo" />}>
            <Oficina3D onSelect={elegir} seleccionado={sel} agentes={AGENTES_DENTAL} titulo="Panel de la clínica" />
          </Suspense>
          <aside className="o3-ficha" aria-live="polite">
            <span className="o3-ficha__tag"><i style={{ background: a.color }} /> Agente de {a.nombre.toLowerCase()}</span>
            <h3 className="ag-h3">{a.nombre}</h3>
            <p>{a.que}</p>
            <ul>{a.tareas.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="o3-chips" role="group" aria-label="Elige un agente">
              {AGENTES_DENTAL.map((x, n) => <button key={x.id} type="button" aria-pressed={n === sel} onClick={() => setSel(n)}><i style={{ background: x.color }} />{x.nombre}</button>)}
            </div>
          </aside>
        </div>
        <p className="oi-extra">Escena ilustrativa: en tu clínica elegimos juntos qué agentes tiene la oficina.</p>
      </div>
    </section>
  );
}

function Programas() {
  return (
    <section className="ag-section" id="programas">
      <div className="ag-wrap">
        <div className="ag-head ag-head--split">
          <h2 className="ag-h2">Con tu programa de citas de siempre</h2>
          <p className="ag-lead">Solo ponemos los que funcionan de verdad hoy. Si el tuyo no está, también puedes usarla: la recepción confirma.</p>
        </div>
        <div className="oi-real od-prog2">
          {PROGRAMAS.map((p) => (
            <article key={p.n} className={p.on ? 'is-on' : ''}>
              <span className="od-chip2">{p.on ? <Check size={13} /> : <UserCheck size={13} />} {p.modo}</span>
              <h3 className="ag-h3" style={{ marginTop: 12 }}>{p.n}</h3>
              <p>{p.d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Datos() {
  return (
    <section className="ag-section ag-section--white" id="datos">
      <div className="ag-wrap">
        <div className="ag-head ag-head--split">
          <h2 className="ag-h2">Los datos de tus pacientes, por escrito</h2>
          <p className="ag-lead">Antes de empezar te dejamos por escrito qué datos se recogen, dónde se guardan y quién los ve.</p>
        </div>
        <div className="oi-real">
          {DATOS.map(({ I, t, d }) => <article key={t}><I size={22} /><h3 className="ag-h3" style={{ marginTop: 10 }}>{t}</h3><p>{d}</p></article>)}
        </div>
        <div className="od-nunca2"><h3><Ban size={20} /> Lo que la IA no hace nunca</h3><ul>{NUNCA.map((n) => <li key={n}>{n}</li>)}</ul></div>
      </div>
    </section>
  );
}

export default function OficinaDental() {
  useSeo({ ...SEO, path: '/', image: '/velasegala-screenshot.png', jsonLd: jsonLd() });
  const raiz = useRef(null);
  useAparecer(raiz);
  return (
    <div className="ag oi-page od2" ref={raiz}>
      <Navbar minimal cta={{ label: 'Ver una demo', href: '#demo' }} />
      <main>
        <HeroDental />
        <CasoVela />
        <FraseScroll texto="Un paciente que escribe a las once de la noche y no recibe respuesta pide cita en otra clínica. Tu oficina de IA le contesta, recoge la petición y por la mañana la recepción la confirma con un clic." destacadas={['once', 'noche', 'contesta', 'clic']} />

        <Cinta filas={[['Contesta por WhatsApp', 'Explica horarios', 'Recoge la petición de cita', 'Propone tus franjas libres', 'Avisa a la recepción', 'Confirma al paciente'], ['Responde reseñas', 'Cuida tu ficha de Google', 'Sigue presupuestos', 'Prepara posts', 'Nunca pregunta síntomas', 'Lo deja todo en el panel']]} />
        <OficinaInteractiva />
        <PanelEnVivo cfg={PANEL_DENTAL} />

        <AgentesIlustrados id="agentes" title="Tu oficina de IA, departamento a departamento" lead="Para una clínica, lo que más se usa es Atención, Citas y Google. Puedes añadir el resto cuando quieras." items={PILLARS}>
          <div className="oi-real">
            <article><CalendarClock size={22} /><h3 className="ag-h3" style={{ marginTop: 10 }}>Citas por confirmar</h3><p>Las peticiones llegan a una bandeja. La recepción pulsa «Confirmada» u «Otra hora» y el paciente recibe el WhatsApp.</p></article>
            <article><ShieldCheck size={22} /><h3 className="ag-h3" style={{ marginTop: 10 }}>Sin triaje</h3><p>Nunca pregunta síntomas ni da consejos clínicos. Ante una urgencia, pide que llamen a la clínica o al 112.</p></article>
            <article><LayoutDashboard size={22} /><h3 className="ag-h3" style={{ marginTop: 10 }}>Métricas de la recepción</h3><p>Peticiones recibidas, confirmadas y cuánto tardáis de media en confirmar.</p></article>
          </div>
        </AgentesIlustrados>

        <TodoLoQueHace />

        <Process title="Así funciona «la recepción confirma»" items={CONFIRMA} white />

        <AgentesIlustrados id="gesden" title="¿Usas Gesden? Esto es lo que Gesden no hace" lead="Sigues con Gesden para la agenda y la historia clínica. La Oficina se encarga de lo que pasa fuera de él. Los recordatorios los manda uno u otro, nunca los dos." items={GESDEN_IL} />

        <DiaEnLaOficina items={DIA_DENTAL} titulo={['Así trabaja tu oficina', 'mientras atiendes en el sillón.']} />
        <Datos />
        <RompeElNo items={OBJECIONES} />
        <Balanza ventajas={VENTAJAS} desventajas={DESVENTAJAS} tabla={TABLA} />

        <Configurador inicial={PACK} recomendado={{ deptos: PACK, titulo: `Atención + Citas + Google · ${PRECIO_PACK} €/mes`, texto: 'WhatsApp 24 h, peticiones de cita para la recepción y tu ficha de Google al día.' }} />

        <Process title="Tu clínica, funcionando esta semana" items={ALTA} white />
        <Faq items={FAQ} title="Preguntas de las clínicas" />
        <Cierre texto={`Empieza con el paquete para clínicas por ${PRECIO_PACK} € al mes, o con un solo departamento por ${PRECIO_SUELTO} €. Sin permanencia: si no te compensa, te das de baja desde tu panel.`} boton="Ver una demo de 20 minutos" href="#demo" />
        <div id="demo" />
        <LeadSection fuente="landing-dental" sector="clinica-dental" title="Ver una demo de 20 minutos" lead="Te enseñamos el panel con la bandeja de citas por confirmar y cómo contestaría a tus pacientes. Gratis y sin compromiso." />
        <p className="od-panel-link"><a href={urlPanel('', '?demo=1')}>O entra ya en el panel de ejemplo <ArrowRight size={15} /></a></p>
      </main>
      <BotonFlotante prefijo="Para clínicas dentales · " texto={`${PRECIO_PACK} €/mes el paquete`} boton="Ver una demo" href="#demo" hasta="demo" adaptar />
      <Footer />
      <CookieBanner />
    </div>
  );
}
