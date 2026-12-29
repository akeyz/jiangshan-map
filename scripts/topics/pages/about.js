'use strict';

const { BASE_URL } = require('../config');
const { escHtml, buildMapHref } = require('../runtime');
const {
  renderSharedHead,
  renderTopHeader,
  hasTocSidebar,
  renderTocSidebar,
  renderFooter,
} = require('../layout');

function kbd(text) {
  return `<kbd class="about-kbd">${escHtml(text)}</kbd>`;
}

function buildAboutPage({ dynasties, assetHashes, mapBase = '../' }) {
  const mHref = (q) => buildMapHref(q, { lang: 'zh', base: mapBase });
  const tocItems = [
    { id: 'sec-features', label: '一、七上复习功能' },
    { id: 'sec-controls', label: '二、快捷操作' },
    { id: 'sec-sharing', label: '三、分享与嵌入' },
    { id: 'sec-disclaimer', label: '四、数据与版权说明' },
  ];

  const features = [
    {
      title: '1. 覆盖七上全册时段：史前至南北朝',
      bodyHtml: '本分支为「江山时序」的初中历史七年级上册改编版，仅保留简体中文界面与七上范围：史前时期、夏、商、西周、春秋、战国、秦、西汉、东汉、三国、西晋、东晋十六国、南北朝（至589年隋灭陈）。去除了隋唐以后朝代、走廊和无关人物路线。',
      links: [
        { href: mHref('year=-8000'), label: '史前遗址分布' },
        { href: mHref('year=589'), label: '589年隋灭陈' },
      ],
    },
    {
      title: '2. 补充先秦遗址、夏都、殷墟与列国',
      bodyHtml: '新增了元谋人、蓝田人、郧县人、周口店、河姆渡、半坡、大汶口、良渚、陶寺等史前点位；补充阳城（王城岗）、二里头、亳、殷墟、镐京、洛邑、新郑、城濮、葵丘等夏商周春秋点位，并用种子点 Voronoi 势力球画出西周分封与春秋列国的相对位置示意。史前段滑块显示“距今约××年”标签，不把考古锚点误标成精确公元前纪年。',
      links: [
        { href: mHref('year=-1300&place=殷墟'), label: '盘庚迁殷与殷墟' },
        { href: mHref('year=-2070&place=阳城'), label: '夏朝建立与阳城' },
      ],
    },
    {
      title: '3. 点人溯事与事件沙盘',
      bodyHtml: '保留张骞、霍去病、诸葛亮3条精修行迹，新增依据《史记》逐站整理的孔子周游列国（11站）、老子（3站）、韩非、孙武轨迹，保留商鞅、秦始皇等按大事聚合的行迹；沙盘保留秦灭六国、楚汉之争、赤壁之战三场。',
      links: [
        { href: mHref('person=kongzi'), label: '孔子11站行迹' },
        { href: mHref('event=qintongyi'), label: '秦灭六国沙盘' },
        { href: mHref('person=zhangqian'), label: '张骞通西域' },
      ],
    },
    {
      title: '4. 小试限定在七上范围',
      bodyHtml: '「舆图寻址」只从七上保留时期的地名与名关中出题；带年份深链进入小试时会优先围绕当前时期出题。「看图断代」覆盖夏商至南北朝（不考史前百万年级尺度和隋唐以后朝代）。小试适合课堂热身，制度意义与思想主张仍需结合讲义背诵。',
      links: [{ href: mHref('year=-119&quiz=locate'), label: '开启七上小试' }],
    },
  ];

  const mainHtml = `      <article class="hero-card">
        <h1>关于「七上历史舆图」</h1>
        <p>本站是基于开源项目<strong>江山时序（Jiangshan Historical Atlas）</strong>裁剪与补充而成的初中历史七年级上册复习地图，仅使用简体中文，配合七年级上册知识点梳理讲义使用。</p>
      </article>

      <section id="sec-features" class="section-card">
        <h2>一、核心功能一览</h2>
        <div class="about-feature-grid">
${features
  .map(
    (f) => `          <article class="about-feature-card">
            <h3>${escHtml(f.title)}</h3>
            <p>${escHtml(f.bodyHtml)}</p>
            <div class="about-feature-links">
              ${f.links.map((l) => `<a href="${escHtml(l.href)}">${escHtml(l.label)}</a>`).join('')}
            </div>
          </article>`
  )
  .join('\n')}
        </div>
      </section>

      <section id="sec-controls" class="section-card">
        <h2>二、快捷操作</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>操作</th><th>功能</th></tr></thead>
            <tbody>
              <tr><td>${kbd('/')} 或 ${kbd('Ctrl + K')}</td><td>打开搜索框，输入“河姆渡”“二里头”“牧野”“孔子”“张骞”等即可跳转。</td></tr>
              <tr><td>${kbd('←')} / ${kbd('→')}</td><td>切换上一 / 下一历史阶段或编年大事节点；按住 ${kbd('Shift')} 步进 10 年。</td></tr>
              <tr><td>${kbd('Space')}</td><td>播放 / 暂停时间轴或人物行迹；播放栏可开启浏览器语音朗读纪年与大事标题。</td></tr>
              <tr><td>单击城池 / 双击地图</td><td>打开「点地溯源」卡片，查看该地保留时期内的沿革与史事（史前遗址点选会自动对齐对应距今年代标签）。</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="sec-sharing" class="section-card">
        <h2>三、深链与嵌入</h2>
        <p>支持 <code>?year=年份&amp;place=地名</code>、<code>?person=人物</code>、<code>?event=qintongyi|chuhan|chibi</code> 深链，以及 <code>&amp;embed=1</code> 嵌入模式（可加 <code>&amp;lock=1</code> 锁定年份）。本分支所有深链均指向本地部署地址（默认 <code>http://localhost:8000/</code>），不是上游官网地址。</p>
      </section>

      <section id="sec-disclaimer" class="section-card">
        <h2>四、数据来源、精确度与版权说明</h2>
        <p><strong>示意边界声明：</strong>地图上的夏、商势力色块，以及西周分封与春秋列国的 Voronoi 色块，均是根据文字四至描述或都邑种子点计算的示意范围，<strong>不是历史疆界测绘成果</strong>，不能直接当作精确国界背诵。史前考古文化色块只表示遗址与遗存集中分布区。夏、商诸王具体在位年份多无确切记载，盘庚迁殷（约前1300）、夏建立（约前2070）、商建立（约前1600）采用夏商周断代工程推定约数，并在界面标“约”；远古传说地点已明确标“传说”。</p>
        <p><strong>史料与坐标：</strong>新增先秦大事、人物行迹与出处经《史记》相关卷次原文核对（维基文库文本核对短语），王年纪年参考《史记·十二诸侯年表》与夏商周断代工程《夏商周年表》；史前与遗址坐标参考 Wikidata（CC0）、国家文物局/地方政府公开介绍与 Wikipedia 地理坐标。周王纪年自前1046年起按断代工程西周王年表与史记年表衔接，供纪年定位参考。</p>
        <p><strong>授权：</strong>上游代码与自绘数据遵循 GPL-3.0；郡/州/府级边界源自 CHGIS V6 与 Hartwell China Historical GIS，仅限非商业学术科普使用、不得再分发。本改编版保留上游链接与署名说明，不冒称上游官方站点。</p>
        <p><a href="https://github.com/DeanChensj/jiangshan-map" target="_blank" rel="noopener">上游项目仓库：DeanChensj/jiangshan-map</a></p>
      </section>`;

  const canonicalUrl = `${BASE_URL}/topics/about.html`;
  const pageTitle = '关于七上历史舆图 · 功能说明、数据来源与授权';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: pageTitle,
    inLanguage: 'zh-CN',
    url: canonicalUrl,
  };
  const shellClass = hasTocSidebar(tocItems) ? 'page-shell has-toc' : 'page-shell';
  const html = `${renderSharedHead({
    title: pageTitle,
    description: '七年级上册历史地图改编版的覆盖范围、先秦补充数据说明、纪年与势力范围精确度声明及授权信息。',
    keywords: ['七年级上册历史', '历史地图说明', '数据来源'],
    canonicalUrl,
    jsonLdObj: jsonLd,
    assetHashes,
    lang: 'zh',
    alternateLinks: [{ hreflang: 'zh-CN', href: canonicalUrl }],
  })}
<body>
${renderTopHeader({ activeNav: 'about', lang: 'zh', mapBase })}
  <div class="${shellClass}">
${renderTocSidebar(tocItems, '', { heading: '本页目录', ariaLabel: '关于页目录' })}
    <main class="main-col">
${mainHtml}
${renderFooter(dynasties, { showDynastyChips: false, lang: 'zh', mapBase })}
    </main>
  </div>
</body>
</html>`;
  return { filename: 'about.html', html };
}

module.exports = { buildAboutPage };
