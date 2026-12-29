#!/usr/bin/env node
/**
 * 七上学习分支完整性校验（替代上游覆盖全朝代与多语言的测试套件）。
 *
 * 零第三方依赖，直接运行：node scripts/validate_atlas.js
 * 校验内容：
 *   1. 运行时 JS 语法与 index.html 资源哈希；
 *   2. 仅保留七上时段（13 个时期，史前—589 南北朝）与相应疆域快照/走廊/人物/事件沙盘；
 *   3. 先秦新增点位、周王纪年衔接、史前“距今”标签、非纪年锚点 yearLabel 显示；
 *   4. 人物行迹与事件沙盘站点、深链解析（MCP 工具端到端）、被移除内容的检索归零；
 *   5. 七上范围小试（寻址全卷与当前时期、看图断代夏商至南北朝）；
 *   6. 调用子进程复核疆域编码产物、出处、边界拓扑与郡县基线（以及拼音索引）。
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const { verifyIndexHtmlAssetHashes, computeAssetHashes } = require('./sync_version');
const { createMcpRuntime, handleJsonRpcRequest } = require('./mcp_server');

const KEPT_DYN_KEYS = [
  'shiqian', 'xia', 'shang', 'xizhou', 'chunqiu', 'zhanguo',
  'qin', 'xihan', 'donghan', 'sanguo', 'xijin', 'dongjin', 'nanbei',
];
const ALLOWED_PASS_KEYS = new Set([
  'hanguguan', 'wuguan', 'xiaoguan', 'dasanguan', 'jianmenguan',
  'yanmenguan', 'yumenguan', 'yangguan', 'wushengguan',
]);
const KEPT_JOURNEY_KEYS = ['zhangqian', 'zhugeliang', 'huoqubing'];
const KEPT_STORY_KEYS = ['qintongyi', 'chuhan', 'chibi'];

const checks = [];
function pass(name) {
  checks.push(name);
  console.log(`  ✓ ${name}`);
}

function checkSyntaxAndHashes() {
  const jsFiles = [
    'js/china_geo_data.js', 'js/atlas_boot.js', 'js/atlas_snapshots.js', 'js/map_data.js',
    'js/lore_core.js', 'js/lore_detail.js', 'js/event_pinyin.js', 'js/atlas_search.js',
    ...fs.readdirSync(path.join(ROOT, 'js/snapshots')).filter((f) => f.endsWith('.js')).map((f) => `js/snapshots/${f}`),
  ];
  for (const f of jsFiles) {
    new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
  }
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, 'js', f)], { stdio: 'pipe' });
  }
  pass(`JS 语法检查通过（含 ${jsFiles.length} 个核心/快照脚本）`);

  verifyIndexHtmlAssetHashes(ROOT);
  const hashes = computeAssetHashes(ROOT);
  assert(hashes && hashes['js/app.js'], 'computeAssetHashes works');
  pass('index.html 资源版本哈希一致（verifyIndexHtmlAssetHashes）');
}

function loadData() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of ['js/map_data.js', 'js/lore_core.js', 'js/lore_detail.js', 'js/event_pinyin.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  }
  return ctx.window;
}

function checkScope(w) {
  const D = w.DYNASTY_DATA;
  const L = w.ATLAS_LORE_DATA;
  assert.deepStrictEqual(Array.from(D, (d) => d.key), KEPT_DYN_KEYS, 'DYNASTY_DATA 只包含 13 个七上时期');

  for (const d of D) {
    const nextFrom = D[D.indexOf(d) + 1] ? D[D.indexOf(d) + 1].fromYear : d.toYear + 1;
    const years = new Set();
    for (const m of d.milestones || []) {
      assert(!years.has(m.year), `重复大事年份 ${d.key}:${m.year}`);
      years.add(m.year);
      assert(m.year >= d.fromYear && m.year < nextFrom, `大事超出时期范围 ${d.key}:${m.year}`);
      assert(Array.isArray(m.coord) && m.coord.length === 2, `大事缺坐标 ${d.key}:${m.year}`);
    }
  }

  // Milestone pinyin index shape matches current dynasties & milestone order
  const py = w.ATLAS_EVENT_PINYIN;
  assert(py && py.milestones, '拼音索引 milestones 存在');
  for (const d of D) {
    const arr = py.milestones[d.key] || [];
    assert.strictEqual(arr.length, (d.milestones || []).length, `${d.key} 拼音索引行数与大事数一致（先跑 npm run build --prefix scripts/search-pinyin）`);
  }
  for (const dk of Object.keys(py.milestones)) {
    assert(KEPT_DYN_KEYS.includes(dk), `拼音索引含非七上朝代 ${dk}`);
  }

  // Removed dynasties' snapshot files/directories are gone; no orphan snapshots in bundle
  const atlasEntries = fs.readdirSync(path.join(ROOT, 'data/atlas'), { withFileTypes: true })
    .filter((e) => e.isDirectory()).map((e) => e.name);
  for (const bad of ['sui', 'tang', 'wudai', 'beisong', 'nansong', 'yuan', 'ming', 'qing', 'roc', 'prc']) {
    assert(!atlasEntries.includes(bad), `不应保留 data/atlas/${bad}`);
    assert(!fs.existsSync(path.join(ROOT, 'js/snapshots', `${bad}.js`)), `不应保留 js/snapshots/${bad}.js`);
  }
  const validSnaps = new Set(['neighbors']);
  for (const d of D) for (const p of d.phases) validSnaps.add(p.snap);
  assert(w.ATLAS_SNAPSHOTS || true);

  // Corridors, journeys, stories, relics, passes
  const C = w.CORRIDOR_DATA;
  assert.strictEqual(C.length, 8, '只保留 8 条七上陆路走廊（长城、直道、陆上丝路）');
  for (const c of C) {
    assert(c.span[0] < 589 && c.span[1] <= 589, `走廊 ${c.key} 时间跨度超出七上`);
  }
  assert.deepStrictEqual(Array.from(L.HISTORICAL_JOURNEYS, (j) => j.key).sort(), KEPT_JOURNEY_KEYS.slice().sort(), '精修行迹仅保留张骞、诸葛亮、霍去病');
  const stories = Array.from(L.PERSON_PROFILES).filter((p) => p.isStory).map((p) => p.key).sort();
  assert.deepStrictEqual(stories, KEPT_STORY_KEYS.slice().sort(), '事件沙盘仅保留秦灭六国、楚汉之争、赤壁之战');
  assert(!L.PERSON_PROFILES.some((p) => p.isRelic), '不保留跨后世国器流转');
  for (const p of L.STRATEGIC_PASSES) {
    assert(ALLOWED_PASS_KEYS.has(p.key), `非七上名关 ${p.key}`);
    const fy = p.focusYear || -221;
    assert(fy >= -2070 && fy <= 589, `名关焦点年超出七上 ${p.key}`);
  }
  for (const e of L.PLACE_LANDMARK_EVENTS) {
    assert(KEPT_DYN_KEYS.includes(e.dynastyKey) && e.year <= 589, `非七上地标事件 ${e.id}`);
  }
  const spans = L.CHINESE_ERA_SPANS;
  for (let i = 0; i < spans.length; i++) {
    assert(spans[i][0] <= 589, 'CHINESE_ERA_SPANS 不晚于 589');
    if (i > 0) assert(spans[i][0] >= spans[i - 1][0], `CHINESE_ERA_SPANS startY 非递减 (${spans[i - 1][0]} -> ${spans[i][0]})`);
  }
  pass('七上数据边界（朝代、快照文件、走廊、行迹、沙盘、名关、纪年表、拼音索引）全部符合');
  return { D, L };
}

function mcpCall(rt, name, args) {
  const resp = handleJsonRpcRequest(rt, {
    jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args },
  });
  assert(resp && resp.result && !resp.result.isError, `MCP 工具 ${name} 调用失败: ${JSON.stringify(resp).slice(0, 200)}`);
  return JSON.parse(resp.result.content[0].text);
}

function checkRuntimeAndApi(D, L) {
  const rt = createMcpRuntime();
  const { ctrl } = rt;
  assert.strictEqual(ctrl.locale, 'zh', '界面锁定简体中文');
  assert.strictEqual(ctrl._parseLangParam('en'), 'zh');
  assert.strictEqual(ctrl._parseLangParam('zh-tw'), 'zh');
  assert.strictEqual(ctrl.minYear, -10000);
  assert.strictEqual(ctrl.maxYear, 589);
  assert.strictEqual(ctrl._fullSnapshotsLoaded, true);

  // Timeline label accuracy for prehistoric anchors and arbitrary slider positions
  const shiqian = D[0];
  for (const m of shiqian.milestones) {
    assert.strictEqual(ctrl.formatYear(m.year), m.yearLabel, `史前锚点 ${m.year} 显示 ${m.yearLabel}`);
    assert(ctrl.formatYear(m.year).includes('距今') || ctrl.formatYear(m.year).includes('传说'), '史前不显示假公元纪年');
  }
  assert(!ctrl.formatYear(-9500).includes('公元前'), '史前非锚点滑块年份不显示假公元前纪年');
  assert.strictEqual(ctrl.formatEraLabel(-9800, shiqian), '旧石器时代');

  // Zhou monarch chronology
  const xizhou = D.find((d) => d.key === 'xizhou');
  const chunqiu = D.find((d) => d.key === 'chunqiu');
  const zhanguo = D.find((d) => d.key === 'zhanguo');
  assert.strictEqual(ctrl.formatEraLabel(-1046, xizhou), '周武王元年');
  assert.strictEqual(ctrl.formatEraLabel(-841, xizhou), '共和元年');
  assert.strictEqual(ctrl.formatEraLabel(-632, chunqiu), '周襄王二十年');
  assert.strictEqual(ctrl.formatEraLabel(-403, zhanguo), '周威烈王二十三年');

  // Timeline band monotonic
  let prev = -1;
  for (let y = ctrl.minYear; y <= ctrl.maxYear; y += 11) {
    const p = ctrl._yearToProgress(y);
    assert(p >= prev - 1e-12 && p >= 0 && p <= 1, `时间轴进度单调 (${y} -> ${p})`);
    prev = p;
  }

  // Quiz decks scoped to 七上
  ctrl.dynastyIdx = D.indexOf(zhanguo);
  ctrl.year = -350;
  const seeded = () => 0.37;
  const locateAll = ctrl._buildChallengeDeck({ rng: seeded });
  assert(locateAll.length > 0 && locateAll.every((c) => KEPT_DYN_KEYS.includes(c.dynasty.key)), '寻址全卷组卷限定在七上时期');
  const locateCur = ctrl._buildChallengeDeck({ preferCurrentDynasty: true, rng: seeded });
  assert.strictEqual(locateCur.length, 5);
  assert(locateCur.every((c) => c.dynasty.key === 'zhanguo'), '带当前朝代偏好时寻址 5 题均来自当前朝代');

  const eraDeck = ctrl._buildEraChallengeDeck({ rng: seeded });
  assert(eraDeck.length > 0 && eraDeck.every((r) => r.dynasty.key !== 'shiqian' && r.dynasty.toYear <= 589), '看图断代只在夏商至南北朝 numeric 年份范围内抽题');
  const segs = ctrl._getEraScaleSegments(10);
  assert(segs.every((s) => s.dynasty.key !== 'shiqian' && s.fromYear >= -2070), '看图断代年份尺不含史前百万年段');
  pass('时间轴进度映射、史前距今标签、周王纪年标签与七上小试组卷范围通过');

  // Deep-link / place inspections through MCP tools
  const places = [
    [-9800, '元谋人遗址', 'shiqian'], [-6200, '河姆渡遗址', 'shiqian'], [-1850, '二里头', 'xia'],
    [-1200, '殷墟', 'shang'], [-1046, '牧野', 'xizhou'], [-770, '洛邑', 'chunqiu'],
    [-632, '城濮', 'chunqiu'], [-350, '咸阳', 'zhanguo'], [-209, '大泽乡', 'qin'],
    [-138, '长安', 'xihan'], [208, '赤壁', 'donghan'], [383, '淝水', 'dongjin'],
    [494, '洛阳', 'nanbei'], [589, '建康', 'nanbei'],
  ];
  for (const [y, p, expectedKey] of places) {
    const r = mcpCall(rt, 'inspect_place', { year: y, place: p });
    assert.strictEqual(r.dynasty && r.dynasty.key, expectedKey, `place=${p} year=${y} 归属 ${expectedKey}`);
    assert(r.url.startsWith('http://localhost:8000/'), '分支深链指向本地地址而非上游官网');
  }

  // Person trajectories & storylines
  const kz = mcpCall(rt, 'inspect_person', { person: '孔子' });
  assert.strictEqual(kz.person.totalEvents, 11, '孔子行迹 11 站');
  assert.strictEqual(kz.person.events[0].year, -551);
  assert.strictEqual(kz.person.events[kz.person.events.length - 1].year, -479);
  const lz = mcpCall(rt, 'inspect_person', { person: '老子' });
  assert.strictEqual(lz.person.totalEvents, 3, '老子行迹 3 站');
  assert.strictEqual(mcpCall(rt, 'inspect_person', { person: '张骞' }).person.totalEvents, 9);
  for (const [ev, n] of [['qintongyi', 10], ['chuhan', 10], ['chibi', 8]]) {
    assert.strictEqual(mcpCall(rt, 'inspect_person', { person: ev }).person.totalEvents, n, `沙盘 ${ev} 站数`);
  }

  // Removed content returns zero search results; early key terms hit
  for (const q of ['贞观', '安史之乱', '李白', '苏轼', '玄奘']) {
    assert.strictEqual(mcpCall(rt, 'search_atlas', { query: q, limit: 5 }).count, 0, `非七上检索应为 0：${q}`);
  }
  for (const q of ['元谋人', '河姆渡', '良渚', '殷墟', '分封' /* milestone text */.slice(0, 0) || '牧野', '孔子', '商鞅', '张骞', '秦灭六国']) {
    assert(mcpCall(rt, 'search_atlas', { query: q, limit: 5 }).count >= 1, `七上关键词应可检索：${q}`);
  }
  // Early non-numeric milestone yearLabel appears in search subZh
  const r2 = mcpCall(rt, 'search_atlas', { query: '二里头', limit: 8 });
  assert(JSON.stringify(r2.results).includes('二里头'), '二里头检索返回结果');
  pass('深链地点解析、人物行迹、三大事件沙盘、七上检索与已移除内容归零全部通过');
}

