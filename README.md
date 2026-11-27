# 六爻摇卦小组件 · Liuyao Casting Widget

一个 **130×130px** 的方块小卡片，点一下摇三枚铜钱、落一爻，点六下出一个完整的卦，同时给出**本卦与变卦**。

为博客侧边栏「四宫格」这类小格子设计，无依赖、无框架、单文件即可运行。

> **本文简介由 AIGC 生成**
> 本 README 的说明文字部分（含本段）为人工智能生成内容（AIGC），经人工校对后发布。代码本身为人工编写与调试。

---

## 效果

三张实拍截图（均为 130×130 组件在博客侧边栏中的真实显示）：

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-initial.png" width="180" alt="初始态：三枚铜钱与点击摇卦"><br>
      <sub><b>① 初始态</b><br>三枚铜钱 +「点击摇卦」</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-casting.png" width="180" alt="摇卦中：已落五爻"><br>
      <sub><b>② 摇卦中</b><br>已落五爻，「第 5 爻 · 少阳」</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-result.png" width="180" alt="成卦：水泽节 静卦"><br>
      <sub><b>③ 成卦</b><br>水泽节 · 静卦 · 六爻不动</sub>
    </td>
  </tr>
</table>

顶部一行是起卦日的干支与旬空（图中为「丙午日 · 空寅卯」）。每点一次，铜钱翻转落定，自初爻向上一爻；满六爻后铜钱淡出，顶部显示卦名。

- **有动爻**：顶部左本卦、右变卦，中间 `→`；爻线收窄为左右两列，动爻用朱砂红标出；底部「动 初 三 五 · 3爻变」
- **静卦**（如图 ③）：卦名居中单列，底部「静卦 · 六爻不动」，不显示变卦

## 快速开始

直接双击 `demo.html` 即可在浏览器中运行（单文件，样式与脚本已内联）。

## 嵌入到自己的页面

组件由三部分组成，按需引入：

| 文件 | 作用 |
| --- | --- |
| `src/liuyao-card.html` | 结构（SVG 画布） |
| `src/liuyao-card.css` | 样式（含暗色模式） |
| `src/liuyao-card.js` | 摇卦逻辑与 64 卦名 |

```html
<link rel="stylesheet" href="liuyao-card.css">

<!-- 结构：放在你的容器里即可 -->
<div class="your-card-box">
  <!-- 粘贴 src/liuyao-card.html 的内容 -->
</div>

<script src="liuyao-card.js"></script>
```

脚本会自行初始化，兼容两种结构：

```js
// ① 博客卡片内：.mm-liuyao > .quick-card-body > .lyw
// ② 独立页面：直接就是 .lyw
var root = document.querySelector('.mm-liuyao .lyw') || document.querySelector('.lyw');
```

### 尺寸说明

- 组件本体是 **130×130**（内部 SVG 使用 `viewBox="0 0 130 130"` 的 130 单位坐标系）
- 嵌入时若外层容器是 `137×137` 这类格子，把 `.lyw` 的宽高设为 `100%` 即可等比铺满，字号会随格子等比放大
- 所有内部坐标（卦名、六爻、铜钱、提示）集中在脚本顶部的常量里，改版式只需动这一处：

```js
var TOP_Y = 39.5, STEP = 8.2, COUNT = 6;   // 上爻 39.5，初爻 80.5
var COIN_Y = 101, COIN_R = 5.8, COIN_GAP = 16.6;
function rowY(i){ return TOP_Y + (COUNT - 1 - i) * STEP; }
```

## 起卦规则

完全遵循传统铜钱摇卦的计数方式，**不是随机抽卦**：

| 三枚铜钱 | 合计 | 名称 | 阴阳 | 动静 |
| --- | --- | --- | --- | --- |
| 字 字 字 | 6 | 老阴 | 阴 | **动**（变阳） |
| 字 字 背 | 7 | 少阳 | 阳 | 静 |
| 字 背 背 | 8 | 少阴 | 阴 | 静 |
| 背 背 背 | 9 | 老阳 | 阳 | **动**（变阴） |

- 字面记 2、背面记 3，三枚相加得 6/7/8/9
- 六爻自**初爻**向上生成，第 6 次点击完成上爻
- 动爻取反即得变卦；六爻皆静则不显示变卦
- 64 卦名由**八宫卦序**推导（8 个纯卦 × 8 步变爻），非硬编码表

## 兼容性

- 无依赖：不使用任何框架、构建工具或外部字体
- 现代浏览器均可运行（ES5 语法 + SVG + CSS 变量）
- 支持键盘操作（`空格` / `回车`）
- 尊重 `prefers-reduced-motion`，关闭动画
- 暗色模式：随宿主页面的 `[data-theme='dark']` 自动切换配色
- 快速连点会排队，最多只凑满六爻，不会摇出第 7 爻

## 目录结构

```
.
├── demo.html                       # 单文件演示（双击即可运行）
├── src/
│   ├── liuyao-card.html            # 结构片段
│   ├── liuyao-card.css             # 样式
│   └── liuyao-card.js              # 逻辑
├── docs/
│   └── screenshots/
│       ├── 01-initial.png          # 初始态
│       ├── 02-casting.png          # 摇卦中
│       └── 03-result.png           # 成卦
├── LICENSE
└── README.md
```

## 说明

- 组件只负责「摇卦 → 出卦名与爻象」，**不含排盘明细**（纳甲、六亲、六神、世应、伏神、月令旺衰等）。130px 的格子里放不下这些内容，是刻意的取舍。
- 起卦日的干支与旬空按本地日期计算，用于标注起卦时间。
- 摇卦使用 `Math.random()`，属数学随机，不等同于物理掷币；若需要可换成 `crypto.getRandomValues`。

## License

[MIT](LICENSE)
