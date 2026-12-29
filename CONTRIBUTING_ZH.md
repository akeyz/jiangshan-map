# 七上分支开发与数据维护说明（中文）

本仓库 `feature/study` 是仅面向初中历史七年级上册的简体中文改编分支。完整背景、范围与深链示例见 [README_ZH.md](README_ZH.md)。上游通用贡献指南中涉及唐诗宋词、明清疆域、多语言词典与 PR 自动守卫的部分不适用于本分支。

## 目录与数据流

- `js/map_data.js`：`window.DYNASTY_DATA`（13 个时期）与 `window.CORRIDOR_DATA`（8 条陆上长城/直道/丝路走廊）。可直接编辑文本后运行构建与校验。
- `js/lore_core.js`：帝王/周王纪年（`CHINESE_ERA_SPANS`）、保留的 9 处名关、人物索引、政权索引。
- `js/lore_detail.js`：地名辞典、地标事件、3 条精修行迹、名城题记、政权小传、`PERSON_DETAILS`（孔子等新增人物的显式 `stops`）。
- `data/atlas/`：疆域 GeoJSON 源文件；`data/atlas/index.json` 的 `order` 和 `boot` 控制打包顺序与首屏快照。`boot` 当前为 `['neighbors', 's_shiqian_a']`。
- `scripts/build_early_snapshots.js` + `data/study/early_geography.json`：生成早期示意 GeoJSON 的脚本与种子配置。**它是一次性生成器；源 GeoJSON 已提交在 `data/atlas/` 下。修改已有边界请直接改 GeoJSON 或调整脚本后重跑并接着用 `repair_topology` / 更新拓扑基线，避免把手工修复覆盖掉。**
- 所有运行时文本使用中文；界面锁定 `locale === 'zh'`，`_parseLangParam` 恒返回 `'zh'`。

## 修改数据后的固定步骤（按顺序串行执行，勿与写文件并行）

```bash
# 1. 若改了早期示意种子并需要重生成早期快照（谨慎：会覆盖早期目录 GeoJSON）：
# node scripts/build_early_snapshots.js

# 2. 重建疆域 VLQ 包、各朝代懒加载 chunk（js/snapshots/*.js）与 index.html 快照哈希
node scripts/build_atlas.js

# 3. 若改了大事标题/顺序，重建拼音索引（首次先 npm ci --prefix scripts/search-pinyin）
npm run build --prefix scripts/search-pinyin

# 4. 若改了出处，格式化出处并生成 js/milestone_sources.js
node scripts/audit_sources.js --fix

# 5. 生成中文静态专题图志并同步 index.html 目录与 sitemap.xml
node scripts/build_seo_topics.js

# 6. 同步 index.html 其余 JS/CSS 资源版本哈希
node scripts/sync_version.js

# 7. 一键运行七上校验（内含所有子检查）
node scripts/validate_atlas.js
```

本地预览：`python3 -m http.server 8000` 后访问 `http://localhost:8000/`。
