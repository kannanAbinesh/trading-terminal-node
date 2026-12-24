/* Indicator lines on a Lightweight Charts chart. Used by the Live Trade page and the Back Testing result.

   const lines = IndicatorLines.create(chart);
   lines.draw(times, list);   // list : [{ values[], trend[]?, color, fallingColor?, style: "line" | "dots" }], one value per time
   lines.clear(); */
(function () {

    function create(chart) {
        let series = [];

        function clear() {
            series.forEach(function (item) { chart.removeSeries(item); });
            series = [];
        };

        function draw(times, list) {
            /* The same number of lines : the series are reused, so the chart does not flicker on every refresh. */
            if (series.length !== list.length) {
                clear();
                series = list.map(function () {
                    return chart.addLineSeries({ lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
                });
            };

            list.forEach(function (line, position) {
                const isDots = line.style === "dots";
                series[position].applyOptions({ color: line.color, lineVisible: !isDots, pointMarkersVisible: isDots, pointMarkersRadius: isDots ? 1.8 : undefined });
                series[position].setData(times.map(function (time, index) {
                    const value = line.values[index];
                    if (value === null || value === undefined) return { time: time };

                    const falling = line.fallingColor && line.trend && line.trend[index] === -1;
                    return { time: time, value: value, color: falling ? line.fallingColor : line.color };
                }));
            });
        };

        return { draw: draw, clear: clear };
    };

    window.IndicatorLines = { create: create };
})();
