import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ScrollManager from './components/ScrollManager.jsx';
import { Analytics } from '@vercel/analytics/react';
import OficinaDental from './pages/OficinaDental.jsx';
const PanelOficina = lazy(() => import('./pages/app/Panel.jsx'));
const ContratarOficina = lazy(() => import('./pages/Contratar.jsx'));
const BienvenidaOficina = lazy(() => import('./pages/app/Bienvenida.jsx'));
const Privacidad = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.Privacidad })));
const Condiciones = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.Condiciones })));
const AvisoLegal = lazy(() => import('./pages/Legal.jsx').then((m) => ({ default: m.AvisoLegal })));
import { PixelMeta } from './utils/metaPixel';
import { EN_PANEL } from './lib/panelRuta';
import './index.css';
import './styles/site.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
        <ScrollManager />
        <Analytics />
        <PixelMeta />
        <Suspense fallback={<div className="ag" style={{ minHeight: '100vh' }} />}>
        {EN_PANEL ? (
        <Routes>
          {/* panel.dental.agutidesigns.io: el panel de las clínicas, el registro y la vuelta del pago */}
          <Route path="/registro" element={<ContratarOficina />} />
          <Route path="/bienvenida" element={<BienvenidaOficina />} />
          <Route path="/" element={<PanelOficina />} />
          <Route path="/:vista" element={<PanelOficina />} />
          <Route path="*" element={<PanelOficina />} />
        </Routes>
        ) : (
        <Routes>
          {/* dental.agutidesigns.io: la landing para clínicas dentales */}
          <Route path="/" element={<OficinaDental />} />
          <Route path="/contratar" element={<ContratarOficina />} />
          <Route path="/app" element={<PanelOficina />} />
          <Route path="/app/bienvenida" element={<BienvenidaOficina />} />
          <Route path="/app/:vista" element={<PanelOficina />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/condiciones" element={<Condiciones />} />
          <Route path="/aviso-legal" element={<AvisoLegal />} />
          <Route path="*" element={<OficinaDental />} />
        </Routes>
        )}
        </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
