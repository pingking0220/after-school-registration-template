# AGENTS.md — 國小課後照顧班報名系統 AI 協作與架構指南

這份文件專門給 **AI 程式碼助手**（Antigravity、Claude Code、Cursor、Codex、GitHub Copilot、Gemini 等）閱讀。當其他學校 fork 或下載本專案並請 AI 協助客製化時，請依以下架構、檔案職責與驗收條件進行修改。

---

## 1. 系統定位與技術棧

- **用途**：國小課後照顧班線上報名、家長報名狀態查詢、校方後台名冊管理與 CSV 匯出（不含金流、繳費與收據流程）。
- **前端**：純靜態 HTML + CSS + 原生 ES Modules JavaScript，**無建置步驟（No build step）**，可直接部署於 **GitHub Pages**。
- **後端／資料庫**：**Firebase Web SDK `10.12.5`（ES Modules CDN）** + **Cloud Firestore** + **Firebase Authentication（Email/Password）**，免費方案（Spark Plan）即可運作。
- **本機開發**：不需安裝 npm 套件，直接在專案根目錄執行 `python -m http.server 8000`，開啟 `http://localhost:8000/` 與 `http://localhost:8000/admin.html`。

---

## 2. 檔案職責總覽

| 檔案 | 職責 |
| --- | --- |
| `index.html` | 家長報名頁 HTML 結構（簡章閱讀確認、學生／家長資料、年段課後照顧與延長照顧、補助身分、兩段式確認視窗、右側摘要與查詢表單） |
| `script.js` | 家長頁核心邏輯：載入 `settings/app`、防標題閃爍、班級字串判讀年級（`parseGradeFromClassName`）、依學期模式決定是否升級、條件欄位啟停、表單驗證、兩段式送出與家長查詢 |
| `styles.css` | 全站共用與家長頁響應式樣式 |
| `admin.html` | 管理員後台 HTML（登入頁、統計卡片、學期設定、簡章上傳、帳號管理、學年度／學期篩選、一年級～六年級卡片總覽、年級名冊表格、編輯視窗） |
| `admin.js` | 後台邏輯：登入狀態監聽、學年度與學期篩選、年級卡片統計與鑽取名冊、搜尋、分頁（20 筆／頁）、編輯／刪除（同步查詢索引）、全校／單年級 CSV 匯出（含 UTF-8 BOM） |
| `admin.css` | 後台專屬樣式（含年級卡片網格、篩選工具列、編輯對話框） |
| `firebase-config.js` | Firebase Web App 設定（`firebaseConfig`）與前端預設值（`defaultSettings`） |
| `firebase-service.js` | Firebase 初始化與所有資料操作（`loadSettings`、`saveSettings`、`uploadBrochure`、`createRegistration`、`updateRegistration`、`deleteRegistration`、`findRegistrationStatus`、`listRegistrations`、管理員帳號增刪） |
| `brochure.js` | 簡章連結處理：相容 Data URL（自動轉 Blob 下載，避免新分頁空白）、HTTPS 網址，以及選用的靜態 PDF SHA-256 對應 |
| `firestore.rules` | Firestore 安全規則：管理員白名單、報名開放期間伺服器端驗證、家長查詢索引欄位白名單 |
| `firebase.json` | Firebase CLI 部署設定（指向 `firestore.rules`） |

---

## 3. Firestore 資料結構

### `settings/app`（公開可讀、僅管理員可寫）
```json
{
  "pageTitle": "115學年度第2學期課後照顧班報名",
  "schoolYear": "115",
  "semester": "下學期",
  "registrationTerm": "sameYearSecond",
  "registrationTermLabel": "本學年度下學期",
  "registrationDisplayName": "115學年下學期",
  "registrationOpenAt": "Firestore Timestamp | null",
  "registrationCloseAt": "Firestore Timestamp | null",
  "brochurePath": "data:application/pdf;base64,... 或 https://...",
  "brochureName": "115-2課後照顧班招生簡章.pdf"
}
```
- `registrationTerm`：
  - `"nextYearFirst"`：下一學年度上學期（學生自動升一個年級；目前六年級會升為七年級並阻擋報名）。
  - `"sameYearSecond"`：本學年度下學期（維持目前年級，不升級）。
- 後台上傳 PDF 會轉為 Data URL 存入 `brochurePath`，預設限制 **650 KB**（避免超過 Firestore 單文件 1 MB 上限）。

