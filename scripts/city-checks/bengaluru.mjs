// Checks that only Bengaluru has. They are not used to fit the model: they test it against things that happened.
// calibration(): called by scripts/calibrate.mjs, adds rows to the checks table.   tests(): called by scripts/test.mjs.

export function calibration({ M, checks, cal, today, OPEN, WORLD0, WNOW, CALNET }) {
  // Yellow Line: 19-minute gaps in Sep 2025, about 11 minutes all-day in 2026. Its line count rose 60.8k (Oct 2025) -> 92.8k (Aug 2026).
  { const y19 = cal.lineStats.yellow.board, y11 = M.scenario(CALNET, WORLD0).lineStats.yellow.board; checks.yellow = { model19: Math.round(y19), model11: Math.round(y11), modelRise: +(y11 / y19 - 1).toFixed(2), realRise: +(92838 / 60811 - 1).toFixed(2) }; }
  // where do new metro riders come from? (CSTEP survey of Phase 1 riders: 38% came from buses)
  { const sc = M.scenario([...OPEN, 'pinkug', 'blue2a', 'blue2b'], WNOW, today), im = M.impact(sc, today); checks.fromBus = +im.fromBus.toFixed(3);
    // Yellow Line road check: police reported about 10% less traffic on Hosur Road in the first weeks
    const r2 = M.scenario(['purple', 'green'], WORLD0), s2 = M.scenario(CALNET, WORLD0, r2), i2 = M.impact(s2, r2); const hc = i2.corridors.find(c => c.id === 'hosur'); checks.hosur = +(hc.rel * 100).toFixed(1); checks.hosurDelay = +((1 - (1 / hc.speed - 1 / 40) / (1 / hc.speed0 - 1 / 40)) * 100).toFixed(1); checks.yellowFromBus = +i2.fromBus.toFixed(3); }
  // suburban rail against its project report and against two real systems (not fitted)
  { const core = ['mallige', 'kanaka', 'sampige', 'parijaata'].filter(id => M.lineById[id]);
    if (core.length === 4) { const km = core.reduce((s, id) => s + M.lineById[id].km, 0), run = w => M.scenario([...OPEN, ...core], { ...WNOW, ...w }, today), brd = s => core.reduce((a, id) => a + s.lineStats[id].board, 0);
      const a = run({}), slow = run({ subFreq: 0.4 }), fast = run({ subFreq: 2 });
      checks.sub = { board: Math.round(brd(a)), users: Math.round(a.subUsers), dpr: 1259867, km: +km.toFixed(1), perKm: Math.round(a.subUsers / km), slowPerKm: Math.round(slow.subUsers / km), fastPerKm: Math.round(fast.subUsers / km), lines: Object.fromEntries(core.map(id => [id, Math.round(a.lineStats[id].board)])) }; } }
}

// the plan that scripts/test.mjs builds: the metro lines of the official plan
export const testPlan = ['pinkug', 'blue2a', 'blue2b', 'orange', 'red'];

// suburban rail: the two fare tables (metro fares, or the cheaper table of the 2019 project report)
export function subTests({ M, ok, W, OPEN, WORLD0, today, core, s }) {
  const cheap = M.scenario([...OPEN, ...core], W({ subDprFare: true }), today); ok(cheap.subUsers > s.subUsers * 1.05, `the cheaper fare table brings more suburban riders (${Math.round(s.subUsers)} -> ${Math.round(cheap.subUsers)})`);
  const ref2 = M.scenario(OPEN, W({ fare: 2, subDprFare: true }), null), dear = M.scenario([...OPEN, ...core], W({ fare: 2, subDprFare: true }), ref2); ok(dear.subUsers > cheap.subUsers, 'when metro fares double and suburban fares stay, some riders move to suburban trains');
  const ref3 = M.scenario(OPEN, W({ fare: 2 }), null), both = M.scenario([...OPEN, ...core], W({ fare: 2 }), ref3); ok(both.subUsers < s.subUsers, 'with metro fares on suburban trains, a fare rise cuts suburban riders too');
  if (M.lineById.tumakuru && M.lineById.sub_tumakuru) { const m = M.scenario([...OPEN, 'tumakuru'], WORLD0, today), r = M.scenario([...OPEN, 'mallige', 'sub_tumakuru'], WORLD0, today), base = M.scenario([...OPEN, 'mallige'], WORLD0, today);
    console.log(`  Tumakuru by metro: +${Math.round(m.journeys - today.journeys)} for Rs ${M.lineById.tumakuru.cost} cr. By suburban rail: +${Math.round(r.journeys - base.journeys)} for Rs ${M.lineById.sub_tumakuru.cost} cr.`); }
}
