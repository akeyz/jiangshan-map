#!/usr/bin/env node
/**
 * Build schematic snapshots for the Grade 7 Volume 1 study branch
 * (七上：史前、夏、商、西周、春秋，以及战国前475—前405过渡与581—589南北朝尾声).
 *
 * Polygon provenance (important):
 * - NO external historical-atlas polygons are traced or imported here.
 * - 夏/商 main realms and neighbor ranges are hand-authored schematic ellipses/polygons
 *   from textual cardinal descriptions (e.g. 夏核心在豫西伊洛河—颍河上游—晋西南).
 * - 西周分封 and 春秋列国 polygons are Voronoi spheres computed from verified state
 *   capital / city seed coordinates (data/study/early_geography.json), clipped to a
 *   schematic convex domain. They show approximate relative positions of spheres of
 *   influence, NOT surveyed or historical borders.
 * - zhanguo pre-404 bridge (`s_zhanguo_0`) unions the EXISTING `韩`/`赵`/`魏` polygons
 *   from `s_zhanguo_a` into `晋` so neighbor boundaries fit exactly.
 * - `s_nanbei_g` (581–589) clones `s_nanbei_f` and renames `北周` -> `隋` for the
 *   581–589 interregnum before Sui conquers Chen.
 *
 * Usage: node scripts/build_early_snapshots.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data/atlas');

const STUDY_GEO = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'data/study/early_geography.json'), 'utf8')
);

function writeGeo(rel, doc) {
  const full = path.join(DATA_DIR, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(doc, null, 2) + '\n');
}

function readGeo(rel) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, rel), 'utf8'));
}

// ---------- geometry helpers ----------
function convexHull(points) {
  const pts = points
    .map((p) => [Number(p[0]), Number(p[1])])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function ringArea(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(s / 2);
}

function cleanRing(ring) {
  const out = [];
  for (const p of ring) {
    const q = [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
    const last = out[out.length - 1];
    if (!last || Math.abs(last[0] - q[0]) > 1e-6 || Math.abs(last[1] - q[1]) > 1e-6) out.push(q);
  }
  while (out.length > 1) {
    const f = out[0], l = out[out.length - 1];
    if (Math.abs(f[0] - l[0]) < 1e-6 && Math.abs(f[1] - l[1]) < 1e-6) out.pop();
    else break;
  }
  return out.length >= 3 && ringArea(out) >= 0.08 ? out : null;
}

/** Sutherland–Hodgman clip of convex ring by half-plane nx*x + ny*y <= c (in scaled coords). */
function clipHalfPlane(ring, nx, ny, c) {
  const out = [];
  const n = ring.length;
  if (!n) return out;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    const da = nx * a[0] + ny * a[1] - c;
    const db = nx * b[0] + ny * b[1] - c;
    const ina = da <= 1e-12;
    const inb = db <= 1e-12;
    if (ina) out.push(a);
    if (ina !== inb) {
      const denom = nx * (b[0] - a[0]) + ny * (b[1] - a[1]);
      if (Math.abs(denom) > 1e-12) {
        const t = (c - (nx * a[0] + ny * a[1])) / denom;
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
  }
  return out;
}

function ellipseRing(cx, cy, rx, ry, rotDeg = 0, n = 24) {
  const rot = (rotDeg * Math.PI) / 180;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}

function feature(id, props, ringsIn) {
  // ringsIn: a single ring [[lng,lat],...] OR an array of independent outer rings.
  const isSingle = ringsIn.length && Array.isArray(ringsIn[0]) && typeof ringsIn[0][0] === 'number';
  const rings = isSingle ? [ringsIn] : ringsIn;
  const clean = rings.map(cleanRing).filter(Boolean);
  return {
    type: 'Feature',
    id,
    properties: { title: id, ...props },
    geometry: { type: 'MultiPolygon', coordinates: clean.map((r) => [r]) },
  };
}

const DEFAULT_BARRIERS = [
  [109, 42.5], [115, 42.5], [120, 42], [123, 39.5], [123.5, 41.5],
  [122.2, 37.2], [122.0, 35.0], [121.8, 32.0], [121.7, 29.5],
  [115.5, 28.3], [111.0, 27.2], [107.5, 28.5], [103.5, 29.8],
  [103.2, 32.5], [102.5, 36.5], [104.0, 39.0],
  [108.0, 33.15], [110.2, 33.05], [113.8, 32.7], [118.5, 28.5],
];

function buildVoronoiPolities({ states, domainPoints, lat0 = 33.5, barriers = DEFAULT_BARRIERS }) {
  const scaleX = Math.cos((lat0 * Math.PI) / 180);
  const domainLL = convexHull(domainPoints);
  const domainXY = domainLL.map(([x, y]) => [x * scaleX, y]);

  const cellsByState = new Map();
  const activeStates = states.filter((s) => s.enabled !== false);
  // Flatten seed cities; each seed remembers its owning state id (-1 = outer barrier zone, not drawn).
  const seeds = [];
  activeStates.forEach((s, si) => {
    const src = s.seedCities && s.seedCities.length ? s.seedCities : [s.anchor || s.lng];
    const list = s.splitSeeds ? src : [src[0]];
    list.forEach((pt, pi) => {
      seeds.push({ si, x: pt[0] * scaleX, y: pt[1], pi });
    });
  });
  barriers.forEach((pt) => seeds.push({ si: -1, x: pt[0] * scaleX, y: pt[1], pi: 0 }));

  for (let i = 0; i < seeds.length; i++) {
    if (seeds[i].si < 0) continue;
    let poly = domainXY.map((p) => p.slice());
    const a = seeds[i];
    for (let j = 0; j < seeds.length && poly.length; j++) {
      if (i === j) continue;
      const b = seeds[j];
      const nx = b.x - a.x;
      const ny = b.y - a.y;
      const c = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2;
      poly = clipHalfPlane(poly, nx, ny, c);
    }
    if (poly.length < 3) continue;
    const areaDeg = ringArea(poly.map(([x, y]) => [x / scaleX, y]));
    if (areaDeg < 0.35) continue;
    if (!cellsByState.has(a.si)) cellsByState.set(a.si, []);
    cellsByState.get(a.si).push(poly.map(([x, y]) => [x / scaleX, y]));
  }

  const out = [];
  activeStates.forEach((s, si) => {
    const polys = cellsByState.get(si) || [];
    if (!polys.length) return;
    // Drop tiny secondary cells (<1.5 deg^2) to avoid detached microscopic slivers on label map.
    const big = polys.filter((r) => ringArea(r) >= 1.2);
    const use = big.length ? big : polys;
    out.push(
      feature(s.name, { role: s.role || 'rival', tint: s.tint || '#8b7355', anchor: s.anchor }, use)
    );
  });
  return out;
}

// ---------- 1. 史前 ----------
{
  // Schematic archaeological-culture distribution blobs (not states).
  const features = [
    feature('仰韶文化分布区', { role: 'rival', tint: '#c9834b', anchor: [110.7, 35.0] }, ellipseRing(110.5, 34.85, 2.7, 1.05, -8, 28)),
    feature('大汶口文化分布区', { role: 'rival', tint: '#8d7b55', anchor: [117.5, 35.3] }, ellipseRing(117.5, 35.15, 1.55, 1.35, 15, 24)),
    feature('良渚文化分布区', { role: 'rival', tint: '#6f9278', anchor: [120.1, 31.05] }, ellipseRing(120.0, 31.0, 1.25, 0.85, -12, 24)),
    feature('辽西红山文化', { role: 'neighbor', tint: '#7c8c78', anchor: [119.4, 42.0] }, ellipseRing(119.2, 42.1, 1.9, 0.9, 20, 20)),
    feature('江汉屈家岭文化', { role: 'neighbor', tint: '#7c8c78', anchor: [112.6, 30.8] }, ellipseRing(112.6, 30.8, 1.7, 0.85, 0, 20)),
  ];
  writeGeo('shiqian/s_shiqian_a.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '史前遗址与主要新石器考古文化分布（示意）',
      note: '考古文化分布圈只表示主要遗址与遗存的集中区域，边缘渐变的范围不等于政治疆界。元谋人、蓝田人、郧县人、北京人与山顶洞人等旧石器时代遗址见地图点位。坐标与年代均取约数。',
      polities: features.map((f) => f.id),
      prefectures: [],
      regions: [],
    },
    features,
  });
}