### `registrations/{id}`（開放期間公開可建立、僅管理員可讀寫刪）
欄位由 `script.js` 的 `collectPayload()` 產生，加上 `lookupKey` 與 `submittedAt`：
- `studentName`、`gender`、`className`、`parentName`、`parentPhone`、`email`
- `registrationTerm`（例如 `"115學年下學期"`）、`currentGrade`、`enrollmentGrade`、`enrollmentBand`
- `care`（`"是"`/`"否"`）、`careDays`（陣列）、`extended`（`"是"`/`"否"`）、`extendedDays`（陣列）
- `subsidy`、`subsidyTypes`（陣列）、`notes`
- `lookupKey`（SHA-256 雜湊）、`submittedAt`（`serverTimestamp()`）、`updatedAt`（編輯時寫入）

### `registrationLookups/{lookupKey}/entries/{id}`（公開可查單一 `lookupKey`、僅開放期間可建、僅管理員可改刪）
- `lookupKey = SHA-256(normalize(studentName) + "|" + digitsOnly(parentPhone))`
- 僅存放最少查詢欄位：`registrationId`、`studentName`、`className`、`registrationTerm`、`currentGrade`、`enrollmentGrade`、`enrollmentBand`、`submittedAt`（**不可放入電話、Email、補助身分等敏感資料**）。

### `adminUsers/{email}`（僅管理員可讀寫刪）
- 存放額外授權的管理員 Email（小寫）與 `createdAt`。
- 登入仍使用 Firebase Authentication 的 Email/Password。

---

## 4. 幫新學校客製化時的必改清單

當使用者要求「幫我們學校套用這套系統」時，請逐一確認並修改：

1. **校名與識別字**：
   - `index.html`：`<title>`、`.school-mark span`（單字校徽）、`.kicker`
   - `admin.html`：`.kicker`
2. **Firebase 設定**：
   - `firebase-config.js`：填入該校獨立的 `firebaseConfig`
3. **主要管理員 Email**（3 處務必同步修改，原佔位符為 `admin@example.com`）：
   - `firestore.rules`（`isAdmin()`）
   - `firebase-service.js`（`listAdminAccounts()`、`removeAdminAccess()`）
   - `admin.js`（`renderAdminAccounts()`）
4. **各年段課後照顧可選日數與時段**（依各校作息調整）：
   - `index.html`：`data-grade="低年級"` / `中年級` / `高年級` 面板文字與星期核取方塊、延長照顧時間文字
5. **補助身分選項與提醒事項**：
   - `index.html`：`#subsidyTypes` 與 `.notice`
6. **快取破除版號**：
   - 修改 `script.js`、`admin.js`、`admin.css`、`brochure.js` 後，記得同步更新 `index.html` 與 `admin.html` 上的 `?v=YYYYMMDD-N` 查詢參數。

---

## 5. 修改時不可破壞的驗收條件

1. **防標題閃爍**：`index.html` 載入 `settings/app` 前 `#page-title` 保持 `hidden`，狀態列顯示「正在載入報名設定…」；讀取完成才顯示標題並同步 `document.title`，慢網路不可先閃出錯誤學期。
2. **簡章閱讀確認**：家長須點擊開啟或下載簡章後才解鎖 `confirmRules` 核取方塊；Data URL PDF 須走 Blob 下載流程，不可直接用 `data:` 開新分頁。
3. **兩段式報名確認**：按「送出報名」時僅鎖定表單、顯示右側摘要與「尚未報名成功」提示，**不可寫入資料庫**；按「確認報名」才以 `writeBatch` 同時寫入 `registrations` 與 `registrationLookups`。
4. **前後端雙重驗證開放期間**：前端 UI 與 `firestore.rules` 的 `registrationWindowAllowsCreate()` 皆須驗證 `registrationOpenAt` / `registrationCloseAt`。
5. **查詢索引同步**：後台編輯（包含修改姓名或電話）或刪除報名資料時，必須透過 `writeBatch` 同步搬移／更新／刪除 `registrationLookups` 索引。
6. **後台名冊分類**：預設先顯示「學年度＋學期」篩選與「一年級～六年級」卡片總覽，點選年級才展開該年級名冊，且統計卡片與 CSV 匯出皆與目前篩選連動。
7. **測試隔離原則**：開發測試務必使用虛構資料與獨立測試 Firebase 專案，勿在測試階段連線正式環境。
