// Shared settings and small helper functions used by several files

export const emptyData = () => ({ items: [], wind: '', terrain: '', notes: '' });
export const newId = () => Math.random().toString(36).slice(2, 10);

// Organic status choices (the colour is only a starting colour: the user can change it)
export const STATUS = {
  organic: { label: 'Organic', color: '#2e7d32' },
  conventional: { label: 'NOT organic', color: '#c62828' },
  other: { label: 'Other / not a crop', color: '#bdbdbd' }
};

export const PATTERNS = {
  solid: 'Solid line',
  dashed: 'Dashed line',
  posts: 'Fence posts (tiny sticks)',
  dots: 'Dots (trees / hedge)'
};

// The tools the user can pick from
export const TOOLS = [
  { type: 'field', icon: '🟦', label: 'My field' },
  { type: 'area', icon: '🌾', label: 'Neighbour field' },
  { type: 'line', icon: '🚧', label: 'Boundary line' },
  { type: 'measure', icon: '📏', label: 'Distance' },
  { type: 'label', icon: '🏷️', label: 'Text label' },
  { type: 'sticker', icon: '😀', label: 'Sticker' }
];

// What each tool starts with when you pick it
export const START_VALUES = {
  field: { text: 'My field', color: '#1565c0' },
  area: { text: '', color: STATUS.organic.color, status: 'organic' },
  line: { text: 'Fence', color: '#ffffff', pattern: 'posts', width: 3 },
  measure: { text: '', color: '#ffd600' },
  label: { text: '', color: '#ffffff', status: 'other' },
  sticker: { text: '', icon: '🌳' }
};

export const STICKERS = ['🌳', '🏠', '🐄', '🚜', '💧', '🌾', '🏭', '⚠️', '🐝', '🚧', '🛣️', '⛰️'];

// Ideas that pop up while typing. The user can still type anything else.
export const SUGGESTIONS = {
  field: ['Field A1', 'Field A2'],
  area: ['Alfalfa', 'Maize', 'Meadow', 'Clover-grass mix', 'Fallow land', 'Forest', 'Vegetables'],
  line: ['Fence', 'Hedgerow', 'Row of trees', 'Irrigation canal', 'Stone wall', 'Road', 'Buffer zone'],
  measure: ['Buffer distance', 'Distance to neighbour', 'Distance to barn'],
  label: ['Conventional farm', 'Meadow', 'House', 'Industrial barn (conventional cows)'],
  sticker: ['Barn', 'Tree', 'Water point', 'Spray area']
};

// Length of a path in metres (points are [latitude, longitude] pairs)
export function pathLength(points) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [a1, b1] = points[i - 1];
    const [a2, b2] = points[i];
    const h = Math.sin(rad(a2 - a1) / 2) ** 2 +
      Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(rad(b2 - b1) / 2) ** 2;
    total += 2 * R * Math.asin(Math.sqrt(h));
  }
  return total;
}
export const fmtMetres = (m) => (m < 10 ? Number(m.toFixed(1)) : Math.round(m)) + ' m';

// Maps saved with the first version of Mark-Plot are converted so they still open
export function upgradeData(d) {
  const data = { ...emptyData(), ...d };
  data.items = (d.items || []).map((it) => it.id ? it : {
    id: newId(), type: 'label', points: [[it.lat, it.lng]],
    text: [it.text, it.dist && it.dist + ' m', it.barrier && '(' + it.barrier + ')'].filter(Boolean).join(' '),
    color: it.kind === 'organic' ? '#2e7d32' : it.kind === 'conventional' ? '#c62828' : '#ffffff',
    status: it.kind === 'organic' || it.kind === 'conventional' ? it.kind : 'other'
  });
  if (d.field) {
    const ring = d.field.geometry.coordinates[0].slice(0, -1).map(([lng, lat]) => [lat, lng]);
    data.items.unshift({ id: newId(), type: 'field', points: ring, text: 'My field', color: '#1565c0' });
  }
  delete data.field;
  return data;
}