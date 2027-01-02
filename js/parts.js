/* Big topics cut into stops you can finish in a sitting or two. "Mechanics and materials" is 55 flashcards, 11 kinds of practice and
   13 exam questions; as five stops it's something you can get through (js/path.js gives each stop its steps).
   Each part: its name, its flashcards, its kinds of practice and its exam questions. Flashcards are "deck numbers, deck numbers"
   (the deck's id without its subject, then ':option' for an option; 3-7 is 3 to 7), and exam questions are numbers in the first deck's bank.
   They're places in lists that only ever grow, like everything that's saved by its place, so a part's key never changes and a new
   card or question is added to one of them here (tools/check.mjs says if one's been missed).
   Cards, practice and questions keep their ids on every board, so these parts cut up another board's topics as well. Where
   there's no list here, a topic borrowed from several of the home board's is cut by where its cards came from. */
import { slug } from './util.js';
import { CATALOGUE } from './boards.js';
import { S } from './store.js';
import { topicRef, ALL_TOPICS } from './course.js';
import { deck } from './srs.js';

const PARTS = {
ph:{
  units:['Units and estimates', 'measurements-and-their-errors 0 6 11-16 24-26', 'p-units p-base', '0 4 5'],
  errors:['Errors and uncertainty', 'measurements-and-their-errors 1-5 7-10 17-23', 'p-pct p-mean p-combine', '1 2 3 6'],
  nucleus:['Atoms and nuclei', 'particles-and-radiation 0-2 13-17 45 46', 'p-specific', '4'],
  antimatter:['Antimatter and the four forces', 'particles-and-radiation 3 8 18-25 47 48', 'p-photon p-annihilate', '0 6'],
  families:['Hadrons and leptons', 'particles-and-radiation 4 5 29-31 33 34 49-51 59, more 123 124', 'p-laws', '5 11'],
  quarks:['Quarks and strangeness', 'particles-and-radiation 10 11 26-28 32 52-55, more 109 110', 'p-quarks p-strange', '3 9'],
  photoelectric:['The photoelectric effect', 'particles-and-radiation 6 9 35-38 56-58, more 53-57', 'p-photoel', '1 2 10'],
  levels:['Energy levels and electron waves', 'particles-and-radiation 7 12 39-44, more 58 75 76', 'p-levels p-debroglie', '7 8'],
  accelerators:['Particle accelerators', 'more 100-108', '', ''],
  progressive:['Progressive waves', 'waves 0 1 9 11-13 20 21 41 45, more 32-37 42 43', 'p-phase', ''],
  stationary:['Stationary waves', 'waves 2 3 14-19 40 42-44, more 38-41 44', 'p-string', '2 3 7'],
  interference:['Interference', 'waves 4 22-26 46 47', 'p-slits', '4 9'],
  diffraction:['Diffraction', 'waves 5 27-31 48-51, more 45', 'p-grating', '0 5'],
  refraction:['Refraction and optical fibres', 'waves 6-8 10 32-39 52, more 46', 'p-refract p-critical', '1 6 8'],
  lenses:['Lenses', 'option-topic:medical-physics 0 10 38 39, more 47-50', 'p-lens', ''],
  vectors:['Vectors and moments', 'mechanics-and-materials 8 10-17 44 45, more 3', 'p-resultant p-moment', '4'],
  motion:['Motion and projectiles', 'mechanics-and-materials 9 18-23 32 33 46-50, more 0-2', 'p-suvat p-fall', '0 3 6 7'],
  momentum:['Newton’s laws and momentum', 'mechanics-and-materials 0 1 24-28 51, more 18 19', 'p-newton p-momentum p-impulse', '1 5 8'],
  energy:['Work, energy and power', 'mechanics-and-materials 2 3 29-31 52, more 8 9', 'p-work p-energy', '9 11'],
  materials:['Springs and materials', 'mechanics-and-materials 4-7 34-43 53 54, more 10-12', 'p-spring p-young', '2 10 12'],
  fluids:['Pressure and fluids', 'more 4-7 13-16', 'p-stokes', ''],
  current:['Current and resistance', 'electricity 0-3 6 10-13 15-19 32, more 20-26 28', 'p-charge p-resist p-drift', '0 7 8'],
  circuits:['Circuits and power', 'electricity 4 7 8 14 20-22, more 31', 'p-network p-power', '4 6'],
  cells:['Cells and potential dividers', 'electricity 5 9 23-31 33, more 27 29 30', 'p-divider p-emf', '1 2 3 5'],
  circular:['Circular motion', 'periodic-motion-6-1 0 1 10-16 30', 'p-circ p-loop', '0 3 4'],
  shm:['Simple harmonic motion', 'periodic-motion-6-1 2 3 6 7 17-21 26 31, more 64-66', 'p-shm', '1 7 8'],
  swings:['Pendulums, springs and resonance', 'periodic-motion-6-1 4 5 8 9 22-25 27-29 32, more 67', 'p-pend p-mass', '2 5 6'],
  heat:['Heat and changes of state', 'thermal-physics-6-2 0 1 10-16 32, more 59 61 62', 'p-heat p-latent', '0 4 5'],
  gases:['Ideal gases', 'thermal-physics-6-2 2 3 7 8 17-22, more 60', 'p-gaslaw p-pvnrt', '1 6 8'],
  kinetic:['Kinetic theory', 'thermal-physics-6-2 4-6 9 23-31 33-37, more 63', 'p-pvnkt p-rms', '2 3 7 9'],
  gravity:['Gravity and field strength', 'gravitational-fields 0 1 10-13 17 27 28', 'p-gforce p-gfield', '3 4'],
  potential:['Gravitational potential', 'gravitational-fields 2 3 6-8 14-16 21 29, more 122', 'p-gpot p-escape', '1 5'],
  orbits:['Orbits and satellites', 'gravitational-fields 4 5 9 18-20 22-26 30 31, more 68 69', 'p-orbit', '0 2 6 7 8'],
  coulomb:['Electric forces and fields', 'electric-fields 0 1 3-5 7 9-15 21 23 24', 'p-coulomb p-plates p-drop p-accel', '0 1 2 3 5 8'],
  epotential:['Electric potential', 'electric-fields 2 6 8 16-20 22 25, more 94 95', 'p-efield', '4 6 7'],
  capacitance:['Capacitance and energy', 'capacitors 0-2 6 7 10-15 22 23, more 89-92', 'p-cap p-plate', '1 3 6'],
  discharge:['Charging and discharging', 'capacitors 3-5 8 9 16-21 24-26, more 93', 'p-rc p-rctime', '0 2 4 5 7'],
  bforce:['Magnetic forces', 'magnetic-fields 0 1 7 8 10 12-17, more 96-98', 'p-bil p-bqv', '0 1 4 5 11'],
  induction:['Flux and induction', 'magnetic-fields 2 3 9 18-24 34, more 99', 'p-flux p-blv p-coil', '2 6 7 10'],
  ac:['AC and transformers', 'magnetic-fields 4-6 11 25-33 35-37', 'p-rmsv p-trans', '3 8 9'],
  scattering:['Scattering and the size of a nucleus', 'nuclear-physics 0 4 10 11 28-32 51 52', 'p-radius', '3 4'],
  radiation:['Alpha, beta and gamma', 'nuclear-physics 1 2 12-18 45-47, more 113', 'p-gamma', '7'],
  decay:['Radioactive decay', 'nuclear-physics 3 8 19-27 48-50, more 111', 'p-chain p-activity p-decay p-age', '0 2 6 8 9'],
  binding:['Mass and binding energy', 'nuclear-physics 5 7 33-37, more 112', 'p-binding p-qvalue', '1 5'],
  reactors:['Fission and reactors', 'nuclear-physics 6 9 38-44 53-58', '', '10'],
  labwaves:['Practicals: waves, g and the Young modulus', 'required-practicals-12 0-3 12-14 18 27-29 38 39, more 17 114', 'p-gradient', '3 4 6'],
  labcircuits:['Practicals: circuits, swings and gases', 'required-practicals-12 4-7 15-17 19-21 25 26 30-33, more 115', 'p-gradient', '0 1 5 7'],
  labfields:['Practicals: capacitors, magnets and gamma', 'required-practicals-12 8-11 22-24 34-37', 'p-gradient', '2'],
  telescopes:['Telescopes', 'option-topic:astrophysics 0 11-16 31 38', 'p-scope', '3 24'],
  detectors:['Radio, infrared and CCDs', 'option-topic:astrophysics 17 18 32-37 39 40', '', ''],
  brightness:['Brightness and temperature of stars', 'option-topic:astrophysics 1 2 8 9 19-21 41-45, more 77-80 125', 'p-magnitude p-wien p-stefan p-starflux p-parallax', '0 2'],
  spectra:['Spectral classes and the H–R diagram', 'option-topic:astrophysics 6 7 10 22 46-53', '', ''],
  stars:['How stars live and die', 'option-topic:astrophysics 23-27 54-59, more 70-74', '', '5 26'],
  universe:['The universe and exoplanets', 'option-topic:astrophysics 3-5 28-30 60-69, more 81-88', 'p-hubble', '1 4 25'],
  electron:['Finding the electron', 'option-topic:turning-points-in-physics 0 1 5 10-13 30 31', 'p-emratio', '16'],
  light:['What is light?', 'option-topic:turning-points-in-physics 6 14-21 32-36', '', '35'],
  microscopes:['Electron waves and microscopes', 'option-topic:turning-points-in-physics 9 22-24 37 38', 'p-micro', '17 33'],
  relativity:['Special relativity', 'option-topic:turning-points-in-physics 2-4 7 8 25-29 39-41', 'p-dilate p-relmass', '15 18 34'],
  eye:['The eye', 'option-topic:medical-physics 1 2 12-14 36 37 40 41', '', '6'],
  ear:['The ear', 'option-topic:medical-physics 3 15-18 42-48', 'p-loud', '27'],
  scans:['Ultrasound, MR scans and the heart', 'option-topic:medical-physics 5-7 19-24 49-56, more 51 52 121', 'p-ultra p-doppler', '7 29'],
  xrays:['X-rays and CT scans', 'option-topic:medical-physics 8 11 25-30 57-66, more 116-119', 'p-xray', '8 9 28'],
  tracers:['Nuclear medicine', 'option-topic:medical-physics 4 9 31-35 67-71, more 120', 'p-effective', '10'],
  rotation:['Rotation and flywheels', 'option-topic:engineering-physics 0 1 11-13 17 32-36', 'p-spin', '11'],
  torque:['Torque and angular momentum', 'option-topic:engineering-physics 2-4 14-16 37', 'p-torque p-angmom', '12 31'],
  firstlaw:['The first law and p–V diagrams', 'option-topic:engineering-physics 5-7 18-21 38-40', 'p-gaswork', '14 32'],
  engines:['Petrol and diesel engines', 'option-topic:engineering-physics 22-27 41-44', '', '30'],
  heatpumps:['Heat engines and heat pumps', 'option-topic:engineering-physics 8-10 28-31 45-47', 'p-engine', '13'],
  devices:['MOSFETs, diodes and sensors', 'option-topic:electronics 0 1 10-12 26-30', '', '22 37'],
  signals:['Signals and resonant circuits', 'option-topic:electronics 2-4 9 13 14 23 31-35', 'p-lc p-sample', '20 21'],
  opamps:['Op-amps', 'option-topic:electronics 5-7 15-19 36', 'p-opamp', '19 36'],
  logic:['Logic gates and counters', 'option-topic:electronics 8 20 21 37-43', '', '23'],
  comms:['Sending data', 'option-topic:electronics 22 24 25 44-48', '', '38']},
ge:{
  plates:['How plates move', 'tectonic-processes-and-hazards 0 10-19 47-51', '', ''],
  quakes:['Earthquakes, volcanoes and tsunamis', 'tectonic-processes-and-hazards 1 2 7 20-28', '', '0 1'],
  disasters:['When a hazard becomes a disaster', 'tectonic-processes-and-hazards 3 4 9 29-34 52-55', '', '2 3 4'],
  hazards:['Managing tectonic hazards', 'tectonic-processes-and-hazards 5 6 8 35-46 56', '', '5'],
  coasttypes:['How coasts are built', 'landscape-systems:coastal-landscapes-and-change 0 1 9-14 22-24 43 45-47', '', '0 6'],
  coastforms:['Waves, erosion and landforms', 'landscape-systems:coastal-landscapes-and-change 2 3 8 15-21 25-28 44 48', '', '1'],
  coastrisk:['Sea level and coastal risk', 'landscape-systems:coastal-landscapes-and-change 4 7 29-35 42 49', '', '7 8'],
  coastplans:['Managing the coast', 'landscape-systems:coastal-landscapes-and-change 5 6 36-41 50', '', '2'],
  iceages:['Ice ages and where the ice is', 'landscape-systems:glaciated-landscapes-and-change 8 10-18 46-50', '', ''],
  permafrost:['Permafrost and periglacial land', 'landscape-systems:glaciated-landscapes-and-change 5 20-27 51 52', '', '10'],
  glaciers:['How glaciers work', 'landscape-systems:glaciated-landscapes-and-change 0 1 19 28-31 53-55', '', '3'],
  iceforms:['Landforms made by ice', 'landscape-systems:glaciated-landscapes-and-change 2 3 6 7 32-38 56-60', '', '4'],
  meltwater:['Landforms made by meltwater', 'landscape-systems:glaciated-landscapes-and-change 4 39-41 61 62', '', '9'],
  iceplans:['Using and protecting icy places', 'landscape-systems:glaciated-landscapes-and-change 9 42-45 63 64', '', '5 11'],
  watercycle:['The water cycle and rivers', 'the-water-cycle-and-water-insecurity 0-2 8-19 39', '', '0'],
  extremes:['Droughts and floods', 'the-water-cycle-and-water-insecurity 3 4 20-27 40-42', '', '1 3'],
  watersecurity:['Water insecurity', 'the-water-cycle-and-water-insecurity 5-7 28-38 43 44', '', '2 4 5'],
  carbon:['The carbon cycle', 'the-carbon-cycle-and-energy-security 0-2 7 10-17 43-45', '', '0 3'],
  energysecurity:['Energy security', 'the-carbon-cycle-and-energy-security 3 8 18-25 46 47', '', '1 4'],
  fuels:['Fossil fuels and the alternatives', 'the-carbon-cycle-and-energy-security 4 5 26-29 48 49', '', '2'],
  climate:['Carbon, water and the climate', 'the-carbon-cycle-and-energy-security 6 9 30-42 50-52', '', '5'],
  causes:['What causes globalisation', 'globalisation 0 9-19 41', '', '3 4'],
  shift:['TNCs and the global shift', 'globalisation 1-4 7 20-24', '', '0 1'],
  culture:['Migration and culture', 'globalisation 8 25-31 39 42-45', '', ''],
  responses:['Winners, losers and responses', 'globalisation 5 6 32-38 40 46-52', '', '2'],
  powers:['What makes a superpower', 'superpowers 0-2 6-8 10-14 39', '', '0 3 4'],
  emerging:['Emerging powers', 'superpowers 4 9 15-17 35-37 40', '', '1'],
  order:['Who runs the world', 'superpowers 3 18-25 41-43', '', '2 5'],
  contested:['Contested places and resources', 'superpowers 5 26-34 38 44 45', '', ''],
  places:['How places differ and change', 'shaping-places:regenerating-places 5 6 11-14 34-36 47', '', ''],
  needs:['Why places need regenerating', 'shaping-places:regenerating-places 1 7 15-22 37-39', '', '0 7'],
  regeneration:['How regeneration works', 'shaping-places:regenerating-places 0 2 4 8 23-32 40 45 46', '', '2 6'],
  success:['Has it worked?', 'shaping-places:regenerating-places 3 9 10 33 41-44', '', '1 8'],
  population:['Who lives where', 'shaping-places:diverse-places 1 4 6 10-14 18-20 30 31', '', '3 10'],
  views:['How people see places', 'shaping-places:diverse-places 0 2 5 21-25 29 32 33', '', '4'],
  tension:['Tension and how it’s managed', 'shaping-places:diverse-places 3 7-9 15-17 26-28 34-37', '', '5 9 11'],
  development:['Measuring development and health', 'global-development-and-connections:health-human-rights-and-intervention 0 2 5 7 10-14 19 32-35', '', '0 6'],
  rights:['Human rights', 'global-development-and-connections:health-human-rights-and-intervention 1 6 8 9 15-18 36-40', '', '1'],
  aid:['Aid and intervention', 'global-development-and-connections:health-human-rights-and-intervention 3 20-28 41 45', '', '8'],
  outcomes:['Did the intervention work?', 'global-development-and-connections:health-human-rights-and-intervention 4 29-31 42-44 46', '', '2 7'],
  movers:['Who moves, and why', 'global-development-and-connections:migration-identity-and-sovereignty 2 3 5-7 10-15 33-35', '', '3'],
  nations:['Nation states and borders', 'global-development-and-connections:migration-identity-and-sovereignty 0 1 8 16-20 36-41', '', '9'],
  organisations:['The UN and global rules', 'global-development-and-connections:migration-identity-and-sovereignty 21-28 42-44', '', '5 10'],
  sovereignty:['Identity and sovereignty', 'global-development-and-connections:migration-identity-and-sovereignty 4 9 29-32 45-47', '', '4 11'],
  statistics:['Statistics', 'geographical-skills 0-4 10-14 18 22 23 29 32 33', '', '0 1 2 3 4'],
  mapskills:['Maps, graphs and data', 'geographical-skills 5-9 15-17 19-21 24-28 30 31', '', '5 6 7 8 9']}
};

