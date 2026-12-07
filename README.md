# 全台公車時刻表

串接交通部 TDX 的公車資料，可查全台 22 個縣市市區公車與公路客運的時刻表、站牌與即時到站，並可匯出 CSV。

## 檔案

- `index.html`：網頁本體（單一檔案，不需要建置）
- `worker.js`：Cloudflare Worker，替網頁保管 TDX 金鑰，讓一般民眾不用輸入帳號

## 部署

1. 到 [TDX](https://tdx.transportdata.tw) 免費註冊，取得 Client ID 與 Client Secret。
2. 在 Cloudflare 建立 Worker，貼上 `worker.js`，新增 Secret：`TDX_ID`、`TDX_SECRET`。
3. 把 Worker 網址填進 `index.html` 最上方的 `SHARED_PROXY`。
4. 在 GitHub 的 Settings → Pages，Source 選 `main` 分支的根目錄，即可用 `https://<帳號>.github.io/<倉庫名>/` 開啟。

金鑰不要寫進 `index.html` 或提交到倉庫，只放在 Cloudflare 的 Secret。

## 自己的金鑰

沒有設定 `SHARED_PROXY` 時，點右上角齒輪填入自己的金鑰即可使用，金鑰只會從瀏覽器送到 TDX。
