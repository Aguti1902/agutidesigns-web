// Landing dental: qué hace cada agente, qué no hace nunca, su cupo y a qué se conecta.
// Las conexiones salen de la misma lista que usa el panel (src/pages/app/conexiones.js): no se anuncia nada que no exista.
import { useState } from 'react';
import { Check, Ban, Plug, Gauge, Link2, UserCheck, Mail, MessageSquareText, CalendarDays } from 'lucide-react';
import { siWhatsapp, siGooglemaps, siGooglecalendar, siGmail, siInstagram, siFacebook, siTiktok, siGoogleanalytics, siGooglesearchconsole, siGoogledrive, siWordpress, siHubspot } from 'simple-icons';
import { DEPARTAMENTOS } from '../../data/oficinaSaas';
import { HERRAMIENTAS, HERRAMIENTA } from '../../pages/app/conexiones';
import './TodoLoQueHace.css';

const DETALLE = {
  atencion: {
    hace: ['Contesta al momento por WhatsApp, el chat de tu web, Instagram y Facebook, también de noche y en fin de semana', 'Explica horarios, cómo llegar, tratamientos que hacéis y los precios que tú hayas fijado', 'Responde si aceptáis una mutua o financiáis un tratamiento, si se lo has indicado', 'Pasa la conversación a la recepción cuando el paciente quiere hablar con una persona', 'Ante una urgencia, pide que llamen a la clínica o al 112'],
    nunca: ['Preguntar síntomas o hacer triaje', 'Diagnosticar o dar consejos clínicos', 'Dar precios que no hayas fijado tú'],
    con: ['whatsapp', 'web_chat', 'instagram', 'facebook', 'gmail', 'outlook'],
  },
  citas: {
    hace: ['Recoge la petición: nombre, teléfono, motivo (primera visita, revisión, limpieza…) y cuándo le va bien', 'Propone las franjas libres que marques en el panel; si no hay, dice que la recepción confirma la hora', 'Deja cada petición en «Citas por confirmar» y avisa a la recepción por correo', 'Manda la confirmación por WhatsApp cuando la recepción pulsa «Confirmada», u «Otra hora» con su propuesta', 'Envía el recordatorio el día antes, si no lo manda ya tu programa de citas'],
    nunca: ['Confirmar una cita por su cuenta', 'Prometer una hora que la recepción no ha confirmado', 'Mandar recordatorios dobles'],
    con: ['google_calendar', 'whatsapp', 'web_chat'],
    programas: true,
  },
  ventas: {
    hace: ['Contesta cada petición de presupuesto con la información que tú has fijado', 'Hace el seguimiento a los 2 y a los 7 días, con los mensajes que tú apruebas', 'Te enseña quién está a punto de decir que sí y quién quiere una llamada', 'Lo apunta en tu CRM si usas HubSpot o Pipedrive'],
    nunca: ['Hacer descuentos u ofertas que no hayas aprobado', 'Insistir más de lo que tú marques', 'Hablar de diagnósticos o planes de tratamiento'],
    con: ['gmail', 'outlook', 'whatsapp', 'web_chat'],
    crm: true,
  },
  redes: {
    hace: ['Historias de Instagram cada día, posts y carruseles, y reels o TikToks con voz y subtítulos', 'Con tus fotos y vídeos de Google Drive, tu marca y tu tono', 'Prepara el calendario del mes y lo programa en cada red', 'Contesta los mensajes que llegan por Instagram y Facebook, si también tienes Atención'],
    nunca: ['Publicar fotos de pacientes que no hayas subido tú con su consentimiento', 'Publicar sin tu OK, si así lo quieres', 'Hacer promesas de resultados clínicos'],
    con: ['instagram', 'facebook', 'tiktok', 'google_drive'],
  },
  google: {
    hace: ['Responde todas las reseñas con educación y con el tono de la clínica', 'Las reseñas negativas o delicadas pasan antes por ti', 'Publica novedades en tu ficha para que salgas en el mapa de tu zona', 'Revisa que horarios, teléfono y datos estén bien'],
    nunca: ['Confirmar en una respuesta que alguien es paciente', 'Mencionar tratamientos o datos de un paciente', 'Discutir con quien deja una mala reseña'],
    con: ['google_business', 'search_console', 'google_analytics'],
  },
  contenido: {
    hace: ['Escribe artículos del blog sobre lo que buscan los pacientes de tu zona (implantes, ortodoncia invisible, blanqueamiento…)', 'Con tu forma de explicar las cosas y pensados para salir en Google', 'Los publica en tu web o te los deja para revisar', 'Mira en Search Console por qué búsquedas os encuentran'],
    nunca: ['Prometer resultados clínicos', 'Copiar textos de otras clínicas', 'Publicar sin tu revisión, si así lo quieres'],
    con: ['wordpress', 'search_console', 'google_analytics'],
  },
};

