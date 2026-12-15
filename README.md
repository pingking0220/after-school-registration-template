# 國小課後照顧班報名系統（開源範本｜AI 友善架構）

這是一套**免伺服器、免前端建置、可免費部署於 GitHub Pages + Firebase** 的國小課後照顧班線上報名與後台管理系統範本。

專案內已附上完整規格書 [`AGENTS.md`](./AGENTS.md)，他校資訊組長或承辦老師可以直接 Fork／下載本專案，**掛上自己慣用的 AI 工具**（Antigravity、Claude Code、Cursor、ChatGPT、Gemini 等），幾分鐘內就能改成貴校專屬版本。

---

## ✨ 系統特色

### 家長端（`index.html`）
- **防標題閃爍載入**：讀取後台設定後才顯示學期標題，並自動依開放／截止時間啟閉表單。
- **簡章閱讀確認**：家長須先開啟或下載 PDF 簡章才能勾選確認。
- **班級自動判讀年級與升級**：輸入 `二年三班`、`2 年 3 班` 或 `203` 皆可自動判讀年級，並依後台設定（下一學年上學期自動升級／本學年下學期不升級）只顯示該年段可選日數。
- **兩段式送出防呆**：按「送出報名」先顯示核對摘要與未完成提醒，按「確認報名」才正式寫入資料庫。
- **家長自助查詢**：輸入學生姓名與家長電話（經 SHA-256 雜湊比對）查詢是否報名成功，不外洩電話、Email 或補助個資。

### 管理員後台（`admin.html`）
- **學年度＋學期分類**：名冊、統計卡片與 CSV 匯出皆可依學年度與上／下學期切換。
- **一年級～六年級卡片總覽**：進入後台先呈現各年級人數與課後／延長照顧統計，點選年級再進入該年級名冊，並支援**匯出全校或單一年級 CSV**（UTF-8 BOM，Excel 開啟不亂碼）。
- **搜尋、分頁、編輯與刪除**：修改或刪除資料時，自動同步更新家長查詢索引。
- **線上設定免改程式**：後台可直接調整頁面標題、學年學期、升級規則、開放／截止時間、上傳 PDF 簡章（≤ 650 KB），以及增刪額外管理員權限。

---

## 🏗️ 系統架構

```mermaid
flowchart LR
  P["家長瀏覽器<br/>index.html"] -->|讀取設定/簡章| S[("Firestore<br/>settings/app")]
  P -->|確認報名 writeBatch| R[("Firestore<br/>registrations")]
  P -->|寫入/查詢雜湊索引| L[("Firestore<br/>registrationLookups")]
  A["管理員瀏覽器<br/>admin.html"] -->|Email/Password 登入| Auth["Firebase Auth"]
  A -->|讀寫設定/名冊/帳號| R
  A --> S
  A --> U[("Firestore<br/>adminUsers")]
```

---

## 🤖 5 秒掛上你的 AI 直接客製化

把專案下載或 Fork 後，在你的 AI 工具（Antigravity / Cursor / Claude Code / ChatGPT）開啟資料夾，直接貼上下列提示詞（把括號內容換成貴校資訊）：

> 請先閱讀專案根目錄的 `AGENTS.md`，了解系統架構與不可破壞的驗收條件。
> 我想把這套系統改成我們學校的版本，請幫我修改：
> 1. 校名改為「【○○國小】」，圓形校徽單字改為「【○】」。
> 2. 主要管理員 Email 改為「【your-admin@school.edu.tw】」（請同步更新 `admin.js`、`firebase-service.js`、`firestore.rules`）。
> 3. `firebase-config.js` 填入以下測試／正式 Firebase Web App 設定：【貼上 firebaseConfig】。
> 4. 各年段課後照顧可選日數調整為：【例如：低年級一三四五、中年級三五、高年級三；延長照顧至 18:00】。
> 5. 調整完成後請告訴我如何啟動本機伺服器測試，以及如何部署到 GitHub Pages。

---

## 🚀 手動快速上手（約 5 分鐘）

