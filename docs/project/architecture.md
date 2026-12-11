# 網站架構

React＋Vite 多頁網站。公開下載取自 GitHub，素材管理經伺服器驗證。`index.html`／`pages/*.html` 由 `src/*-main.tsx` 掛載，[Vite](../../vite.config.ts) 自動收集入口。

## 模組定位

| 功能 | 程式位置 | 邊界 |
|---|---|---|
| 首頁、學生活動、老師工具 | `src/app`、`src/content` | 首頁不載入活動／老師清單；目錄分頁載入 |
| 導覽、主題 | `src/components`、`src/features/theme` | `SiteHeader` 學生導覽、`ActivityTrail` 返回活動；`PageLayout` 組版 |
| 科學教材 | `src/lessons` | React 內容與互動，各教材獨立入口 |
| 素材上下載 | `src/features/materials`、`netlify/teacher` | 公開讀取走 GitHub Contents API；老師從公會登入後依序上傳 |
| 魔法工坊 | `src/games/magic-workshop` | 獨立五關量取遊戲；`rules.ts` 管理補滿、倒空、互倒與最短解，`puzzles.ts` 管理已驗證候選題與可重現抽題；`play-scene.ts` 以單一 Pixi canvas 承載場景、操作與液量，隱藏 DOM 提供鍵盤及螢幕閱讀器語意 |
| 魔法禁書庫 | `src/games/side-scroller` | 本地 Pixi 世界巡覽與固定前進；`model.ts` 一段跳／切色／出口碰撞，`scene.ts` 場景與鏡頭，`assets.ts` 分類路徑與可取消圖片快取，`art.ts` 米洛與傳送門動畫；`controls.ts` 框內按鈕，`scene.ts` 收藏顯示；React 四頁手冊搭配 Pixi 教學示範 |
| 偵探 | `src/features/detective`、`assets/js/detective` | React 載入案件資料後啟動 Pixi 引擎；進度存在目前的瀏覽器 |

## 載入與樣式

- 首頁依賴隔離由 Vite 檢查；體積上限見 [效能預算](../../scripts/check-performance-budget.mjs)。版本由 [config.json](../../config.json) 建置時嵌入，僅顯示版號。
- 配色在 `assets/css/theme.css`；`src/styles` 內 `base.css` 共用、`global.css` 首頁、`directory.css` 目錄、`ui.css` 功能覆寫；舊樣式置於 `legacy` layer。
- 偵探使用本地 [Pixi ESM](../../assets/vendor/README.md)。
- Vite 產生 HTML／JS／CSS，[copy-static](../../scripts/copy-static.mjs) 補入現役資源與素材；[check-build](../../scripts/check-build.mjs) 檢查入口與禁用產物。發布方式見 [README](../../README.md#部署)。
- 魔法工坊發布 `display/*.webp`、本地圓體 WOFF2／授權及壓縮背景音樂，原始 PNG／製作清單集中在 [世界美術庫](../world/art/README.md) 供維護；Pixi 物件與隱藏語意控制共用命中範圍，拖曳放開時依即時位置判定。

## 資料契約

- 素材公開下載取 GitHub 原始檔。老師工具在同分頁前往 Google，老師 API 接收回呼並驗證 Firebase 身分與管理員名單。每次寫入都驗證登入狀態，並把修改限制在 `main` 的 `assets/uploads`，檔案更新及刪除使用 SHA。帳號及服務設定見[老師工具的 Google 登入](../../README.md#老師工具的-google-登入)。
- 偵探案件 ID 與本機存檔格式見 [偵探指南](../games/detective/authoring.md)。
- [Firestore 停用規則](../../firestore.rules) 封鎖已退役的班級 RPG 與偵探驗證碼集合，須另行發布到原 Firebase 專案。

## 擴充前的注意事項

- 保留多頁隔離；改 SPA 前須先處理偵探引擎的初始化與銷毀。
- 抽取 `src/*-main.tsx` 的重複掛載程式時，保留 StrictMode 差異與獨立 CSS。
- `ui.css` 可依功能拆分以減少分頁載入量；首頁已隔離。
