# 歌荒救星｜Indie Music Savior

> 讓一首歌，接住此刻的你。  
> 一個以 **Chrome Manifest V3 Extension + Side Panel** 為操作介面的台灣獨立音樂探索工具。

歌荒救星希望降低「不知道現在想聽什麼」的選歌門檻。使用者以自然語句描述心情與情境，系統將文字轉換成曲庫標籤與排除條件，再從具有 Spotify 收錄佐證的歌曲中推薦曲目。使用者也能建立、編輯、保存情境歌單，並選擇生成 AI 策展短文及下載本機繪製的視覺卡。

**本專案是 Chrome 擴充功能，不是 GitHub Pages 網站，也不是 Google Colab 專案。**

---

## 專案資訊

| 項目 | 說明 |
|---|---|
| 專案名稱 | 歌荒救星 / Indie Music Savior |
| 版本 | 0.6.3 |
| 執行環境 | Google Chrome 116 或更新版本 |
| 擴充功能規格 | Chrome Extension Manifest V3 |
| 主要介面 | Chrome Side Panel（瀏覽器側邊欄） |
| 前端技術 | HTML、CSS、JavaScript ES Modules |
| 本機資料儲存 | `chrome.storage.local` |
| 選用 AI 文字服務 | Cloudflare Worker 轉接 LLM；Extension 支援 Groq / OpenAI Provider |
| 視覺卡 | Canvas API 本機繪製，匯出 PNG |

## 核心功能

### 1. 情境式歌曲探索
- 輸入心情、時間或生活場景，例如「深夜想放鬆，不要太吵，也不要搖滾」。
- 由本機 `intent.mjs` 解析正向偏好及否定條件。
- 使用 `discover()`、`fitsIntent()` 與 `selectSong()` 篩選和推薦歌曲。
- 推薦結果附有標籤配對說明，並提供 Spotify、YouTube 或 StreetVoice 外部聆聽連結（依曲目資料而定）。

### 2. 情境歌單策展
- 支援 6、8、10、12 首歌單。
- 支援「維持氛圍」、「慢慢升溫」、「慢慢放鬆」三種能量走向。
- 可指定起始歌曲、換歌、調整順序、移除曲目及儲存歌單。
- 選曲會考慮曲目標籤、能量走向及演出者多樣性。

### 3. 選用 AI 策展短文（Text-to-Text）
- 使用者建立 3–12 首歌單後，可主動按下「生成 AI 策展短文」。
- Extension 將歌單情境、能量走向及曲目標籤傳送到 Cloudflare Worker。
- 回傳內容分為 `opening`、`transition`、`ending` 三段，分別對應歌單開場、中段轉折與收尾。
- AI 策展是選用功能；一般情境解析、歌曲推薦、收藏及歌單編輯在本機執行，不會因每次抽歌而呼叫 LLM。

> **模型資訊注意：** Extension 套件中的 `ai-curation.mjs` 可確認雲端端點及支援的 Provider 值為 `groq`、`openai`，但套件未包含 Cloudflare Worker 的模型設定或 Model ID。若要在報告中寫出精確模型名稱，請以實際 Worker 部署程式或設定為準，不應只根據 Provider 推測模型型號。

### 4. Canvas 歌單視覺卡
- 使用 `visual-card.mjs` 與 Canvas API，在瀏覽器本機繪製歌單視覺卡。
- 視覺卡包含歌單名稱、曲目資訊、色彩漸層與唱片式同心圓視覺。
- 可下載 PNG。

> 此功能是**程式化圖形繪製**，不是 FLUX、Stable Diffusion 或其他 Text-to-Image 模型。請勿將 Canvas PNG 描述成 AI 圖像生成成果。

### 5. 個人音樂清單
- 收藏待聽歌曲。
- 標記已聽過的歌曲。
- 儲存及重新開啟情境歌單。
- 匯出歌單文字與外部聆聽連結。

---

## 曲庫與推薦方法

目前 v0.6.3 套件的曲庫資料由兩部分組成：

| 資料來源 | 筆數 |
|---|---:|
| `data/songs.json` 基礎曲庫 | 158 |
| `spotify-edition.mjs` 新增曲目 | 191 |
| 合計 | **349** |
| `spotify-edition.mjs` 中具有 Spotify 收錄佐證的項目 | **270** |

自動推薦會先檢查 Spotify 收錄佐證，因此不是全部 349 筆資料都會進入推薦候選集合。部分曲目標籤仍屬暫定，需人工試聽複核。

### 標籤評分權重

| 標籤類別 | 權重 |
|---|---:|
| Mood（情緒） | 40% |
| Genre（曲風） | 30% |
| Scene（情境） | 10% |
| Instruments（樂器） | 10% |
| Energy（能量） | 10% |

只有使用者實際指定的標籤類別會納入分母。否定語句會先解析成排除條件，再篩除不符合的曲目。

