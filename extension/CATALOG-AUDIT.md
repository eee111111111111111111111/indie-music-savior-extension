# 歌荒救星｜曲庫和推薦核對

2026 年 12 月 10 日，側欄 v0.3.2。

## 推薦情境

每種情境產生 8 首歌，採原曲庫標記，固定同一取樣值 0.5，不加入起點曲目或已聽過名單。下表是可重現的程式檢查，聽感仍需要人工複核。

| 輸入 | v0.3.1 | v0.3.2 |
| --- | --- | --- |
| 深夜想放鬆，不要太吵，也不要搖滾 | 0 首高能量，0 首標為獨立／另類搖滾 | 排除條件維持 8／8，5 首有深夜標籤 |
| 讀書想聽安靜一點 | 8 首低能量，1 首有讀書標籤 | 8 首低能量，1 首有讀書標籤 |
| 通勤 | 7／8 有城市或散步標籤，當時未辨識到情境 | 8／8 有城市或散步標籤 |
| 運動 | 1／8 為高能量，產生與通勤相同的曲目 | 8／8 為高能量 |

曲庫目前只有洪申豪〈Light Coral〉被標記為讀書。其他讀書推薦以低能量補足，下一輪聆聽時優先複核這組標籤。當代電影大師〈你說台北的天氣好冷〉和溫室雜草〈水槍〉的吉他、貝斯、鼓有樂團公開署名支持。情緒和能量沿用曲庫標記，尚未逐首試聽。

## 曲目抽查

這次先抽查 32 首，記下可辨認的演出者、歌名和版本。有同名曲、現場版或無法鎖定單曲時，插件保留 Spotify 搜尋。

