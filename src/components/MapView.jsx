import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-draw';
import { pathLength, fmtMetres } from '../data.js';

// ---------- small helpers ----------
const safe = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const goodColour = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#ffffff');
const tag = (text, colour) => `<span class="tag" style="color:${goodColour(colour)}">${safe(text)}</span>`;

// Draw order: big areas at the bottom, stickers on top
const ORDER = { area: 0, field: 1, line: 2, measure: 3, label: 4, sticker: 5 };

// How a boundary line looks (solid, dashed, fence posts or dots)
function lineStyle(it) {
  const w = Number(it.width) || 3;
  const base = { color: goodColour(it.color), opacity: 1, lineCap: 'round' };
  if (it.pattern === 'posts') return { ...base, weight: w * 2.5, dashArray: '2 9', lineCap: 'butt' };
  if (it.pattern === 'dots') return { ...base, weight: w * 2.5, dashArray: '1 ' + w * 3 };
  if (it.pattern === 'dashed') return { ...base, weight: w, dashArray: '10 8', lineCap: 'butt' };
  return { ...base, weight: w };
}

// Turn a saved item into something Leaflet can show
function buildLayer(it, selected) {
  const first = it.points[0];
  if (it.type === 'label') {
    return L.marker(first, { draggable: selected, icon: L.divIcon({
      className: 'lbl' + (selected ? ' sel' : ''), html: tag(it.text || 'Label', it.color) }) });
  }
  if (it.type === 'sticker') {
    return L.marker(first, { draggable: selected, icon: L.divIcon({
      className: 'sticker' + (selected ? ' sel' : ''), iconSize: [30, 30], iconAnchor: [15, 15],
      html: safe(it.icon || '📍') + (it.text ? tag(it.text, '#ffffff') : '') }) });
  }

  let layer;
  if (it.type === 'field' || it.type === 'area') {
    const c = goodColour(it.color);
    layer = L.polygon(it.points, { color: c, weight: 2, fillColor: c, fillOpacity: it.type === 'field' ? 0.5 : 0.3 });
  } else if (it.type === 'measure') {
    layer = L.polyline(it.points, { color: goodColour(it.color), weight: 4 });
  } else {
    layer = L.polyline(it.points, lineStyle(it));
  }

  // Words on the shape. Distances are worked out automatically.
  const words = it.type === 'measure'
    ? (it.text ? it.text + ': ' : '') + fmtMetres(pathLength(it.points))
    : it.text;
  if (words) {
    const colour = it.type === 'measure' ? it.color : '#ffffff';
    layer.bindTooltip(tag(words, colour), { permanent: true, direction: 'center', className: 'maplabel' });
  }
  return layer;
}

// Read the points back from a Leaflet layer
function pointsOf(layer) {
  const pair = (p) => [p.lat, p.lng];
  if (layer instanceof L.Marker) return [pair(layer.getLatLng())];
  if (layer instanceof L.Polygon) return layer.getLatLngs()[0].map(pair);
  return layer.getLatLngs().map(pair);
}