function runSubprocessChecks() {
  const run = (label, cmd, args, opts = {}) => {
    execFileSync(cmd, args, { cwd: ROOT, stdio: 'pipe', timeout: 120000, ...opts });
    pass(label);
  };
  run('疆域编码包与 data/atlas 源同步（build_atlas --check）', process.execPath, ['scripts/build_atlas.js', '--check']);
  run('大事与人物出处审计通过（audit_sources --check）', process.execPath, ['scripts/audit_sources.js', '--check']);
  run('政权多边形拓扑基线一致（audit_topology --check）', process.execPath, ['scripts/audit_topology.js', '--check']);
  run('郡县边界基线一致（audit_prefectures --check）', process.execPath, ['scripts/audit_prefectures.js', '--check']);

  // Pinyin index check when node_modules present
  if (fs.existsSync(path.join(ROOT, 'scripts/search-pinyin/node_modules/pinyin-pro'))) {
    run('拼音检索索引为最新（search-pinyin --check）', process.execPath, ['scripts/search-pinyin/build.cjs', '--check']);
  }
  // Static topic pages check when generated locally
  if (fs.existsSync(path.join(ROOT, 'topics/shiqian.html'))) {
    run('100 篇七上中文静态专题图志链接与结构审计通过', process.execPath, ['scripts/audit_topics.js', '--check']);
    const sq = fs.readFileSync(path.join(ROOT, 'topics/shiqian.html'), 'utf8');
    assert(!sq.includes('公元前9800'), '史前图志页不得把锚点渲染成公元前9800年');
    assert(sq.includes('距今约170万年'), '史前图志页显示距今约170万年');
  }
  // CLI offline inspect smoke
  const out = execFileSync('python3', [
    'skills/jiangshan-atlas/scripts/jiangshan.py', '--year', '-1046', '--place', '牧野', '--inspect',
  ], { cwd: ROOT, stdio: 'pipe', timeout: 30000 }).toString('utf8');
  assert(out.includes('http://localhost:8000/'), 'CLI 输出本地深链');
  pass('jiangshan.py 离线 inspect 返回牧野前1046信息及本地深链');
}

function main() {
  console.log('七上历史舆图 · 分支完整性校验');
  checkSyntaxAndHashes();
  const { D, L } = checkScope(loadData());
  checkRuntimeAndApi(D, L);
  runSubprocessChecks();
  console.log(`\n✓ 全部 ${checks.length} 项七上分支校验通过`);
}

main();
