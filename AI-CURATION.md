# 歌荒救星 0.6.0 · AI 策展後端

側欄先依使用者的情境和台灣獨立音樂曲庫選歌。使用者點選「生成 AI 策展短文」後，後端才請 Groq 以繁體中文撰寫開場、轉折、收尾。模型會收到情境文字，以及依實際曲序排列的情緒、風格、場景和能量標籤。側欄會在本機把三段文字對應到第 1 首、中間位置（例如 8 首歌時的第 4 首）和最後一首。換歌、移除歌曲或重新排序後，請重新生成。

## 個人展示

需要 Node.js 22 以上、一組可使用 Groq API 的金鑰，以及可連到 Groq 的網路。

1. 解壓後端 ZIP，在含有 `package.json` 的資料夾新增純文字檔 `.dev.vars`。
2. 在該檔填入 `GROQ_API_KEY=你的金鑰`。此檔僅存於後端電腦，請勿加入 Git、擴充功能或繳交 ZIP。
3. 在同一資料夾開啟 PowerShell 執行：

   ```powershell
   node --env-file=.dev.vars scripts/local-curator.mjs
   ```

4. 保持終端機開啟。到側欄的「情境歌單」產生或開啟 3～12 首的歌單，展開「查看策展說明與視覺卡」，在 AI 列選「本機後端」。
5. 點「生成 AI 策展短文」，首次請同意連線權限。看到「已由 Groq 生成」及三個曲目位置即可展示。換一首歌或重新排序可測試舊短文是否清除。

本機模式仍會連到 Groq。沒有金鑰或沒有網路時，可以直接展示離線找歌、策展摘要與視覺卡。

## 讓老師或同學直接使用 AI

部署至原專案的 Cloudflare Worker 後，使用者選「雲端」即可使用自己的擴充功能，金鑰由專案維護者在 Worker 管理。

在具原 Worker 部署權限的 Cloudflare 帳號下，於後端資料夾執行：

```powershell
npm install
npx wrangler login
npx wrangler deploy --dry-run
```

確認正在使用正確的帳號，並確認 `wrangler.jsonc` 的 `name` 與 `ALLOWED_ORIGIN` 和原專案一致。若 Worker 尚無 `GROQ_API_KEY`，先用 `npx wrangler secret put GROQ_API_KEY` 設定，再執行 `npx wrangler deploy`。部署後將擴充功能切回「雲端」測試。若部署至其他網址，需同步更新 `extension/ai-curation.mjs` 的雲端 URL 和權限範圍，以及 `extension/manifest.json` 的對應連線權限，重新分發擴充功能。

端點提供每分鐘用量限制。可將 `ENABLE_EXTENSION_CURATOR` 設為 `"false"` 並重新部署，以關閉雲端策展。擴充功能會在使用者主動生成時連線，收藏與歌單資料由瀏覽器本機保存。AI 短文在側欄當次開啟期間顯示。

原有選曲、離線摘要和 PNG 下載由側欄直接運算。這次先串接文字模型。
