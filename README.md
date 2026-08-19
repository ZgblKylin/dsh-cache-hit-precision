# dsh-cache-hit-precision

把对话框下方用量提示（stats line）里的「缓存命中」百分比显示为两位小数，
并封顶 99.99% —— 永远不会显示 100%。

## 功能

- 缓存命中百分比由整数值改为两位小数（如 `89.56%`）。数字来自与官方
  stats line 完全相同的 durable token 用量投影（`tokenUsage`），只提升
  显示精度，不改动计费口径。
- 显示值四舍五入到两位小数后封顶 `99.99%`：完全命中（或四舍五入到
  100%）的会话显示 `99.99%`，不会出现 `100%`。
- 中英文文案（`缓存命中 x%` / `Cache hit x%`）都保留原有标签，只替换
  数字。
- 行内容过长被截断时，原生 hover 提示里的完整行文本同样被改写，两个
  位置永远一致。

## 合规性说明

本插件改写的是官方 `@deepseek-ai/dsh-client-ui-conversation` 的 StatsLine
渲染文本。官方对插件作者提供的组合途径是 slot 系统（`ctx.slots.register`
注册到 `conversation.composer.dock` 槽位），**不存在**"就地改写官方 stats
line 文本"的官方接缝。

原位只提升精度、保留官方行其余内容是本插件的设计目的，因此这里采用
`MutationObserver` 对渲染后的 DOM 做文本级改写——这是对官方渲染实现细节
（组 span 结构、`data-slot` 锚点、zh/en 文案、tooltip 气泡）的非规范依赖，
不是官方支持的扩展点，不保证随上游版本持续有效。

## 机制

浏览器半（`src/client`）只做两件事：

1. 通过客户端运行时的公开 `ctx.sessions` 面读取当前会话的
   `tokenUsage` 投影（`uncachedInputTokens + cacheReadTokens +
   cacheWriteTokens` 为分母，与官方 `StatsLine` 口径一致），计算两位
   小数百分比。
2. 用 `MutationObserver` 盯着 composer dock 槽位锚点
   `[data-slot="conversation.composer.dock"]`，把官方 stats line 中
   `缓存命中 <n>%` / `Cache hit <n>%` 分组 span 的数字，以及原生
   hover 提示（截断时显示完整行文本的 `[role="tooltip"]` 气泡）里同一
   段的数字，一并改写为上面的值。只动叶子节点，父节点结构保持不变；所有
   写入都由 ledger 记录，插件 fiber 销毁时恢复原文本。

宿主半（`src/index.ts`）为空实现，仅为了让 Loader entry 有 Node 侧模块
可加载。

## 构建与测试

```powershell
pnpm install   # 由 dsh-gui 的共享流水线以仓库锁定的 pnpm/store 执行
pnpm run build # esbuild 产出 lib/index.js 与 lib/client.js
pnpm test      # vitest：percent 计算 + DOM 改写/恢复
```

## 已知限制

- 依赖官方 web UI 的两个稳定面：stats line 的槽位锚点
  `[data-slot="conversation.composer.dock"]` 与 zh/en 两组文案。若上游
  移除该锚点或改写文案，插件会安静失效（改写不到任何元素），不会破坏
  页面。
- 插件改写的是渲染后的文本，不修改 `tokenUsage` 数据本身。
