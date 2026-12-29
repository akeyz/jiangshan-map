'use strict';

const { BASE_URL } = require('../config');
const { escHtml, fmtPersonSpanZh, dedupeConsecutive, buildMapHref } = require('../runtime');
const {
  renderSharedHead,
  renderTopHeader,
  hasTocSidebar,
  renderTocSidebar,
  renderTableFilterBar,
  renderFooter,
} = require('../layout');

const PERSON_ERA_BUCKETS = [
  {
    id: 'sec-era-xianqin',
    tableId: 'tbl-persons-xianqin',
    title: '二、先秦时期（夏商西周·春秋战国）',
    dynastyKeys: ['shiqian', 'xia', 'shang', 'xizhou', 'chunqiu', 'zhanguo'],
  },
  {
    id: 'sec-era-qinhan',
    tableId: 'tbl-persons-qinhan',
    title: '三、秦汉时期',
    dynastyKeys: ['qin', 'xihan', 'donghan'],
  },
  {
    id: 'sec-era-weijin',
    tableId: 'tbl-persons-weijin',
    title: '四、三国两晋南北朝时期',
    dynastyKeys: ['sanguo', 'xijin', 'dongjin', 'nanbei'],
  },
];

function renderPersonTable(tableId, rowsHtml) {
  return `        <div class="table-wrap">
          <table id="${escHtml(tableId)}" class="data-table tbl-persons-list">
            <thead>
              <tr>
                <th>人物</th>
                <th>代表足迹</th>
              </tr>
            </thead>
            <tbody>
${rowsHtml}
            </tbody>
          </table>
        </div>`;
}

