// Utilidades de la Oficina de IA SaaS (los archivos con _ no son funciones de Vercel).
// Variables: STRIPE_OFICINA_KEY (o STRIPE_SECRET_KEY) con permiso de escritura, SUPABASE_SERVICE_ROLE_KEY,
// SUPABASE_URL (o VITE_SUPABASE_URL), VITE_SUPABASE_ANON_KEY, OPENAI_API_KEY o ANTHROPIC_API_KEY.
// Opcionales: OFICINA_CIFRADO_KEY, credenciales OAuth por proveedor, META_VERIFY_TOKEN, CRON_SECRET.
import crypto from 'node:crypto';
import { DEPARTAMENTOS, DEPTO, precioOficina, precioAnual, webIncluida, DIAS_PRUEBA, CUPO_PRUEBA } from '../src/data/oficinaSaas.js';

export { DEPARTAMENTOS, DEPTO, precioOficina, precioAnual, webIncluida, DIAS_PRUEBA, CUPO_PRUEBA };
// Cupo de un departamento (reducido mientras dura la prueba gratis).
export const cupoDe = (d, prueba) => ({ cupo_n: Math.max(1, Math.round(DEPTO[d].cupo.n * (prueba ? CUPO_PRUEBA : 1))), tokens_mes: Math.round(DEPTO[d].tokensMes * (prueba ? CUPO_PRUEBA : 1)) });
// Etiqueta de las suscripciones de esta copia en Stripe. La Oficina general usa 'oficina-saas' y su webhook ignora
// todo lo demás, así que las altas de clínicas dentales no entran en su base de datos (y al revés).
export const APP_STRIPE = 'oficina-dental';
export const stripeKey = () => process.env.STRIPE_OFICINA_KEY || process.env.STRIPE_SECRET_KEY;
// La oficina usa su propio proyecto de Supabase (OFICINA_*); si no está, cae al de la web.
export const sbUrl = () => (process.env.OFICINA_SUPABASE_URL || process.env.VITE_OFICINA_SUPABASE_URL || process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const sbKey = () => process.env.OFICINA_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = () => process.env.VITE_OFICINA_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
export const configurado = () => Boolean(stripeKey() && sbUrl() && sbKey());
export const hayBase = () => Boolean(sbUrl() && sbKey());
export const origen = (req) => `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers['x-forwarded-host'] || req.headers.host}`;
// Versión dental: el panel vive en panel.dental.agutidesigns.io y la web en dental.agutidesigns.io; en local y en las vistas previas, en /app.
export const PANEL_URL = 'https://panel.dental.agutidesigns.io';
export const WEB_URL = 'https://dental.agutidesigns.io';
const esDominio = (req) => /(^|\.)agutidesigns\.io$/.test(String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0]);
export const panelBase = (req) => (esDominio(req) ? PANEL_URL : `${origen(req)}/app`);
// La web pública (sin el subdominio del panel): para volver a la landing y para las direcciones de vuelta de OAuth.
export const sitio = (req) => origen(req).replace('://panel.', '://');
export const esUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));
export const limpiaDeptos = (lista) => [...new Set((Array.isArray(lista) ? lista : String(lista || '').split(',')).map((s) => String(s).trim()).filter((id) => DEPTO[id]))];

