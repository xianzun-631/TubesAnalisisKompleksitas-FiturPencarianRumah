"use strict";


class SearchStrategy {
    constructor(name) {
        this.name = name;
    }

    /**
     * @param {Array<Object>} data - Array objek rumah
     * @param {number} targetId - ID rumah yang dicari
     * @returns {{ found: boolean, index: number, item: Object|null, steps: number }}
     */
    search(_data, _targetId) {
        throw new Error("Method search() harus diimplementasikan oleh subclass.");
    }
}


class LinearSearchStrategy extends SearchStrategy {
    constructor() {
        super("Linear Search (Iteratif)");
    }

    search(data, targetId) {
        let steps = 0;
        for (let i = 0; i < data.length; i++) {
            steps++;
            if (data[i].id === targetId) {
                return { found: true, index: i, item: data[i], steps };
            }
        }
        return { found: false, index: -1, item: null, steps };
    }
}


class BinarySearchStrategy extends SearchStrategy {
    constructor() {
        super("Binary Search (Rekursif)");
    }

    search(data, targetId) {
        return this._binarySearchRecursive(data, targetId, 0, data.length - 1, 0);
    }

    _binarySearchRecursive(data, targetId, low, high, steps) {
        if (low > high) {
            return { found: false, index: -1, item: null, steps };
        }

        const mid = Math.floor((low + high) / 2);
        const currentSteps = steps + 1;
        const midId = data[mid].id;

        if (midId === targetId) {
            return { found: true, index: mid, item: data[mid], steps: currentSteps };
        }
        if (targetId < midId) {
            return this._binarySearchRecursive(data, targetId, low, mid - 1, currentSteps);
        }
        return this._binarySearchRecursive(data, targetId, mid + 1, high, currentSteps);
    }
}


class SearchContext {
    constructor(strategy) {
        this.strategy = strategy;
    }

    setStrategy(strategy) {
        this.strategy = strategy;
    }

    execute(data, targetId) {
        return this.strategy.search(data, targetId);
    }
}


function mergeSortById(arr, stats) {
    if (arr.length <= 1) {
        return arr;
    }
    const mid = Math.floor(arr.length / 2);
    const left = mergeSortById(sliceArray(arr, 0, mid), stats);
    const right = mergeSortById(sliceArray(arr, mid, arr.length), stats);
    return mergeById(left, right, stats);
}

function sliceArray(arr, start, end) {
    const result = new Array(end - start);
    for (let i = start; i < end; i++) {
        result[i - start] = arr[i];
    }
    return result;
}

function mergeById(left, right, stats) {
    const merged = new Array(left.length + right.length);
    let i = 0;
    let j = 0;
    let k = 0;

    while (i < left.length && j < right.length) {
        stats.comparisons++;
        if (left[i].id <= right[j].id) {
            merged[k++] = left[i++];
        } else {
            merged[k++] = right[j++];
        }
    }
    while (i < left.length) {
        merged[k++] = left[i++];
    }
    while (j < right.length) {
        merged[k++] = right[j++];
    }
    return merged;
}



function parseCsvLine(line) {
    const cols = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
            cols[cols.length] = current.trim();
            current = "";
        } else {
            current += ch;
        }
    }
    cols[cols.length] = current.trim();
    return cols;
}

function findHeaderIndex(headers, targetName) {
    for (let i = 0; i < headers.length; i++) {
        if (headers[i].toLowerCase() === targetName.toLowerCase()) {
            return i;
        }
    }
    return -1;
}

function parseHouseCsv(csvText) {
    const lines = csvText.split(/\r?\n/);
    if (lines.length < 2) {
        throw new Error("Isi CSV kosong atau tidak valid.");
    }

    const headers = parseCsvLine(lines[0]);
    const idIdx = findHeaderIndex(headers, "id");
    const yrBuiltIdx = findHeaderIndex(headers, "yr_built");
    const bathIdx = findHeaderIndex(headers, "bathrooms");
    const bedIdx = findHeaderIndex(headers, "bedrooms");
    const priceIdx = findHeaderIndex(headers, "price");
    const sqftIdx = findHeaderIndex(headers, "sqft_living");

    if (idIdx === -1) {
        throw new Error("Kolom 'id' tidak ditemukan pada dataset CSV.");
    }

    const records = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === "") continue;

        const cols = parseCsvLine(line);
        const idVal = Number(cols[idIdx]);
        if (!Number.isFinite(idVal)) continue;

        records[records.length] = {
            id: idVal,
            yr_built: yrBuiltIdx !== -1 ? cols[yrBuiltIdx] : "-",
            bathrooms: bathIdx !== -1 ? cols[bathIdx] : "-",
            bedrooms: bedIdx !== -1 ? cols[bedIdx] : "-",
            price: priceIdx !== -1 ? Number(cols[priceIdx]) : null,
            sqft_living: sqftIdx !== -1 ? cols[sqftIdx] : "-",
        };
    }

    return records;
}


