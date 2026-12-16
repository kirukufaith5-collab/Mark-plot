import StyleFields from './StyleFields.jsx';
import { pathLength, fmtMetres } from '../data.js';

const NAMES = { field: 'My field', area: 'Neighbour field', line: 'Boundary line', measure: 'Distance', label: 'Text label', sticker: 'Sticker' };

// Shown when you click an item on the map: change it, move it, or delete it
export default function ItemEditor({ item, onChange, onDelete, onClose }) {
  const isPoint = item.type === 'label' || item.type === 'sticker';
  return (
    <div className="box edit">
      <b>✏️ Editing: {NAMES[item.type]}</b>
      {(item.type === 'measure' || item.type === 'line') && (
        <div style={{ margin: '6px 0' }}>Length: <b>{fmtMetres(pathLength(item.points))}</b></div>
      )}
      <StyleFields type={item.type} values={item} onChange={onChange} />
      <small>
        {isPoint ? 'Drag it on the map to move it.'
          : 'Drag the small squares on the map to reshape it. Drag a faded square to add a new corner.'}
      </small>
      <div className="row" style={{ marginTop: 8 }}>
        <button onClick={onClose}>Done</button>
        <button className="grey" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
}