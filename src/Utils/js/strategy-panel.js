/* The strategy form : trade time frame + one card per indicator (on / off, time frame, values).
   Used by the Trade Panel (live trading) and by the New back test popup. Each keeps its own values.

   const panel = StrategyPanel.create(container, options, settings);
     options  = the answer of GET strategyOptions ({ indicators, timeframes, strategy })
     settings = { onChange(), chartToggles: { shown: ["superTrend"] } }   (chartToggles : live chart only)
   panel.read()                 the values in the form
   panel.write(strategy)        fills the form
   panel.showValues(indicators) the current value of every indicator (live)
   panel.shownOnChart()         ids ticked "Show on chart" */
(function () {

    const PRICE_INDICATORS = ["superTrend", "halfTrend", "parabolicSar", "ema", "sma", "vwap"];   /* Drawn over the candles. */

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    function timeframeSelect(timeframes, onlyIntraday) {
        const select = document.createElement("select");
        timeframes.forEach(function (timeframe) {
            if (onlyIntraday && timeframe.seconds >= 86400) return;
            const option = element("option", "", timeframe.label);
            option.value = timeframe.id;
            select.appendChild(option);
        });
        return select;
    };

    function field(labelText, control) {
        const label = element("label", "strategy-panel-field", labelText);
        label.appendChild(control);
        return label;
    };

    function create(container, options, settings) {
        settings = settings || {};
        const onChange = settings.onChange || function () { };
        const cards = {};

        container.innerHTML = "";

        /* When the bot decides. */
        const trade = element("div", "strategy-panel-trade");
        const tradeSelect = timeframeSelect(options.timeframes, false);
        trade.appendChild(field("Trade time frame (when trades are opened and closed)", tradeSelect));
        trade.appendChild(element("p", "", "The bot decides when a candle of this time frame closes. Each indicator below uses its own time frame. Every ticked direction indicator must agree; ADX only filters new trades."));
        container.appendChild(trade);
        tradeSelect.addEventListener("change", onChange);

        const grid = element("div", "strategy-panel-grid");
        container.appendChild(grid);

        options.indicators.forEach(function (indicator) {
            const card = element("div", "strategy-panel-card");
            const head = element("label", "strategy-panel-head");
            const enabled = element("input");
            enabled.type = "checkbox";
            head.appendChild(enabled);
            head.appendChild(element("span", "", indicator.title));
            const badge = element("b", "strategy-panel-badge");
            badge.hidden = true;
            head.appendChild(badge);
            card.appendChild(head);
            card.appendChild(element("p", "strategy-panel-help", indicator.help));

            const fields = element("div", "strategy-panel-fields");
            const timeframe = timeframeSelect(options.timeframes, indicator.intradayOnly);
            fields.appendChild(field("Time frame", timeframe));

            const inputs = {};
            Object.keys(indicator.params).forEach(function (name) {
                const rule = indicator.params[name];
                const input = element("input");
                input.type = "number";
                input.min = rule.min;
                input.max = rule.max;
                input.step = rule.integer ? 1 : (rule.step || "any");
                inputs[name] = input;
                fields.appendChild(field(rule.label, input));
                input.addEventListener("input", onChange);
            });
            card.appendChild(fields);

            const value = element("p", "strategy-panel-value");
            value.hidden = true;
            card.appendChild(value);

            let chart = null;
            if (settings.chartToggles && PRICE_INDICATORS.indexOf(indicator.id) !== -1) {
                const label = element("label", "strategy-panel-chart");
                chart = element("input");
                chart.type = "checkbox";
                chart.checked = settings.chartToggles.shown.indexOf(indicator.id) !== -1;
                label.appendChild(chart);
                label.appendChild(element("span", "", "Show line on chart"));
                card.appendChild(label);
                chart.addEventListener("change", function () { onChange("chart"); });
            };

            enabled.addEventListener("change", function () {
                card.classList.toggle("strategy-panel-card-on", enabled.checked);
                onChange();
            });
            timeframe.addEventListener("change", onChange);

            grid.appendChild(card);
            cards[indicator.id] = { card: card, enabled: enabled, timeframe: timeframe, inputs: inputs, badge: badge, value: value, chart: chart, type: indicator.type };
        });

        function write(strategy) {
            tradeSelect.value = strategy.tradeTimeframe;
            Object.keys(cards).forEach(function (id) {
                const card = cards[id];
                const values = strategy.indicators[id];
                card.enabled.checked = values.enabled;
                card.card.classList.toggle("strategy-panel-card-on", values.enabled);
                card.timeframe.value = values.timeframe;
                Object.keys(card.inputs).forEach(function (name) { card.inputs[name].value = values[name]; });
            });
        };

        function read() {
            const indicators = {};
            Object.keys(cards).forEach(function (id) {
                const card = cards[id];
                const values = { enabled: card.enabled.checked, timeframe: card.timeframe.value };
                Object.keys(card.inputs).forEach(function (name) { values[name] = card.inputs[name].value; });
                indicators[id] = values;
            });
            return { tradeTimeframe: tradeSelect.value, indicators: indicators };
        };

        function showValues(current) {
            Object.keys(cards).forEach(function (id) {
                const card = cards[id];
                const now = current && current[id];
                card.value.hidden = !now;
                card.badge.hidden = !now || !now.ready;
                if (!now) return;

                card.value.textContent = now.text;
                if (!now.ready) return;

                const isFilter = card.type === "filter";
                const kind = isFilter ? (now.signal === 1 ? "buy" : "none") : (now.signal === 1 ? "buy" : now.signal === -1 ? "sell" : "none");
                card.badge.textContent = isFilter ? (now.signal === 1 ? "PASS" : "BLOCK") : (now.signal === 1 ? "BUY" : now.signal === -1 ? "SELL" : "FLAT");
                card.badge.className = "strategy-panel-badge strategy-panel-badge-" + kind;
            });
        };

        function shownOnChart() {
            return Object.keys(cards).filter(function (id) { return cards[id].chart && cards[id].chart.checked; });
        };

        write(options.strategy);
        return { read: read, write: write, showValues: showValues, shownOnChart: shownOnChart };
    };

    window.StrategyPanel = { create: create };
})();
