// Shows which things the inspector asked for are already on the map
export default function Checklist({ data }) {
  const items = data.items;
  const some = (test) => items.some(test);
  const rows = [
    ['My field drawn', some((i) => i.type === 'field')],
    ['Scale bar and north arrow (automatic)', true],
    ['Neighbouring crops added (organic / not organic)', some((i) => (i.type === 'area' || i.type === 'label') && i.status !== 'other')],
    ['Other activities / roads added (stickers or labels)', some((i) => i.type === 'sticker' || (i.type === 'label' && i.status === 'other'))],
    ['Boundaries drawn (fence, hedge, canal...)', some((i) => i.type === 'line')],
    ['Distances shown in metres', some((i) => i.type === 'measure')],
    ['Wind and land shape filled in', !!(data.wind && data.terrain)]
  ];
  return (
    <div className="box">
      <b>Is my map complete?</b>
      <div id="checks">
        {rows.map(([text, done]) => <div key={text}>{done ? '✅' : '⬜'} {text}</div>)}
      </div>
    </div>
  );
}