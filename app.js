/*
            畫面欄位與資料欄位對應表
            ------------------------------------------------------------
            畫面名稱                  HTML id / class        JSON 欄位
            最大鑽孔直徑 Az           #diameter              dmax
            最大鑽孔深度 Bt           #depth                 tmax
            刀尖角 E1                 #angle                 angle
            材質 / 塗層快速篩選       .chip[data-grade]      gradeOfInsert
            推薦結果 Code             表格第 1 欄            insertCode
            推薦結果 Insert           表格第 2 欄            insert
            推薦結果 Coating          表格第 7 欄            coating
            推薦結果 ISO              表格第 8 欄            grade

            篩選邏輯
            ------------------------------------------------------------
            1. 使用者輸入的直徑 <= 刀片資料 dmax，代表刀片可加工該直徑。
            2. 使用者輸入的深度 <= 刀片資料 tmax，代表刀片可加工該深度。
            3. 刀尖角依照「<、=、>」按鈕，與資料 angle 做比較。
            4. 材質按鈕若不是「全部」，就只顯示 gradeOfInsert 相同的資料。
        */

        // state 存放「目前頁面狀態」，所有篩選與渲染都會參考這裡。
        const state = {
            products: [],      // 從 ACE_Inserts.json 載入後的所有刀片資料。
            angleMode: "eq",   // 刀尖角比較模式：lt = 小於、eq = 等於、gt = 大於。
            grade: ""          // 目前選擇的材質；空字串代表「全部」。
        };

        // els 集中保存畫面上會被 JavaScript 操作的元素，避免後面重複 querySelector。
        const els = {
            diameter: document.querySelector("#diameter"),       // 對應 Az 最大鑽孔直徑。
            depth: document.querySelector("#depth"),             // 對應 Bt 最大鑽孔深度。
            angle: document.querySelector("#angle"),             // 對應 E1 刀尖角。
            tableShell: document.querySelector("#tableShell"),   // 放推薦結果表格的容器。
            statusPill: document.querySelector("#statusPill"),   // 右上角狀態提示。
            matchCount: document.querySelector("#matchCount"),   // 統計：符合刀片數量。
            angleCount: document.querySelector("#angleCount"),   // 統計：符合結果中的角度種類數。
            maxDiameter: document.querySelector("#maxDiameter"), // 統計：符合結果中的最大 dmax。
            maxDepth: document.querySelector("#maxDepth"),       // 統計：符合結果中的最大 tmax。
            resultNote: document.querySelector("#resultNote")    // 結果區右側的筆數說明。
        };

        // 將 input 的字串轉成有效數字；空值、0、負數都視為沒有輸入條件。
        function numericValue(input) {
            const value = Number(input.value);
            return Number.isFinite(value) && value > 0 ? value : null;
        }

        // 判斷某筆刀片資料的 angle 是否符合目前選擇的角度條件。
        function angleMatches(productAngle, selectedAngle) {
            // 沒選角度時不限制 angle。
            if (!selectedAngle) return true;

            // data-mode="lt" 對應畫面上的「<」按鈕。
            if (state.angleMode === "lt") return productAngle < selectedAngle;

            // data-mode="gt" 對應畫面上的「>」按鈕。
            if (state.angleMode === "gt") return productAngle > selectedAngle;

            // 預設 eq，對應畫面上的「=」按鈕。
            return productAngle === selectedAngle;
        }

        // 依照目前畫面輸入條件，從 state.products 篩出符合的刀片資料。
        function getFilteredProducts() {
            // 讀取使用者輸入：Az、Bt、E1。
            const diameter = numericValue(els.diameter);
            const depth = numericValue(els.depth);
            const angle = els.angle.value ? Number(els.angle.value) : null;

            return state.products
                // Az 對應 JSON 的 dmax：刀片最大直徑必須大於等於使用者需求。
                .filter(item => diameter === null || item.dmax >= diameter)
                // Bt 對應 JSON 的 tmax：刀片最大深度必須大於等於使用者需求。
                .filter(item => depth === null || item.tmax >= depth)
                // E1 對應 JSON 的 angle：依照 <、=、> 模式比較。
                .filter(item => angleMatches(item.angle, angle))
                // 材質按鈕對應 JSON 的 gradeOfInsert；空字串代表不篩選。
                .filter(item => !state.grade || item.gradeOfInsert === state.grade)
                // 排序原則：先顯示剛好符合的小直徑，再比深度，最後比角度。
                .sort((a, b) => a.dmax - b.dmax || a.tmax - b.tmax || a.angle - b.angle);
        }

        // 顯示數字用：最多保留 2 位小數，整數時移除 .00。
        function formatNumber(value) {
            return Number.isFinite(value) ? value.toFixed(2).replace(/\.00$/, "") : "-";
        }

        // render 負責把最新篩選結果更新到畫面上。
        function render() {
            const products = getFilteredProducts();

            // Set 會自動去除重複角度，用來計算「可用角度」種類數。
            const angles = new Set(products.map(item => item.angle));

            // 從符合結果中找最大 dmax / tmax，更新右側統計卡片。
            const maxDiameter = products.reduce((max, item) => Math.max(max, item.dmax || 0), 0);
            const maxDepth = products.reduce((max, item) => Math.max(max, item.tmax || 0), 0);

            // 更新右側 4 個統計指標與狀態文字。
            els.matchCount.innerHTML = `${products.length} <small>pcs</small>`;
            els.angleCount.innerHTML = `${angles.size} <small>types</small>`;
            els.maxDiameter.innerHTML = `${maxDiameter ? formatNumber(maxDiameter) : "-"} <small>mm</small>`;
            els.maxDepth.innerHTML = `${maxDepth ? formatNumber(maxDepth) : "-"} <small>mm</small>`;
            els.statusPill.textContent = products.length ? "已找到可用刀片" : "無符合結果";
            els.resultNote.textContent = `顯示 ${Math.min(products.length, 12)} / ${products.length} 筆`;

            // 沒有符合資料時，不產生表格，改顯示提示文字。
            if (!products.length) {
                els.tableShell.innerHTML = `<div class="empty">目前條件沒有符合的刀片，請放寬直徑、深度或角度。</div>`;
                return;
            }

            // 只顯示前 12 筆，避免表格太長；若要全顯示，可移除 slice(0, 12)。
            const rows = products.slice(0, 12).map(item => `
                <tr>
                    <td><strong>${item.insertCode}</strong></td>
                    <td>${item.insert}</td>
                    <td>${item.angle} deg</td>
                    <td>${formatNumber(item.dmax)}</td>
                    <td>${formatNumber(item.tmax)}</td>
                    <td>${item.gradeOfInsert}</td>
                    <td>${item.coating}</td>
                    <td>${item.grade}</td>
                </tr>
            `).join("");

            // 將表格 HTML 放進 #tableShell。
            els.tableShell.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Insert</th>
                            <th>angle</th>
                            <th>D max</th>
                            <th>T max</th>
                            <th>Grade</th>
                            <th>Coating</th>
                            <th>ISO</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            `;
        }

        // 從 ACE_Inserts.json 載入刀片資料；本頁資料來源只使用這個 JSON 檔。
        async function loadProducts() {
            try {
                // cache: "no-store" 可以避免瀏覽器拿舊的 JSON 快取。
                const response = await fetch("ACE_Inserts.json", { cache: "no-store" });
                if (!response.ok) throw new Error("ACE_Inserts.json 讀取失敗");
                const data = await response.json();

                // ACE_Inserts.json 需要有 products 陣列，頁面才知道有哪些刀片資料。
                if (!Array.isArray(data.products)) {
                    throw new Error("ACE_Inserts.json 缺少 products 陣列");
                }

                state.products = data.products;
                render();
            } catch (error) {
                // 讀不到 JSON 時直接顯示錯誤，不使用任何 HTML 內建備用資料。
                state.products = [];
                els.statusPill.textContent = "資料讀取失敗";
                els.matchCount.innerHTML = `0 <small>pcs</small>`;
                els.angleCount.innerHTML = `0 <small>types</small>`;
                els.maxDiameter.innerHTML = `- <small>mm</small>`;
                els.maxDepth.innerHTML = `- <small>mm</small>`;
                els.resultNote.textContent = "無資料";
                els.tableShell.innerHTML = `<div class="empty">${error.message}。請確認 ACE_Inserts.json 與 index.html 在同一個資料夾，並用本機伺服器開啟頁面。</div>`;
            }
        }

        // 監聽角度比較按鈕：「<」「=」「>」。
        document.querySelectorAll(".segmented button").forEach(button => {
            button.addEventListener("click", () => {
                // 先清除所有按鈕的 active，再把目前點擊的按鈕設為 active。
                document.querySelectorAll(".segmented button").forEach(item => item.classList.remove("active"));
                button.classList.add("active");

                // data-mode 來自 HTML，例如 data-mode="eq"。
                state.angleMode = button.dataset.mode;
                render();
            });
        });

        // 監聽材質 / 塗層快速篩選按鈕。
        document.querySelectorAll(".chip").forEach(button => {
            button.addEventListener("click", () => {
                document.querySelectorAll(".chip").forEach(item => item.classList.remove("active"));
                button.classList.add("active");

                // data-grade 會是 NC2057、NC5254、XP9000，或空字串代表全部。
                state.grade = button.dataset.grade;
                render();
            });
        });

        // 監聽 Az、Bt、E1 的輸入或選擇變化；一改變就重新篩選。
        ["input", "change"].forEach(eventName => {
            [els.diameter, els.depth, els.angle].forEach(input => input.addEventListener(eventName, render));
        });

        // 「套用篩選」按鈕：手動重新 render，一般情況下輸入時已經會即時更新。
        document.querySelector("#applyBtn").addEventListener("click", render);

        // 「重設」按鈕：清空所有條件，恢復預設狀態。
        document.querySelector("#resetBtn").addEventListener("click", () => {
            els.diameter.value = "";
            els.depth.value = "";
            els.angle.value = "";
            state.angleMode = "eq";
            state.grade = "";

            // 重設角度按鈕，讓「=」恢復 active。
            document.querySelectorAll(".segmented button").forEach(item => item.classList.toggle("active", item.dataset.mode === "eq"));

            // 重設材質按鈕，讓「全部」恢復 active。
            document.querySelectorAll(".chip").forEach(item => item.classList.toggle("active", item.dataset.grade === ""));
            render();
        });

        // 頁面載入後的第一個動作：讀取資料並渲染結果。
        loadProducts();