// ---------- the map ----------
export default function MapView({ plotKey, items, selectedId, drawing, placing, tempPoint,
  onDrawn, onPlace, onSelect, onGeometry }) {
  const boxRef = useRef();
  const mapRef = useRef();
  const itemsGroup = useRef(L.layerGroup());
  const tempGroup = useRef(L.layerGroup());
  const handlerRef = useRef(null);
  const lastFit = useRef(null);

  // Keeps the newest functions available to the map's events
  const latest = useRef({});
  latest.current = { drawing, placing, onDrawn, onPlace, onSelect, onGeometry };

  // 1) Build the map once
  useEffect(() => {
    const map = L.map(boxRef.current).setView([-1.03, 37.07], 17); // change to your area
    mapRef.current = map;
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, attribution: 'Imagery © Esri' }).addTo(map);

    L.control.scale({ metric: true, imperial: false }).addTo(map); // scale bar

    const north = L.control({ position: 'topright' });             // north arrow
    north.onAdd = () => { const d = L.DomUtil.create('div', 'north'); d.innerHTML = '⬆<br>N'; return d; };
    north.addTo(map);

    itemsGroup.current.addTo(map);
    tempGroup.current.addTo(map);

    // A shape was finished with the drawing tool
    map.on(L.Draw.Event.CREATED, (e) => latest.current.onDrawn(pointsOf(e.layer)));
    // A click on the empty map
    map.on('click', (e) => {
      const s = latest.current;
      if (s.placing) s.onPlace(e.latlng);
      else if (!s.drawing) s.onSelect(null);
    });

    // GPS button: click to start following your location, click again to stop
    let watching = false;
    let dot = null;
    let ring = null;

    const gps = L.control({ position: 'topleft' });
    gps.onAdd = () => {
      const btn = L.DomUtil.create('button', 'gps-btn');
      btn.type = 'button';
      btn.textContent = '📍 Find me';
      L.DomEvent.disableClickPropagation(btn);
      btn.onclick = () => {
        if (watching) {
          map.stopLocate();
          watching = false;
          btn.textContent = '📍 Find me';
          if (dot) { map.removeLayer(dot); map.removeLayer(ring); dot = null; ring = null; }
        } else {
          map.locate({ watch: true, setView: false, enableHighAccuracy: true });
          watching = true;
          btn.textContent = '⏹ Stop';
        }
      };
      return btn;
    };
    gps.addTo(map);

    map.on('locationfound', (e) => {
      if (!dot) {
        ring = L.circle(e.latlng, { radius: e.accuracy, color: '#1976d2', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(map);
        dot = L.circleMarker(e.latlng, { radius: 8, color: '#fff', weight: 2, fillColor: '#1976d2', fillOpacity: 1, interactive: false }).addTo(map);
        map.setView(e.latlng, 19);
      } else {
        dot.setLatLng(e.latlng);
        ring.setLatLng(e.latlng);
        ring.setRadius(e.accuracy);
      }
    });
    map.on('locationerror', () => alert('Could not find your location. Please allow location access in your browser.'));

    return () => { map.stopLocate(); map.remove(); };
  }, []);

  // 2) Show every item on the map. The selected one can be reshaped or moved.
  useEffect(() => {
    const group = itemsGroup.current;
    group.clearLayers();
    [...items].sort((a, b) => ORDER[a.type] - ORDER[b.type]).forEach((it) => {
      const selected = it.id === selectedId;
      const layer = buildLayer(it, selected);
      layer.on('click', (e) => {
        const s = latest.current;
        if (s.placing || s.drawing) return;      // let the map handle the click
        L.DomEvent.stopPropagation(e);
        s.onSelect(it.id);
      });
      group.addLayer(layer);
      if (selected) {
        if (layer instanceof L.Marker) {
          layer.on('dragend', () => latest.current.onGeometry(it.id, pointsOf(layer)));
        } else {
          layer.editing.enable(); // shows the little squares to drag
          layer.on('edit', () => latest.current.onGeometry(it.id, pointsOf(layer)));
        }
      }
    });
  }, [items, selectedId]);

  // 3) Zoom to the items when a different map is opened
  useEffect(() => {
    if (lastFit.current === plotKey) return;
    lastFit.current = plotKey;
    const all = items.flatMap((i) => i.points);
    if (all.length) mapRef.current.fitBounds(L.latLngBounds(all).pad(0.5));
  }, [plotKey, items]);

  // 4) Show the first point while measuring a distance
  useEffect(() => {
    tempGroup.current.clearLayers();
    if (tempPoint) L.circleMarker(tempPoint, { radius: 6, color: '#fff', fillColor: '#ffd600', fillOpacity: 1 }).addTo(tempGroup.current);
  }, [tempPoint]);

  // 5) Start or stop the drawing tool for fields and lines
  useEffect(() => {
    if (handlerRef.current) { handlerRef.current.disable(); handlerRef.current = null; }
    if (!drawing) return;
    const isLine = drawing.type === 'line';
    const shapeOptions = isLine ? lineStyle(drawing.props) : { color: goodColour(drawing.props.color) };
    const Tool = isLine ? L.Draw.Polyline : L.Draw.Polygon;
    const handler = new Tool(mapRef.current, { shapeOptions, showArea: false, allowIntersection: true });
    handler.enable();
    handlerRef.current = handler;
  }, [drawing]);

  // 6) Crosshair cursor while placing
  useEffect(() => {
    boxRef.current.style.cursor = placing ? 'crosshair' : '';
  }, [placing]);

  return <div id="map" ref={boxRef} />;
}