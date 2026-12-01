// The clock: the time of day and the day of the week in the city. It changes only what the map SHOWS: how many trains,
// road vehicles and walking people there are at this hour. The numbers in the top bar stay "a day".
// The hourly shapes come from the city pack (city.json, "day"). Without them there is no clock and the map shows the peak hour.
const pad = n => String(n).padStart(2, '0');

// The date and time now in the city's time zone: { min: minute of the day, dow: 0 = Sunday, label }
export function cityNow(tz, at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(at).map(x => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { min: (+p.hour % 24) * 60 + +p.minute, dow, date: `${p.weekday} ${p.day} ${p.month}` };
}
export const timeText = min => { const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60); return `${(h + 11) % 12 + 1}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };

// What the map shows at minute "min" of a weekday or a weekend day. All values are shares of the weekday peak hour.
//   metro: riders this hour; road: vehicles on the road this hour; speed: road speed against the peak hour;
//   trains: how often trains run against the peak (0 = no trains); share: this hour's share of a day's metro riders.
export function dayFactors(day, min, weekend, freeOverPeak = 2) {
  const at = (arr, m) => { const x = m / 60 - 0.5, h0 = Math.floor(x), t = x - h0, a = arr[(h0 + 24) % 24], b = arr[(h0 + 25) % 24]; return a + (b - a) * t; };   // each hour's value sits at its middle
  const mMax = Math.max(...day.metro), rMax = Math.max(...day.road), hour = Math.floor(min / 60) % 24, wm = weekend ? day.weekend.metro : 1, wr = weekend ? day.weekend.road : 1;
  const metro = Math.max(0, at(day.metro, min)) / mMax * wm, road = Math.max(0.02, at(day.road, min) / rMax * wr);
  const open = day.metro[hour] > 0, f = day.metro[hour] / mMax * wm;
  const trains = !open ? 0 : f >= 0.75 ? 1 : f >= 0.45 ? 0.67 : f >= 0.25 ? 0.5 : 0.33;   // trains come in steps: peak, shoulder, day, early and late
  const speed = 1 + (freeOverPeak - 1) * (1 - Math.min(1, road));   // an empty road flows near free speed
  const sum = day.metro.reduce((s, v) => s + v, 0);
  return { metro, road, speed, trains, open, share: day.metro[hour] / sum };
}

// The clock. Live: it follows the real time in the city. Run the day: one day in about a minute, then back to live.
export function createClock(day, onChange, opt = {}) {
  const DAY_MS = opt.dayMs || 60000, START = 4 * 60;
  const st = { min: 0, dow: 1, date: '', live: true, running: false };
  const weekend = () => st.dow === 0 || st.dow === 6;
  let timer = 0, raf = 0, t0 = 0, m0 = 0;
  const emit = () => onChange({ ...st, weekend: weekend(), f: dayFactors(day, st.min, weekend(), opt.freeOverPeak) });
  const syncNow = () => { const n = cityNow(day.tz); st.min = n.min; st.dow = n.dow; st.date = n.date; };
  function live() { stop(true); st.live = true; syncNow(); emit(); clearInterval(timer); timer = setInterval(() => { if (st.live && !document.hidden) { syncNow(); emit(); } }, 20000); }
  function set(min, dow) { stop(true); st.live = false; st.min = ((min % 1440) + 1440) % 1440; if (dow != null) st.dow = dow; emit(); }
  function run() {
    if (st.running) { stop(); return; }
    st.live = false; st.running = true; m0 = START; st.min = START; t0 = performance.now(); emit();
    const step = t => { if (!st.running) return; const k = (t - t0) / DAY_MS; if (k >= 1) { st.running = false; live(); return; } st.min = (m0 + k * 1440) % 1440; emit(); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function stop(quiet) { if (!st.running) return; st.running = false; cancelAnimationFrame(raf); if (!quiet) emit(); }
  live();
  return { live, set, run, stop, state: () => ({ ...st, weekend: weekend() }), factors: () => dayFactors(day, st.min, weekend(), opt.freeOverPeak) };
}