const BENCHMARK_SIZES = [100, 250, 500, 750, 1000, 5000, 10000, 20000];

const state = {
    rawData: [],
    sortedData: [],
    sortTimeMs: 0,
    sortComparisons: 0,
    lastBenchmarkResults: [],
};

const linearStrategy = new LinearSearchStrategy();
const binaryStrategy = new BinarySearchStrategy();
const searchContext = new SearchContext(linearStrategy);

const elBadge = document.getElementById("dataset-badge");
const elStatus = document.getElementById("dataset-status");
const elMeta = document.getElementById("dataset-meta");
const elMetaTotal = document.getElementById("meta-total");
const elMetaSortTime = document.getElementById("meta-sort-time");
const elMetaSortSteps = document.getElementById("meta-sort-steps");
const elFallback = document.getElementById("fallback-upload");
const elFileInput = document.getElementById("csv-file-input");

const elTargetId = document.getElementById("target-id");
const elAlgoSelect = document.getElementById("algorithm-select");
const elBtnSearch = document.getElementById("btn-search");
const elBtnBenchmark = document.getElementById("btn-benchmark");
const elRepeatSelect = document.getElementById("repeat-select");
const elBenchStatus = document.getElementById("benchmark-status");
const elBenchOutput = document.getElementById("benchmark-output");
const elBenchTbody = document.getElementById("benchmark-tbody");
const elBtnCopyMd = document.getElementById("btn-copy-md");
const elCopyStatus = document.getElementById("copy-status");

const elResultBox = document.getElementById("search-result");
const elResultStatus = document.getElementById("result-status");
const elResultAlgo = document.getElementById("result-algo");
const elResultSteps = document.getElementById("result-steps");
const elResultTime = document.getElementById("result-time");
const elResultIndex = document.getElementById("result-index");
const elPropertyDetail = document.getElementById("property-detail");



function processLoadedCsv(csvText, sourceLabel) {
    const records = parseHouseCsv(csvText);
    if (records.length === 0) {
        throw new Error("Tidak ada baris valid dengan kolom 'id' numerik.");
    }

    state.rawData = records;

    const sortStats = { comparisons: 0 };
    const t0 = performance.now();
    state.sortedData = mergeSortById(sliceArray(records, 0, records.length), sortStats);
    const t1 = performance.now();

    state.sortTimeMs = t1 - t0;
    state.sortComparisons = sortStats.comparisons;

    elBadge.textContent = "Siap";
    elBadge.className = "badge badge-success";
    elStatus.textContent = `Dataset berhasil dimuat dari ${sourceLabel}.`;
    elMetaTotal.textContent = state.rawData.length.toLocaleString("id-ID");
    elMetaSortTime.textContent = state.sortTimeMs.toFixed(3);
    elMetaSortSteps.textContent = state.sortComparisons.toLocaleString("id-ID");
    elMeta.hidden = false;
    elFallback.hidden = true;

    elBtnSearch.disabled = false;
    elBtnBenchmark.disabled = false;
    const chips = document.querySelectorAll(".btn-chip");
    for (let i = 0; i < chips.length; i++) {
        chips[i].disabled = false;
    }
}

async function initDataset() {
    try {
        const response = await fetch("./Data/house_prices.csv");
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const csvText = await response.text();
        processLoadedCsv(csvText, "./Data/house_prices.csv");
    } catch (_err) {
        elBadge.textContent = "Perlu Pilih File";
        elBadge.className = "badge badge-danger";
        elStatus.textContent =
            "Gagal memuat ./Data/house_prices.csv otomatis (pastikan dijalankan lewat Live Server atau pilih file manual).";
        elFallback.hidden = false;
    }
}

elFileInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            processLoadedCsv(String(e.target.result), file.name);
        } catch (err) {
            elBadge.textContent = "Error CSV";
            elBadge.className = "badge badge-danger";
            elStatus.textContent = err.message;
        }
    };
    reader.readAsText(file);
});



