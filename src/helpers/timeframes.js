/* Time frames : "15m", "1h", "4h", "1d", "1w", "1Month".

   The names come from the CSV files in uploads/datasets (XAU_15m_data.csv is the "15 minutes" time frame) and from MT5 (M15, H1, D1 ...).
   Every page shows the same label ("15 minutes", "1 hour") because the label is made here, in one place. */
const path = require('path');
const fs = require('fs').promises;

const { DATASETS } = require('./paths');
const { round } = require('./csv');

const SECONDS_IN_A_DAY = 86400;
const SECONDS_OF_UNIT = { m: 60, h: 3600, d: SECONDS_IN_A_DAY, w: 7 * SECONDS_IN_A_DAY, Month: 30 * SECONDS_IN_A_DAY };
const NAME_OF_UNIT = { m: 'minute', h: 'hour', d: 'day', w: 'week', Month: 'month' };

/* "1Month", "15m", "4 hours" ... found inside a file name or a text. Month is checked before m, so "1Month" is not "1 minute". */
const TEXT_PATTERN = /(?:^|[^A-Za-z0-9])(\d+)\s*(months?|mo|minutes?|mins?|hours?|days?|weeks?|m|h|d|w)(?![A-Za-z0-9])/i;
const MT5_PATTERN = /^(?:PERIOD_)?(MN|M|H|D|W)(\d*)$/i;   /* M15, H1, H4, D1, W1, MN1 (MT5 style). */

/* "Months" and "mo" are months, a single "m" is minutes (a month needs its full name, like the "1Month" file). */
const unitOfWord = (word) => {
    const text = word.toLowerCase();
    if (text === 'mo' || text.startsWith('month')) return 'Month';
    if (text.startsWith('min')) return 'm';
    return text[0];
};

const buildTimeframe = (count, unit) => {
    const name = NAME_OF_UNIT[unit] + (count === 1 ? '' : 's');
    return { id: `${count}${unit}`, count, unit, seconds: count * SECONDS_OF_UNIT[unit], label: `${count} ${name}` };
};

/* Any of "15m", "XAU_15m_data.csv", "M15", "PERIOD_H1", "1 hour" -> { id, count, unit, seconds, label }, or null. */
const parseTimeframe = (text) => {
    const value = String(text || '').trim();
    if (!value) return null;

    const mt5Match = value.match(MT5_PATTERN);
    if (mt5Match) {
        const unit = { MN: 'Month', M: 'm', H: 'h', D: 'd', W: 'w' }[mt5Match[1].toUpperCase()];
        return buildTimeframe(Number(mt5Match[2] || 1), unit);
    };

    const textMatch = value.match(TEXT_PATTERN);
    if (!textMatch || Number(textMatch[1]) < 1) return null;
    return buildTimeframe(Number(textMatch[1]), unitOfWord(textMatch[2]));
};

/* The time frame of a dataset file : "XAU_15m_data.csv" -> 15 minutes. */
const timeframeOfFile = (fileName) => parseTimeframe(path.basename(String(fileName || ''), path.extname(String(fileName || ''))));

/* A time frame made from a number of seconds (used when the name says nothing, for example from the gap between two candles). */
const timeframeFromSeconds = (seconds) => {
    const wholeSeconds = Math.max(60, Math.round(Number(seconds) || 900));
    const units = [['w', SECONDS_OF_UNIT.w], ['d', SECONDS_OF_UNIT.d], ['h', SECONDS_OF_UNIT.h], ['m', SECONDS_OF_UNIT.m]];
    const [unit, unitSeconds] = units.find(([, size]) => wholeSeconds % size === 0) || units[3];
    return buildTimeframe(Math.round(wholeSeconds / unitSeconds), unit);
};

/* The usual gap between candles (the most common one), in seconds. Weekends and holidays are bigger gaps, so the smallest common gap wins. */
const gapOfCandles = (candles) => {
    const counts = new Map();
    for (let index = 1; index < Math.min(candles.length, 2000); index++) {
        const gap = candles[index].time - candles[index - 1].time;
        if (gap > 0) counts.set(gap, (counts.get(gap) || 0) + 1);
    };

    let bestGap = 0;
    let bestCount = 0;
    counts.forEach((count, gap) => { if (count > bestCount || (count === bestCount && gap < bestGap)) { bestGap = gap; bestCount = count; } });
    return bestGap;
};

/* Can an indicator run on `wanted` when the candles are `base` ? It cannot be smaller than the candles, and it must be made of whole candles. */
const canUseTimeframe = (wanted, base) => {
    if (wanted.seconds === base.seconds && wanted.unit === base.unit) return true;
    if (wanted.seconds < base.seconds) return false;
    if (wanted.unit === 'Month') return base.seconds <= SECONDS_IN_A_DAY;
    if (base.unit === 'Month') return false;
    return wanted.seconds % base.seconds === 0;
};

/* The time frames of the dataset files, smallest first : [{ id, label, seconds, file, sizeMb }]. */
const listDatasetTimeframes = async () => {
    await fs.mkdir(DATASETS, { recursive: true });
    const names = (await fs.readdir(DATASETS)).filter((name) => name.toLowerCase().endsWith('.csv'));

    const list = [];
    for (const name of names) {
        const timeframe = timeframeOfFile(name);
        const { size } = await fs.stat(path.join(DATASETS, name));
        list.push({ ...(timeframe || { id: name, label: name, count: 0, unit: '', seconds: Infinity }), file: name, sizeMb: round(size / 1048576, 1) });
    };

    return list.sort((first, second) => first.seconds - second.seconds);
};

module.exports = {
    SECONDS_IN_A_DAY, parseTimeframe, timeframeOfFile, timeframeFromSeconds, gapOfCandles, canUseTimeframe, listDatasetTimeframes
};
