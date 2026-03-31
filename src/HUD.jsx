import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './HUD.css';

// ── Leaflet marker fix ────────────────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ── Themes ────────────────────────────────────────────────────
const THEMES = [
  {
    name: 'GREEN',
    primary:    '#00ff41',
    dim:        '#00cc33',
    accent:     '#ff006e',
    panelBg:    'rgba(0,0,0,0.45)',
    panelBorder:'rgba(0,255,65,0.35)',
    glowColor:  'rgba(0,255,65,0.6)',
    glowSm:     'rgba(0,255,65,0.35)',
    markerColor:'#00ff41',
  },
  {
    name: 'TEAL',
    primary:    '#00e5ff',
    dim:        '#0097a7',
    accent:     '#ff9800',
    panelBg:    'rgba(0,10,20,0.40)',
    panelBorder:'rgba(0,229,255,0.30)',
    glowColor:  'rgba(0,229,255,0.55)',
    glowSm:     'rgba(0,229,255,0.30)',
    markerColor:'#00e5ff',
  },
  {
    name: 'AMBER',
    primary:    '#ffb300',
    dim:        '#ff8f00',
    accent:     '#ef5350',
    panelBg:    'rgba(10,5,0,0.45)',
    panelBorder:'rgba(255,179,0,0.35)',
    glowColor:  'rgba(255,179,0,0.55)',
    glowSm:     'rgba(255,179,0,0.30)',
    markerColor:'#ffb300',
  },
];

