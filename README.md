# 現實抓寶｜自然觀察關卡示範版

手機優先的 HTML、CSS、JavaScript ES modules 前端，記錄身邊的植物與鳥類。現版本包含 20 種植物、13 種鳥類；可任選關卡開始，每種物種首次完成時解鎖並取得點數，不使用難度分級。

## GitHub Pages

網站網址：https://an511ok.github.io/Prosject-B/

GitHub Pages 使用 `main` 分支根目錄作為發布來源；推送新版本至 `main` 後會自動更新網站。

## 開啟方式

使用 VS Code Live Server 或任何靜態 HTTP server 開啟專案根目錄。ES modules 和 IndexedDB 需要透過 `http://localhost` 或 HTTPS 執行，請勿直接以 `file://` 開啟 `index.html`。

## 示範資料與限制

- 物種線索、系列與徽章是目前版本的示範目錄；可在 `data.js` 編輯。
- 探索序列中的任一關都可直接選擇；重複完成同一物種不會再次發放點數。
- Google 登入使用 Firebase Authentication。Firebase Web App、Google provider 與 GitHub Pages 授權網域已設定；Web SDK 設定位於 `firebase-config.js`。
- 觀察、照片和進度保存在目前瀏覽器的 IndexedDB，其他瀏覽器或裝置看不到。
- 第一次使用 Google 登入時，本瀏覽器舊示範帳號的觀察紀錄會移轉到該 Google 帳號的本機資料空間；觀察資料尚未同步到雲端。
- 可從頁面底部匯出 JSON 備份，之後在另一個瀏覽器匯入；備份包含照片、觀察紀錄和解鎖進度，匯入會取代該瀏覽器目前的示範資料。
- 更新至新示範資料版本時，舊版本機觀察、照片、進度和示範帳號會清除，避免舊物種紀錄混入新目錄。
- 照片會在瀏覽器內重新編碼成 JPEG，並移除可處理的 EXIF 中繼資料。
- Firestore 雲端資料庫和跨裝置同步留待後續後端階段。