// ---------- 2. 夏 ----------
{
  // Textual core range: 豫西嵩山周围、伊洛河流域、颍河上游与晋西南（运城—临汾盆地）。
  const xiaRing = [
    [110.85, 34.55], [111.05, 35.35], [111.55, 35.95], [112.35, 36.05], [113.05, 35.55],
    [113.55, 34.95], [113.45, 34.25], [112.85, 33.8], [111.95, 33.65], [111.2, 33.95],
  ];
  const features = [
    feature('夏', { role: 'main', tint: '#a97b45', anchor: [112.3, 34.75] }, xiaRing),
    feature('东夷诸部', { role: 'neighbor', tint: '#8b9788', anchor: [118.3, 35.3] }, ellipseRing(118.3, 35.3, 1.8, 1.4, 10, 20)),
    feature('三苗诸部', { role: 'neighbor', tint: '#8b9788', anchor: [112.5, 29.8] }, ellipseRing(112.5, 29.8, 1.8, 0.9, 0, 20)),
    feature('先商部族', { role: 'neighbor', tint: '#8b9788', anchor: [115.9, 34.5] }, ellipseRing(115.9, 34.5, 1.0, 0.85, 0, 18)),
  ];
  writeGeo('xia/s_xia_a.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '夏代核心活动范围与文献所载都邑（示意）',
      note: '夏朝尚未发现当时的自证文字，疆域与都邑位置依后世文献与考古文化推定。色块仅表示统治中心大致范围，不画边界；阳城、斟鄩等先后都城在图上并列标出以便查阅，并非同时并存。',
      polities: features.map((f) => f.id),
      prefectures: [],
      regions: [],
    },
    features,
  });
}

