import { STATUS, PATTERNS, STICKERS, SUGGESTIONS } from '../data.js';

// The boxes used to describe an item. Used both when adding and when editing.
export default function StyleFields({ type, values: v, onChange }) {
  const listId = 'names-' + type;
  const nameLabel = type === 'sticker' ? 'Words under the sticker (optional)'
    : type === 'measure' ? 'Description (optional)' : 'Name (type anything you like)';

  return (
    <>
      <label>{nameLabel}</label>
      <input list={listId} value={v.text || ''} onChange={(e) => onChange({ text: e.target.value })} />
      <datalist id={listId}>
        {(SUGGESTIONS[type] || []).map((s) => <option key={s} value={s} />)}
      </datalist>

      {(type === 'area' || type === 'label') && (
        <>
          <label>Organic status</label>
          <select value={v.status} onChange={(e) => onChange({ status: e.target.value, color: STATUS[e.target.value].color })}>
            {Object.entries(STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
          </select>
        </>
      )}

      {type !== 'sticker' && (
        <>
          <label>Colour</label>
          <input type="color" value={v.color} onChange={(e) => onChange({ color: e.target.value })} />
        </>
      )}

      {type === 'line' && (
        <>
          <label>Line style</label>
          <select value={v.pattern} onChange={(e) => onChange({ pattern: e.target.value })}>
            {Object.entries(PATTERNS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <label>Thickness</label>
          <input type="range" min="1" max="8" value={v.width} onChange={(e) => onChange({ width: Number(e.target.value) })} />
        </>
      )}

      {type === 'sticker' && (
        <>
          <label>Choose a sticker</label>
          <div className="stickers">
            {STICKERS.map((s) => (
              <button type="button" key={s} className={v.icon === s ? 'tool on' : 'tool'} onClick={() => onChange({ icon: s })}>{s}</button>
            ))}
          </div>
          <label>Or type your own emoji or letter</label>
          <input maxLength={4} value={v.icon} onChange={(e) => onChange({ icon: e.target.value })} />
        </>
      )}
    </>
  );
}