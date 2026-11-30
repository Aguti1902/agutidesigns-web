// Versión dental · modo «la recepción confirma»: bandeja «Citas por confirmar».
// El agente de Atención recoge la petición (sin preguntar síntomas) y la recepción la confirma aquí
// después de apuntarla en su programa de citas (Gesden u otro). Al confirmar, el paciente recibe el WhatsApp.
import { useMemo, useState } from 'react';
import { CalendarCheck, CalendarClock, Check, Clock3, MessageCircle, Phone, Send, Settings2, Undo2, X } from 'lucide-react';
import { api, guardarAjustes } from './datos';
import { ajustesDe } from '../../data/oficinaAjustes';
import { Tarjeta } from './ui';
import { fmt, hace } from './formato';

const DIA = 864e5;
const fechaLarga = (d) => new Date(d).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const aLocal = (d) => { if (!d) return ''; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const tel = (c) => (c.canal === 'whatsapp' && c.contacto ? `+${String(c.contacto).replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4')}` : null);
const PROGRAMA = { gesden: 'Gesden', google_calendar: 'Google Calendar', panel: 'la agenda del panel', otro: 'tu programa de citas' };

function minutos(m) {
  if (m == null) return '—';
  if (m < 60) return `${Math.max(1, Math.round(m))} min`;
  if (m < 60 * 24) return `${fmt(m / 60, m < 600 ? 1 : 0)} h`;
  return `${fmt(m / 1440, 1)} días`;
}

export function metricasCitas(citas, ahora = Date.now()) {
  const desde = ahora - 30 * DIA;
  const rec = citas.filter((c) => c.canal !== 'manual' && new Date(c.creado).getTime() >= desde);
  const conf = rec.filter((c) => ['confirmada', 'hecha'].includes(c.estado));
  const tiempos = conf.filter((c) => c.confirmada_en).map((c) => (new Date(c.confirmada_en) - new Date(c.creado)) / 60e3).filter((m) => m >= 0);
  const medio = tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : null;
  return { recibidas: rec.length, confirmadas: conf.length, medio, pct: rec.length ? Math.round((conf.length / rec.length) * 100) : 0 };
}

function Peticion({ c, o, programa }) {
  const [fecha, setFecha] = useState(aLocal(c.propuesta || c.fecha)); const [modo, setModo] = useState(null);
  const [texto, setTexto] = useState(''); const [st, setSt] = useState('');
  const propuestaTexto = (f) => `Hola${c.nombre ? ` ${c.nombre.split(' ')[0]}` : ''}, esa hora no la tenemos libre. ¿Te iría bien el ${fechaLarga(f)}? Contéstanos por aquí y te la dejamos confirmada.`;
  async function cambiar(estado) {
    if (['confirmada', 'propuesta'].includes(estado) && !fecha) { setSt('Pon el día y la hora.'); return; }
    setSt('Enviando…');
    const iso = fecha ? new Date(fecha).toISOString() : undefined;
    try {
      if (!o.demo) await api('cita', { id: c.id, estado, fecha: iso, mensaje: estado === 'propuesta' ? texto : undefined });
      const ahora = new Date().toISOString();
      o.setEstado((s) => ({ ...s, citas: s.citas.map((x) => (x.id !== c.id ? x : estado === 'propuesta' ? { ...x, estado, propuesta: iso } : { ...x, estado, ...(iso ? { fecha: iso } : {}), ...(estado === 'confirmada' && !x.confirmada_en ? { confirmada_en: ahora } : {}) })) }));
      setSt(''); setModo(null);
    } catch (e) { setSt(e.message); }
  }
  const esperando = c.estado === 'propuesta';
  return (
    <li className={`rc-pet ${esperando ? 'is-espera' : ''}`}>
      <div className="rc-pet__h">
        <span className="conv-av">{(c.nombre || '?').slice(0, 1)}</span>
        <div className="rc-pet__q"><b>{c.nombre || 'Paciente sin nombre'}</b>
          <small>{[c.motivo, c.servicio].filter(Boolean).join(' · ') || 'Petición de cita'} · {{ whatsapp: 'WhatsApp', web: 'Chat de la web' }[c.canal] || 'Otro canal'} · {hace(c.creado)}</small></div>
        <span className={`chip ${esperando ? '' : 'chip--aviso'}`}>{esperando ? 'Esperando al paciente' : 'Por confirmar'}</span>
      </div>
      <dl className="rc-pet__d">
        <div><dt>Prefiere</dt><dd>{c.cuando_texto || '—'}</dd></div>
        {tel(c) && <div><dt>Teléfono</dt><dd><Phone size={13} /> {tel(c)}</dd></div>}
        {esperando && c.propuesta && <div><dt>Le habéis propuesto</dt><dd>{fechaLarga(c.propuesta)}</dd></div>}
      </dl>
      <div className="rc-pet__acc">
        <label className="campo campo--linea"><span>Día y hora {programa !== 'panel' && programa !== 'google_calendar' ? `(la que has puesto en ${PROGRAMA[programa] || 'tu programa'})` : ''}</span>
          <input type="datetime-local" value={fecha} onChange={(e) => { setFecha(e.target.value); if (modo === 'otra' && e.target.value) setTexto(propuestaTexto(e.target.value)); }} /></label>
        <button className="btn btn--pri btn--sm" onClick={() => cambiar('confirmada')}><Check size={14} /> Confirmada</button>
        {!esperando && <button className="btn btn--sec btn--sm" onClick={() => { setModo(modo === 'otra' ? null : 'otra'); if (fecha) setTexto(propuestaTexto(fecha)); }}><CalendarClock size={14} /> Otra hora</button>}
        {esperando && <button className="btn btn--fan btn--sm" onClick={() => cambiar('pendiente')}><Undo2 size={14} /> Volver a por confirmar</button>}
        <button className="btn btn--fan btn--sm" onClick={() => cambiar('cancelada')}><X size={14} /> No puede ser</button>
      </div>
      {modo === 'otra' && (
        <div className="rc-otra">
          <label className="campo"><span>Mensaje que recibirá por WhatsApp</span><textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Elige primero el día y la hora que le propones" /></label>
          <button className="btn btn--pri btn--sm" onClick={() => cambiar('propuesta')} disabled={!fecha}><Send size={14} /> Proponer esta hora</button>
        </div>
      )}
      <div className="rc-pet__pie">
        {c.conversacion_id && <button className="enlace" onClick={() => o.ir('conversaciones', c.conversacion_id)}><MessageCircle size={14} /> Ver la conversación</button>}
        <span className="muted">Al pulsar «Confirmada», el paciente recibe la confirmación por WhatsApp al momento.</span>
      </div>
      {st && <small className="muted">{st}</small>}
    </li>
  );
}

function Montaje({ o, aj }) {
  const [abierto, setAbierto] = useState(false); const [f, setF] = useState({ franjas: aj.franjas || '', recepcion_email: aj.recepcion_email || '', recordatorio: aj.recordatorio, programa: aj.programa });
  const [st, setSt] = useState('');
  async function guardar(e) { e.preventDefault(); setSt('Guardando…'); try { await guardarAjustes(o, 'citas', f); setSt('Guardado'); setAbierto(false); } catch (err) { setSt(err.message); } }
  return (
    <Tarjeta titulo="Cómo lo tienes montado" extra={<button className="enlace" onClick={() => setAbierto(!abierto)}><Settings2 size={14} /> {abierto ? 'Cerrar' : 'Cambiar'}</button>}>
      {!abierto ? (
        <ul className="rc-montaje">
          <li><b>Programa de citas</b><span>{{ gesden: 'Gesden · la recepción confirma', google_calendar: 'Google Calendar · se apunta sola', panel: 'Agenda del panel', otro: 'Otro programa · la recepción confirma' }[aj.programa]}</span></li>
          <li><b>Franjas libres orientativas</b><span>{aj.franjas ? aj.franjas.split('\n').filter(Boolean).join(' · ') : 'Ninguna: dice «te confirmamos la hora en breve»'}</span></li>
          <li><b>Aviso a recepción</b><span>{aj.recepcion_email ? `Panel y correo a ${aj.recepcion_email}` : 'En el panel (añade un correo de recepción)'}</span></li>
          <li><b>Recordatorio del día antes</b><span>{{ oficina: 'Lo manda la Oficina por WhatsApp', programa: 'Lo manda tu programa de citas', ninguno: 'No se manda' }[aj.recordatorio === true ? 'oficina' : aj.recordatorio] || 'Lo manda la Oficina por WhatsApp'}</span></li>
        </ul>
      ) : (
        <form className="form1" onSubmit={guardar}>
          <label className="campo"><span>Programa de citas</span><select value={f.programa} onChange={(e) => setF({ ...f, programa: e.target.value })}>
            <option value="gesden">Gesden (la recepción confirma)</option><option value="google_calendar">Google Calendar</option><option value="panel">La agenda del panel</option><option value="otro">Otro (la recepción confirma)</option></select></label>
          <label className="campo"><span>Franjas libres orientativas (opcional)</span><textarea rows={3} value={f.franjas} onChange={(e) => setF({ ...f, franjas: e.target.value })} placeholder={'Lunes y miércoles de 16:00 a 19:00\nViernes de 9:00 a 13:00'} /></label>
          <label className="campo"><span>Correo de recepción</span><input type="email" value={f.recepcion_email} onChange={(e) => setF({ ...f, recepcion_email: e.target.value })} placeholder="recepcion@tuclinica.es" /></label>
          <label className="campo"><span>Recordatorio del día antes</span><select value={f.recordatorio === true ? 'oficina' : f.recordatorio} onChange={(e) => setF({ ...f, recordatorio: e.target.value })}>
            <option value="oficina">Lo manda la Oficina por WhatsApp</option><option value="programa">Lo manda mi programa (Gesden u otro)</option><option value="ninguno">No mandar</option></select></label>
          <div className="fila-btn"><button className="btn btn--pri btn--sm"><Check size={14} /> Guardar</button>{st && <span className="muted">{st}</span>}</div>
        </form>
      )}
    </Tarjeta>
  );
}

export function CitasPorConfirmar({ o }) {
  const dep = o.deptos.find((d) => d.depto === 'citas'); const aj = ajustesDe('citas', dep?.ajustes);
  const pend = useMemo(() => o.citas.filter((c) => c.estado === 'pendiente').sort((a, b) => (a.creado < b.creado ? -1 : 1)), [o.citas]);
  const espera = useMemo(() => o.citas.filter((c) => c.estado === 'propuesta'), [o.citas]);
  const m = metricasCitas(o.citas, o.ahora);
  const hoy = o.citas.filter((c) => c.confirmada_en && new Date(c.confirmada_en).toDateString() === new Date(o.ahora).toDateString());
  return (
    <div className="vista rc">
      <div className="kpis">
        <article className="kpi"><span>Por confirmar ahora</span><b>{fmt(pend.length)}</b><footer><em>{espera.length ? `${espera.length} esperando al paciente` : 'en la bandeja'}</em></footer></article>
        <article className="kpi"><span>Peticiones recibidas</span><b>{fmt(m.recibidas)}</b><footer><em>últimos 30 días</em></footer></article>
        <article className="kpi"><span>Confirmadas</span><b>{fmt(m.confirmadas)}</b><footer><em>{m.recibidas ? `${m.pct} % de las recibidas` : 'últimos 30 días'}</em></footer></article>
        <article className="kpi"><span>Tiempo medio hasta confirmar</span><b>{minutos(m.medio)}</b><footer><em>desde que escribe el paciente</em></footer></article>
      </div>
      <div className="rc-grid">
        <div className="rc-col">
          <Tarjeta titulo={`Por confirmar${pend.length ? ` (${pend.length})` : ''}`}>
            {pend.length ? <ul className="rc-lista">{pend.map((c) => <Peticion key={c.id} c={c} o={o} programa={aj.programa} />)}</ul>
              : <div className="vacio-g"><CalendarCheck size={28} /><h2>Todo confirmado</h2><p>Cuando un paciente pida cita por WhatsApp o por la web, aparecerá aquí con su motivo y la hora que prefiere.</p></div>}
          </Tarjeta>
          {espera.length > 0 && <Tarjeta titulo={`Esperando respuesta del paciente (${espera.length})`}><ul className="rc-lista">{espera.map((c) => <Peticion key={c.id} c={c} o={o} programa={aj.programa} />)}</ul></Tarjeta>}
        </div>
        <div className="rc-col">
          <Montaje o={o} aj={aj} />
          <Tarjeta titulo="Así funciona">
            <ol className="rc-pasos">
              <li>El paciente escribe. El agente recoge nombre, teléfono, motivo y cuándo le va bien. Nunca pregunta síntomas.</li>
              <li>Te llega aquí {aj.recepcion_email ? 'y al correo de recepción' : ''}.</li>
              <li>La apuntas en {PROGRAMA[aj.programa] || 'tu programa'} y pulsas «Confirmada», o «Otra hora».</li>
              <li>El paciente recibe la confirmación por WhatsApp.</li>
            </ol>
          </Tarjeta>
          {hoy.length > 0 && <Tarjeta titulo={`Confirmadas hoy (${hoy.length})`}><ul className="rc-hoy">{hoy.map((c) => <li key={c.id}><Check size={14} /><span><b>{c.nombre}</b> · {c.fecha ? fechaLarga(c.fecha) : ''}</span><small><Clock3 size={12} /> {minutos((new Date(c.confirmada_en) - new Date(c.creado)) / 60e3)}</small></li>)}</ul></Tarjeta>}
        </div>
      </div>
    </div>
  );
}