/* ---------- reading the lists ---------- */
const nums = s => s.split(' ').filter(Boolean).flatMap(x => { const [a, b = a] = x.split('-').map(Number); return Array.from({length:b - a + 1}, (_, i) => a + i); });
/* every card, kind of practice and exam question that's in a part: {card id: key, 'p-suvat': [keys], question id: key} */
const index = {};
function read(k) {
  if (index[k]) return index[k];
  const I = index[k] = {cards:{}, kinds:{}, qs:{}};
  for (const [key, [, cards, kinds, qs]] of Object.entries(PARTS[k] || {})) {
    const L = cards.split(', ').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i)]; });
    for (const [d, n] of L) for (const i of nums(n)) I.cards[`b:${k}-${d}:${i}`] = key;
    for (const x of kinds.split(' ').filter(Boolean)) (I.kinds[x] ||= []).push(key);
    for (const i of nums(qs)) I.qs[`q:${k}-${L[0][0].split(':')[0]}:${i}`] = key;
  }
  return I;
}
export const _index = read, _parts = PARTS;

/* the part a built-in card belongs to: the list's or, without one, the home board's topic it came from */
const from = id => { const [, t] = id.split(':'); return t ? t.slice(3) : ''; };
const partOf = (k, id) => read(k).cards[id] || from(id);
/* a part's name: the list's, or the home board's topic's */
const homes = {};
function nameOf(k, key) {
  if (PARTS[k]?.[key]) return PARTS[k][key][0];
  const H = homes[k] ||= Object.fromEntries(Object.values(CATALOGUE[k]?.boards || {}).filter(B => B.home).flatMap(B => B.groups.flatMap(g => g.t.map(t => Array.isArray(t) ? [t[1].slice(3), t[0]] : [slug(t), t]))));
  return H[key] || '';
}

