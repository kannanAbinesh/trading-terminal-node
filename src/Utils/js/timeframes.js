/* Time frames shared by the pages (Strategy Values, Back Testing, Trade Panel).
   The names come from the server (GET timeframes) : the same names as the CSV files, so XAU_15m_data.csv is always "15 minutes".

   Timeframes.load()                                  -> { timeframes, liveTimeframe }  (asked from the server once per page)
   Timeframes.fillSelect(select, list, selectedId)    -> fills a <select> with the time frames of `list`
   Timeframes.usableOn(list, baseSeconds)             -> the time frames that can run on candles of `baseSeconds` (the same or a bigger one made of whole candles) */
(function () {

    const TIMEFRAMES_URL = "/api/v1/trading/timeframes";
    let loadedAnswer = null;

    async function load() {
        if (loadedAnswer) return loadedAnswer;

        const answer = await window.apiFetch(TIMEFRAMES_URL, { quiet: true });
        loadedAnswer = answer.ok
            ? { timeframes: answer.data.timeframes || [], liveTimeframe: answer.data.liveTimeframe || null }
            : { timeframes: [], liveTimeframe: null };
        return loadedAnswer;
    };

    function usableOn(list, baseSeconds, baseUnit) {
        return list.filter(function (timeframe) {
            if (timeframe.seconds < baseSeconds) return false;
            if (timeframe.unit === "Month") return baseSeconds <= 86400;
            if (baseUnit === "Month") return timeframe.seconds === baseSeconds;
            return timeframe.seconds % baseSeconds === 0;
        });
    };

    function fillSelect(select, list, selectedId) {
        select.innerHTML = "";

        list.forEach(function (timeframe) {
            const option = document.createElement("option");
            option.value = timeframe.id;
            option.textContent = timeframe.label;
            select.appendChild(option);
        });

        const hasSelected = list.some(function (timeframe) { return timeframe.id === selectedId; });
        if (hasSelected) select.value = selectedId;
    };

    window.Timeframes = { load: load, usableOn: usableOn, fillSelect: fillSelect };
})();