export async function stripe(ruta, { metodo = 'GET', datos } = {}) {
  const r = await fetch(`https://api.stripe.com/v1/${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${stripeKey()}`, ...(datos ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: datos ? new URLSearchParams(datos).toString() : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `Stripe ${r.status}`);
  return j;
}

// Tipo de IVA (21 %, no incluido en el precio) en Stripe: se busca o se crea una vez.
let ivaCache = process.env.STRIPE_TAX_RATE_IVA || null;
export async function ivaStripe() {
  if (ivaCache) return ivaCache;
  const lista = await stripe('tax_rates?active=true&inclusive=false&limit=100');
  const t = (lista.data || []).find((x) => x.percentage === 21 && x.country === 'ES' && x.metadata?.app === 'oficina-saas');
  ivaCache = t?.id || (await stripe('tax_rates', { metodo: 'POST', datos: { display_name: 'IVA', percentage: '21', inclusive: 'false', country: 'ES', jurisdiction: 'ES', tax_type: 'vat', description: 'IVA 21 % · Oficina de IA', 'metadata[app]': 'oficina-saas' } })).id;
  return ivaCache;
}

export async function sb(ruta, { metodo = 'GET', cuerpo, prefer } = {}) {
  const r = await fetch(`${sbUrl()}/rest/v1/${ruta}`, {
    method: metodo,
    headers: { apikey: sbKey(), Authorization: `Bearer ${sbKey()}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
export const rpc = (fn, args) => sb(`rpc/${fn}`, { metodo: 'POST', cuerpo: args });
export const uno = async (ruta) => (await sb(ruta))?.[0] || null;

// Registro de correos enviados a clientes (lo lee el Centro de mando).
export async function logCorreo({ para, tipo, asunto, error, id, negocio_id }) {
  try {
    let nid = negocio_id || null;
    if (!nid && para) nid = (await uno(`of_negocios?owner_email=eq.${encodeURIComponent(String(para).toLowerCase())}&select=id&order=created_at.desc&limit=1`))?.id || null;
    await sb('of_correos', { metodo: 'POST', cuerpo: [{ negocio_id: nid, para: String(para || '').slice(0, 200), tipo, asunto: String(asunto || '').slice(0, 200), estado: error ? 'error' : 'enviado', error: error ? String(error).slice(0, 300) : null, proveedor_id: id || null }] });
  } catch (e) { console.error('[correos] log', e.message); }
}

// ---------- registro de lo que hacen los agentes ----------
export async function actividad(negocio_id, depto, texto, tipo = 'hecho', detalle = null) {
  const fila = await sb('of_actividad', { metodo: 'POST', prefer: 'return=representation', cuerpo: [{ negocio_id, depto, tipo, texto: String(texto).slice(0, 600), detalle }] }).then((r) => r?.[0]).catch((e) => console.error('[actividad]', e.message));
  if ((tipo === 'aviso' || tipo === 'pendiente') && process.env.RESEND_API_KEY) avisarPorCorreo(negocio_id, depto, texto).catch(() => {});
  return fila;
}
// «Te necesitan» por correo (si el cliente lo tiene activado). Máximo un correo cada 10 minutos por negocio.
async function avisarPorCorreo(negocio_id, depto, texto) {
  const neg = await uno(`of_negocios?id=eq.${negocio_id}&select=nombre,owner_email,preferencias,onboarding`);
  if (!neg || neg.preferencias?.avisos_email === false) return;
  const ultimo = neg.onboarding?.ultimo_aviso ? new Date(neg.onboarding.ultimo_aviso).getTime() : 0;
  if (Date.now() - ultimo < 10 * 60e3) return;
  await sb(`of_negocios?id=eq.${negocio_id}`, { metodo: 'PATCH', cuerpo: { onboarding: { ...(neg.onboarding || {}), ultimo_aviso: new Date().toISOString() } } });
  const { Resend } = await import('resend');
  const para = neg.preferencias?.email_avisos || neg.owner_email, asunto = `Tu oficina te necesita: ${String(texto).slice(0, 70)}`;
  const r = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'Oficina de IA · Agutidesigns <info@agutidesigns.io>', to: para,
    subject: asunto,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px 22px;color:#0d1020"><p style="color:#6c7086;font-size:13px;margin:0 0 6px">${DEPTO[depto]?.nombre || 'Tu oficina'} · ${neg.nombre}</p>
      <p style="font-size:17px;line-height:1.5;margin:0 0 22px;font-weight:600">${String(texto).replace(/</g, '&lt;')}</p>
      <a href="https://panel.dental.agutidesigns.io" style="display:inline-block;background:#0047ff;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">Abrir mi oficina</a>
      <p style="color:#6c7086;font-size:12px;margin:24px 0 0">Puedes desactivar estos avisos en tu panel, en Ajustes → Avisos.</p></div>`,
  });
  await logCorreo({ para, tipo: 'aviso', asunto, error: r?.error?.message, id: r?.data?.id, negocio_id });
}
// Versión dental: aviso directo a la recepción (correo de recepción de los ajustes de Citas) cuando entra una petición de cita.
export async function avisarRecepcion(negocio, texto) {
  if (!process.env.RESEND_API_KEY) return;
  const dep = await uno(`of_departamentos?negocio_id=eq.${negocio.id}&depto=eq.citas&select=ajustes`).catch(() => null);
  const para = String(dep?.ajustes?.recepcion_email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) return;
  const { Resend } = await import('resend');
  const asunto = `Cita por confirmar · ${String(texto).replace(/^Nueva petición de cita: /, '').slice(0, 70)}`;
  const r = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'Oficina de IA · Clínicas <info@agutidesigns.io>', to: para, subject: asunto,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px 22px;color:#0d1020"><p style="color:#6c7086;font-size:13px;margin:0 0 6px">Citas por confirmar · ${String(negocio.nombre || '').replace(/</g, '&lt;')}</p>
      <p style="font-size:17px;line-height:1.5;margin:0 0 22px;font-weight:600">${String(texto).replace(/</g, '&lt;')}</p>
      <a href="${PANEL_URL}/confirmar" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">Confirmar en el panel</a></div>`,
  });
  await logCorreo({ para, tipo: 'recepcion', asunto, error: r?.error?.message, id: r?.data?.id, negocio_id: negocio.id });
}
export const estadoAgente = (negocio_id, depto, estado, tarea) =>
  sb('of_agentes?on_conflict=negocio_id,depto', { metodo: 'POST', prefer: 'resolution=merge-duplicates', cuerpo: { negocio_id, depto, estado, tarea: String(tarea || '').slice(0, 160), actualizado: new Date().toISOString() } }).catch(() => {});