function measureAverageSearchTime(strategy, data, targetId, repeats) {
    let result = null;
    searchContext.setStrategy(strategy);

    const start = performance.now();
    for (let i = 0; i < repeats; i++) {
        result = searchContext.execute(data, targetId);
    }
    const end = performance.now();

    return {
        avgTimeMs: (end - start) / repeats,
        result,
    };
}

function formatPrice(val) {
    if (val === null || !Number.isFinite(val)) return "-";
    return "$" + val.toLocaleString("en-US");
}

function handleSingleSearch() {
    const rawInput = elTargetId.value.trim();
    if (rawInput === "") {
        alert("Masukkan ID rumah terlebih dahulu.");
        return;
    }
    const targetId = Number(rawInput);
    if (!Number.isFinite(targetId)) {
        alert("ID rumah harus berupa angka.");
        return;
    }

    const mode = elAlgoSelect.value;
    const isBinary = mode === "binary";
    const strategy = isBinary ? binaryStrategy : linearStrategy;
    const dataset = isBinary ? state.sortedData : state.rawData;

    const { avgTimeMs, result } = measureAverageSearchTime(strategy, dataset, targetId, 1000);

    elResultBox.hidden = false;
    elResultAlgo.textContent = strategy.name;
    elResultSteps.textContent = `${result.steps.toLocaleString("id-ID")} langkah`;
    elResultTime.textContent = `${avgTimeMs.toFixed(6)} ms`;
    elResultIndex.textContent = result.found
        ? `${result.index} (${isBinary ? "data terurut" : "data asal"})`
        : "-";

    if (result.found) {
        elResultStatus.textContent = "Ditemukan";
        elResultStatus.className = "badge badge-success";

        const h = result.item;
        elPropertyDetail.innerHTML = `
      <div class="detail-item"><span>ID Properti</span><strong>${h.id}</strong></div>
      <div class="detail-item"><span>Tahun Dibangun</span><strong>${h.yr_built}</strong></div>
      <div class="detail-item"><span>Kamar Mandi</span><strong>${h.bathrooms}</strong></div>
      <div class="detail-item"><span>Kamar Tidur</span><strong>${h.bedrooms}</strong></div>
      <div class="detail-item"><span>Luas Bangunan (sqft)</span><strong>${h.sqft_living}</strong></div>
      <div class="detail-item"><span>Harga</span><strong>${formatPrice(h.price)}</strong></div>
    `;
        elPropertyDetail.hidden = false;
    } else {
        elResultStatus.textContent = "Tidak Ditemukan";
        elResultStatus.className = "badge badge-danger";
        elPropertyDetail.hidden = true;
    }
}

elBtnSearch.addEventListener("click", handleSingleSearch);
elTargetId.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !elBtnSearch.disabled) {
        handleSingleSearch();
    }
});


const quickChips = document.querySelectorAll(".btn-chip");
for (let i = 0; i < quickChips.length; i++) {
    quickChips[i].addEventListener("click", () => {
        const sampleType = quickChips[i].getAttribute("data-sample");
        if (sampleType === "first") {
            elTargetId.value = state.rawData[0].id;
        } else if (sampleType === "mid-sorted") {
            const mid = Math.floor((state.sortedData.length - 1) / 2);
            elTargetId.value = state.sortedData[mid].id;
        } else if (sampleType === "random") {
            const randIdx = Math.floor(state.rawData.length * 0.5);
            elTargetId.value = state.rawData[randIdx].id;
        } else if (sampleType === "last") {
            elTargetId.value = state.rawData[state.rawData.length - 1].id;
        } else if (sampleType === "missing") {
            elTargetId.value = "999999999999";
        }
    });
}


function sampleData(source, n) {
    const result = new Array(n);
    const len = source.length;
    for (let i = 0; i < n; i++) {
        result[i] = source[i % len];
    }
    return result;
}

