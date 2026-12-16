import { useEffect, useState } from 'react';
import { isLoggedIn, signOut, listPlots, getPlot, savePlot, deletePlot } from './api.js';
import { emptyData, upgradeData, newId } from './data.js';
import Login from './components/Login.jsx';
import PlotPicker from './components/PlotPicker.jsx';
import Toolbox from './components/Toolbox.jsx';
import ItemEditor from './components/ItemEditor.jsx';
import ExtraInfo from './components/ExtraInfo.jsx';
import Checklist from './components/Checklist.jsx';
import MapView from './components/MapView.jsx';

const HINTS = {
  field: 'Click each corner of your field on the map. Click the last corner again to finish.',
  area: 'Click each corner of the neighbouring field. Click the last corner again to finish.',
  line: 'Click along the boundary. Click the last point again to finish.',
  label: 'Click the map to place a label. You can place several. Press Finish when done.',
  sticker: 'Click the map to place a sticker. You can place several. Press Finish when done.'
};

// App holds the main information and passes it to the smaller pieces
export default function App() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn());
  const [plots, setPlots] = useState([]);       // list of my maps
  const [plotId, setPlotId] = useState(null);
  const [name, setName] = useState('');
  const [data, setData] = useState(emptyData());
  const [selectedId, setSelectedId] = useState(null); // item being edited
  const [drawing, setDrawing] = useState(null);       // drawing a field or line
  const [placing, setPlacing] = useState(null);       // placing a label, sticker or distance
  const [tempPoint, setTempPoint] = useState(null);   // first point of a distance
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!loggedIn) return;
    listPlots().then((list) => {
      setPlots(list);
      if (list.length) openPlot(list[0].id);
    });
  }, [loggedIn]);

  const change = (changes) => setData((d) => ({ ...d, ...changes }));
  const addItem = (item) => setData((d) => ({ ...d, items: [...d.items, { id: newId(), ...item }] }));
  const updateItem = (id, changes) =>
    setData((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) }));
  const removeItem = (id) => {
    setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }));
    setSelectedId(null);
  };
  const stopTools = () => { setDrawing(null); setPlacing(null); setTempPoint(null); };

  async function openPlot(id) {
    if (!id) return;
    const plot = await getPlot(id);
    stopTools(); setSelectedId(null);
    setPlotId(plot.id); setName(plot.name); setData(upgradeData(plot.data));
  }

  function newPlot() { stopTools(); setSelectedId(null); setPlotId(null); setName(''); setData(emptyData()); }

  async function save() {
    const id = await savePlot(plotId, name || 'Untitled plot', data);
    setPlotId(id);
    setPlots(await listPlots());
    setMessage('✅ Saved!');
    setTimeout(() => setMessage(''), 2500);
  }

  async function remove() {
    if (!plotId || !confirm('Delete this map for good?')) return;
    await deletePlot(plotId);
    setPlots(await listPlots());
    newPlot();
  }

  // The user pressed the start button in the toolbox
  function startTool(type, props) {
    stopTools(); setSelectedId(null);
    if (type === 'field' || type === 'area' || type === 'line') setDrawing({ type, props });
    else setPlacing({ type, props });
  }

  // A field or line was finished on the map
  function drawn(points) {
    addItem({ ...drawing.props, type: drawing.type, points });
    setDrawing(null);
  }

  // The map was clicked while placing a label, sticker or distance
  function placeAt(latlng) {
    const point = [latlng.lat, latlng.lng];
    if (placing.type === 'measure') {
      if (!tempPoint) { setTempPoint(point); return; }          // first point
      addItem({ ...placing.props, type: 'measure', points: [tempPoint, point] }); // second point
      setTempPoint(null);
    } else {
      addItem({ ...placing.props, type: placing.type, points: [point] });
    }
  }

  const active = drawing || placing;
  const hint = !active ? '' : active.type === 'measure'
    ? (tempPoint ? 'Now click the second point. The distance appears by itself.' : 'Click the first point, for example on your fence. You can measure several. Press Finish when done.')
    : HINTS[active.type];
  const selected = data.items.find((i) => i.id === selectedId);

  if (!loggedIn) return <Login onDone={() => setLoggedIn(true)} />;

  return (
    <div id="app">
      <div id="panel">
        <h1>Mark-Plot</h1>
        <button className="grey" onClick={() => { signOut(); setLoggedIn(false); }}>Log out</button>

        <PlotPicker plots={plots} plotId={plotId} name={name}
          onName={setName} onOpen={openPlot} onNew={newPlot} onDelete={remove} />

        <Toolbox busy={!!active} hint={hint} onStart={startTool} onCancel={stopTools} />

        {selected && (
          <ItemEditor item={selected}
            onChange={(changes) => updateItem(selected.id, changes)}
            onDelete={() => confirm('Delete this item?') && removeItem(selected.id)}
            onClose={() => setSelectedId(null)} />
        )}

        <ExtraInfo data={data} onChange={change} />
        <Checklist data={data} />

        <div className="row">
          <button onClick={save}>Save</button>
          <button className="grey" onClick={() => window.print()}>Print / PDF</button>
        </div>
        <p style={{ color: '#2e7d32' }}>{message}</p>
      </div>

      <MapView plotKey={plotId || 'new'} items={data.items} selectedId={selectedId}
        drawing={drawing} placing={placing} tempPoint={tempPoint}
        onDrawn={drawn} onPlace={placeAt} onSelect={setSelectedId}
        onGeometry={(id, points) => updateItem(id, { points })} />
    </div>
  );
}