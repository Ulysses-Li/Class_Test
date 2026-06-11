/*
    Spot_drilling_data.json 欄位對應表
    ------------------------------------------------------------
    JSON 欄位        畫面位置 / HTML id             用途
    name             #productType 與表格「系列」     產品系列，例如 ACE、NC_Spot_Drill。
    angle            #angle 與表格「角度」           刀尖角 E1，單位 deg。
    insert           表格「刀片型號」                刀片或刀片座型號。
    dmax             #diameter 與表格「最大直徑」    最大可加工直徑 Az，單位 mm。

    注意：
    目前 Spot_drilling_data.json 沒有 tmax / Bt 深度資料，所以畫面只使用已有的
    name、angle、insert、dmax 四個欄位。
*/

// state 存放目前頁面狀態；所有篩選與畫面更新都集中從這裡讀取。
const state = {
    products: [],    // 從 Spot_drilling_data.json 載入的完整資料陣列。
    productType: "", // 目前選擇的產品系列；空字串代表全部系列。
    technology: "Drilling",
    process: "Spot drilling"
};

// els 集中保存會被 JavaScript 操作的 HTML 元素，避免後面重複 querySelector。
const els = {
    diameter: document.querySelector("#diameter"),       // 對應 JSON dmax。
    angle: document.querySelector("#angle"),             // 對應 JSON angle。
    productType: document.querySelector("#productType"), // 對應 JSON name。
    tableShell: document.querySelector("#tableShell"),   // 放推薦結果表格的容器。
    statusPill: document.querySelector("#statusPill"),   // 右上角狀態提示。
    matchCount: document.querySelector("#matchCount"),   // 統計：符合資料筆數。
    angleCount: document.querySelector("#angleCount"),   // 統計：符合結果中的角度種類數。
    maxDiameter: document.querySelector("#maxDiameter"), // 統計：符合結果中的最大 dmax。
    resultNote: document.querySelector("#resultNote"),   // 結果區右側的筆數說明。
    technologyCards: document.querySelectorAll("[data-technology]"),
    processLayer: document.querySelector("#processLayer"),
    processCards: document.querySelectorAll("[data-process]"),
    processContent: document.querySelectorAll("[data-process-content]"),
    processPlaceholder: document.querySelector("#processPlaceholder"),
    placeholderTitle: document.querySelector("#placeholderTitle"),
    placeholderText: document.querySelector("#placeholderText")
};

// 將 input/select 的字串轉成有效數字；空值、0、負數都視為沒有輸入條件。
function numericValue(input) {
    const value = Number(input.value);
    return Number.isFinite(value) && value > 0 ? value : null;
}

// 顯示數字用：最多保留 2 位小數，整數時移除 .00。
function formatNumber(value) {
    return Number.isFinite(value) ? value.toFixed(2).replace(/\.00$/, "") : "-";
}

// 避免 JSON 文字直接塞進 HTML 時破壞表格結構。
function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function setActiveCard(cards, key, value) {
    cards.forEach(card => {
        card.classList.toggle("active", card.dataset[key] === value);
    });
}

function syncNavigation() {
    setActiveCard(els.technologyCards, "technology", state.technology);
    setActiveCard(els.processCards, "process", state.process);

    const isDrillingTechnology = state.technology === "Drilling";
    const isSpotDrilling = isDrillingTechnology && state.process === "Spot drilling";

    els.processLayer.classList.toggle("hidden", !isDrillingTechnology);
    els.processContent.forEach(section => section.classList.toggle("hidden", !isSpotDrilling));
    els.processPlaceholder.classList.toggle("hidden", isSpotDrilling);

    if (!isSpotDrilling) {
        els.placeholderTitle.textContent = isDrillingTechnology ? state.process : state.technology;
        els.placeholderText.textContent = isDrillingTechnology
            ? "Drilling 篩選資料尚未建立；目前已完成的是 Spot drilling。"
            : `${state.technology} 的第二層加工選項尚未規劃。`;
    }
}

// 依照目前畫面輸入條件，從 state.products 篩出符合的刀片資料。
function getFilteredProducts() {
    // Az 對應 dmax，E1 對應 angle，產品系列對應 name。
    const diameter = numericValue(els.diameter);
    const angle = els.angle.value ? Number(els.angle.value) : null;
    const productType = state.productType;

    return state.products
        // 產品系列：空字串代表全部；否則只保留 name 相同的資料。
        .filter(item => !productType || item.name === productType)
        // Az 最大鑽孔直徑：JSON dmax 必須大於等於使用者輸入值。
        .filter(item => diameter === null || item.dmax >= diameter)
        // E1 刀尖角：選定角度後採精準符合。
        .filter(item => angle === null || item.angle === angle)
        // 排序原則：先顯示較剛好的小直徑，再比角度，最後比系列與型號。
        .sort((a, b) =>
            a.dmax - b.dmax ||
            a.angle - b.angle ||
            a.name.localeCompare(b.name) ||
            a.insert.localeCompare(b.insert)
        );
}

// 依 JSON 內容自動建立產品系列下拉選單與角度下拉選單。
function buildFilterOptions() {
    const productNames = [...new Set(state.products.map(item => item.name))].sort();
    const angles = [...new Set(state.products.map(item => item.angle))].sort((a, b) => a - b);

    els.productType.innerHTML = [
        `<option value="">全部系列</option>`,
        ...productNames.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
    ].join("");

    els.angle.innerHTML = [
        `<option value="">不限角度</option>`,
        ...angles.map(angle => `<option value="${angle}">${angle}</option>`)
    ].join("");
}