### 1. 建立 Firebase 專案（Spark 免費方案即可）
1. 至 [Firebase Console](https://console.firebase.google.com/) 建立專案。
2. 啟用 **Authentication → Sign-in method → 電子郵件／密碼**，並在「使用者」分頁新增主要管理員帳號與密碼。
3. 建立 **Cloud Firestore** 資料庫（建議選 `asia-east1` 台灣機房）。
4. 至 **Firestore → 規則**，將專案內的 `firestore.rules`（先將 `admin@example.com` 換成貴校管理員 Email）貼上並發布。
5. 至 **專案設定 → 您的應用程式** 新增 Web App，把產生的 `firebaseConfig` 貼入 `firebase-config.js`。

### 2. 替換管理員 Email 與校名
- 將 `admin.js`、`firebase-service.js`、`firestore.rules` 中的 `admin@example.com` 換成貴校主要管理員 Email。
- 將 `index.html`、`admin.html` 中的 `範例國小` 換成貴校名稱。

### 3. 本機測試
無需任何建置工具，在專案根目錄執行：

```bash
python -m http.server 8000
```

打開瀏覽器測試：
- 家長報名頁：http://localhost:8000/
- 管理員後台：http://localhost:8000/admin.html

### 4. 部署到 GitHub Pages
1. 將修改後的專案推送至貴校的 GitHub 倉庫。
2. 至倉庫 **Settings → Pages**：
   - **Source**：`Deploy from a branch`
   - **Branch**：`main` / `/ (root)`
3. 儲存後約 1 分鐘即可透過 `https://<帳號>.github.io/<倉庫名稱>/` 正式啟用。

---

## 📖 日常操作使用說明

### 家長報名與查詢（`index.html`）
1. **閱讀簡章**：點擊「另開簡章／下載簡章」閱讀規定後，才會解鎖「我已閱讀並了解」勾選框。
2. **填寫資料**：填寫學生與家長聯絡資料；輸入班級（如 `二年三班`、`2 年 3 班`、`203`）後，系統會自動判讀年級並顯示該年段可選的課後照顧日數。
3. **兩段式確認送出**：
   - 按「**送出報名**」→ 鎖定表單、右側顯示核對摘要並提醒尚未完成（可按「返回修改」）。
   - 核對無誤後按「**確認報名**」→ 正式寫入資料庫並顯示完成視窗。
4. **查詢報名狀態**：在右側「查詢報名」輸入學生姓名與家長電話即可確認是否報名成功。

### 校方後台管理（`admin.html`）
1. **登入後台**：以管理員 Email 與密碼登入。
2. **每學期開辦前設定**（點開上方 3 個摺疊面板）：
   - **報名學期設定**：設定頁面標題、學年度、學期、升級規則（上學期選自動升一年級；下學期選不升級）與開放／截止時間。
   - **招生簡章設定**：直接上傳該學期 PDF 簡章（650 KB 以內）。
   - **後台帳號管理**：可新增協辦同仁的登入帳號，或移除額外帳號權限。
3. **檢視名冊與匯出**：
   - 上方先選「**學年度**」與「**學期**」，下方會依**一年級～六年級**卡片顯示各年級人數與課後／延長照顧人數。
   - 點選任一年級卡片即可查看該年級完整名冊，支援關鍵字搜尋、編輯、刪除（自動同步家長查詢紀錄），以及**匯出全校或單一年級 CSV**。

---

## 🔒 隱私與安全提醒

- 開發測試階段請建立**獨立的測試 Firebase 專案**並使用虛構名冊，勿將測試程式連線到正式資料庫。
- `firebaseConfig` 屬於公開前端識別資訊，資料安全仰賴 `firestore.rules` 與 Firebase Authentication，切勿將 Firestore 規則設為全面公開讀寫。
- 家長查詢功能僅透過 SHA-256 雜湊鍵回傳最少狀態欄位（不含電話、Email、補助身分）。

---

## 📄 授權

本專案採 [MIT License](./LICENSE) 開源釋出，歡迎各校自由參考、修改與使用。
