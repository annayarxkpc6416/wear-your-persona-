# 衣格人格｜第一輪正式發布驗收

## 本輪修正

- 探索圖鑑採附件 A 方案：共用六張正式透明人物 WebP；完整保留 B、C 座椅，統一展示區使用 contain。三欄／兩欄，加入英文名稱、原始結果身分及獨立「目前瀏覽中」標示。收藏卡僅用於收藏下載區。
- 雙狀態吸附導覽：回到頂端顯示完整資訊，捲動後收合 Logo 與重複提示；桌機精簡高度 66px，手機依內容排列。固定排版佔位避免收合造成正文位移，依實際高度設定標題避讓。
- 縮減首屏、人物與段落留白，人物保持完整比例；未修改圖片或正式文章核心資料。
- 收藏區改為「你的風格收藏卡／風格名稱收藏卡」、統一「下載收藏卡」；下載與分享按鈕同寬。探索模式以返回本人結果取代重測。
- 補齊彈窗背景捲動鎖、關閉恢復焦點、切換後標題焦點；修正快速關閉再開啟時可能保留捲動鎖的邊界錯誤。
- 保留自動跳題、上一題、答案覆寫、V2 權重與同分判定、170ms 選取回饋、打字略過／減少動態、預載解碼、Q6／Q9、分享備援及重測確認。

## 修改檔案與納入發布範圍

本輪主要修改 `result-page.js`、`result-page.css`、`qa/final-integration.html`、新增 `qa/release-checks.js`，更新驗收／術語文件。`.github/workflows/deploy-pages.yml` 改為回歸檢查，移除原本持續失敗的重複部署流程；正式 Pages 仍由原本 main 根目錄發布，不改網址或來源。

此次提交亦納入先前已完成、尚未發布的 `index.html`、`script.js`、`style.css`、`result-content.js`、`result-assets.js`、`ui-controls.css`、測試程式與正式 WebP 人物／單品／卡牌／Q6、Q9。未提交原始 PSD、PDF、ZIP 與交接包；本機均保留。

## 實際驗收

- Edge 本機完整驗收 **ALL PASS: 456 checks**。360、390、768、1024、1440px；六風格、下載連結與 WebP 檔名、卡片原始比例、圖鑑欄數與完整人物、英文與身分標示、標題避讓、收合前後正文位置不變、同寬按鈕、探索／本人模式、原始統計不變、同分／並列案例、十題及返回修改答案。
- 桌機圖鑑在測試的 800px CSS 視窗高度可完整呈現六風格；較窄／較矮視窗以彈窗內捲動處理。真實 ESC 關閉已操作並目視確認；自動化測到關閉按鈕、外部點擊、方向鍵與焦點恢復。
- `node test-results.js` 通過：125 項不變條件（122 張網站圖片、題庫、結果資料及判定函式），修改答案／快速重複輸入／重測歸零／動態文案／抽樣對比通過。未使用的舊 Logo JPG 保留本機，未納入網站發布與測試必要素材。
- `node test-scoring-v2.js` 通過：V1／V2 各枚舉 1,048,576 種組合，V2 固定總分 30、主加分次數 10；完整統計保存在 `scoring-v2-results.json`。本輪未修改題庫、權重與判定函式。
- 本機 123 張圖片（含未發布的舊 JPG）HTTP／解碼檢查通過。六卡皆 1013×1553、兩情境圖皆 1260×540；所有原始圖片雜湊一致。
- Console 實際開啟檢查：只有 Edge `[Intervention] Images loaded lazily…` 提示，未見 JavaScript 錯誤；驗收期間 error／unhandledrejection 為 0。截圖 `screenshots/release-console.png`。
- 主要白字按鈕抽樣 6.08:1，次要文字 6.08:1，HEX 文字 5.01:1；主要按鈕至少 48px，輔助操作至少 44px。不宣稱完整 WCAG 認證。

## 發布與回復

正式網址：https://annayarxkpc6416.github.io/wear-your-persona-/

已唯讀確認 Git remote、Pages API 與最近成功紀錄：來源 `main /`，原正式提交 `63a103b8f5c81429a1a4a81698827e7116d20247`。發布沿用分支式 Pages，只推送一次、不強推。部署前保留 Git 回復標記及本機修改前快照；提交及線上驗收結果另見 `DEPLOYMENT_STATUS.md`。

## 尚未驗證／限制

未以實體 iOS／Android／Safari 驗收；原生分享以模擬成功／取消／失敗驗證分支及內容，沒有向第三方送出資料。未做真人研究、文獻補充、心理計量或完整無障礙稽核，也未提供真實網速下 LCP／CLS 量測。原本人物資料引用缺漏仍如實保留。

## 本輪 UI／UX 術語

| 術語 | 實作 |
| --- | --- |
| Lightweight Portrait Atlas／輕量人物圖鑑 | 共用完整去背人物取代收藏卡，降低探索入口資訊重量 |
| Adaptive Sticky Navigation／雙狀態吸附導覽 | 頂端完整、閱讀中精簡，依實際高度避讓標題 |
| Layout Stability／排版穩定性 | 收合保留佔位，測量正文文件座標不變；不等同已量測 CLS 指標 |
| Visual Rhythm／閱讀節奏 | 縮減首屏與段落間距，維持左文右圖及完整人物 |
| State Separation／狀態分離 | 「目前瀏覽中」與主要／次要／同分身分分開，瀏覽不改計分 |
| Contextual Copy／情境文案 | 本人與探索人稱、收藏標題、分享內容依情境切換 |
| Modal Scroll Lock／彈窗捲動鎖 | 開啟鎖定背景，快速重開不覆寫原始捲動狀態 |
| Focus Restoration／焦點恢復 | 關閉回入口、切換移至新標題，支援 ESC 與鍵盤操作 |
| Action Hierarchy／操作層級 | 收藏區以同寬下載／分享及低權重返回／重測形成層級 |

更完整術語說明見 `UI_UX_TERMS.md`。本報告是本輪結果；先前 `FINAL_INTEGRATION_REPORT.md` 屬上一輪紀錄。
