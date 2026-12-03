# 英文版数据翻译规格（EN Data Translation Spec）

## 目标
为 AREA-372 补齐 `data/en/*.json`，使语言切换成英文时**整站界面与档案全部为英文**，切回中文时完全恢复，且互不污染。

## 只改这些文件
- 只写 `data/en/<name>.json`
- **绝对不要**改 `data/*.json`（中文源）、`assets/`、`*.html`
- 源文件读 `data/<name>.json`，输出到 `data/en/<name>.json`，**结构、键名、数组顺序必须完全一致**

## 翻译什么 / 不翻译什么

### 翻译（正文类字段）
| 字段 | 说明 |
|---|---|
| `zh` | 该条目的**英文标题**（不是保留中文） |
| `en` | 该条目的英文标题**全大写**（它在界面上是副标题小字） |
| `text` / `desc` / `body` / `summary` / `measure` / `risk` / `note` / `lead` / `statement` / `finalWord` / `deniedNote` / `headerNote` / `warning` / `caution` | 全部译为英文 |
| `k`（basic 的标签） | 译为英文标签 |
| `v`（basic 的值） | 值里的中文译成英文；纯代号/数字/V 编号保持 |
| `items`（zones 内的字符串数组） | 译为英文 |
| `title` / `subtitle` / `badge` | 译；`badge` 里的 `RELEASE 1.5` 这类保持 |
| `msgs[].x`（聊天记录正文） | 译为英文 |
| `log`（scene 日志行） | 译为英文，**保留 `<b>` 标签** |
| `welcome` | 译为英文，≤ 60 个英文单词长度内 |
| `name` / `dept` / `displayEn` 等账号字段 | 见下方「账号」 |
| `motto` / `slogan` / `sloganEn` | `slogan` 译英文，`sloganEn` 已是英文保持 |

### 绝对不要动（逐字保留）
- 所有 `id` / `code` / `fileNo` / `keys` / `href` / `accent` / `lv` / `cls` / `era` / `sigil` / `faction` / `tabs` / `name`（如果是 SCP 编号）
- 数字、日期、`20██`、`195█`、`H-17`、`B-07`、`M-17`
- **遮蔽符 `█`**（保数量不保内容，整段照抄）
- 专有名词与代号：`AREA-372`、`SCP-682`、`TUC-25`、`MTF`、`O5`、`Omega-1`、`IS-12`、`SEC-02`、`FIN-03`、`PR-11`、`ARM-06`、`ENG-02`、`NET-01`、`DARL`、`K-96`、`SCP-vein-572`、`GOC`、`UIU`、`CI`、`COTSK`、`SKP`、`GRU-P`、`AR`
- 颜色值、URL、`b23.tv` 链接

### 账号（site.json）
- `display`：保留中文姓名不译？**不**——英文界面下应为英文职务名，例如「设施主管」→`Facility Director`，「清洁工」→`Janitor`
- `displayEn`：保持全大写英文
- `dept` 译英文，`deptEn` 已有英文保持
- `scene.title` / `scene.sub` 已是全大写英文，保持不动；`scene.log` 译为英文（保留 `<b>`）
- `welcome` 译英文（第二人称，≤ 40 词）
- `sigil` / `accent` / `clearance` / `keys` / `faction` / `tabs` 一律不动

## 已经是英文的地方（重点：不要"翻译回去"）
站内本来就有大量英文元素，它们在中文界面里也是英文，英文界面应保持原样：

- 状态行：`TOTAL FAILURE`、`CRITICAL`、`LOCKED`、`BUILD 372.x`
- 界面术语：`TERMINAL`、`FACILITY`、`CONTAINMENT`、`INCIDENTS`、`TASK FORCES`、`SEARCH`
- 等级名：`Safe`、`Euclid`、`Keter`、`Thaumiel`、`Apollyon`
- 单位与符号：`L-0`～`L-6`、`∞`、`█`
- 品牌：`SCP FOUNDATION`、`AREA-372`、`Takal Underground Complex`
- 已存在的英文名：SCP 项目的 `en` 字段（如 `Hard-to-Destroy Reptile`）——这些**不要改写**，只在需要时把 `zh` 换成对应英文标题

## 文风
- 基金会档案腔：冷静、公文、克制，不用口语，不用感叹号
- 不添加原文没有的信息，不删原文信息
- 中文里的「」引号译成英文双引号 `"` 
- 省略号 `……` 译成 `...`
- 中文分号、顿号按英文习惯改写

## 自检（必须做）
1. `python3 -c "import json;json.load(open('data/en/<name>.json'))"` 通过
2. 键集合与中文源完全一致（写个脚本对比，键路径逐层比对，数组长度一致）
3. 抽样检查：随机抽 5 处，确认没有残留中文（`█` 除外）
4. 完成后回报：文件名、条目数、是否 100% 覆盖、有无拿不准的专有名词