function runBenchmark() {
    const repeats = Number(elRepeatSelect.value);
    elBtnBenchmark.disabled = true;
    elBenchStatus.textContent = "Menjalankan benchmark...";

    
    setTimeout(() => {
        const results = [];
        const missingId = -1; 

        for (let i = 0; i < BENCHMARK_SIZES.length; i++) {
            const n = BENCHMARK_SIZES[i];
            const rawSample = sampleData(state.rawData, n);
            const sortedSample = mergeSortById(sliceArray(rawSample, 0, n), { comparisons: 0 });

          
            const bestTargetLinear = rawSample[0].id;
            const bestTargetBinary = sortedSample[Math.floor((n - 1) / 2)].id;

            
            const avgTarget = rawSample[Math.floor(n / 2)].id;

            
            const worstTarget = missingId;

            const linearBest = measureAverageSearchTime(linearStrategy, rawSample, bestTargetLinear, repeats);
            const binaryBest = measureAverageSearchTime(binaryStrategy, sortedSample, bestTargetBinary, repeats);

            const linearAvg = measureAverageSearchTime(linearStrategy, rawSample, avgTarget, repeats);
            const binaryAvg = measureAverageSearchTime(binaryStrategy, sortedSample, avgTarget, repeats);

            const linearWorst = measureAverageSearchTime(linearStrategy, rawSample, worstTarget, repeats);
            const binaryWorst = measureAverageSearchTime(binaryStrategy, sortedSample, worstTarget, repeats);

            results[results.length] = {
                n,
                linearBest,
                binaryBest,
                linearAvg,
                binaryAvg,
                linearWorst,
                binaryWorst,
            };
        }

        state.lastBenchmarkResults = results;
        renderBenchmarkTable(results);
        renderAllCharts(results);

        elBenchOutput.hidden = false;
        elBenchStatus.textContent = `Selesai! (${BENCHMARK_SIZES.length} ukuran data × ${repeats.toLocaleString("id-ID")} pengulangan)`;
        elBtnBenchmark.disabled = false;
    }, 30);
}

elBtnBenchmark.addEventListener("click", runBenchmark);

function renderBenchmarkTable(results) {
    let html = "";
    for (let i = 0; i < results.length; i++) {
        const r = results[i];
        html += `
      <tr>
        <td><strong>${r.n.toLocaleString("id-ID")}</strong></td>
        <td>${r.linearBest.avgTimeMs.toFixed(6)} ms<br><small>(${r.linearBest.result.steps} langkah)</small></td>
        <td>${r.binaryBest.avgTimeMs.toFixed(6)} ms<br><small>(${r.binaryBest.result.steps} langkah)</small></td>
        <td>${r.linearAvg.avgTimeMs.toFixed(6)} ms<br><small>(${r.linearAvg.result.steps} langkah)</small></td>
        <td>${r.binaryAvg.avgTimeMs.toFixed(6)} ms<br><small>(${r.binaryAvg.result.steps} langkah)</small></td>
        <td>${r.linearWorst.avgTimeMs.toFixed(6)} ms<br><small>(${r.linearWorst.result.steps} langkah)</small></td>
        <td>${r.binaryWorst.avgTimeMs.toFixed(6)} ms<br><small>(${r.binaryWorst.result.steps} langkah)</small></td>
      </tr>
    `;
    }
    elBenchTbody.innerHTML = html;
}



