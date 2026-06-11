# Spot Drill Selector

靜態前端工具，用 `Spot_drilling_data.json` 作為資料來源，依產品系列、最大鑽孔直徑 `Az` 與刀尖角 `E1` 篩選可用刀片。

## 專案結構

- `index.html`：頁面結構、加工流程、篩選表單、示意圖與結果區。
- `styles.css`：整體版面、表單、統計卡片、表格與響應式樣式。
- `app.js`：資料讀取、資料驗證、篩選排序、畫面渲染與按鈕事件。
- `Spot_drilling_data.json`：刀片資料來源。
- `images/`：既有加工分類圖片資源，目前此頁未直接引用。

## 資料欄位

目前頁面使用下列 JSON 欄位：

| 欄位 | 用途 |
| --- | --- |
| `name` | 產品系列 |
| `angle` | 刀尖角 E1，單位 deg |
| `insert` | 刀片型號 |
| `dmax` | 最大可加工直徑 Az，單位 mm |

`Bt / tmax` 深度資料目前尚未存在於 JSON，因此頁面不建立深度篩選與深度結果欄位。日後補資料時，建議先在 JSON 加入 `tmax`，再同步更新 `index.html` 與 `app.js`。

## 本機執行

因為頁面需要 `fetch()` 讀取 JSON，建議用本機伺服器開啟：

```powershell
python -m http.server 8000
```

再瀏覽 `http://localhost:8000/`。

## 後續規劃

- 補齊 `tmax` 後新增深度篩選。
- 若資料量增加，可加入表格分頁或顯示全部結果切換。
- 若要加入多種工法，可把資料檔依工法拆分，並將流程步驟改成可互動導覽。
