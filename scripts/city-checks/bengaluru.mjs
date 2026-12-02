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

// Cost to nature (nature.json): the "Light footprint" mission can be won, and the numbers match the sources in research/nature.md
export function natureTests({ M, ok, D, OPEN, WORLD0, today, planNature }) {
  const N = D.nature; if (!N) { ok(false, 'nature: Bengaluru has nature.json'); return; }
  const light = ['pinkug', 'orange', 'grey', 'irr', 'oar', 'hskmth'], sc = M.scenario([...OPEN, ...light], WORLD0, today), im = M.impact(sc, today), P = planNature(N, light);
  ok(im.dJ >= 400000 && P.trees < 10000 && P.touched.length === 0, `nature: the "Light footprint" mission can be won (+${Math.round(im.dJ)} journeys, ${P.trees} trees, ${P.touched.length} lakes)`);
  ok(N.lines.blue2a.basis === 'count' && N.lines.blue2a.trees === 1257 + 780, 'nature: Blue 2A = trees approved to cut (1,257) + to move (780)');
  ok(N.lines.sampige.trees === 7198 + 17505 && N.lines.kanaka.trees === 2306 && N.lines.parijaata.trees === 2072 && N.lines.mallige.trees === 3469, 'nature: suburban counts are the K-RIDE report (2024)');
  ok(Math.abs(N.lines.orange.trees + N.lines.grey.trees - 6868 * 0.8) < 15, 'nature: Orange + Grey = 80% of the 6,868 trees in the Phase 3 report');
  ok(Math.abs(N.lines.red.build.ug - 14.28) < 0.01, 'nature: the Red Line has 14.28 km underground');
  const iblur = N.lines.blue2a.lakes.find(w => w.name === 'Iblur Lake');
  ok(iblur && iblur.near > 0 && iblur.over === 0, 'nature: Blue 2A runs beside Iblur Lake on the Outer Ring Road, not over its water');
  ok(N.lines.pinkug.lakes.filter(w => !w.under).length === 0, 'nature: Pink underground: no lake near (as in its project report)');
}

// The two corridors of BMRCL's tenders of 2 Dec 2026 meet the lines they should, at the right stations
export function networkTests({ M, ok }) {
  const meets = (a, b) => M.H.filter(h => h.plats.some(i => M.P[i].line === a) && h.plats.some(i => M.P[i].line === b)).map(h => h.name);
  ok(meets('airport_east', 'blue2b').some(n => /KIAL/.test(n)), 'Kattamanallur Gate to Airport meets the Blue Line at the airport terminals');
  ok(['Budigere Cross', 'Kattamanallur Gate'].every(n => meets('airport_east', 'hoskote').includes(n)), 'it meets the Hoskote line at Budigere Cross and Kattamanallur Gate');
  ok(meets('whitefield_link', 'purple').some(n => /Whitefield/.test(n)) && meets('whitefield_link', 'red').includes('Dommasandra'), 'Dommasandra to Kattamanallur Gate meets the Purple Line at Whitefield and the Red Line at Dommasandra');
  ok(meets('whitefield_link', 'airport_east').includes('Kattamanallur Gate'), 'the two tender corridors meet at Kattamanallur Gate');
  const hos = M.lineById.hoskote.stations, bc = hos.find(s => s.name === 'Budigere Cross'), kg = hos.find(s => s.name === 'Kattamanallur Gate');
  ok(Math.abs(bc.lat - 13.0462) < 0.002 && Math.abs(kg.lng - 77.7641) < 0.003, 'the Hoskote line has Budigere Cross and Kattamanallur Gate at their real junctions');
}