// ---------- 3. 商 ----------
{
  const make = (key, caption, note, extra) => {
    const shangRing = [
      [111.1, 34.2], [111.6, 35.4], [112.7, 36.2], [114.6, 37.5], [116.3, 36.9], [118.1, 35.6],
      [117.6, 34.1], [116.4, 33.1], [114.3, 32.7], [112.1, 33.2], [111.2, 33.7],
    ];
    const features = [
      feature('商', { role: 'main', tint: '#9c6b3b', anchor: [114.3, 35.3] }, shangRing),
      feature('东夷方国', { role: 'neighbor', tint: '#8b9788', anchor: [119.2, 34.0] }, ellipseRing(119.2, 34.0, 1.1, 1.2, 0, 20)),
      feature('鬼方', { role: 'neighbor', tint: '#8b9788', anchor: [110.0, 38.2] }, ellipseRing(110.0, 38.2, 1.4, 0.9, 0, 18)),
      feature('古蜀（三星堆）', { role: 'neighbor', tint: '#8b9788', anchor: [104.2, 30.95] }, ellipseRing(104.2, 30.95, 1.2, 0.75, 0, 18)),
      ...extra,
    ];
    writeGeo(`shang/${key}.geojson`, {
      type: 'FeatureCollection',
      snapshot: {
        caption,
        note,
        polities: features.map((f) => f.id),
        prefectures: [],
        regions: [],
      },
      features,
    });
  };
  make(
    's_shang_a',
    '商前期（约前1600—约前1300）· 多次迁都的王权核心（示意）',
    '商朝前期屡迁都城（亳、嚣、相、邢、奄等），势力中心在黄河中下游今河南、河北南部与山东西部。盘庚迁殷的具体年份为夏商周断代工程推定的约数。色块为势力大致范围示意。',
    []
  );
  make(
    's_shang_b',
    '商后期（盘庚迁殷以后）· 殷墟王畿与周边方国（示意）',
    '盘庚迁殷后商朝相对稳定，晚商以殷（今安阳殷墟）为中心。西土的周（周原一带）、西北的鬼方、东方的东夷方国与巴蜀古蜀文明并存。势力范围为示意性近似。',
    [feature('周（周原）', { role: 'rival', tint: '#6c7f5e', anchor: [107.9, 34.25] }, ellipseRing(107.9, 34.25, 1.45, 0.85, 5, 20))]
  );
}