曲庫新增清單：[SPOTIFY-ADDITIONS.csv](https://github.com/eee111111111111111111111/indie-music-savior-extension/blob/main/extension/SPOTIFY-ADDITIONS.csv)

## 系統架構

```text
使用者
  │
  ▼
Chrome Extension · Manifest V3
  │
  ▼
Side Panel（sidepanel.html / sidepanel.mjs）
  │
  ├── 本機歌曲資料與標籤
  ├── intent.mjs：情境與排除條件解析
  ├── recommender.mjs：標籤評分與選曲
  ├── playlist.mjs：歌單排序與替換
  ├── chrome.storage.local：收藏、已聽與歌單
  └── visual-card.mjs：Canvas PNG 視覺卡
          │
          └── 使用者主動要求 AI 策展時
                    │
                    ▼
             Cloudflare Worker
                    │
                    ▼
             LLM Provider（Groq / OpenAI）
                    │
                    ▼
       opening / transition / ending
```

## 安裝方式（Chrome）

1. 下載並完整解壓縮 `IndieMusicSavior-Extension-v0.6.3.zip`。
2. 確認解壓縮資料夾根目錄可直接看到 `manifest.json`。
3. 在 Chrome 網址列輸入 `chrome://extensions`。
4. 開啟右上角「開發人員模式」。
5. 點選「載入未封裝項目（Load unpacked）」。
6. 選擇包含 `manifest.json` 的資料夾（不要選 ZIP 檔）。
7. 從 Chrome 工具列擴充功能選單找到「歌荒救星」，點擊圖示開啟側邊欄。

最低需求：Chrome 116。這是開發者模式安裝版本，尚非 Chrome Web Store 上架版本。

## 使用方式

1. 在「探索音樂」輸入情境文字，或使用範例情境。
2. 按「依情境找歌」或「隨機探索」。
3. 在歌曲卡片查看標籤與推薦理由，並選擇外部聆聽連結。
4. 可將歌曲加入待聽清單，或用指定歌曲延伸歌單。
5. 在「情境歌單」設定歌單情境、首數與能量走向，按下「產生歌單」。
6. 視需要換歌、調整曲序、儲存或匯出。
7. 歌單有 3–12 首時，可選擇生成 AI 策展短文。
8. 展開「查看視覺卡」可預覽並下載 Canvas PNG。

## 權限與資料處理

- `sidePanel`：開啟 Chrome 側邊欄。
- `storage`：將收藏、已聽紀錄與歌單儲存在目前瀏覽器設定檔。
- `optional_host_permissions`：使用者主動生成 AI 策展時，才請求連線至指定 Cloudflare Worker 網域；套件也保留本機開發端點權限。
- AI 策展請求會傳送情境文字、歌單能量走向及曲目標籤；不需要 Spotify 登入。
- `ai-curation.mjs` 設定 `credentials: 'omit'`，並使用 `cache: 'no-store'`。
- Chrome 設定檔間不會自動同步資料；移除擴充功能可能清除本機儲存資料，請先匯出歌單。

## 專案檔案（v0.6.3 安裝包）

```text
IndieMusicSavior-Extension/
├── manifest.json
├── indie-background.js
├── sidepanel.html
├── sidepanel.mjs
├── sidepanel.css
├── playlist.css
├── ai-curation.mjs
├── curation.mjs
├── core.mjs
├── intent.mjs
├── recommender.mjs
├── playlist.mjs
├── storage.mjs
├── catalog-links.mjs
├── song-links.mjs
├── spotify-edition.mjs
├── visual-card.mjs
├── INSTALL.md
└── data/
    └── songs.json
```

## 限制與未來改善

- 部分歌曲情緒、曲風與樂器標籤仍需人工試聽複核。
- 情境理解採本機字典與規則，不是大型語言模型的完整語意理解。
- 只有具 Spotify 收錄佐證的曲目會進入自動推薦；曲庫其餘資料仍可作為整理資料，但不一定可被推薦。
- AI 策展服務需要網路與可用配額，可能遇到授權拒絕、429 或逾時。
- Extension ZIP 沒有包含 Worker 原始碼，因此精確 LLM Model ID 需另外確認。
- Canvas 視覺卡不是 AI 圖像生成；若未來整合 Text-to-Image，應另行記錄 Prompt、模型操作介面與原始生成結果。
- 未來可逐步完成曲目標籤複核、推薦效果評估、AI 策展模型資訊揭露及更完整的自動化測試。

## 專案連結

- GitHub Repository：[indie-music-savior-extension](https://github.com/eee111111111111111111111/indie-music-savior-extension)
- Spotify 新增曲目清單：[SPOTIFY-ADDITIONS.csv](https://github.com/eee111111111111111111111/indie-music-savior-extension/blob/main/extension/SPOTIFY-ADDITIONS.csv)

---

**期末展示提醒：** 本專案的操作 Demo 請錄製 Chrome 側邊欄實際使用畫面。若展示 AI 策展文字，請同時保留操作按鈕與實際生成文字；若展示視覺卡，請清楚標示其為 Canvas 本機繪製，而非 AI 圖像生成。
