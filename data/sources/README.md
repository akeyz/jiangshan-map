# data/sources · 史实出处说明（七上分支）

本目录给地图上的编年大事（`milestone:<dynasty>:<year>`）、定点史事（`event:<id>`）、行迹站点（`journey:<key>:<year>`）和人物小传（`person:<key>`）保存出处。**网站运行时只加载由它们生成的 `js/milestone_sources.js`**，不直接读取这里的 JSON。

## 文件

- `works.json`：书目字典（本分支只保留被引用的 33 部/种，含《史记》各篇、《资治通鉴》（仅限前403年以后）、考古与政府网站公开资料等）。
- `<朝代key>.json`：该时期大事与定点史事的出处。本分支时期文件为：`shiqian.json`、`xia.json`、`shang.json`、`xizhou.json`、`chunqiu.json`、`zhanguo.json`、`qin.json`、`xihan.json`、`donghan.json`、`sanguo.json`、`xijin.json`、`dongjin.json`、`nanbei.json`。
- `persons.json`、`journeys.json`：人物与行迹站点出处（含本分支新增的孔子、老子、韩非、孙武逐站出处）。
- `baseline.json`：上游原仓库旧记录中尚未附出处的历史欠账（114 条现存记录，只减不增）。

## 本分支特别规则

1. **前 403 年的事件绝不引用《资治通鉴》**（《资治通鉴》起于前 403 年三家分晋）。先秦用《史记》（夏本纪卷2、殷本纪卷3、周本纪卷4、十二诸侯年表卷14、各世家与列传）或考古/官方公开资料。
2. 夏、商无确切王年的事件与史前年代用约数、时期标签或非纪年锚点标注，界面显示“约”或 `yearLabel`（如“二里头文化（非纪年点）”），不伪造精确年份。
3. 新增大事与人物站点**必须附出处**，且卷次、引句要核对原文。本分支本次新增的《史记》引文已用维基文库对应卷次正文做短语匹配核验。
4. 改完后运行：

```bash
node scripts/audit_sources.js --fix    # 规范格式并重新生成 js/milestone_sources.js 及哈希
node scripts/audit_sources.js --check  # CI 检查
```

联网核对出处链接原文可用 `node scripts/check_sources.js xia shang xizhou chunqiu zhanguo`（非必需，速度受维基文库限速影响）。
