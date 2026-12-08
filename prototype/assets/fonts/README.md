# 内嵌字体

`build.cjs` 把这里的 woff2 以 base64 内联进 `index.html`，页面不发任何外部请求。

| 文件 | 来源 | 许可 |
|---|---|---|
| `barlow-condensed-700.woff2`、`barlow-condensed-800.woff2` | Barlow Condensed Bold / ExtraBold（google/fonts `ofl/barlowcondensed`），子集：基本拉丁、Latin-1、常用标点与箭头、− ≤ ≥ × | SIL OFL 1.1，见 `OFL-BarlowCondensed.txt` |
| `noto-sans-sc-800-subset.woff2` | Noto Sans SC 可变字体（google/fonts `ofl/notosanssc`）取 wght=800 实例，子集：`i18n.js` 与 `ui.js` 里出现的全部汉字和全角符号 | SIL OFL 1.1，见 `OFL-NotoSansSC.txt` |

中文文案新增了字，标题里那几个字会回落到系统字体（PingFang SC / Microsoft YaHei UI），不会缺字。要补进子集，用装了 `fonttools` 和 `brotli` 的 Python 重跑：

```sh
fonttools varLib.instancer 'NotoSansSC[wght].ttf' wght=800 -o noto800.ttf
pyftsubset noto800.ttf --text-file=zh.txt --flavor=woff2 --layout-features='' --output-file=noto-sans-sc-800-subset.woff2
```

`zh.txt` 是 `i18n.js` + `ui.js` 里码位大于 U+2E80 的字符，再加间隔号「·」（U+00B7，人名里用），去重。