// ── Crosshair definitions ─────────────────────────────────────
const CROSSHAIRS = [
  { id: 'dot',         label: '·',      svg: <circle cx="12" cy="12" r="2" fill="currentColor"/> },
  { id: 'cross',       label: '+',      svg: <><line x1="12" y1="4"  x2="12" y2="20" stroke="currentColor" strokeWidth="1.5"/><line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1.5"/></> },
  { id: 'cross-gap',   label: '⊕',     svg: <><line x1="12" y1="4"  x2="12" y2="9"  stroke="currentColor" strokeWidth="1.5"/><line x1="12" y1="15" x2="12" y2="20" stroke="currentColor" strokeWidth="1.5"/><line x1="4"  y1="12" x2="9"  y2="12" stroke="currentColor" strokeWidth="1.5"/><line x1="15" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1.5"/></> },
  { id: 'circle',      label: '○',      svg: <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.5"/> },
  { id: 'circle-dot',  label: '⊙',     svg: <><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/></> },
  { id: 'brackets',    label: '[ ]',    svg: <><polyline points="6,6 6,18" stroke="currentColor" strokeWidth="1.5" fill="none"/><polyline points="18,6 18,18" stroke="currentColor" strokeWidth="1.5" fill="none"/><line x1="6" y1="6" x2="9" y2="6" stroke="currentColor" strokeWidth="1.5"/><line x1="15" y1="6" x2="18" y2="6" stroke="currentColor" strokeWidth="1.5"/><line x1="6" y1="18" x2="9" y2="18" stroke="currentColor" strokeWidth="1.5"/><line x1="15" y1="18" x2="18" y2="18" stroke="currentColor" strokeWidth="1.5"/></> },
  { id: 'corners',     label: '⌞⌝',   svg: <><polyline points="6,10 6,6 10,6"   stroke="currentColor" strokeWidth="1.5" fill="none"/><polyline points="14,6 18,6 18,10"  stroke="currentColor" strokeWidth="1.5" fill="none"/><polyline points="6,14 6,18 10,18"  stroke="currentColor" strokeWidth="1.5" fill="none"/><polyline points="14,18 18,18 18,14" stroke="currentColor" strokeWidth="1.5" fill="none"/></> },
  { id: 'tactical',    label: '⊞',     svg: <><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1"/><line x1="12" y1="4"  x2="12" y2="7"  stroke="currentColor" strokeWidth="1.5"/><line x1="12" y1="17" x2="12" y2="20" stroke="currentColor" strokeWidth="1.5"/><line x1="4"  y1="12" x2="7"  y2="12" stroke="currentColor" strokeWidth="1.5"/><line x1="17" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1.5"/></> },
  { id: 'chevron',     label: '∧',      svg: <><polyline points="12,7 7,14" stroke="currentColor" strokeWidth="1.5" fill="none"/><polyline points="12,7 17,14" stroke="currentColor" strokeWidth="1.5" fill="none"/><line x1="7" y1="14" x2="17" y2="14" stroke="currentColor" strokeWidth="1.5"/></> },
  { id: 'none',        label: '∅',      svg: null },
];

// ── Dynamic marker icon based on theme ───────────────────────
function makeMarkerIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;background:${color};border:2px solid #fff;border-radius:50%;box-shadow:0 0 8px ${color};"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function MapRecenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

// ── Draggable widget ──────────────────────────────────────────
function DraggableWidget({ id, defaultPos, editMode, onPositionChange, children }) {
  const dragging = useRef(false);
  const offset   = useRef({ x: 0, y: 0 });
  const [pos, setPos] = useState(defaultPos);

  const onMouseDown = useCallback((e) => {
    if (!editMode) return;
    e.preventDefault();
    dragging.current = true;
    offset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  }, [editMode, pos]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      const np = { x: e.clientX - offset.current.x, y: e.clientY - offset.current.y };
      setPos(np);
      onPositionChange(id, np);
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [id, onPositionChange]);

  return (
    <div
      className={`draggable-widget ${editMode ? 'edit-mode' : ''}`}
      style={{ left: pos.x, top: pos.y, pointerEvents: editMode ? 'all' : 'none' }}
      onMouseDown={onMouseDown}
    >
      {editMode && <div className="drag-handle">⠿ {id}</div>}
      {children}
    </div>
  );
}

// ── Compass strip data ────────────────────────────────────────
const COMPASS_TICKS   = Array.from({ length: 73 }, (_, i) => i * 5);
const BEARING_LABELS  = { 0:'N', 45:'NE', 90:'E', 135:'SE', 180:'S', 225:'SW', 270:'W', 315:'NW', 360:'N' };
const TICK_SPACING    = 18;

function getBearingLabel(deg) {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

// ── Crosshair picker (shown in edit mode) ─────────────────────
function CrosshairPicker({ current, onSelect, theme }) {
  return (
    <div className="crosshair-picker">
      <div className="crosshair-picker-title">RETICLE</div>
      <div className="crosshair-picker-grid">
        {CROSSHAIRS.map(ch => (
          <div
            key={ch.id}
            className={`crosshair-option ${current === ch.id ? 'selected' : ''}`}
            onClick={() => onSelect(ch.id)}
            title={ch.id}
          >
            {ch.svg
              ? <svg viewBox="0 0 24 24" width="24" height="24" style={{ color: theme.primary }}>{ch.svg}</svg>
              : <span style={{ fontSize: 14, color: theme.primary, opacity: 0.4 }}>∅</span>
            }
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main HUD ──────────────────────────────────────────────────
const HUD = () => {
  const [themeIdx, setThemeIdx]   = useState(0);
  const [compass, setCompass]     = useState(0);
  const [gps, setGPS]             = useState({ latitude: 35.0844, longitude: -106.6504 });
  const [time, setTime]           = useState('12:00 AM');
  const [direction, setDirection] = useState('GO STRAIGHT');
  const [battery, setBattery]     = useState(null);
  const [editMode, setEditMode]   = useState(false);
  const [crosshair, setCrosshair] = useState('tactical');

  const theme = THEMES[themeIdx];

  // Apply theme CSS vars to :root
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty('--primary',      theme.primary);
    r.setProperty('--dim',          theme.dim);
    r.setProperty('--accent',       theme.accent);
    r.setProperty('--panel-bg',     theme.panelBg);
    r.setProperty('--panel-border-color', theme.panelBorder);
    r.setProperty('--glow-color',   theme.glowColor);
    r.setProperty('--glow-sm-color',theme.glowSm);
  }, [themeIdx, theme]);

  const [positions] = useState({
    navInstruction: { x: typeof window !== 'undefined' ? window.innerWidth / 2 - 80  : 860,  y: 90 },
    coordinates:    { x: 20,                                                                   y: typeof window !== 'undefined' ? window.innerHeight / 2 - 60 : 480 },
    bearing:        { x: typeof window !== 'undefined' ? window.innerWidth - 170      : 1750, y: typeof window !== 'undefined' ? window.innerHeight / 2 - 40 : 500 },
    status:         { x: typeof window !== 'undefined' ? window.innerWidth / 2 - 100 : 860,  y: typeof window !== 'undefined' ? window.innerHeight - 130 : 950 },
  });
  const posRef = useRef(positions);
  const handlePositionChange = useCallback((id, np) => { posRef.current = { ...posRef.current, [id]: np }; }, []);

  // Keyboard shortcuts: E = edit, T = theme cycle
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'e' || e.key === 'E') setEditMode(prev => !prev);
      if (e.key === 't' || e.key === 'T') setThemeIdx(prev => (prev + 1) % THEMES.length);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Battery
  useEffect(() => {
    if (navigator.getBattery) {
      navigator.getBattery().then(b => {
        const upd = () => setBattery(Math.round(b.level * 100));
        upd();
        b.addEventListener('levelchange', upd);
      }).catch(() => {});
    }
  }, []);

  // HUD data polling
  useEffect(() => {
    const update = async () => {
      try {
        const [c, g, t] = await Promise.all([
          window.hudAPI.getCompass(),
          window.hudAPI.getGPS(),
          window.hudAPI.getTime(),
        ]);
        setCompass(c); setGPS(g); setTime(t);
        const mh   = (c + Math.sin(Date.now() / 10000) * 30) % 360;
        const diff = ((mh - c + 180) % 360) - 180;
        if (diff < -45)     setDirection('TURN LEFT');
        else if (diff > 45) setDirection('TURN RIGHT');
        else                setDirection('GO STRAIGHT');
      } catch (err) { console.error('HUD update error:', err); }
    };
    update();
    const iv = setInterval(update, 500);
    return () => clearInterval(iv);
  }, []);

  const stripOffset  = (compass / 360) * (72 * TICK_SPACING);
  const markerIcon   = makeMarkerIcon(theme.markerColor);
  const chData       = CROSSHAIRS.find(c => c.id === crosshair);

  const batteryLow   = (battery ?? 100) < 20;
  const batteryColor = batteryLow ? theme.accent : theme.primary;

  return (
    <div className="hud-root" style={{ pointerEvents: editMode ? 'all' : 'none', color: theme.primary }}>

      {/* ── Edit mode banner ── */}
      {editMode && (
        <div className="edit-banner" style={{ borderColor: theme.accent, color: theme.accent }}>
          ✦ EDIT MODE &nbsp;·&nbsp; drag widgets &nbsp;·&nbsp; E to exit &nbsp;·&nbsp; T to cycle theme ({theme.name})
        </div>
      )}

      {/* ── Theme indicator (top left, subtle) ── */}
      <div className="theme-badge" style={{ color: theme.dim, borderColor: theme.panelBorder }}>
        {theme.name}
      </div>

      {/* ── TOP CENTER: Compass strip ── */}
      <div className="compass-strip-wrapper">
        <div className="compass-strip-viewport" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
          <div className="compass-strip-inner" style={{ transform: `translateX(calc(-50% - ${stripOffset}px))` }}>
            {COMPASS_TICKS.map(deg => (
              <div key={deg} className="compass-tick-wrap" style={{ width: TICK_SPACING }}>
                <div className={`compass-tick-mark ${deg % 90 === 0 ? 'major' : deg % 45 === 0 ? 'semi' : 'minor'}`}
                     style={{ background: theme.primary }} />
                {BEARING_LABELS[deg] && (
                  <div className="compass-tick-label" style={{ color: theme.primary }}>{BEARING_LABELS[deg]}</div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="compass-center-marker" style={{ color: theme.accent }}>▼</div>
        <div className="compass-degree" style={{ background: theme.panelBg, borderColor: theme.panelBorder, color: theme.primary }}>
          {Math.round(compass)}° {getBearingLabel(compass)}
        </div>
      </div>

      {/* ── TOP RIGHT: Time ── */}
      <div className="fixed-widget top-right" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
        <div className="time-value" style={{ color: theme.primary }}>{time}</div>
      </div>

      {/* ── BOTTOM LEFT: Minimap ── */}
      <div className="fixed-widget bottom-left minimap-wrapper" style={{ background: theme.panelBg, borderColor: theme.panelBorder, pointerEvents: 'all' }}>
        <div className="widget-label" style={{ color: theme.dim }}>◈ MINIMAP</div>
        <MapContainer center={[gps.latitude, gps.longitude]} zoom={15} zoomControl={false} attributionControl={false} className="minimap" style={{ borderColor: theme.panelBorder }}>
          <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
          <Marker position={[gps.latitude, gps.longitude]} icon={markerIcon} />
          <MapRecenter lat={gps.latitude} lng={gps.longitude} />
        </MapContainer>
      </div>

      {/* ── BOTTOM RIGHT: Speed ── */}
      <div className="fixed-widget bottom-right speed-widget" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
        <div className="widget-label" style={{ color: theme.dim }}>SPEED</div>
        <div className="speed-value" style={{ color: theme.primary }}>0.0</div>
        <div className="speed-unit"  style={{ color: theme.dim }}>MPH</div>
      </div>

      {/* ── Battery ── */}
      <div className="fixed-widget battery-widget" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
        <div className="battery-shell" style={{ borderColor: theme.primary }}>
          <div className="battery-fill" style={{ width: `${battery ?? 0}%`, background: batteryColor }} />
          <div className="battery-nub"  style={{ background: theme.primary }} />
        </div>
        <div className="battery-pct" style={{ color: batteryColor }}>{battery !== null ? `${battery}%` : '--'}</div>
      </div>

      {/* ── CENTER: Crosshair ── */}
      {crosshair !== 'none' && chData?.svg && (
        <div className="crosshair-center" style={{ pointerEvents: 'none' }}>
          <svg viewBox="0 0 24 24" width="40" height="40"
               style={{ color: theme.primary, filter: `drop-shadow(0 0 4px ${theme.primary})` }}>
            {chData.svg}
          </svg>
        </div>
      )}

      {/* ── Crosshair picker (edit mode only) ── */}
      {editMode && (
        <div className="crosshair-picker-anchor" style={{ pointerEvents: 'all' }}>
          <CrosshairPicker current={crosshair} onSelect={setCrosshair} theme={theme} />
        </div>
      )}

      {/* ── DRAGGABLE: Nav instruction ── */}
      <DraggableWidget id="navInstruction" defaultPos={positions.navInstruction} editMode={editMode} onPositionChange={handlePositionChange}>
        <div className="nav-instruction" style={{ color: theme.accent, borderColor: `${theme.accent}55`, background: theme.panelBg }}>
          {direction}
        </div>
      </DraggableWidget>

      {/* ── DRAGGABLE: GPS coords ── */}
      <DraggableWidget id="coordinates" defaultPos={positions.coordinates} editMode={editMode} onPositionChange={handlePositionChange}>
        <div className="coords-box" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
          <div className="widget-label" style={{ color: theme.dim }}>GPS</div>
          <div className="coords-value" style={{ color: theme.primary }}>{gps.latitude.toFixed(5)}</div>
          <div className="coords-value" style={{ color: theme.primary }}>{gps.longitude.toFixed(5)}</div>
        </div>
      </DraggableWidget>

      {/* ── DRAGGABLE: Bearing ── */}
      <DraggableWidget id="bearing" defaultPos={positions.bearing} editMode={editMode} onPositionChange={handlePositionChange}>
        <div className="bearing-box" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
          <div className="widget-label" style={{ color: theme.dim }}>BEARING</div>
          <div className="bearing-value" style={{ color: theme.primary }}>{Math.round(compass)}°</div>
          <div className="bearing-dir"   style={{ color: theme.dim }}>{getBearingLabel(compass)}</div>
        </div>
      </DraggableWidget>

      {/* ── DRAGGABLE: Status ── */}
      <DraggableWidget id="status" defaultPos={positions.status} editMode={editMode} onPositionChange={handlePositionChange}>
        <div className="status-bar" style={{ background: theme.panelBg, borderColor: theme.panelBorder }}>
          <span className="status-dot" style={{ background: theme.primary, boxShadow: `0 0 6px ${theme.primary}` }} />
          <span style={{ color: theme.primary }}>SIGNAL</span>
          <span className="status-divider" style={{ color: theme.dim }}>|</span>
          <span className="status-dot" style={{ background: theme.primary, boxShadow: `0 0 6px ${theme.primary}` }} />
          <span style={{ color: theme.primary }}>GPS LOCKED</span>
        </div>
      </DraggableWidget>

    </div>
  );
};

export default HUD;