const BIG = 22, FEW = 5;   // a topic with more cards than BIG is cut up, and a part with fewer than FEW joins the one beside it
let memo = {}, was = '';
/* a topic's stops: [{id, topic, k, keys: the parts in it, n: its name, i, of, cards: [ids] or null for all of them}]. Most topics are
   one stop, which has the topic's own id. A big one has several, 'topic:key' */
export function stopsOf(id) {
  const now = [JSON.stringify(S.prefs.course), JSON.stringify(S.prefs.choice), S.prefs.ready].join(); if (was !== now) { was = now; memo = {}; }
  return memo[id] ||= cut(id);
}
function cut(id) {
  const r = topicRef(id); if (!r) return [];
  const whole = [{id, topic:id, k:r.k, keys:[], n:r.t, i:0, of:1, cards:null}], C = r.own || S.prefs.ready === 'off' ? [] : deck(id).cards.filter(c => !c.mine); if (C.length <= BIG) return whole;
  const G = []; for (const c of C) { const key = partOf(r.k, c.id); (G.find(g => g.key === key) || G[G.push({key, keys:[key], cards:[]}) - 1]).cards.push(c.id); }
  /* in the order of the list, which is about the order they're taught in */
  const order = Object.keys(PARTS[r.k] || {}), at = g => { const i = order.indexOf(g.key); return i < 0 ? 999 : i; }; G.sort((a, b) => at(a) - at(b));
  /* small ones are put together, and take the name of the biggest */
  const out = []; let few = null;
  const join = (a, b) => ({key:b.cards.length > a.cards.length ? b.key : a.key, keys:[...a.keys, ...b.keys], cards:[...a.cards, ...b.cards]});
  for (const g of G) {
    if (few) { const both = join(few, g); few = null; if (both.cards.length < FEW) few = both; else out.push(both); }
    else if (g.cards.length < FEW) few = g; else out.push(g);
  }
  if (few) { if (out.length) out.push(join(out.pop(), few)); else out.push(few); }
  const seen = new Set(), L = out.filter(g => nameOf(r.k, g.key) && !seen.has(g.key) && seen.add(g.key));
  if (L.length < 2 || L.length !== out.length) return whole;
  return L.map((g, i) => ({id:`${id}:${g.key}`, topic:id, k:r.k, keys:g.keys, n:nameOf(r.k, g.key), i, of:L.length, cards:g.cards}));
}
/* one stop by its id, or null if it isn't one of yours any more */
export function stopBy(id) {
  const t = String(id || ''), i = t.indexOf(':'); if (i < 0) { const L = stopsOf(t); return L.length === 1 ? L[0] : L.find(s => s.id === t) || null; }
  return stopsOf(t.slice(0, i)).find(s => s.id === t) || null;
}
/* the stop a kind of practice or an exam question belongs to, out of a topic's: the last one when its part isn't among them */
export const kindStops = (L, x) => { const keys = read(L[0].k).kinds[x] || [], on = L.filter(s => s.keys.some(y => keys.includes(y))); return on.length ? on : L.slice(-1); };
export const questionStop = (L, q) => { const key = read(L[0].k).qs[q] || from(q); return L.find(s => s.keys.includes(key)) || L.at(-1); };
/* the stop a card is in */
export function cardStop(c) { const L = stopsOf(c.topic); return L.length === 1 ? L[0] : L.find(s => s.cards.includes(c.id)) || null; }
/* every stop there is, in spec order */
export const allStops = (T = ALL_TOPICS) => T.flatMap(stopsOf);