// ---------- 4. 西周（分封势力 Voronoi，王畿含镐京与洛邑两组种子） ----------
{
  const domain = [
    [105.0, 39.2], [112.0, 41.0], [119.0, 41.5], [122.5, 38.5], [120.5, 31.0],
    [115.0, 28.0], [108.0, 28.5], [104.0, 33.0],
  ];
  const westStates = STUDY_GEO.xizhouStates.map((s) => ({ ...s }));
  const politiesA = buildVoronoiPolities({ states: westStates, domainPoints: domain, lat0: 34 });
  writeGeo('xizhou/s_xizhou_a.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '西周主要封国与王畿方位示意（镐京、成周两大王畿）',
      note: '本图色块由都城与封国治所种子位置计算势力范围（Voronoi 示意分配），只用于理解周王畿与齐鲁燕晋宋等诸侯国的相对位置，不是历史疆界。秦邑仅为附庸小点，平王东迁后秦始列为诸侯。',
      polities: politiesA.map((f) => f.id),
      prefectures: [],
      regions: [],
    },
    features: politiesA,
  });
  // Late Western Zhou (841–771): reuse geometry of A, adjust label anchor note for 国人暴动后衰世.
  writeGeo('xizhou/s_xizhou_b.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '西周晚期（前841国人暴动后—前771犬戎灭周）',
      note: '前841年国人暴动后周厉王出奔、共和行政，王室威信衰落；前771年犬戎攻破镐京杀幽王，西周灭亡。封国色块沿用主要封国相对位置示意，非逐年实测边界。',
      polities: politiesA.map((f) => `s_xizhou_a/${f.id}`),
      prefectures: [],
      regions: [],
    },
    features: [],
  });
}

// ---------- 5. 春秋（四个阶段 Voronoi） ----------
{
  const domain = [
    [104.0, 40.5], [111.0, 42.2], [119.5, 42.0], [123.0, 38.5], [122.0, 28.5],
    [114.5, 24.5], [105.0, 25.5], [101.5, 31.5],
  ];
  const defs = STUDY_GEO.chunqiuPhases; // [{key, until, caption, note, states:[names]}]
  const allStates = STUDY_GEO.chunqiuStates;
  const byName = new Map(allStates.map((s) => [s.name, s]));
  const phaseEntries = [];
  defs.forEach((ph) => {
    const states = ph.states
      .map((n) => {
        const base = byName.get(n);
        if (!base) return null;
        const ov = (ph.overrides && ph.overrides[n]) || {};
        return { ...base, ...ov };
      })
      .filter(Boolean);
    const polities = buildVoronoiPolities({ states, domainPoints: domain, lat0: 33 });
    writeGeo(`chunqiu/${ph.key}.geojson`, {
      type: 'FeatureCollection',
      snapshot: {
        caption: ph.caption,
        note: ph.note,
        polities: polities.map((f) => f.id),
        prefectures: [],
        regions: [],
      },
      features: polities,
    });
    phaseEntries.push({ key: ph.key, snap: ph.key });
  });
  STUDY_GEO._chunqiuPhaseSummary = phaseEntries.map((p) => p.key);
}

