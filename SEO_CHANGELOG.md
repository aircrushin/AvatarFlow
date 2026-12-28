# AvatarFlow SEO 优化变更说明

- **日期**：2026-12-28
- **代码版本**：`6d58d180`（`feat(avatarflow): optimize multilingual SEO, structured data, and indexability`，已推送至 `origin/11.x`）
- **线上版本**：`e071ab75-68ab-40b7-b998-8bc7bcc06039`
- **线上域名**：`https://avatar.prompt-minder.com`
- **改动规模**：22 个文件，+783 / -161 行（全部位于 `apps/avatarflow/`）

---

## 一、背景与审计结论

本次优化前的 SEO 基础已具备 canonical、Open Graph、sitemap 与 JSON-LD，但存在以下关键短板：

1. **canonical 污染**：根 `layout.tsx` 把所有页面的 canonical 固定为首页 `/`，导致 `/try`、`/showcase` 等子页全部错误指向首页。
2. **中/日文无法被收录**：三语依赖 cookie 切换而 URL 不变，搜索引擎只能看到默认英文版；缺少 hreflang 与语言版 sitemap。
3. **索引范围失控/缺失**：`/e/*` 全部 noindex，官方演示活动没有长尾落地页价值；sitemap 未包含演示活动，且 `lastModified` 随每次请求变化。
4. **结构化数据与内容不足**：缺少 FAQ、面包屑、ItemList，Organization 缺 logo / sameAs，首页标题层级跳跃（缺 h2），viewport 禁用了缩放。
5. **分享资产不全**：仅首页有 OG 图，缺少 Web App Manifest 与面向 AI 搜索的站点说明。

## 二、确认的产品决策

| 决策项 | 采用方案 |
| --- | --- |
| 多语言索引 | **启用 URL 驱动多语言 + hreflang**。英文保持干净 URL（`/`、`/try`、`/showcase`），中文 `/zh*`，日文 `/ja*`；取代原先「URL 不变 + cookie 覆盖」方案 |
| 演示活动页 | **仅 3 个官方 seed 演示活动开放索引**（`product-hunt-launch`、`devconf-global-2026`、`acme-team-offsite`），用户自建活动继续 noindex |

## 三、变更明细

### 1. URL 驱动多语言与语言路由（新增/改造）

- 新增 `src/proxy.ts`：拦截 `/zh`、`/ja` 前缀并 rewrite 到对应营销页，注入可信请求头 `x-avatarflow-locale` 与 `x-avatarflow-url-locale`；先清除客户端传入的同名头以防伪造。无前缀营销页固定为英文。非营销页（`/e/*`、`/admin/*`）保持原有 cookie / Accept-Language 行为。
- 新增 `src/lib/i18n/urls.ts`：`MARKETING_PATHS`、`parseUrlLocale`、`isMarketingUrl`、`localizedHref`、`localizedClientPath`，统一 URL 语言解析与客户端跳转。
- 改造 `src/lib/i18n/server.ts`：`getServerLocale()` 优先采用 URL 语言头，`isUrlLocaleLocked()` 标识 URL 锁定页。
- 改造 `src/components/I18nProvider.tsx`：URL 锁定页不再被 cookie 覆盖。
- 改造 `src/components/LocaleSwitcher.tsx`：营销页切换语言改为 `router.push` 跳转到对应语言 URL，非营销页保持原行为。

### 2. 元数据与 canonical 修复

- 重写 `src/lib/seo.ts`：新增 `localePathPrefix`、`localizedUrl`、`localizedHref` 透出、`alternatesFor`（自指 canonical + `en/zh/ja/x-default` 完整 hreflang 集群）、`INDEXABLE_DEMO_SLUGS`、`isIndexableDemo`、`jsonLd`（转义 `<` 防止脚本注入）。
- 改造 `src/app/layout.tsx`：**移除全局固定 canonical `/`**；按服务端语言输出标题、描述、关键词、OG/Twitter 与 `<html lang>`；增强 Organization（logo、`sameAs`、可选 `contactPoint`）与 WebSite；移除 viewport `maximumScale=1` 禁缩放限制。
- 首页、`/try`、`/showcase`、演示活动页均按自身 URL 输出自指 canonical 与完整 hreflang 集群。

### 3. 索引范围与抓取控制

