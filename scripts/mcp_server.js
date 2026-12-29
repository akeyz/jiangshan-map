#!/usr/bin/env node
/**
 * Zero-Dependency Model Context Protocol (MCP) Server for Jiangshan Historical Atlas (江山时序)
 *
 * Speaks standard MCP JSON-RPC 2.0 over stdio.
 * Exposes 3 tools for Claude Desktop, Cursor, Windsurf, Gemini CLI, and MCP clients:
 *   1. `inspect_place`  — Query historical polity, prefecture, 2,400-year lore & deep-link URL for (year, place)
 *   2. `inspect_person` — Query a historical figure or monarch's spatio-temporal chronicle & deep-link URL
 *   3. `search_atlas`   — Quick search across cities, passes, landmarks, figures, eras, and events
 */
'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const vm = require('vm');
const { CONTROLLER_SCRIPTS } = require('./sync_version');
const { loadJourneySources } = require('./journey_sources');

const ROOT = path.resolve(__dirname, '..');
const JS_DIR = path.join(ROOT, 'js');

function createMcpRuntime() {
  const sandbox = {
    window: {},
    addEventListener: () => {},
    document: {
      addEventListener: () => {},
      getElementById: () => null,
      querySelectorAll: () => [],
      documentElement: { lang: 'zh-CN' },
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    history: { replaceState: () => {} },
    location: {
      origin: 'http://localhost:8000',
      pathname: '/',
      search: '',
      hash: '',
    },
    navigator: { language: 'zh-CN' },
    performance: { now: () => 0 },
    requestAnimationFrame: () => {},
    URLSearchParams,
    setTimeout,
    clearTimeout,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);

  for (const file of [
    'china_geo_data.js',
    'atlas_boot.js',
    'atlas_snapshots.js',
    'map_data.js',
    'lore_core.js',
    'lore_detail.js',
    'event_pinyin.js',
    'i18n_dict.js',
    'zh_hant.js',
    ...CONTROLLER_SCRIPTS.map((rel) => path.basename(rel)),
  ]) {
    const code = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
  }

  const ControllerClass = sandbox.HistoricalAtlasController;
  const dynasties = sandbox.DYNASTY_DATA;
  const ctrl = Object.create(ControllerClass.prototype);
  Object.assign(ctrl, {
    dynasties,
    provinces: sandbox.PROVINCE_OUTLINES || [],
    corridors: sandbox.CORRIDOR_DATA || [],
    snapshots: sandbox.ATLAS_SNAPSHOTS || {},
    locale: 'zh',
    year: dynasties[0].focusYear,
    dynastyIdx: 0,
    minYear: dynasties[0].fromYear,
    maxYear: dynasties[dynasties.length - 1].toYear,
    camera: { x: 0, y: 0, w: 1000, h: 700, zoom: 1 },
    projector: new sandbox.MercatorProjector(1000, 700, {
      west: 66,
      east: 142,
      south: 14,
      north: 55,
    }),
    _fullSnapshotsLoaded: true,
    _loreDetailLoaded: true,
    snapshotCache: {},
    searchIndex: null,
  });
  ctrl._setEnglishLocale(sandbox.EN_LOCALE || { dict: {} });
  ctrl._hydrateSnapshots();
  ctrl._initTimelineBands();
  return { ctrl, sandbox };
}

const MCP_TOOLS = [
  {
    name: 'inspect_place',
    description:
      'Query the historical and administrative context of a Chinese city, poem landmark, strategic pass, battlefield, or multi-stop route on the Grade 7 Volume 1 study atlas (Prehistory to Northern & Southern Dynasties, 589 CE, Simplified Chinese only). Returns the era/monarch label, regime, regions, nearest city/site remarks, and a local deep-link URL.',
    inputSchema: {
      type: 'object',
      properties: {
        year: {
          type: ['integer', 'string'],
          description:
            'Timeline year (no year 0). For 夏商西周春秋战国秦汉魏晋南北朝 use real BCE/CE years (-2070 to 589). Prehistory 史前 uses internal anchors (-9800 to -2300) and displays 距今 labels automatically.',
        },
        place: {
          type: 'string',
          description:
            'Canonical ancient/modern place name in Chinese, English, or Pinyin (e.g. "长安", "蓝关", "浔阳", "Chang\'an"), comma-separated route stops (e.g. "剑外,巴峡,巫峡,襄阳,洛阳"), or semicolon-separated converging routes (e.g. "许昌,江陵,赤壁;柴桑,樊口,赤壁").',
        },
        lang: {
          type: 'string',
          enum: ['zh'],
          description: 'Only zh (Simplified Chinese) is supported on this branch.',
        },
      },
      required: ['year', 'place'],
    },
  },
  {
    name: 'inspect_person',
    description:
      'Query Chinese historical figure chronicles (点人溯事, e.g. 孔子, 老子, 商鞅, 秦始皇, 张骞, 汉武帝, 曹操, 北魏孝文帝) and 3 storyline sandtables (?event= 沙盘点事溯局: qintongyi 秦灭六国, chuhan 楚汉之争, chibi 赤壁之战) in Grade 7 Volume 1 scope (Chinese only).',
    inputSchema: {
      type: 'object',
      properties: {
        person: {
          type: 'string',
          description:
            'Single figure/monarch (temple title or personal name, e.g. "kongzi", "孔子", "商鞅", "张骞", "曹操"), storyline key ("qintongyi", "chuhan", "chibi"), or comma-separated figures (e.g. "caocao,liubei,sunquan", "kongzi,laozi") in Chinese, English, or Pinyin.',
        },
        includeSources: {
          type: 'boolean',
          description: 'Include structured citations on sourced curated journey stops (default: false). In comparisons, these pertain to the displayed event text.',
        },
        stop: {
          type: 'integer',
          description: 'Optional 0-based stop index to focus on a specific life event.',
        },
        lang: {
          type: 'string',
          enum: ['zh'],
          description: 'Only zh (Simplified Chinese) is supported on this branch.',
        },
      },
      required: ['person'],
    },
  },
  {
    name: 'search_atlas',
    description:
      'Search the Grade 7 Volume 1 atlas across prehistoric sites, Xia-Shang-Zhou and Spring-Autumn cities/states, Qin-Han-WeiJin-NorthSouth dynasties places, storylines (秦灭六国/楚汉之争/赤壁之战), figures and milestones (Chinese only).',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Search keyword in Chinese, English, or Pinyin (e.g. "元谋人", "二里头", "牧野", "商鞅", "孔子", "张骞", "赤壁").',
        },
        limit: {
          type: 'integer',
          description: 'Maximum number of results to return (default: 8, max: 20).',
        },
        lang: {
          type: 'string',
          enum: ['zh', 'zh-tw', 'en'],
          description: 'Response language (default: "zh").',
        },
      },
      required: ['query'],
    },
  },
];

