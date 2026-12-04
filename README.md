# 現實抓寶｜前端示範版

手機優先的 HTML、CSS、JavaScript ES modules 前端，依《現實抓寶系統_最終系統規格書》製作。此階段刻意不連接 Firebase 或外部 AI；登入、照片保存和資料庫以瀏覽器本機模擬服務運作。

## GitHub Pages

網站發佈網址：https://an511ok.github.io/Prosject-B/

GitHub Pages 使用 `main` 分支根目錄作為發布來源；推送新版本至 `main` 後會自動更新網站。

## 開啟方式

使用 VS Code Live Server 或任何靜態 HTTP server 開啟專案根目錄。ES modules 和 IndexedDB 需要透過 `http://localhost` 或 HTTPS 執行，請勿直接以 `file://` 開啟 `index.html`。

## 示範資料與限制

- 物種清單、線索、系列及徽章是用於操作流程驗收的示範內容，正式試用前需以需求方核定資料替換 `data.js`。
- 「使用 Google 登入」目前只建立本機示範帳號，不會啟動 Google OAuth，也沒有雲端同步。
- 觀察和完成進度保存在目前瀏覽器的 IndexedDB；其他瀏覽器或裝置看不到。
- 照片會在瀏覽器內重新編碼成 JPEG，去除可處理的 EXIF 中繼資料後才存入本機資料庫。
- Firebase 串接時，以 `mockStore.js` 的服務介面替換資料讀寫；畫面和內容目錄可分別延續使用。

## 驗收範圍

包含示範登入／登出、植物和鳥類獨立循序解鎖、拍照或選檔、照片預覽與更換、必填物種選擇、分類標籤、首次完成計分、重複觀察零分、非目標私人紀錄、收藏排序、系列進度與徽章狀態、錯誤訊息及戶外安全提醒。Google OAuth、跨裝置資料和 Firebase Security Rules 須在後續後端階段驗收。