// render 負責把最新篩選結果更新到畫面上。
function render() {
    const products = getFilteredProducts();

    // Set 會自動去除重複角度，用來計算「可用角度」種類數。
    const angles = new Set(products.map(item => item.angle));

    // 從符合結果中找最大 dmax，更新右側統計卡片。
    const maxDiameter = products.reduce((max, item) => Math.max(max, item.dmax || 0), 0);

    // 更新右側統計指標與狀態文字。
    els.matchCount.innerHTML = `${products.length} <small>pcs</small>`;
    els.angleCount.innerHTML = `${angles.size} <small>types</small>`;
    els.maxDiameter.innerHTML = `${maxDiameter ? formatNumber(maxDiameter) : "-"} <small>mm</small>`;
    els.statusPill.textContent = products.length ? "已找到可用刀片" : "無符合結果";
    els.resultNote.textContent = `共 ${products.length} 筆`;

    // 沒有符合資料時，不產生表格，改顯示提示文字。
    if (!products.length) {
        els.tableShell.innerHTML = `<div class="empty">目前條件沒有符合的刀片，請放寬系列、直徑或角度。</div>`;
        return;
    }

    const rows = products.map(item => `
        <tr>
            <td>${escapeHtml(item.name)}</td>
            <td><strong>${escapeHtml(item.insert)}</strong></td>
            <td>${item.angle} deg</td>
            <td>${formatNumber(item.dmax)} mm</td>
        </tr>
    `).join("");

    // 將表格 HTML 放進 #tableShell。
    els.tableShell.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>系列 name</th>
                    <th>刀片型號 insert</th>
                    <th>角度 angle</th>
                    <th>最大直徑 dmax</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

// 從 Spot_drilling_data.json 載入刀片資料；本頁資料來源只使用這個 JSON 檔。
async function loadProducts() {
    try {
        // cache: "no-store" 可以避免瀏覽器拿舊的 JSON 快取。
        const response = await fetch("Spot_drilling_data.json", { cache: "no-store" });
        if (!response.ok) throw new Error("Spot_drilling_data.json 讀取失敗");
        const data = await response.json();

        // Spot_drilling_data.json 目前是最外層陣列，不是 { products: [...] }。
        if (!Array.isArray(data)) {
            throw new Error("Spot_drilling_data.json 必須是資料陣列");
        }

        // 確認每筆資料都有頁面需要的欄位，讓錯誤更容易定位。
        state.products = data.map((item, index) => {
            const angle = Number(item.angle);
            const dmax = Number(item.dmax);

            if (!item.name || !item.insert || !Number.isFinite(angle) || !Number.isFinite(dmax)) {
                throw new Error(`第 ${index + 1} 筆資料缺少 name、insert、angle 或 dmax`);
            }

            return {
                name: String(item.name),
                insert: String(item.insert),
                angle,
                dmax
            };
        });

        buildFilterOptions();
        syncNavigation();
        render();
    } catch (error) {
        // 讀不到 JSON 時直接顯示錯誤，不使用任何 HTML 內建備用資料。
        state.products = [];
        els.statusPill.textContent = "資料讀取失敗";
        els.matchCount.innerHTML = `0 <small>pcs</small>`;
        els.angleCount.innerHTML = `0 <small>types</small>`;
        els.maxDiameter.innerHTML = `- <small>mm</small>`;
        els.resultNote.textContent = "無資料";
    els.tableShell.innerHTML = `<div class="empty">${escapeHtml(error.message)}。請確認 Spot_drilling_data.json 與 index.html 在同一個資料夾，並用本機伺服器開啟頁面。</div>`;
    }
}

function handleCardKeydown(event, callback) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        callback();
    }
}

els.technologyCards.forEach(card => {
    const selectTechnology = () => {
        state.technology = card.dataset.technology;
        state.process = state.technology === "Drilling" ? "Spot drilling" : "";
        syncNavigation();
    };

    card.addEventListener("click", selectTechnology);
    card.addEventListener("keydown", event => handleCardKeydown(event, selectTechnology));
});

els.processCards.forEach(card => {
    const selectProcess = () => {
        state.process = card.dataset.process;
        syncNavigation();
    };

    card.addEventListener("click", selectProcess);
    card.addEventListener("keydown", event => handleCardKeydown(event, selectProcess));
});

// 監聽 Az、E1、產品系列的輸入或選擇變化；一改變就重新篩選。
["input", "change"].forEach(eventName => {
    [els.diameter, els.angle, els.productType].forEach(input => {
        input.addEventListener(eventName, () => {
            state.productType = els.productType.value;
            render();
        });
    });
});

// 「套用篩選」按鈕：手動重新 render，一般情況下輸入時已經會即時更新。
document.querySelector("#applyBtn").addEventListener("click", () => {
    state.productType = els.productType.value;
    render();
});

// 「重設」按鈕：清空所有條件，恢復預設狀態。
document.querySelector("#resetBtn").addEventListener("click", () => {
    els.diameter.value = "";
    els.angle.value = "";
    els.productType.value = "";
    state.productType = "";
    state.technology = "Drilling";
    state.process = "Spot drilling";

    syncNavigation();
    render();
});

// 頁面載入後的第一個動作：讀取資料並渲染結果。
loadProducts();