// ---------- 6. 战国前475—前405过渡快照（晋合并韩赵魏形状，避免与邻界留缝） ----------
{
  const za = readGeo('zhanguo/s_zhanguo_a.geojson');
  const byId = new Map(za.features.map((f) => [f.id, f]));
  const han = byId.get('韩'), zhao = byId.get('赵'), wei = byId.get('魏');
  if (!han || !zhao || !wei) throw new Error('Expected local 韩/赵/魏 in s_zhanguo_a.geojson');
  const toPolygons = (geom) => (geom.type === 'MultiPolygon' ? geom.coordinates : [geom.coordinates]);
  const jinRings = [...toPolygons(han.geometry), ...toPolygons(zhao.geometry), ...toPolygons(wei.geometry)];
  const jin = {
    type: 'Feature',
    id: '晋',
    properties: { title: '晋', role: 'main', tint: '#7c5b3a', anchor: [112.2, 37.2] },
    geometry: { type: 'MultiPolygon', coordinates: jinRings },
  };
  const otherRefs = (za.snapshot.polities || [])
    .map((r) => (typeof r === 'string' ? r : r))
    .filter((r) => !['韩', '赵', '魏'].includes(r) && !/(?:韩|赵|魏)$/.test(String(r).split('/').pop() || ''));
  // Explicitly filter by resolved feature titles instead of brittle string match:
  const allTitles = (za.snapshot.polities || []).map((r) => String(r).split('/').pop());
  const polityRefs = [];
  (za.snapshot.polities || []).forEach((r, idx) => {
    const idPart = String(r).includes('/') ? String(r).split('/').slice(1).join('/') : r;
    if (['韩', '赵', '魏'].includes(idPart)) return;
    // In s_zhanguo_a polities, bare names refer to local features in s_zhanguo_a.
    polityRefs.push(String(r).includes('/') ? r : `s_zhanguo_a/${r}`);
  });
  const refs = ['晋', ...polityRefs];
  writeGeo('zhanguo/s_zhanguo_0.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '战国初期前段（前475—前404）· 晋国六卿主政与列国并立（示意）',
      note: '教材以公元前475年为战国开始；此时晋国内部韩、赵、魏三家大夫势力膨胀，前453年三家灭智氏后形成三家分晋格局，前403年周威烈王正式册命韩赵魏为诸侯。过渡阶段将韩赵魏三地合绘为“晋”，仅作分期衔接示意。',
      polities: refs,
      prefectures: [],
      regions: [],
    },
    features: [jin],
  });
}

// ---------- 7. 南北朝尾声 581—589（隋代北周 vs 陈） ----------
{
  const nf = readGeo('nanbei/s_nanbei_f.geojson');
  const bz = nf.features.find((f) => f.id === '北周');
  if (!bz) throw new Error('Expected local 北周 feature in s_nanbei_f.geojson');
  const sui = {
    type: 'Feature',
    id: '隋',
    properties: { ...bz.properties, title: '隋', role: 'main' },
    geometry: JSON.parse(JSON.stringify(bz.geometry)),
  };
  const qualify = (r) => (String(r).includes('/') ? r : `s_nanbei_f/${r}`);
  const polityRefs = (nf.snapshot.polities || []).map((r) => (r === '北周' ? '隋' : qualify(r)));
  writeGeo('nanbei/s_nanbei_g.geojson', {
    type: 'FeatureCollection',
    snapshot: {
      caption: '581 — 589 · 隋代北周与江南陈朝对峙（589隋灭陈）',
      note: '公元581年杨坚代周建隋（本图七上分支不另设隋朝时期，在南北朝末期展示581—589南北对峙）；589年隋军渡江灭陈，结束南北朝分裂局面，此为七上第四单元时间轴终点。',
      polities: polityRefs,
      prefectures: (nf.snapshot.prefectures || []).map(qualify),
      regions: (nf.snapshot.regions || []).map(qualify),
    },
    features: [sui],
  });
}

console.log('Early study GeoJSON snapshots written.');
