// Landing de la Oficina de IA solo para clínicas dentales (dental.agutidesigns.io).
// Copia aparte del producto general: la landing de agutidesigns.io/oficina-ia no se toca.
import { useRef } from 'react';
import { ArrowRight, Check, CalendarCheck, CalendarClock, MessageCircle, Star, MapPin, Share2, FileText, ShieldCheck, Lock, Server, UserCheck, Ban, Smartphone, Bell, Clock3, Stethoscope } from 'lucide-react';
import Configurador from '../components/oficina/Configurador';
import { DEPARTAMENTOS, PRECIO_SUELTO, precioOficina, DIAS_PRUEBA } from '../data/oficinaSaas';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CookieBanner from '../components/ui/LazyCookieBanner';
import { Faq, LeadSection } from '../components/site/Sections';
import { useAparecer, RompeElNo } from '../components/oficina/Animado';
import '../components/oficina/Animado.css';
import useSeo from '../hooks/useSeo';
import { VELA } from '../data/caseStudy';
import { urlPanel } from '../lib/panelRuta';
import './OficinaDental.css';

const PACK = ['atencion', 'citas', 'google'];
const PRECIO_PACK = precioOficina(PACK.length);

const SEO = {
  title: 'Oficina de IA para clínicas dentales: WhatsApp 24 h, citas y Google | Agutidesigns',
  description: `Tu clínica dental atiende por WhatsApp las 24 horas, recoge las peticiones de cita para que la recepción las confirme y cuida tu ficha de Google. Mantienes tu número y tu programa de citas. Desde ${PRECIO_SUELTO} €/mes.`,
};

const DIA = [
  { I: CalendarCheck, t: 'Peticiones de cita, listas para confirmar', d: 'El paciente escribe a las 23:40. El agente recoge nombre, teléfono, motivo y cuándo le va bien, y por la mañana la recepción la confirma con un clic.' },
  { I: CalendarClock, t: 'Huecos libres', d: 'Si marcas franjas libres orientativas en el panel, el agente las propone. Si no, dice «te confirmamos la hora en breve» y no promete nada.' },
  { I: Star, t: 'Reseñas y ficha de Google', d: 'Responde las reseñas con el tono de la clínica y mantiene la ficha al día. Las reseñas delicadas pasan antes por ti.' },
  { I: FileText, t: 'Presupuestos que no se enfrían', d: 'Quien pidió presupuesto de una ortodoncia o un implante y no volvió a escribir recibe un seguimiento, con el mensaje que tú apruebas.' },
  { I: Bell, t: 'Recordatorios, si los quieres', d: 'El día antes, por WhatsApp. Si ya los manda tu programa de citas, se desactivan aquí: nunca llegan dos.' },
];

const PROGRAMAS = [
  { n: 'Google Calendar', modo: 'Conexión directa', on: true, d: 'La Oficina lee tus huecos y apunta en tu calendario cada cita que confirmas.' },
  { n: 'Agenda del panel', modo: 'Incluida', on: true, d: 'Si no usas programa de citas, las llevas en el propio panel de la Oficina.' },
  { n: 'Gesden (G5 y ONE)', modo: 'La recepción confirma', on: false, d: 'Sin conexión directa por ahora. La Oficina recoge la petición y la recepción la mete en Gesden y la confirma en el panel.' },
  { n: '¿Otro programa?', modo: 'La recepción confirma', on: false, d: 'Funciona igual que con Gesden. Antes de empezar te decimos con claridad qué se puede conectar y qué no.' },
];

