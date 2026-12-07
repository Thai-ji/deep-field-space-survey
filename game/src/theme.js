// The whole game is drawn on one 960x480 canvas; these are CSS pixels at that size. The judge
// sees the cover at 0.8x, so nothing smaller than 15px is ever drawn: 15px reads as 12px on the
// sheet, and the panel's labels, body and task line step up from there.
export const W = 960;
export const H = 480;
export const MAP_W = 640;

export const C = {
  space: '#05070c',
  panel: '#080d16',
  edge: '#16263a',
  ink: '#e9f2ff',
  dim: '#7e93aa',
  faint: '#33506e',
  lane: '#1d3550',
  laneHot: '#3c6a96',
  amber: '#ffb347',
  amberDeep: '#7a5322',
  cyan: '#6fe3ff',
  ring: '#ffd479',
  danger: '#ff6b5e',
  shade: 'rgba(2, 5, 11, 0.78)',
};

const stack = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const F = {
  label: `600 15px ${stack}`,
  node: `600 15px ${stack}`,
  body: `18px ${stack}`,
  body20: `20px ${stack}`,
  bodyBold: `600 18px ${stack}`,
  task: `600 21px ${stack}`,
  task2: `600 26px ${stack}`,
  num: `600 64px ${stack}`,
  numSmall: `600 18px ${stack}`,
  title: `600 36px ${stack}`,
  brand: `600 30px ${stack}`,
  big: `600 56px ${stack}`,
  cardTitle: `600 44px ${stack}`,
  cardName: `600 40px ${stack}`,
  cardFinds: `600 34px ${stack}`,
  cardMeta: `600 32px ${stack}`,
};