function buildPersonsIndexPage({
  journeys,
  personProfileByKey = new Map(),
  personMonographItems,
  directoryOnlyPersons,
  allDynasties,
  assetHashes,
  lang = 'zh',
  mapBase = '../',
}) {
  const canonicalUrl = `${BASE_URL}/topics/persons.html`;
  const dynTitleMap = new Map(allDynasties.map((d) => [d.key, d.title]));

  const curatedItems = [
    ...journeys.map((j) => {
      const stops = j.stops || [];
      const cleanSpanZh = j.spanZh.replace(/[（）()]/g, ' ').trim();
      const uniqueStops = dedupeConsecutive(stops.map((s) => s.ancientZh));
      const sitesPreview = uniqueStops.slice(0, 5).join(' → ');
      const prof = personProfileByKey.get(j.key);
      const dynKey = (prof && prof.dynastyKey) || j.dynastyKey || '';
      const dynTitle = dynKey ? dynTitleMap.get(dynKey) || '' : '';
      const searchExtras = [
        j.titleEn,
        dynTitle,
        (prof && prof.en) || '',
        ...((prof && prof.aliases) || []),
      ]
        .filter(Boolean)
        .join(' ');
      return {
        badge: '精修行迹',
        badgeClass: 'is-curated',
        zh: j.titleZh,
        searchExtras,
        spanZh: cleanSpanZh,
        routeZh: `${sitesPreview}${uniqueStops.length > 5 ? ' …' : ''}`,
        topicHref: `journey-${j.key}.html`,
      };
    }),
    ...personMonographItems
      .filter((x) => x.profile.isRelic)
      .map((x) => {
        const { profile, meta, events } = x;
        const sites = dedupeConsecutive(events.map((ev) => ev.siteZh).filter(Boolean));
        const searchExtras = [profile.en, ...(profile.aliases || []), meta.dynastyTitle]
          .filter(Boolean)
          .join(' ');
        return {
          badge: '国器流转',
          badgeClass: 'is-relic',
          zh: profile.zh,
          searchExtras,
          spanZh: `${meta.dynastyTitle}（${meta.spanZh}）`,
          routeZh: `${sites.slice(0, 5).join(' → ')}${sites.length > 5 ? ' …' : ''}`,
          topicHref: `${meta.slug}.html`,
        };
      }),
  ];

  const standardMonographs = personMonographItems.filter((x) => !x.profile.isRelic);
  const totalDirectoryCount =
    journeys.length + personMonographItems.length + directoryOnlyPersons.length;

  const curatedRowsHtml = curatedItems
    .map(
      (item) => `            <tr data-search="${escHtml(item.searchExtras)}">
              <td><a href="${escHtml(item.topicHref)}"><strong>${escHtml(item.zh)}</strong></a><span class="person-type-badge ${item.badgeClass}">${escHtml(item.badge)}</span><br/><small>${escHtml(item.spanZh)}</small></td>
              <td>${escHtml(item.routeZh)}</td>
            </tr>`
    )
    .join('\n');

  const bucketByDynKey = new Map();
  const eraSections = PERSON_ERA_BUCKETS.map((b) => {
    const entry = { ...b, rows: [] };
    for (const dk of b.dynastyKeys) bucketByDynKey.set(dk, entry);
    return entry;
  });
  const fallbackBucket = eraSections[eraSections.length - 1];

  for (const { profile, meta } of standardMonographs) {
    const dk = profile.dynastyKey || meta.dynastyKey || '';
    const target = bucketByDynKey.get(dk) || fallbackBucket;
    const searchExtras = [profile.en, ...(profile.aliases || [])].filter(Boolean).join(' ');
    target.rows.push(`            <tr data-search="${escHtml(searchExtras)}">
              <td><a href="${escHtml(meta.slug)}.html"><strong>${escHtml(profile.zh)}</strong></a><span class="person-type-badge is-monograph">人物志</span><br/><small>${escHtml(meta.dynastyTitle)}（${escHtml(meta.spanZh)}）${profile.courtesyZh ? ` · ${escHtml(profile.courtesyZh)}` : ''}</small></td>
              <td>${escHtml(meta.descZh.replace(/^[^：]+：/, ''))}</td>
            </tr>`);
  }

  for (const { profile, sampleSitesZh } of directoryOnlyPersons) {
    const dk = profile.dynastyKey || '';
    const target = bucketByDynKey.get(dk) || fallbackBucket;
    const dynTitle = dynTitleMap.get(dk) || dk;
    const spanZh = fmtPersonSpanZh(profile);
    const mapHref = buildMapHref(`?person=${encodeURIComponent(profile.key)}`, { lang, base: mapBase });
    const aliasList =
      Array.isArray(profile.aliases) && profile.aliases.length ? profile.aliases.slice(0, 3).join('、') : '';
    const sitesText = sampleSitesZh || aliasList || '';
    const searchExtras = [profile.en, ...(profile.aliases || [])].filter(Boolean).join(' ');
    target.rows.push(`            <tr data-search="${escHtml(searchExtras)}">
              <td><a href="${escHtml(mapHref)}"><strong>${escHtml(profile.zh)}</strong></a><br/><small>${escHtml(dynTitle)}（${escHtml(spanZh)}）${profile.courtesyZh ? ` · ${escHtml(profile.courtesyZh)}` : ''}</small></td>
              <td>${escHtml(sitesText)}</td>
            </tr>`);
  }

  const nonEmptySections = eraSections.filter((sec) => sec.rows.length > 0);
  const tocItems = [
    { id: 'sec-curated', label: '一、精修行迹' },
    ...nonEmptySections.map((sec) => ({ id: sec.id, label: sec.title })),
  ];
  const allTableIds = ['tbl-persons-curated', ...nonEmptySections.map((sec) => sec.tableId)];
  const filterKey = allTableIds.join(',');
  const shellClass = hasTocSidebar(tocItems) ? 'page-shell has-toc' : 'page-shell';

  const eraSectionsHtml = nonEmptySections
    .map(
      (sec) => `      <section id="${escHtml(sec.id)}" class="section-card">
        <h2>${escHtml(sec.title)}</h2>
${renderPersonTable(sec.tableId, sec.rows.join('\n'))}
      </section>`
    )
    .join('\n\n');

  const pageTitle = `七上人物志总录（收录 ${totalDirectoryCount} 位历史人物） | 江山时序`;
  const pageDesc = `江山时序点人溯事历史人物志总录：汇总 ${curatedItems.length} 篇精修行迹、${standardMonographs.length} 篇核心历史人物独立时空图志，以及其余 ${directoryOnlyPersons.length} 位编年历史人物轨迹直达索引（共 ${totalDirectoryCount} 位）。`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pageTitle,
    description: pageDesc,
    url: canonicalUrl,
    inLanguage: 'zh-CN',
    isPartOf: {
      '@type': 'WebSite',
      name: '江山时序 · 中国历史地图',
      url: `${BASE_URL}/`,
    },
  };

  const html = `${renderSharedHead({
    title: pageTitle,
    description: pageDesc,
    keywords: [
      '中国历史人物地图',
      '历代人物志',
      '点人溯事',
      '历史人物生平轨迹',
      '双人同看',
      '传国玉玺流转',
      '江山时序',
    ],
    canonicalUrl,
    jsonLdObj: jsonLd,
    assetHashes,
    lang,
  })}
<body>
${renderTopHeader({ activeNav: 'persons', lang, mapBase })}
  <div class="${shellClass}">
${renderTocSidebar(tocItems)}
    <main class="main-col">
      <article class="hero-card">
        <h1>历代人物生平轨迹与国器流转志</h1>
        <p>收录历代精修行迹、传世国器与编年历史人物轨迹；标有「精修行迹」「人物志」的可查阅图文图志，其余人物直达交互舆图定位。</p>
      </article>

      <div class="directory-filter-card">
${renderTableFilterBar(filterKey, '按姓名、字号、朝代或足迹检索…', totalDirectoryCount, { force: true })}
        <p class="directory-filter-empty is-hidden" data-filter-empty="${escHtml(filterKey)}">未检索到匹配条目</p>
      </div>

      <section id="sec-curated" class="section-card">
        <h2>一、精修行迹与国器</h2>
${renderPersonTable('tbl-persons-curated', curatedRowsHtml)}
      </section>

${eraSectionsHtml}

${renderFooter(allDynasties, { showDynastyChips: false, lang, mapBase })}
    </main>
  </div>
</body>
</html>
`;

  return {
    filename: 'persons.html',
    html,
  };
}

module.exports = { buildPersonsIndexPage };
