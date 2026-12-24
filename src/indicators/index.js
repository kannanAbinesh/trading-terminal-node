/* Every indicator of the application, in the order the pages show them.
   To add one : create a file like the others and add it here. The forms, charts, live signal and back test pick it up. */
module.exports = [
    require('./superTrend'),
    require('./halfTrend'),
    require('./adx'),
    require('./di'),
    require('./parabolicSar'),
    require('./macd'),
    require('./ema'),
    require('./sma'),
    require('./vwap')
];
