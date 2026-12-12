# 歌荒救星 · 瀏覽器側欄

為 Chrome 和 Edge 製作的台灣獨立音樂探索工具。可依情境找歌、整理未聽清單、編排歌單並下載視覺卡。選用 AI 策展時，Groq 會依情境和實際曲序的標籤，撰寫開場、轉折與收尾。

## 安裝側欄

1. 下載並完整解壓此專案。
2. 在 Chrome 打開 `chrome://extensions`，Edge 打開 `edge://extensions`，啟用開發人員模式。
3. 選「載入未封裝項目」，再選擇含有 `manifest.json` 的 `extension` 資料夾。
4. 從瀏覽器工具列開啟「歌荒救星」。已安裝 v0.6.0 的使用者可直接沿用原本側欄。

## 用 GitHub Actions 部署 AI

1. 把 `extension/`、`worker/`、`shared/`、`docs/`、`scripts/`、`tests/`、`package.json` 和 `wrangler.jsonc` 放到 GitHub 專案的 `main` 根目錄。工作流程檔的完整路徑為 `.github/workflows/deploy-curator.yml`。網頁拖曳若略過這個資料夾，可從 Add file → Create new file 輸入完整檔名、貼上本包同名檔的內容，再提交到 `main`。
2. 在 [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) 找到 `indie-music-savior`，核對帳號擁有 `a33024503.workers.dev`。複製 **Account ID**，並以 **Edit Cloudflare Workers** 範本建立限該帳號的 API Token。
3. 到[新專案的 GitHub Actions Secrets](https://github.com/eee111111111111111111111/indie-music-savior-extension/settings/secrets/actions)，新增 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_API_TOKEN`，分別貼上對應的帳號 ID 與權杖。
4. 在 Cloudflare 的 `indie-music-savior → Settings → Variables and Secrets` 確認已有 `GROQ_API_KEY` Secret。需要補設定時，把本機設定檔等號後面的金鑰貼到 Cloudflare，並把金鑰和本機設定檔留在程式庫外。
5. 到[新專案的 Actions](https://github.com/eee111111111111111111111/indie-music-savior-extension/actions)，選 **Deploy AI Curator → Run workflow → main → Run workflow**。確認最後一項 **Verify live AI curation** 通過。
6. 在側欄 v0.6.0 產生 3～12 首歌的歌單，展開「查看策展說明與視覺卡」，選「雲端」，再按「生成 AI 策展短文」。

本流程的部署網址為 `https://indie-music-savior.a33024503.workers.dev`。GitHub 代為安裝 Node.js 和 Wrangler。個人展示也可使用 [本機後端](AI-CURATION.md)。

## 開發

使用 Node.js 22 以上執行 `npm test`。更新共用曲庫或模組後，執行 `npm run build:extension` 重建側欄依賴。
