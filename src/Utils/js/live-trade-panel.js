/* Live Trade page : the strategy part of the Trade Panel.

   - The form shows the strategy live trading uses (liveStrategy.json).
   - While the panel is open every indicator shows its current value and BUY / SELL, also for values not saved yet.
   - "Save and use in live trading" stores the form. MetaTrader 5 uses it from the next candle close.
   - "Show line on chart" draws an indicator on the chart (remembered in this browser, it does not change trading).

   Needs live-trade.js (window.LiveChart), indicator-lines.js and strategy-panel.js. */
(function () {

    const OPTIONS_URL = "/api/v1/trading/strategyOptions?scope=live";
    const SAVE_URL = "/api/v1/trading/liveStrategy";
    const VALUES_URL = "/api/v1/trading/liveIndicators";
    const SHOWN_KEY = "liveTradeIndicators";
    const REFRESH_MS = 4000;

    const lines = IndicatorLines.create(window.LiveChart.chart);
    const timeZoneShift = window.LiveChart.timeZoneShift;

    const modal = document.getElementById("tradePanel");
    const signalBox = document.getElementById("panelSignal");
    const statusText = document.getElementById("panelStatus");

    let panel = null;
    let savedStrategy = null;      /* What live trading uses now. */
    let savedText = "";            /* The form right after it was filled : a difference means unsaved changes. */
    let isRefreshing = false;
    let refreshAgain = false;

    function setStatus(text, kind) {
        statusText.textContent = text;
        statusText.className = "live-trade-modal-status" + (kind ? " live-trade-modal-status-" + kind : "");
    };

    function isChanged() {
        return panel !== null && JSON.stringify(panel.read()) !== savedText;
    };

    function showUnsaved() {
        if (isChanged()) setStatus("Not saved yet. Live trading still uses the saved values.", "warning");
        else setStatus("");
    };

    function readShown() {
        try {
            const shown = JSON.parse(Cookies.get(SHOWN_KEY));
            return Array.isArray(shown) ? shown : [];
        } catch (error) { return []; };
    };

    function drawSignal(answer) {
        signalBox.className = "live-trade-signal";

        if (answer.waiting) {
            signalBox.textContent = "Waiting for candles from MetaTrader 5...";
            return;
        };

        const signal = answer.signal;
        const where = " (last closed " + signal.timeframe + " candle)";
        const prefix = isChanged() ? "Preview, not saved: " : "";

        if (!signal.active) signalBox.textContent = prefix + "No direction indicator is ticked, so no new trade is opened.";
        else if (!signal.ready) signalBox.textContent = prefix + "Waiting for every ticked indicator to have a value.";
        else if (signal.direction === 0) signalBox.textContent = prefix + "No trade: the ticked indicators do not agree" + where;
        else if (!signal.filtersOk) signalBox.textContent = prefix + (signal.direction === 1 ? "BUY" : "SELL") + " direction, but ADX is below the minimum, so no new trade" + where;
        else {
            signalBox.textContent = prefix + (signal.direction === 1 ? "BUY" : "SELL") + " signal" + where;
            signalBox.classList.add(signal.direction === 1 ? "live-trade-signal-buy" : "live-trade-signal-sell");
        };
    };

    /* Asks the server for the values and the chart lines. With the panel closed only the saved strategy is used. */
    async function refresh() {
        if (!panel) return;
        if (isRefreshing) { refreshAgain = true; return; };

        const shown = panel.shownOnChart();
        if (modal.hidden && !shown.length) { lines.clear(); return; };

        isRefreshing = true;
        try {
            const response = await fetch(VALUES_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ strategy: modal.hidden ? savedStrategy : panel.read(), show: shown })
            });
            const answer = await response.json();

            if (!response.ok) {
                setStatus(answer.message || "The values could not be calculated.", "error");
            } else {
                drawSignal(answer);
                panel.showValues(answer.indicators);
                if (!answer.waiting) lines.draw(answer.times.map(function (time) { return time + timeZoneShift; }), answer.lines);
            };
        } catch (error) {
            setStatus("Could not reach the server.", "error");
        };
        isRefreshing = false;

        if (refreshAgain) { refreshAgain = false; refresh(); };
    };

    let typingTimer = null;
    function onPanelChange(kind) {
        if (kind === "chart") Cookies.set(SHOWN_KEY, JSON.stringify(panel.shownOnChart()));
        showUnsaved();
        clearTimeout(typingTimer);
        typingTimer = setTimeout(refresh, 400);
    };

    function fill(strategy) {
        savedStrategy = strategy;
        panel.write(strategy);
        savedText = JSON.stringify(panel.read());
    };

    async function load() {
        const answer = await window.apiFetch(OPTIONS_URL, { quiet: true });
        if (!answer.ok) {
            signalBox.textContent = answer.data.message || "The strategy could not be loaded.";
            return;
        };

        panel = StrategyPanel.create(document.getElementById("strategyPanel"), answer.data, {
            onChange: onPanelChange,
            chartToggles: { shown: readShown() }
        });
        fill(answer.data.strategy);
        refresh();
    };

    async function open() {
        modal.hidden = false;
        setStatus("");

        /* Another user may have saved since the page was opened. */
        if (panel && !isChanged()) {
            const answer = await window.apiFetch(OPTIONS_URL, { quiet: true });
            if (answer.ok) fill(answer.data.strategy);
        };
        if (panel) { showUnsaved(); refresh(); } else load();
    };

    function close() {
        modal.hidden = true;
        refresh();
    };

    document.getElementById("panelButton").addEventListener("click", open);
    document.getElementById("panelClose").addEventListener("click", close);
    modal.addEventListener("click", function (event) { if (event.target === modal) close(); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !modal.hidden) close(); });

    document.getElementById("panelReset").addEventListener("click", function () {
        if (!panel) return;
        fill(savedStrategy);
        showUnsaved();
        refresh();
    });

    document.getElementById("panelSave").addEventListener("click", async function (event) {
        if (!panel) return;
        event.target.disabled = true;

        const answer = await window.apiFetch(SAVE_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(panel.read())
        });

        event.target.disabled = false;
        if (answer.ok) {
            fill(answer.data.strategy);
            setStatus("Saved. Live trading uses it from the next candle close.");
            refresh();
        } else {
            setStatus(answer.data.message || "Not saved.", "error");
        };
    });

    load();
    setInterval(refresh, REFRESH_MS);
})();
