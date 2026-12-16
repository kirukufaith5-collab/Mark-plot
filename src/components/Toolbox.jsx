import { useState } from 'react';
import StyleFields from './StyleFields.jsx';
import { TOOLS, START_VALUES } from '../data.js';

const BUTTON_TEXT = {
  field: 'Draw my field', area: 'Draw neighbour field', line: 'Draw boundary line',
  measure: 'Start measuring', label: 'Place label', sticker: 'Place sticker'
};

// Step 1: pick a tool, describe it, then draw or place it on the map
export default function Toolbox({ busy, hint, onStart, onCancel }) {
  const [type, setType] = useState('field');
  const [values, setValues] = useState(START_VALUES.field);

  function pick(t) { setType(t); setValues(START_VALUES[t]); }

  return (
    <div className="box">
      <b>Step 1.</b> Pick what you want to add
      <div className="tools">
        {TOOLS.map((t) => (
          <button key={t.type} className={t.type === type ? 'tool on' : 'tool'} onClick={() => pick(t.type)}>
            {t.icon}<br />{t.label}
          </button>
        ))}
      </div>

      <StyleFields type={type} values={values} onChange={(changes) => setValues((v) => ({ ...v, ...changes }))} />

      {busy ? (
        <>
          <div className="hint">{hint}</div>
          <button className="grey" onClick={onCancel}>Finish / cancel</button>
        </>
      ) : (
        <button onClick={() => onStart(type, values)}>{BUTTON_TEXT[type]}</button>
      )}
      <br /><small>Tip: click anything on the map to edit it.</small>
    </div>
  );
}