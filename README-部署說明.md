# 我的美食地圖 — SEO/AEO 修改版部署說明

## 這次改了什麼
- 每篇文章有真實路徑靜態頁：`/posts/<slug>/`（共 9 篇），各自有專屬 title、meta description、canonical、OG 與 Article/Breadcrumb 結構化資料，搜尋引擎與 AI 爬蟲不用執行 JS 就能讀到全文。
- 永康篇補齊 AEO：開頭直接答案、四店總表（店名/必點/類型）、FAQ 段落＋FAQPage 結構化資料、更新日期；修掉 H1→H4 小標跳級。
- robots.txt / sitemap.xml 網域改為 https://taiwan-food-map-lime.vercel.app ，sitemap 收錄首頁＋9 篇文章。
- 首頁補 meta description、canonical、OG、WebSite 結構化資料與 noscript 文章列表；站內文章連結改為真實路徑。
- 新增 `vercel.json`（cleanUrls、trailingSlash、SPA rewrite）與 `scripts/prerender.js`。
- `server.js` 的管理員密鑰改為只讀環境變數 `ADMIN_SECRET`（原本寫死在程式碼裡）。

## 部署到 GitHub → Vercel
1. 解壓縮後，把檔案覆蓋進你原本的 repo（taiwan-food-map），commit 並 push 到 GitHub。Vercel 若已連結該 repo 會自動重新部署。
   - ⚠️ 你提供的 zip 裡沒有 `images/` 資料夾（永康篇 4 張店家照片），覆蓋時不要刪掉 repo 裡原本的 `images/`。
   - `data/foodmap.db` 不用上傳（已在 .gitignore）。
2. 在 Vercel 專案 Settings → Environment Variables 新增 `ADMIN_SECRET`（自己設一組新的，不要用舊的，因為舊密鑰曾寫在程式碼裡），然後重新部署。
3. 部署後檢查：
   - https://taiwan-food-map-lime.vercel.app/posts/yongkang-food-guide/
   - https://taiwan-food-map-lime.vercel.app/sitemap.xml
   - https://taiwan-food-map-lime.vercel.app/robots.txt
4. 到 Google Search Console 提交 sitemap：`https://taiwan-food-map-lime.vercel.app/sitemap.xml`

## 之後新增/修改文章
文章資料在 `index.html` 的 `FOOD_ITEMS`。改完後執行：
```
node scripts/prerender.js
```
會重新產生 `posts/*/index.html`、`sitemap.xml`、`robots.txt`，再一起 commit/push。

## 還沒補的（需要你提供真實資訊）
永康四間店的地址、具體價格、營業時間目前文章沒有，我沒有編造；補上後 AEO 完整度會再提高。作者目前顯示為「我的美食地圖」。