| 曲庫 ID | 歌曲 | 核對結果 |
| --- | --- | --- |
| S013 | SADOG 迷路 | 另有 Demo，正式版待確認 · [來源](https://streetvoice.com/SADOG/songs/798694/) |
| S070 | SADOG 我是海浪 | Spotify 單曲直連 · [來源](https://open.spotify.com/track/7DkN63ZK2OmsoXUDiR1XDI) |
| S017 | VOOID 遭遇 | Spotify 單曲直連 · [來源](https://open.spotify.com/track/3iKIGA2dhbVE4NoAbp4BFq) |
| S025 | VOOID 礦石 | Spotify 單曲直連 · [來源](https://open.spotify.com/track/2UWKGw7BYIsCVckgCgQnkx) |
| S041 | 洪申豪 Light Coral | 待查 |
| S051 | 洪申豪 Night Cruising | 外部索引列出曲目，直連待查 · [來源](https://volt.fm/track/248307961/night-cruising-by-%E6%B4%AA%E7%94%B3%E8%B1%AA) |
| S057 | Sweet John 又見大雨 | 發行曲目，Spotify 版本待確認 · [來源](https://www.youtube.com/watch?v=xJrl2_pLq8E) |
| S060 | Sweet John 追逐 然後跳舞 | 發行曲目，Spotify 版本待確認 · [來源](https://www.ner.gov.tw/Program/Episode/26062908231438473/) |
| S062 | Sweet John 一幀 | 待查 |
| S071 | Hormone Boys 4:00A.M. | Spotify 歌單列出曲目 · [來源](https://open.spotify.com/embed/playlist/0m7Exsm8SA079gMp7eec04) |
| S072 | 逃走鮑伯 一如往常 | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/embed/album/5Pvx1hncb4C4XfVMa5uiXc) |
| S074 | Wayne's so Sad 月光灑落的地方 | Spotify 藝人頁列出曲目 · [來源](https://open.spotify.com/embed/artist/3mgkHRW7Rgkbx2gJb5TPl7) |
| S075 | deca joins 巫堵 | Spotify 藝人頁列出曲目 · [來源](https://open.spotify.com/embed/artist/5wbF4yfjaOjTSkrnucKA77) |
| S076 | 傻子與白痴 5:10a.m. | Spotify 歌單列出曲目 · [來源](https://open.spotify.com/embed/playlist/2Bhi6aRnczbIUaJt0RHOcD) |
| S077 | The Chairs 生份的你 | Spotify 藝人頁列出曲目 · [來源](https://open.spotify.com/embed/artist/4IlxI05VmVDx8ShdgKEnLK) |
| S089 | 當代電影大師 你說台北的天氣好冷 | 樂團作品頁與樂器署名 · [來源](https://streetvoice.com/MCMTW/songs/664544/) |
| S093 | The Chairs 城市潛水 | Spotify 藝人歌單列出曲目 · [來源](https://open.spotify.com/embed/playlist/37i9dQZF1DZ06evO2LqF6a) |
| S095 | DSPS 冬天再去見你 | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/embed/album/57ayTUNh93C1aQ03mEimoV) |
| S096 | 打倒三明治 浪漫人渣 | Spotify 藝人頁列出曲目 · [來源](https://open.spotify.com/embed/artist/50FEJC364l9cY3wTRZQ8I8) |
| S100 | 溫室雜草 正約之歌 | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/embed/album/0Kz9xlY7KoQv0C6fESj3Ic) |
| S104 | 無妄合作社 山頭 | Spotify 相關歌曲列出名稱與樂團 · [來源](https://open.spotify.com/track/3fiQNcGpHKQAvG88cEby5g) |
| S106 | Wendy Wander She Loves Me | 官方 MV，已排除同名現場版直連 · [來源](https://www.youtube.com/channel/UCHF5Fns6KWJK0NgkqGFqSoA) |
| S108 | deca joins 一去不回來 | 待查 |
| S113 | 我是機車少女 Bottom of the Hill | Spotify 相關歌曲列出名稱與樂團 · [來源](https://open.spotify.com/intl-ja/track/6O1Cy9kee544hVq1xalQdL) |
| S119 | Andr 長夜賽跑 Nights | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/embed/album/58L0TIIk2t14KKVSxgjyB2) |
| S123 | 康士坦的變化球 對不起我做不到答應了你的事 | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/album/0jscqeHbet7IOhV7Jqq3aL) |
| S128 | The Chairs 樹屋 | Spotify 藝人頁列出曲目 · [來源](https://open.spotify.com/embed/artist/4IlxI05VmVDx8ShdgKEnLK) |
| S136 | JADE 苦力怕 | Spotify 專輯列出曲目 · [來源](https://open.spotify.com/album/7DHPc682uIrrdTkLOer00Y) |
| S144 | 海豚刑警 安平之光 | Spotify 相關歌曲列出名稱與樂團 · [來源](https://open.spotify.com/track/3zLdMtVS1ku6ACHDGy1oXi) |
| S149 | 溫室雜草 水槍 | 樂團官方 MV 與樂器署名 · [來源](https://www.youtube.com/watch?v=6AuqHKgyxN0) |
| S161 | Amazing Show 做夢的人 | Bonus Track 版本待查 |
| S189 | 午夜乒乓 青春劇烈物語 | 樂團作品頁，Spotify 直連待查 · [來源](https://streetvoice.com/MIDNIGHTPINGPONG/songs/377495/?all=true) |

另補了同張 [VOOID 專輯](https://open.spotify.com/album/3cJfccDlPosJS4bSYjD8SQ) 的 5 首直連（S018、S020、S021、S022、S027），以及 [Last Summer](https://open.spotify.com/track/6O1Cy9kee544hVq1xalQdL)、[一半](https://open.spotify.com/track/1aAqS5jV3PpKSNQYYk4776)、[人們來了](https://open.spotify.com/track/3fiQNcGpHKQAvG88cEby5g)、[Rollin' On](https://open.spotify.com/track/12HcAJuzuH2Rr9xBNJ98t2)、[當ㄋ沉睡ㄉ時候告訴婐ㄋ夢到ㄌ婐](https://open.spotify.com/track/3zLdMtVS1ku6ACHDGy1oXi) 的直連。插件合計 13 首可直達單曲頁。播放可用性依地區和 Spotify 帳號而定。

[THE WALL 活動頁](https://thewalllivehouse.kktix.cc/events/peacehotel2024) 說明和平飯店來自安徽合肥。S105、S107、S116 已從側欄的自動選曲排除，舊收藏和已存歌單仍可讀取。

測試可在原始專案執行 `node --test tests/*.test.mjs`。Windows 的 Edge 流程可執行 `node scripts/smoke-extension.mjs`。