export const consumo = (negocio_id, depto, uso) =>
  sb('of_consumo', { metodo: 'POST', cuerpo: [{ negocio_id, depto, modelo: uso.modelo, tokens_in: uso.tin || 0, tokens_out: uso.tout || 0, coste_usd: uso.coste || 0, unidades: uso.unidades || 0 }] }).catch((e) => console.error('[consumo]', e.message));

// ---------- sesión del cliente ----------
export async function usuarioDeSesion(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const u = await fetch(`${sbUrl()}/auth/v1/user`, { headers: { apikey: anonKey() || sbKey(), Authorization: `Bearer ${token}` } });
  return u.ok ? u.json() : null;
}
export async function negocioDeSesion(req) {
  const u = await usuarioDeSesion(req);
  if (!u?.email) return null;
  return uno(`of_negocios?owner_email=eq.${encodeURIComponent(String(u.email).toLowerCase())}&select=*&order=created_at.desc&limit=1`);
}
// Enlace de acceso al panel: lo genera Supabase (admin) y lo enviamos nosotros con Resend.
// Así no depende del SMTP ni de las URL de redirección configuradas en Supabase.
async function authAdmin(ruta, cuerpo) {
  const r = await fetch(`${sbUrl()}/auth/v1/admin/${ruta}`, { method: 'POST', headers: { apikey: sbKey(), Authorization: `Bearer ${sbKey()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  return { ok: r.ok, status: r.status, datos: await r.json().catch(() => ({})) };
}
// Alta de una cuenta con correo y contraseña (para quien no entra con Google). 422 = ya existe.
export async function crearCuenta(email, password) {
  const r = await authAdmin('users', { email: String(email).trim().toLowerCase(), password, email_confirm: true });
  return r.ok ? 'creada' : r.status === 422 || /already|registered|exists/i.test(JSON.stringify(r.datos)) ? 'existe' : 'error';
}

// Correo cuando se cobra de verdad (no en la prueba gratis): gracias, botón al panel y la factura.
export async function correoPago({ email, nombre, importe, numero, primero, pdf, urlFactura }) {
  if (!process.env.RESEND_API_KEY || !email) return false;
  const panel = PANEL_URL;
  const eur = (n) => `${Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const titulo = primero ? '¡Bienvenido a tu Oficina de IA!' : '¡Gracias por tu pago!';
  const intro = primero
    ? `Gracias por confiar en Agutidesigns. ${nombre ? `La oficina de <b>${nombre}</b>` : 'Tu oficina'} ya está en marcha con el cupo completo de cada departamento: tus agentes trabajan para ti cada día.`
    : `Hemos recibido el pago de ${nombre ? `la oficina de <b>${nombre}</b>` : 'tu oficina de IA'}. Tus agentes siguen trabajando para ti, como siempre.`;
  const { Resend } = await import('resend');
  const asunto = primero ? `Bienvenido a tu Oficina de IA${nombre ? ` · ${nombre}` : ''}` : `Gracias por tu pago${numero ? ` · Factura ${numero}` : ''}`;
  const { data: enviado, error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'Oficina de IA · Agutidesigns <info@agutidesigns.io>', to: email, reply_to: 'info@agutidesigns.io',
    subject: asunto,
    html: `<div style="background:#f4f5f8;padding:32px 12px"><div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#fff;border-radius:18px;padding:36px 28px;color:#0d1020">
      <img src="${panel}/images/logoazul.png" alt="Agutidesigns" height="28" style="height:28px">
      <h1 style="font-size:24px;line-height:1.2;margin:28px 0 10px">${titulo}</h1>
      <p style="color:#3b3f52;line-height:1.6;margin:0 0 22px">${intro}</p>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 24px;background:#f7f8fb;border-radius:12px"><tr>
        <td style="padding:14px 16px;color:#6c7086;font-size:14px">Importe cobrado</td><td style="padding:14px 16px;text-align:right;font-weight:700">${eur(importe)}</td></tr>
        ${numero ? `<tr><td style="padding:0 16px 14px;color:#6c7086;font-size:14px">Factura</td><td style="padding:0 16px 14px;text-align:right;font-weight:600">${numero}</td></tr>` : ''}</table>
      <a href="${panel}" style="display:inline-block;background:#0047ff;color:#fff;text-decoration:none;font-weight:700;padding:14px 24px;border-radius:12px">Entrar en mi oficina</a>
      ${urlFactura ? `<p style="margin:16px 0 0"><a href="${urlFactura}" style="color:#0047ff;font-weight:600">Ver el recibo del pago</a></p>` : ''}
      <p style="color:#6c7086;font-size:13px;line-height:1.55;margin:28px 0 0">${pdf ? 'Te adjuntamos la factura en PDF. ' : ''}También tienes todas tus facturas en tu panel, en Plan y facturas. ¿Alguna duda? Responde a este correo y te ayudamos.</p>
    </div></div>`,
    text: `${titulo}\n\nImporte cobrado: ${eur(importe)}${numero ? `\nFactura: ${numero}` : ''}\n\nEntra en tu oficina: ${panel}${urlFactura ? `\nRecibo: ${urlFactura}` : ''}`,
    ...(pdf ? { attachments: [{ filename: `Factura ${numero || ''}.pdf`.replace(' .pdf', '.pdf'), content: pdf }] } : {}),
  });
  await logCorreo({ para: email, tipo: primero ? 'bienvenida' : 'pago', asunto, error: error?.message, id: enviado?.id });
  if (error) { console.error('[pago] correo', error.message); return false; }
  return true;
}

export async function enviarAcceso(email, base, nombre) { // base = dirección del panel (panelBase)
  const mail = String(email || '').trim().toLowerCase();
  await authAdmin('users', { email: mail, email_confirm: true }); // si ya existe, Supabase responde 422 y seguimos
  const { ok, datos } = await authAdmin('generate_link', { type: 'magiclink', email: mail });
  const hash = datos?.hashed_token || datos?.properties?.hashed_token;
  if (!ok || !hash) { console.error('[acceso] generate_link', datos?.msg || datos?.error_description || ''); return false; }
  const enlace = `${base}/entrar?t=${encodeURIComponent(hash)}`;
  if (!process.env.RESEND_API_KEY) { console.error('[acceso] falta RESEND_API_KEY'); return false; }
  const { Resend } = await import('resend');
  const asunto = nombre ? `Entra en la oficina de IA de ${nombre}` : 'Tu enlace para entrar en tu oficina de IA';
  const { data: enviado, error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: 'Oficina de IA · Agutidesigns <info@agutidesigns.io>', to: mail,
    subject: asunto,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#0d1020">
      <img src="${base}/images/logoazul.png" alt="Agutidesigns" height="28" style="height:28px">
      <h1 style="font-size:22px;margin:28px 0 8px">Entra en tu oficina de IA</h1>
      <p style="color:#3b3f52;line-height:1.55;margin:0 0 24px">Pulsa el botón para entrar en tu panel${nombre ? ` de ${nombre}` : ''}. El enlace caduca en una hora y solo funciona una vez.</p>
      <a href="${enlace}" style="display:inline-block;background:#0047ff;color:#fff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:10px">Entrar en mi oficina</a>
      <p style="color:#6c7086;font-size:13px;line-height:1.5;margin:28px 0 0">Si no has pedido este enlace, ignora este correo.</p></div>`,
    text: `Entra en tu oficina de IA: ${enlace}\nEl enlace caduca en una hora.`,
  });
  await logCorreo({ para: mail, tipo: 'acceso', asunto, error: error?.message, id: enviado?.id });
  if (error) { console.error('[acceso] resend', error.message); return false; }
  return true;
}

// ---------- alta tras el pago (idempotente: la llaman la vuelta de Stripe y el webhook) ----------
export async function altaDesdeSesion(s, base) {
  if (s.metadata?.app !== APP_STRIPE || s.mode !== 'subscription' || s.status !== 'complete') return null;
  const email = String(s.customer_details?.email || s.customer_email || '').toLowerCase();
  const ids = limpiaDeptos(s.metadata.deptos);
  const periodo = s.metadata.periodo === 'anio' ? 'anio' : 'mes';
  const sub = s.subscription ? await stripe(`subscriptions/${typeof s.subscription === 'string' ? s.subscription : s.subscription.id}`).catch(() => null) : null;
  const prueba = sub?.status === 'trialing' && sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null;
  const web = webIncluida(periodo, ids.length);
  const importe = periodo === 'anio' ? precioAnual(ids.length) : precioOficina(ids.length);
  const creado = await sb('of_negocios?on_conflict=stripe_session', {
    metodo: 'POST', prefer: 'resolution=ignore-duplicates,return=representation',
    cuerpo: { nombre: s.metadata.nombre || 'Mi negocio', owner_email: email, importe_mes: periodo === 'anio' ? Math.round(importe / 12) : importe, periodo, prueba_hasta: prueba,
      web_incluida: web, web_estado: web ? 'pendiente' : null, stripe_customer: s.customer, stripe_subscription: sub?.id || s.subscription, stripe_session: s.id },
  });
  const nuevo = creado?.[0];
  const neg = nuevo || await uno(`of_negocios?stripe_session=eq.${encodeURIComponent(s.id)}&select=*`);
  if (nuevo) {
    await sb('of_departamentos?on_conflict=negocio_id,depto', { metodo: 'POST', prefer: 'resolution=ignore-duplicates',
      cuerpo: ids.map((d) => ({ negocio_id: neg.id, depto: d, ...cupoDe(d, prueba) })) });
    await sb('of_agentes?on_conflict=negocio_id,depto', { metodo: 'POST', prefer: 'resolution=ignore-duplicates',
      cuerpo: ids.map((d) => ({ negocio_id: neg.id, depto: d, estado: 'preparando', tarea: 'Esperando a que completes la puesta en marcha' })) });
    await actividad(neg.id, ids[0], 'Tu oficina de IA está creada. Cuéntale a tus agentes cómo es tu negocio y conecta tus herramientas para que empiecen a trabajar.', 'sistema');
    if (prueba) await actividad(neg.id, ids[0], `Tienes ${DIAS_PRUEBA} días de prueba gratis, hasta el ${new Date(prueba).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}. Durante la prueba cada departamento tiene el 25 % de su cupo. No se te cobra nada hasta ese día y puedes cancelar cuando quieras.`, 'sistema');
    if (web) await actividad(neg.id, ids[0], 'Tu plan anual incluye el diseño o rediseño de tu web. Cuéntanos qué necesitas desde Ajustes → Tu web y nos ponemos con ella.', 'sistema');
    // La cuenta ya existe (Google o correo y contraseña): no se manda correo en la prueba gratis.
    void base;
    if (process.env.RESEND_API_KEY) {
      const { Resend } = await import('resend');
      await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: 'Oficina de IA <info@agutidesigns.io>', to: 'info@agutidesigns.io',
        subject: `Nueva oficina de IA: ${neg.nombre} · ${periodo === 'anio' ? `anual ${importe} €` : `${importe} €/mes`}${prueba ? ' (en prueba)' : ''}${web ? ' · WEB INCLUIDA' : ''}`,
        text: `${neg.nombre} · ${email}\nDepartamentos: ${ids.map((d) => DEPTO[d].nombre).join(', ')}\nPlan: ${periodo === 'anio' ? `anual, ${importe} €` : `mensual, ${importe} €/mes`}${prueba ? `\nPrueba gratis hasta: ${prueba}` : ''}${web ? '\nIncluye diseño o rediseño de la web.' : ''}`,
      }).catch((e) => console.error('[alta] aviso', e.message));
    }
  }
  return neg;
}

// ---------- cifrado de credenciales y estado OAuth ----------
const clave = () => crypto.createHash('sha256').update(String(process.env.OFICINA_CIFRADO_KEY || `oficina:${sbKey() || ''}`)).digest();
export const hayCifrado = () => Boolean(process.env.OFICINA_CIFRADO_KEY || sbKey());
export function cifrar(texto) {
  if (texto == null) return null;
  const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', clave(), iv);
  const datos = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), datos].map((b) => b.toString('base64url')).join('.');
}
export function descifrar(s) {
  const [iv, tag, datos] = String(s).split('.').map((x) => Buffer.from(x, 'base64url'));
  const d = crypto.createDecipheriv('aes-256-gcm', clave(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
}
export function firmarEstado(obj) {
  const datos = Buffer.from(JSON.stringify({ ...obj, e: Date.now() + 15 * 60e3 })).toString('base64url');
  return `${datos}.${crypto.createHmac('sha256', clave()).update(datos).digest('base64url')}`;
}
export function leerEstado(s) {
  const [datos, f] = String(s || '').split('.'); if (!datos || !f) return null;
  const ok = crypto.createHmac('sha256', clave()).update(datos).digest('base64url');
  if (ok.length !== f.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(f))) return null;
  const o = JSON.parse(Buffer.from(datos, 'base64url').toString()); return o.e > Date.now() ? o : null;
}

// Proveedores OAuth. Cada herramienta pide solo los permisos que necesita.
export const PROVEEDORES = {
  google: { id: () => process.env.GOOGLE_OAUTH_CLIENT_ID, secreto: () => process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', extra: { access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true' } },
  meta: { id: () => process.env.META_APP_ID, secreto: () => process.env.META_APP_SECRET, auth: 'https://www.facebook.com/v21.0/dialog/oauth', token: 'https://graph.facebook.com/v21.0/oauth/access_token', sep: ',' },
  tiktok: { id: () => process.env.TIKTOK_CLIENT_KEY, secreto: () => process.env.TIKTOK_CLIENT_SECRET, auth: 'https://www.tiktok.com/v2/auth/authorize/', token: 'https://open.tiktokapis.com/v2/oauth/token/', sep: ',', claveId: 'client_key' },
  microsoft: { id: () => process.env.MS_CLIENT_ID, secreto: () => process.env.MS_CLIENT_SECRET, auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token' },
};
export const HERRAMIENTAS_OAUTH = {
  whatsapp: { p: 'meta', scopes: ['whatsapp_business_management', 'whatsapp_business_messaging', 'business_management'] },
  instagram: { p: 'meta', scopes: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_messages', 'instagram_manage_insights', 'pages_show_list', 'pages_read_engagement'] },
  facebook: { p: 'meta', scopes: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'pages_messaging', 'read_insights'] },
  google_analytics: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/analytics.readonly'] },
  search_console: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/webmasters.readonly'] },
  google_drive: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/drive.readonly'] },
  google_business: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/business.manage'] },
  google_calendar: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/calendar.readonly'] },
  gmail: { p: 'google', scopes: ['openid', 'email', 'https://www.googleapis.com/auth/gmail.modify'] },
  tiktok: { p: 'tiktok', scopes: ['user.info.basic', 'user.info.stats', 'video.list', 'video.upload', 'video.publish'] },
  outlook: { p: 'microsoft', scopes: ['openid', 'email', 'offline_access', 'User.Read', 'Mail.ReadWrite', 'Mail.Send'] },
};

// Token vigente de una conexión (renueva con el refresh token si ha caducado).
export async function tokenDe(con) {
  if (!con?.token_cifrado) return null;
  if (!con.expira || new Date(con.expira).getTime() > Date.now() + 60e3 || !con.refresh_cifrado) return descifrar(con.token_cifrado);
  const p = PROVEEDORES[con.proveedor]; if (!p) return descifrar(con.token_cifrado);
  const r = await fetch(p.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ [p.claveId || 'client_id']: p.id(), client_secret: p.secreto(), grant_type: 'refresh_token', refresh_token: descifrar(con.refresh_cifrado) }) });
  const t = await r.json();
  if (!r.ok || !t.access_token) { await sb(`of_conexiones?id=eq.${con.id}`, { metodo: 'PATCH', cuerpo: { estado: 'caducada' } }); return null; }
  await sb(`of_conexiones?id=eq.${con.id}`, { metodo: 'PATCH', cuerpo: { token_cifrado: cifrar(t.access_token), expira: t.expires_in ? new Date(Date.now() + t.expires_in * 1000).toISOString() : null, ...(t.refresh_token ? { refresh_cifrado: cifrar(t.refresh_token) } : {}) } });
  return t.access_token;
}
