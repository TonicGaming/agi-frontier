# 前沿竞局 · AGI Frontier

2–4 家 AI 公司围桌竞标。你看中的研究员也许能抢下下一道能力里程碑，但多叫一次价，可能就要卖掉一张手牌才能开训。第一个拿到 100 AGI 的公司还得等到事件骰落定。前沿模型一旦失控，所有玩家一起输。

## 开始试玩

下载仓库并用浏览器打开 [prototype/index.html](prototype/index.html)。页面内嵌了规则和美术，双击即可离线运行。开局可从 12 家公司中选 2–4 家，支持单人对电脑和同一设备轮流操作。手机建议横屏。浏览器允许本地存储时会自动续局。

[阅读游戏设计文档](docs/design.md)，了解四个阶段、竞拍与训练、计分和共同风险。

## 构建与平衡测试

需要 Node.js 20 或更高版本。下面的命令均从仓库根目录运行，无需安装依赖。

```sh
node prototype/build.cjs
node --test prototype/engine.test.cjs
node prototype/simulate.cjs 240 4 100
```

模拟参数依次是局数、公司数和起始种子。模拟器与网页共用规则和电脑策略，按种子轮换公司与座位。输出包括各公司出场与获胜次数、灭世局数、未完成局数和平均轮数。可用第四个参数传入本地 JSON 文件覆盖平衡参数，例如 `{"cash":16,"milestone":6}`。对照实验请使用相同的阵容规模、局数和种子。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `docs/design.md` | 当前玩法、桌面布局和待验证的平衡问题 |
| `prototype/engine.js` | 纯逻辑规则引擎、种子随机数、电脑策略 |
| `prototype/engine.test.cjs`、`prototype/simulate.cjs` | 规则回归测试和批量对局 |
| `prototype/page.tpl`、`prototype/table.js`、`prototype/table.css` | 桌面与手机界面 |
| `prototype/assets/` | 当前使用的两张人才肖像图集，共 12 人 |
| `prototype/identity.js`、`prototype/prints.js` | 公司标识、货币图标及程序绘制的卡面插画 |
| `prototype/build.cjs`、`prototype/index.html` | 离线打包脚本及可直接打开的试玩版 |