function normalizeLang(lang) {
  const raw = String(lang || 'zh').toLowerCase().trim();
  if (raw === 'en') return 'en';
  if (/^(zh-tw|zh_tw|tw|hk|zh-hk|zh-hant|hant)$/.test(raw)) return 'zh-tw';
  return 'zh';
}

function executeMcpTool(runtime, name, args = {}) {
  const { ctrl } = runtime;
  ctrl.locale = normalizeLang(args.lang);

  if (name === 'inspect_place') {
    if (args.year === undefined || args.year === null || args.year === '') {
      throw new Error('Missing required parameter: year');
    }
    if (!args.place || !String(args.place).trim()) {
      throw new Error('Missing required parameter: place');
    }
    const res = ctrl.inspect({
      year: args.year,
      place: String(args.place).trim(),
    });
    if (!res.coord && (!res.route || !res.route.length)) {
      throw new Error(
        `Could not resolve place "${args.place}" in the atlas gazetteer. Try a canonical ancient or modern city/landmark name.`
      );
    }
    return res;
  }

  if (name === 'inspect_person') {
    if (!args.person || !String(args.person).trim()) {
      throw new Error('Missing required parameter: person');
    }
    const res = ctrl.inspect({
      person: String(args.person).trim(),
      journeySources: args.includeSources === true
        ? (runtime.journeySources ??= loadJourneySources())
        : undefined,
      stop:
        args.stop !== undefined && args.stop !== null && args.stop !== ''
          ? args.stop
          : undefined,
    });
    if (!res.person) {
      throw new Error(
        `Could not resolve historical figure "${args.person}". Try a canonical name or key such as "sushi", "苏轼", "李白", "诸葛亮", or a monarch title.`
      );
    }
    return res;
  }

  if (name === 'search_atlas') {
    if (!args.query || !String(args.query).trim()) {
      throw new Error('Missing required parameter: query');
    }
    const maxHits = Math.max(1, Math.min(20, Number(args.limit) || 8));
    const hits = ctrl._queryQuickSearch(String(args.query).trim()).slice(0, maxHits);
    return {
      query: String(args.query).trim(),
      locale: ctrl.locale,
      count: hits.length,
      results: hits.map((h) => ({
        kind: h.kind,
        titleZh: ctrl.locale === 'zh-tw' ? ctrl._zh(h.titleZh) : h.titleZh,
        titleEn: h.titleEn,
        subZh: ctrl.locale === 'zh-tw' ? ctrl._zh(h.subZh || '') : h.subZh || '',
        subEn: h.subEn || '',
        year: h.year !== undefined ? h.year : h.dynasty ? h.dynasty.focusYear : undefined,
        dynasty: h.dynasty ? h.dynasty.key : undefined,
        personKey: h.personKey || undefined,
        storyKey: h.storyKey || undefined,
        polityKey: h.polityKey || undefined,
        isRelic: h.personProfile && h.personProfile.isRelic ? true : undefined,
        coord: h.coord || undefined,
      })),
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function handleJsonRpcRequest(runtime, msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  // Notifications have no id and expect no response
  if (id === undefined || id === null) {
    return null;
  }

  try {
    if (method === 'initialize') {
      const clientVersion = (params && params.protocolVersion) || '2024-11-05';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: clientVersion,
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: 'jiangshan-atlas-mcp',
            version: '1.6.0',
          },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS,
        },
      };
    }

    if (method === 'tools/call') {
      const toolName = params && params.name;
      const toolArgs = (params && params.arguments) || {};
      try {
        const data = executeMcpTool(runtime, toolName, toolArgs);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(data, null, 2),
              },
            ],
          },
        };
      } catch (toolErr) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [
              {
                type: 'text',
                text: String(toolErr && toolErr.message ? toolErr.message : toolErr),
              },
            ],
          },
        };
      }
    }

    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32601,
        message: `Method not found: ${method}`,
      },
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32603,
        message: String(err && err.message ? err.message : err),
      },
    };
  }
}

if (require.main === module) {
  let runtime = null;
  const ensureRuntime = () => {
    if (!runtime) runtime = createMcpRuntime();
    return runtime;
  };
  const rl = readline.createInterface({
    input: process.stdin,
    terminal: false,
  });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const resp = handleJsonRpcRequest(ensureRuntime(), msg);
      if (resp) {
        process.stdout.write(`${JSON.stringify(resp)}\n`);
      }
    } catch (_) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        })}\n`
      );
    }
  });
}

module.exports = {
  MCP_TOOLS,
  createMcpRuntime,
  executeMcpTool,
  handleJsonRpcRequest,
};