const PROGRAMAS_CITAS = [
  { id: 'google_calendar', n: 'Google Calendar', m: 'Conexión directa', on: true },
  { id: 'panel', n: 'Agenda del panel', m: 'Incluida', on: true },
  { id: 'gesden', n: 'Gesden', web: 'gesden.es', color: '#0072bc', m: 'La recepción confirma' },
  { id: 'dentalink', n: 'Dentalink', web: 'softwaredentalink.com', color: '#2d6cdf', m: 'La recepción confirma' },
  { id: 'clinic_cloud', n: 'Clinic Cloud', web: 'clinic-cloud.com', color: '#00a6a6', m: 'La recepción confirma' },
  { id: 'otro', n: 'Otro programa', color: '#334155', m: 'La recepción confirma' },
];
const CRMS = [
  { id: 'hubspot', n: 'HubSpot', m: 'Conexión directa', on: true },
  { id: 'pipedrive', n: 'Pipedrive', web: 'pipedrive.com', color: '#1a1a1a', m: 'Conexión directa', on: true },
  { id: 'otros', n: 'Otros CRM', color: '#334155', m: 'Por webhook' },
];

// Textos en clave de clínica (la lista del panel es general).
const QUE_DENTAL = { whatsapp: 'Tus agentes contestan y recogen las peticiones de cita por el WhatsApp de la clínica.', gmail: 'Contestar correos de pacientes y hacer el seguimiento de presupuestos.', outlook: 'Lo mismo que Gmail, si la clínica usa Outlook o Microsoft 365.' };
const queDe = (h) => QUE_DENTAL[h.id] || h.que;

// Logo real de cada herramienta: icono de marca (simple-icons); Outlook y el chat de la web con un icono propio;
// los programas sin icono de marca, con el icono oficial de su web (y sus iniciales si no carga).
const SI = { whatsapp: siWhatsapp, google_business: siGooglemaps, google_calendar: siGooglecalendar, gmail: siGmail, instagram: siInstagram, facebook: siFacebook, tiktok: siTiktok, google_analytics: siGoogleanalytics, search_console: siGooglesearchconsole, google_drive: siGoogledrive, wordpress: siWordpress, hubspot: siHubspot };
const LUCIDE = { outlook: [Mail, '#0a64d6'], web_chat: [MessageSquareText, '#0047ff'], panel: [CalendarDays, '#0f766e'] };

function Logo({ h }) {
  const [mal, setMal] = useState(false);
  const ic = SI[h.id];
  if (ic) return <span className="tq-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d={ic.path} fill={h.id === 'tiktok' ? '#000' : `#${ic.hex}`} /></svg></span>;
  const lu = LUCIDE[h.id];
  if (lu) { const [I, c] = lu; return <span className="tq-logo" aria-hidden="true"><I size={20} color={c} strokeWidth={2.2} /></span>; }
  if (h.web && !mal) return <span className="tq-logo" aria-hidden="true"><img src={`https://www.google.com/s2/favicons?domain=${h.web}&sz=64`} alt="" width="22" height="22" loading="lazy" onError={() => setMal(true)} onLoad={(e) => { if (e.currentTarget.naturalWidth < 32) setMal(true); }} /></span>;
  return <span className="tq-logo tq-logo--txt" style={{ background: h.color || '#0f766e' }} aria-hidden="true">{(h.nombre || h.n).split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()}</span>;
}

