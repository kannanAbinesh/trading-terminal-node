/* Strategy Values page : shows the saved SuperTrend / HalfTrend / ADX values and saves the changes.
   These are the values the live signal uses. The back test form and the live chart lines start from them too.
   Every indicator has its own time frame (named like the CSV files : "15 minutes", "1 hour" ...).

   Server routes : GET strategyValues, POST strategyValues, GET timeframes. */
document.addEventListener('DOMContentLoaded', async function () {

    /* Variables. */
    const STRATEGY_VALUES_URL = '/api/v1/trading/strategyValues';
    const saveButton = document.getElementById('strategy-values-btn');
    const note = document.getElementById('strategy-values-note');
    const inputs = Array.from(document.querySelectorAll('input[data-strategy]'));        /* data-strategy = group, data-key = value name. */
    const timeframeSelects = Array.from(document.querySelectorAll('select[data-strategy]'));

    /* The time frame lists. A time frame that cannot run on the candles MT5 sends now is not offered. */
    const { timeframes, liveTimeframe } = await Timeframes.load();
    const offered = liveTimeframe ? Timeframes.usableOn(timeframes, liveTimeframe.seconds, liveTimeframe.unit) : timeframes;
    if (liveTimeframe) note.textContent = 'MT5 is sending ' + liveTimeframe.label + ' candles. Every indicator runs on its own time frame, for example Half trend on ' + liveTimeframe.label + ' and Super trend on 1 hour.';

    /* Show the saved values in the fields. */
    const saved = await apiFetch(STRATEGY_VALUES_URL, { quiet: true });
    if (saved.ok) {
        inputs.forEach(function (input) {
            input.value = saved.data.values[input.dataset.strategy][input.dataset.key];
        });
        timeframeSelects.forEach(function (select) {
            const savedTimeframe = saved.data.values[select.dataset.strategy].timeframe;
            const list = offered.some(function (timeframe) { return timeframe.id === savedTimeframe; })
                ? offered
                : offered.concat(timeframes.filter(function (timeframe) { return timeframe.id === savedTimeframe; }));   /* A saved one is always shown. */
            Timeframes.fillSelect(select, list, savedTimeframe);
        });
    };

    /* The values in the fields, as { superTrend: { period, multiplier, timeframe }, halfTrend: { amplitude, timeframe }, adx: { period, threshold, timeframe } }. */
    function readInputs() {
        const values = {};

        for (const input of inputs) {
            const number = parseFloat(input.value);
            if (!Number.isFinite(number)) return null;

            values[input.dataset.strategy] = values[input.dataset.strategy] || {};
            values[input.dataset.strategy][input.dataset.key] = number;
        };

        timeframeSelects.forEach(function (select) {
            values[select.dataset.strategy] = values[select.dataset.strategy] || {};
            values[select.dataset.strategy].timeframe = select.value;
        });
        return values;
    };

    saveButton.onclick = async function () {
        const values = readInputs();
        if (!values) return Toaster.warning('Please enter a number in every field.');

        saveButton.disabled = true;
        const answer = await apiFetch(STRATEGY_VALUES_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(values),
            message: 'Strategy values saved. The live signal uses them from the next candle.'
        });
        saveButton.disabled = false;

        /* An indicator whose time frame cannot run on the live candles uses the candles' own time frame : tell the user. */
        if (answer.ok && answer.data.warnings && answer.data.warnings.length) Toaster.warning(answer.data.warnings.join(' '));
    };
});
