# 定陣台

聯盟戰棋 Set 19 的定陣參考頁。手動點選手上的棋子和散件，頁面會排出適合的陣容，並列出怎麼過渡、解鎖和營運。

所有資料都由使用者自己輸入，不讀取遊戲畫面、記憶體或網路封包，也不使用 Riot API。目前只有電腦寬螢幕版面。

## 使用

直接用瀏覽器打開 `index.html`。它是打包好的單一檔案，不需要安裝。

## 開發

需要 Node.js 16 以上，沒有其他相依套件。

| 指令 | 用途 |
| --- | --- |
| `node tft-coach/tools/update.mjs` | 改版後重抓資料並重新打包 |
| `node tft-coach/tools/bundle.mjs` | 只重新打包 `index.html` |
| `node tft-coach/tools/test.cjs` | 驗算機率和開局反推 |
| `node tft-coach/tools/check.cjs` | 上線前檢查資料是否完整 |

原始碼在 `tft-coach/`，根目錄的 `index.html` 是產生出來的，不要直接改。`routes.js`（中文步驟）和 `elite.js`（菁英推薦）要人工更新。

## 每日更新

GitHub Actions 每天排 5 個時間點（台灣 00:23、03:41、06:17、09:37、12:53），第一個成功的會更新，當天更新過就跳過。GitHub 的排程常晚幾小時。自動更新勝率、最終陣容、裝備和評級，檢查通過才上線；來源異常時沿用前一次的資料。中文步驟、菁英推薦、解鎖條件和新陣容要人工處理，需要時會自動開一個 Issue 列出來。

## 數字怎麼來

- 前四率、勝率、平均名次：MetaTFT，金牌到翡翠。是所有玩家的平均，不是單局勝率。
- 最終棋子：MetaTFT，8、9、10 等各自最多人用的組合，場次不到 300 的等級不顯示。沒有資料的陣容改用 TFTAcademy。
- 裝備、站位、2 階段過渡、海克斯和選秀順序：TFTAcademy。它沒列到的棋子，站位由本工具補上並用虛線框標示。
- 成型率：用商店機率模擬 1,000 局，選牌後才會顯示。還沒選牌時，陣容按前四率排序。收入、同行拿走的張數和古典樂的累積速度是估計值。
- 燈號標準是作者訂的，還沒有經過大量實戰驗證。

## 資料來源

[MetaTFT](https://www.metatft.com/comps)、[TFTAcademy](https://tftacademy.com/tierlist/comps)、[OP.GG × TFT Labs 菁英推薦](https://op.gg/zh-tw/tft/challenger-picks)，棋子和裝備圖片來自 Riot Data Dragon。

這是玩家自製的非官方工具，與 Riot Games 無關，也未獲其認可。遊戲名稱與圖片的權利屬於 Riot Games。
