# 前沿竞局 · AGI Frontier

2–4 家 AI 公司围桌竞标。你看中的研究员也许能抢下下一道能力里程碑，但多叫一次价，可能就要卖掉一张手牌才能开训；算力投进训练越多，留给推理赚钱的就越少。第一个拿到 100 AGI 的公司还得等到事件骰落定。前沿模型一旦失控，所有玩家一起输。

## 开始试玩

下载仓库并用浏览器打开 [prototype/index.html](prototype/index.html)。页面内嵌了规则和美术，双击即可离线运行。开局选一家公司和 1–3 个电脑对手。右上角齿轮可切换中文 / English、调速度、开新局。手机竖屏可玩，整页上下滚动；资源小牌点一下可看完整说明。浏览器允许本地存储时会自动续局并记住语言。

[阅读游戏设计文档](docs/design.md)，了解屏幕布局、四个阶段、拍卖、组队训练、难题库、合同与融资、AGI 记账和共同风险。

## 构建与平衡测试

需要 Node.js 20 或更高版本。下面的命令均从仓库根目录运行，无需安装依赖。

```sh
node prototype/build.cjs
node --test prototype/engine.test.cjs
node prototype/simulate.cjs 240 4 100
```

模拟参数依次是局数、公司数和起始种子。模拟器与网页共用规则和电脑策略，按种子轮换公司与座位。输出包括各公司和各国家的出场次数、获胜次数与胜率，灭世局数、到第 14 轮判胜的局数、未完成局数和平均轮数。可用第四个参数传入本地 JSON 文件覆盖 `engine.js` 里 `C` 的平衡参数，例如 `{"cash":14,"publish":2}`。对照实验请使用相同的阵容规模、局数和种子。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `docs/design.md` | 当前玩法、桌面布局和待验证的平衡问题 |
| `prototype/engine.js` | 纯逻辑规则引擎、种子随机数、电脑策略；只输出 id 和参数 |
| `prototype/i18n.js` | 全部文字的中英对照表 |
| `prototype/engine.test.cjs`、`prototype/simulate.cjs` | 规则回归测试和批量对局 |
| `prototype/page.tpl`、`prototype/ui.js`、`prototype/style.css` | 页面骨架与图标、阶段舞台界面、样式（含手机竖屏、横屏） |
| `prototype/assets/` | 四张人才肖像图集（每张 3×2，共 24 人，JPEG 质量 82） |
| `prototype/assets/fonts/` | 内嵌字体子集（Barlow Condensed、Noto Sans SC 800，SIL OFL 1.1），来源、许可与重做子集的命令见其中的 README |
| `prototype/build.cjs`、`prototype/index.html` | 离线打包脚本及可直接打开的试玩版 |
