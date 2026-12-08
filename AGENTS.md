# 前沿竞局

AI 公司竞标桌游。先读 README.md 和 docs/design.md。在 prototype/ 内修改代码，美术文件放入 prototype/assets/。engine.js 供网页和模拟器共用，保持无 DOM 和可确定性重放；界面在 ui.js 和 style.css，page.tpl 是页面骨架和图标。

从仓库根目录运行 node --test prototype/engine.test.cjs。修改源码或资源后运行 node prototype/build.cjs 并一并提交 prototype/index.html。浏览器打开该文件即可试玩。修改平衡参数时用 node prototype/simulate.cjs 240 N 100（N 取 2、3、4）对比相同种子。

TODO：用真人试玩验证首轮资源预算和灭世频率。