export default function TodoLoQueHace() {
  const [sel, setSel] = useState('atencion');
  const d = DEPARTAMENTOS.find((x) => x.id === sel);
  const det = DETALLE[sel];
  return (
    <section className="tq" id="que-hacen">
      <div className="ag-wrap">
        <div className="tq-head">
          <p className="pv-k">Agente a agente</p>
          <h2 className="pv-h">Todo lo que hacen<br /><span>y dónde se conectan.</span></h2>
        </div>

        <div className="tq-tabs" role="tablist" aria-label="Elige un departamento">
          {DEPARTAMENTOS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === sel} onClick={() => setSel(x.id)} style={{ '--c': x.color }}>
              <i />{x.nombre}
            </button>
          ))}
        </div>

        <div className="tq-card" role="tabpanel" key={sel} style={{ '--c': d.color }}>
          <div className="tq-intro">
            <h3>{d.nombre}</h3>
            <p>{d.que}</p>
            <span className="tq-cupo"><Gauge size={15} /> Incluye {d.cupo.detalle || `${d.cupo.n} ${d.cupo.unidad}`} al mes</span>
          </div>
          <div className="tq-cols">
            <div className="tq-col">
              <h4><Check size={17} /> Lo que hace</h4>
              <ul className="tq-si">{det.hace.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
            <div className="tq-col">
              <h4><Plug size={17} /> Se conecta con</h4>
              <ul className="tq-con">
                {det.con.map((id) => { const h = HERRAMIENTA[id]; return h ? <li key={id}><Logo h={h} /><span><b>{h.nombre}</b><small>{queDe(h)}</small></span></li> : null; })}
              </ul>
              {det.programas && (
                <div className="tq-prog">
                  <p>Tu programa de citas</p>
                  <ul>{PROGRAMAS_CITAS.map((p) => <li key={p.n} className={p.on ? 'is-on' : ''}><Logo h={p} /><b>{p.n}</b><small>{p.on ? <Link2 size={11} /> : <UserCheck size={11} />} {p.m}</small></li>)}</ul>
                </div>
              )}
              {det.crm && (
                <div className="tq-prog">
                  <p>Tu CRM</p>
                  <ul>{CRMS.map((p) => <li key={p.n} className={p.on ? 'is-on' : ''}><Logo h={p} /><b>{p.n}</b><small>{p.on ? <Link2 size={11} /> : <Plug size={11} />} {p.m}</small></li>)}</ul>
                </div>
              )}
            </div>
            <div className="tq-col">
              <h4 className="tq-no"><Ban size={17} /> Lo que no hace nunca</h4>
              <ul className="tq-nunca">{det.nunca.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        </div>

        <div className="tq-mapa">
          <div className="tq-mapa__head">
            <h3>Todas las conexiones</h3>
            <p>Se conectan desde el panel con tu propia cuenta y solo con los permisos que tú das. Lo que cada una permite hacer:</p>
          </div>
          <ul className="tq-grid">
            {HERRAMIENTAS.map((h) => (
              <li key={h.id}>
                <Logo h={h} />
                <div>
                  <b>{h.nombre}</b>
                  <p>{queDe(h)}</p>
                  <small>{h.tiempo.split(' (')[0]} · {h.deptos.map((id) => DEPARTAMENTOS.find((x) => x.id === id)?.corto).filter(Boolean).join(', ')}</small>
                </div>
              </li>
            ))}
            <li className="tq-grid__prog">
              <span className="tq-logos">{PROGRAMAS_CITAS.slice(2, 5).map((p) => <Logo key={p.id} h={p} />)}</span>
              <div>
                <b>Gesden, Dentalink, Clinic Cloud y otros</b>
                <p>Sin conexión directa por ahora: la Oficina recoge la petición y la recepción la confirma en el panel con un clic.</p>
                <small>Citas · la recepción confirma</small>
              </div>
            </li>
          </ul>
          <p className="tq-pie">WhatsApp Business: Meta puede tardar hasta 48 h en verificar el número, y factura aparte las conversaciones a partir de las 1.000 respuestas gratis de cada mes.</p>
        </div>
      </div>
    </section>
  );
}