const PASOS = [
  'El paciente escribe por WhatsApp o por la web. El agente resuelve dudas (horarios, tratamientos, precios que ha fijado la clínica) y recoge la petición: nombre, teléfono, motivo y preferencia de día y hora.',
  'Si la clínica ha marcado franjas libres, las propone. Si no, le dice que le confirmáis la hora en breve.',
  'La petición entra en «Citas por confirmar» y la recepción recibe el aviso.',
  'La recepción la apunta en su programa (Gesden u otro) y pulsa «Confirmada», o «Otra hora» con la propuesta.',
  'El paciente recibe la confirmación por WhatsApp al momento.',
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

function Telefono() {
  return (
    <div className="od-movil" aria-hidden="true">
      <div className="od-movil__bar"><span className="od-av">S</span><div><b>Clínica dental</b><small>en línea</small></div></div>
      <div className="od-chat">
        <p className="od-msg od-msg--in">Hola! Quería pedir cita para una revisión. Me iría bien el jueves por la tarde<time>23:41</time></p>
        <p className="od-msg od-msg--out">¡Hola! Claro. ¿Me dices tu nombre y apellido? Te confirmamos la hora del jueves por la mañana, en cuanto abra la recepción 😊<time>23:41</time></p>
        <p className="od-msg od-msg--in">Marta Puig. Gracias!<time>23:42</time></p>
        <p className="od-msg od-msg--out">Apuntado, Marta. Te escribimos mañana con la hora.<time>23:42</time></p>
      </div>
      <div className="od-tarjeta">
        <span className="od-tarjeta__k"><CalendarClock size={14} /> Citas por confirmar</span>
        <b>Marta Puig · Revisión</b>
        <small>Prefiere: jueves por la tarde · WhatsApp</small>
        <div className="od-tarjeta__b"><span className="od-b od-b--si"><Check size={13} /> Confirmada</span><span className="od-b">Otra hora</span></div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <header className="od-hero">
      <div className="ag-wrap od-hero__grid">
        <div className="od-hero__txt">
          <p className="od-k"><Stethoscope size={15} /> Oficina de IA · para clínicas dentales</p>
          <h1 className="od-h1">Tu clínica contesta por WhatsApp <span>también cuando la recepción está cerrada.</span></h1>
          <p className="od-lead">Atiende a los pacientes que escriben, recoge sus peticiones de cita para que la recepción las confirme con un clic y cuida tu ficha de Google. Con tu número de siempre y tu programa de citas de siempre.</p>
          <div className="od-acc">
            <a href="#demo" className="ag-btn ag-btn--primary">Ver una demo de 20 minutos <ArrowRight size={18} /></a>
            <a href="#precios" className="ag-btn od-btn-sec">Empezar {DIAS_PRUEBA} días gratis</a>
          </div>
          <p className="od-nota"><Check size={15} /> No se cobra nada hasta el día {DIAS_PRUEBA + 1} · Sin permanencia · También con Gesden</p>
        </div>
        <Telefono />
      </div>
    </header>
  );
}

function CasoVela() {
  return (
    <section className="od-caso" id="caso">
      <div className="ag-wrap">
        <div className="od-caso__grid">
          <div>
            <p className="od-sk">Caso real · {VELA.city}</p>
            <h2 className="od-h2">{VELA.name}</h2>
            <p className="od-p">Trabajamos con la clínica su web, su presencia en Google y un asistente que atiende por la web y por WhatsApp. Estas son las cifras que nos ha facilitado la propia clínica.</p>
            <ul className="od-cifras">{VELA.stats.map((s) => <li key={s.l}><b>{s.v}</b><span>{s.l}</span></li>)}</ul>
            <a className="od-link" href="https://agutidesigns.io/casos/vela-segala" target="_blank" rel="noopener noreferrer">Ver el caso completo <ArrowRight size={16} /></a>
          </div>
          <figure className="od-caso__img"><img src={VELA.img} alt={`Web de ${VELA.name}`} width="1200" height="760" loading="lazy" /></figure>
        </div>
        <div className="od-tabla" role="table" aria-label="Antes y después en Vela-Segalà">
          <div className="od-tabla__f od-tabla__cab" role="row"><span role="columnheader" /><span role="columnheader">Antes</span><span role="columnheader">Ahora</span></div>
          {VELA.rows.map((r) => <div className="od-tabla__f" role="row" key={r.k}><b role="cell">{r.k}</b><span role="cell">{r.a}</span><span role="cell">{r.d}</span></div>)}
        </div>
      </div>
    </section>
  );
}

export default function OficinaDental() {
  useSeo({ ...SEO, path: '/', image: '/velasegala-screenshot.png', jsonLd: jsonLd() });
  const raiz = useRef(null);
  useAparecer(raiz);
  return (
    <div className="ag od" ref={raiz}>
      <Navbar minimal cta={{ label: 'Ver una demo', href: '#demo' }} />
      <main>
        <Hero />
        <CasoVela />

        <section className="od-sec" id="dia">
          <div className="ag-wrap">
            <h2 className="od-h2">Lo que hace cada día en tu clínica</h2>
            <p className="od-p">Se encarga de lo repetitivo de la recepción para que tu equipo atienda a quien está en la sala.</p>
            <div className="od-dia">{DIA.map(({ I, t, d }) => <article key={t}><I size={22} /><h3>{t}</h3><p>{d}</p></article>)}</div>
          </div>
        </section>

        <section className="od-sec od-sec--suave" id="programas">
          <div className="ag-wrap">
            <h2 className="od-h2">Con tu programa de citas de siempre</h2>
            <p className="od-p">Solo ponemos los que funcionan de verdad hoy. Si el tuyo no está, también puedes usarla: la recepción confirma.</p>
            <div className="od-prog">{PROGRAMAS.map((p) => (
              <article key={p.n} className={p.on ? 'is-on' : ''}><span className="od-chip">{p.on ? <Check size={13} /> : <UserCheck size={13} />} {p.modo}</span><h3>{p.n}</h3><p>{p.d}</p></article>
            ))}</div>
            <div className="od-flujo">
              <h3><CalendarClock size={20} /> Así funciona «la recepción confirma»</h3>
              <ol>{PASOS.map((p) => <li key={p}>{p}</li>)}</ol>
              <p className="od-flujo__pie"><Clock3 size={15} /> En el panel ves las peticiones recibidas, las confirmadas y cuánto tardáis de media en confirmar.</p>
            </div>
          </div>
        </section>

        <section className="od-sec" id="gesden">
          <div className="ag-wrap">
            <h2 className="od-h2">¿Usas Gesden? Esto es lo que Gesden no hace</h2>
            <p className="od-p">Sigues con Gesden para la agenda y la historia clínica. La Oficina se encarga de lo que pasa fuera de él.</p>
            <div className="od-gesden">{GESDEN.map(({ I, t, d }) => <article key={t}><I size={22} /><h3>{t}</h3><p>{d}</p></article>)}</div>
            <p className="od-p od-p--peq">Los recordatorios de cita los puede mandar Gesden o la Oficina, el que prefieras. Nunca los dos.</p>
          </div>
        </section>

        <section className="od-sec od-sec--osc" id="whatsapp">
          <div className="ag-wrap od-wa">
            <div>
              <h2 className="od-h2">Tu WhatsApp de siempre</h2>
              <p className="od-p">No cambias de número. Conectamos tu WhatsApp Business con la opción oficial de Meta que permite usar la app del móvil y la Oficina a la vez.</p>
              <ul className="od-lista">
                <li><Check size={17} /> Los pacientes escriben al número que ya conocen.</li>
                <li><Check size={17} /> En el móvil de la clínica ves todo lo que contesta el agente.</li>
                <li><Check size={17} /> Puedes entrar en cualquier conversación cuando quieras.</li>
                <li><Check size={17} /> Si usas el WhatsApp normal, te ayudamos a pasarte a Business sin perder el número.</li>
              </ul>
            </div>
            <div className="od-wa__ico" aria-hidden="true"><Smartphone size={64} strokeWidth={1.4} /><MessageCircle size={34} /></div>
          </div>
        </section>

        <section className="od-sec" id="datos">
          <div className="ag-wrap">
            <h2 className="od-h2">Los datos de tus pacientes, por escrito</h2>
            <p className="od-p">Antes de empezar te dejamos por escrito qué datos se recogen, dónde se guardan y quién los ve.</p>
            <div className="od-datos">{DATOS.map(({ I, t, d }) => <article key={t}><I size={22} /><h3>{t}</h3><p>{d}</p></article>)}</div>
            <div className="od-nunca"><h3><Ban size={20} /> Lo que la IA no hace nunca</h3><ul>{NUNCA.map((n) => <li key={n}>{n}</li>)}</ul></div>
          </div>
        </section>

        <RompeElNo items={OBJECIONES} />

        <section className="od-sec od-sec--suave" id="paquete">
          <div className="ag-wrap od-pack">
            <div>
              <p className="od-sk">Paquete recomendado para clínicas</p>
              <h2 className="od-h2">Atención + Citas + Google</h2>
              <p className="od-p">Lo que más usan las clínicas: contestar por WhatsApp, recoger las peticiones de cita y cuidar la ficha y las reseñas de Google.</p>
              <ul className="od-lista">{DEPARTAMENTOS.filter((d) => PACK.includes(d.id)).map((d) => <li key={d.id}><Check size={17} /> <span><b>{d.nombre}.</b> {d.que}</span></li>)}</ul>
            </div>
            <div className="od-pack__precio"><b>{PRECIO_PACK} €</b><span>/mes + IVA</span><small>IA incluida · sin permanencia · {DIAS_PRUEBA} días gratis</small><a href="#precios" className="ag-btn ag-btn--primary">Elegir este paquete</a></div>
          </div>
        </section>

        <Configurador inicial={PACK} recomendado={{ deptos: PACK, titulo: `Atención + Citas + Google · ${PRECIO_PACK} €/mes`, texto: 'WhatsApp 24 h, peticiones de cita para la recepción y tu ficha de Google al día.' }} />

        <Faq items={FAQ} title="Preguntas de las clínicas" />
        <div id="demo" />
        <LeadSection fuente="landing-dental" sector="clinica-dental" title="Ver una demo de 20 minutos" lead="Te enseñamos el panel con la bandeja de citas por confirmar y cómo contestaría a tus pacientes. Gratis y sin compromiso." />
        <p className="od-panel-link"><a href={urlPanel('', '?demo=1')}>O entra ya en el panel de ejemplo <ArrowRight size={15} /></a></p>
      </main>
      <Footer />
      <CookieBanner />
    </div>
  );
}