function drawLineChart(canvasId, labels, seriesA, seriesB, yLabel) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const pad = { top: 36, right: 24, bottom: 52, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let maxY = 0;
    for (let i = 0; i < seriesA.data.length; i++) {
        if (seriesA.data[i] > maxY) maxY = seriesA.data[i];
    }
    for (let i = 0; i < seriesB.data.length; i++) {
        if (seriesB.data[i] > maxY) maxY = seriesB.data[i];
    }
    if (maxY === 0) maxY = 1;
    maxY *= 1.15;

    const ticks = 5;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let t = 0; t <= ticks; t++) {
        const val = (maxY / ticks) * t;
        const y = pad.top + plotH - (val / maxY) * plotH;

        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#475569";
        const formatted = val >= 10 ? val.toFixed(0) : val.toFixed(4);
        ctx.fillText(formatted, pad.left - 8, y);
    }

    
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

   
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#475569";
    const stepX = plotW / (labels.length - 1);
    for (let i = 0; i < labels.length; i++) {
        const x = pad.left + stepX * i;
        ctx.fillText(String(labels[i]), x, pad.top + plotH + 8);
    }

    
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillStyle = "#1e293b";
    ctx.fillText("Ukuran Data (n)", pad.left + plotW / 2, H - 18);

    
    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    
    function plotSeries(series) {
        ctx.strokeStyle = series.color;
        ctx.fillStyle = series.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        for (let i = 0; i < series.data.length; i++) {
            const x = pad.left + stepX * i;
            const y = pad.top + plotH - (series.data[i] / maxY) * plotH;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        for (let i = 0; i < series.data.length; i++) {
            const x = pad.left + stepX * i;
            const y = pad.top + plotH - (series.data[i] / maxY) * plotH;
            ctx.beginPath();
            ctx.arc(x, y, 3.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    plotSeries(seriesA);
    plotSeries(seriesB);

    
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    ctx.fillStyle = seriesA.color;
    ctx.fillRect(pad.left, 12, 14, 4);
    ctx.fillStyle = "#1e293b";
    ctx.fillText(seriesA.label, pad.left + 20, 14);

    ctx.fillStyle = seriesB.color;
    ctx.fillRect(pad.left + 170, 12, 14, 4);
    ctx.fillStyle = "#1e293b";
    ctx.fillText(seriesB.label, pad.left + 190, 14);
}

function renderAllCharts(results) {
    const labels = new Array(results.length);
    const bestL = [], bestB = [];
    const avgL = [], avgB = [];
    const worstL = [], worstB = [];
    const stepsL = [], stepsB = [];

    for (let i = 0; i < results.length; i++) {
        const r = results[i];
        labels[i] = r.n;
        bestL[i] = r.linearBest.avgTimeMs;
        bestB[i] = r.binaryBest.avgTimeMs;
        avgL[i] = r.linearAvg.avgTimeMs;
        avgB[i] = r.binaryAvg.avgTimeMs;
        worstL[i] = r.linearWorst.avgTimeMs;
        worstB[i] = r.binaryWorst.avgTimeMs;
        stepsL[i] = r.linearWorst.result.steps;
        stepsB[i] = r.binaryWorst.result.steps;
    }

    drawLineChart(
        "chart-best",
        labels,
        { label: "Linear Search", color: "#dc2626", data: bestL },
        { label: "Binary Search", color: "#2563eb", data: bestB },
        "Waktu (ms)"
    );
    drawLineChart(
        "chart-avg",
        labels,
        { label: "Linear Search", color: "#dc2626", data: avgL },
        { label: "Binary Search", color: "#2563eb", data: avgB },
        "Waktu (ms)"
    );
    drawLineChart(
        "chart-worst",
        labels,
        { label: "Linear Search", color: "#dc2626", data: worstL },
        { label: "Binary Search", color: "#2563eb", data: worstB },
        "Waktu (ms)"
    );
    drawLineChart(
        "chart-steps",
        labels,
        { label: "Linear Search", color: "#dc2626", data: stepsL },
        { label: "Binary Search", color: "#2563eb", data: stepsB },
        "Langkah"
    );
}


const downloadBtns = document.querySelectorAll("[data-download]");
for (let i = 0; i < downloadBtns.length; i++) {
    downloadBtns[i].addEventListener("click", () => {
        const canvasId = downloadBtns[i].getAttribute("data-download");
        const canvas = document.getElementById(canvasId);
        const link = document.createElement("a");
        link.download = `${canvasId}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
    });
}


elBtnCopyMd.addEventListener("click", () => {
    if (state.lastBenchmarkResults.length === 0) return;

    let md = "| Ukuran Data (n) | Linear Best (ms / langkah) | Binary Best (ms / langkah) | Linear Avg (ms / langkah) | Binary Avg (ms / langkah) | Linear Worst (ms / langkah) | Binary Worst (ms / langkah) |\n";
    md += "| :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

    for (let i = 0; i < state.lastBenchmarkResults.length; i++) {
        const r = state.lastBenchmarkResults[i];
        md += `| ${r.n} | ${r.linearBest.avgTimeMs.toFixed(6)} / ${r.linearBest.result.steps} | ${r.binaryBest.avgTimeMs.toFixed(6)} / ${r.binaryBest.result.steps} | ${r.linearAvg.avgTimeMs.toFixed(6)} / ${r.linearAvg.result.steps} | ${r.binaryAvg.avgTimeMs.toFixed(6)} / ${r.binaryAvg.result.steps} | ${r.linearWorst.avgTimeMs.toFixed(6)} / ${r.linearWorst.result.steps} | ${r.binaryWorst.avgTimeMs.toFixed(6)} / ${r.binaryWorst.result.steps} |\n`;
    }

    navigator.clipboard.writeText(md).then(() => {
        elCopyStatus.textContent = "Tabel Markdown tersalin ke clipboard!";
        setTimeout(() => {
            elCopyStatus.textContent = "";
        }, 2500);
    });
});


initDataset();