- 改造 `src/app/robots.ts`：使用最长匹配规则精确放行 3 个白名单演示活动，同时 `Disallow: /admin`、`/api/`、`/e/`；声明 sitemap 地址。
- 改造 `src/app/e/[slug]/layout.tsx`：统一把 `/e/[slug]/create` 与 `/e/[slug]/result` 设为 `noindex, nofollow`。
- 改造 `src/app/e/[slug]/page.tsx`：白名单活动页开放索引并附结构化数据；其余活动页保持 noindex。

### 4. 结构化数据与页面内容

- 首页 `src/app/page.tsx`：新增三语可见 FAQ 区块（4 组问答，文案见 `src/lib/i18n/messages/public.ts` 的 `public.home.faq.*`）与 `FAQPage` 结构化数据；补齐 capabilities 的 `h2` 标题层级；增强 `SoftwareApplication` + `Offer`；首页所有 JSON-LD 统一为 `@graph` 输出；首屏卡片图 `loading="eager"`，补齐主导航 `aria-label` 与页脚语义。
- `/try` 与 `/showcase`：新增 `BreadcrumbList`，`/showcase` 另含 `ItemList`；三语导航互链使用本地化 URL。
- 演示活动页：白名单页输出 `WebPage` + `BreadcrumbList`，含活动日期时附 `Event` / `VirtualLocation`。

### 5. 索引与分享资产

- 重写 `src/app/sitemap.ts`：输出 **9 个多语言营销页**（含 `xhtml:link` hreflang alternates）+ **3 个白名单演示活动**，共 12 条；移除每次请求抖动的 `lastModified`，数据库不可用时营销页仍可输出。
- 新增 `src/app/manifest.ts`：输出 `/manifest.webmanifest`。
- 新增 `src/app/llms.txt/route.ts`：面向 AI 搜索/助手的机器可读站点说明（`text/plain; charset=utf-8`，缓存 1 小时）。
- 新增 `src/components/OgCard.tsx`：共享 OG 图绘制组件；重写根 `src/app/opengraph-image.tsx`，新增 `src/app/try/opengraph-image.tsx` 与 `src/app/showcase/opengraph-image.tsx`。

### 6. 测试

- 新增 `tests/seo.test.ts`（5 项）：覆盖 URL 语言解析、canonical/hreflang 生成、演示活动白名单与 JSON-LD 转义。

## 四、兼容性与注意事项

- **URL 方案变更**：中/日文营销页现使用 `/zh`、`/ja` 前缀；旧的 cookie-only 切换方式在营销页不再生效，外链与书签建议更新为对应语言 URL。
- **canonical 变更**：此前所有子页 canonical 指向首页，现已自指；搜索引擎对子页的归因会在重新抓取后逐步修正。
- **Next 16 proxy 仅支持 Node runtime**：尝试设置 `runtime: 'edge'` 会导致构建失败，故保留默认 Node runtime；OpenNext 在 Cloudflare 上会打印「实验性 Node middleware」提示，当前线上全部路由实测正常，后续升级 Next / OpenNext 时需关注兼容性。

## 五、验证与上线结果

| 检查项 | 结果 |
| --- | --- |
| `npm run type-check` | 0 错误 |
| `npm test` | 81/81 通过（含新增 5 项 SEO 单测） |
| `npm run cf:build` + `wrangler deploy` | 成功，线上版本 `e071ab75-68ab-40b7-b998-8bc7bcc06039` |
| 线上 9 个营销页 + 3 个演示活动 | canonical、4 组 hreflang、robots 策略全部正确，所有 JSON-LD 解析有效 |
| 静态资产 | `sitemap.xml`、`robots.txt`、`llms.txt`、`manifest.webmanifest`、3 张 OG 图均返回 200 |
| 业务回归 | `/api/public/events/*` 与 PNG 头像合成接口正常 |

## 六、后续建议

1. 在 Google Search Console / Bing Webmaster Tools 提交 `https://avatar.prompt-minder.com/sitemap.xml`。
2. 用富结果测试工具抽查 `/zh`、`/ja` 与 `/e/product-hunt-launch` 的 FAQ、Breadcrumb、Event 标记。
3. Supabase 免费项目约 7 天无访问会自动进入 `INACTIVE`，若后续出现数据库相关 500，可按项目日志中的 Management API 恢复方法唤醒。
