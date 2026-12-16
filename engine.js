/* ACA MAGI Calculator & 400% FPL Subsidy Cliff Checker (2026–2027)
 * Pure calculation, no DOM. Runs in the browser (window.ACAEngine) and in Node (module.exports).
 *
 * Verified facts (2026-12-16):
 *  - 400% FPL cliff is back. ARPA/IRA enhanced subsidies expired Dec 31, 2025; the pre-ARPA
 *    applicable-percentage schedule and the 400% FPL eligibility cap apply for 2026 and 2027.
 *    OBBBA (P.L. 119-21) repealed the §36B(f)(2)(B) repayment caps from 2026 (full clawback).
 *  - ACA MAGI (Form 8962 line 2a) = AGI + tax-exempt interest + nontaxable Social Security
 *    (Form 1040 line 6a − 6b, incl. tier 1 RRB) + Form 2555 lines 45 & 50 (foreign earned income
 *    and housing exclusion). (IRS Pub. 974; Form 8962 instructions; FS-2025-10 Q8.)
 *  - FPL for a coverage year = most recently published guidelines on the first day of open enrollment
 *    (26 CFR 1.36B-1(h)):
 *      2026 coverage → 2025 HHS guidelines (90 FR 5917, Jan 17 2025)
 *      2027 coverage → 2026 HHS guidelines (91 FR 1797, Jan 15 2026)
 *  - Applicable percentage tables: 2026 Rev. Proc. 2025-25; 2027 Rev. Proc. 2026-26
 *    (2.15%–10.22% for 2027; 2.10%–9.96% for 2026; 300–400% FPL flat at the top rate).
 *  - 401(k)/403(b)/457(b) elective deferral: 2026 $24,500 (+$8,000 age 50+; $11,250 age 60–63);
 *    2027 $25,500 (+$8,500; $11,750). HSA: 2026 $4,400 self / $8,750 family; 2027 $4,500 / $9,000;
 *    age 55+ catch-up $1,000 (unchanged). (IRS 2026/2027 cost-of-living limits.)
 *  - U.S. average 2026 benchmark Silver premium (age 40): $625/month = $7,500/yr (KFF).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ACAEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* HHS poverty guidelines actually used for each coverage year */
  var FPL = {
    2026: { // 2025 HHS guidelines (for 2026 coverage)
      '48': { base: [15650, 21150, 26650, 32150, 37650, 43150, 48650, 54150], add: 5500 },
      AK: { base: [19550, 26430, 33310, 40190, 47070, 53950, 60830, 67710], add: 6880 },
      HI: { base: [17990, 24320, 30650, 36980, 43310, 49640, 55970, 62300], add: 6330 }
    },
    2027: { // 2026 HHS guidelines (for 2027 coverage)
      '48': { base: [15960, 21640, 27320, 33000, 38680, 44360, 50040, 55720], add: 5680 },
      AK: { base: [19950, 27050, 34150, 41250, 48350, 55450, 62550, 69650], add: 7100 },
      HI: { base: [18360, 24890, 31420, 37950, 44480, 51010, 57540, 64070], add: 6530 }
    }
  };

  /* §36B(b)(3)(A)(i) applicable percentage tables (linear interpolation inside each band) */
  var BANDS = {
    2026: [
      [0.00, 1.33, 0.0210, 0.0210],
      [1.33, 1.50, 0.0314, 0.0419],
      [1.50, 2.00, 0.0419, 0.0660],
      [2.00, 2.50, 0.0660, 0.0844],
      [2.50, 3.00, 0.0844, 0.0996],
      [3.00, 4.00, 0.0996, 0.0996]
    ],
    2027: [
      [0.00, 1.33, 0.0215, 0.0215],
      [1.33, 1.50, 0.0323, 0.0430],
      [1.50, 2.00, 0.0430, 0.0678],
      [2.00, 2.50, 0.0678, 0.0866],
      [2.50, 3.00, 0.0866, 0.1022],
      [3.00, 4.00, 0.1022, 0.1022]
    ]
  };

  var LIMITS = {
    2026: { k401: 24500, catch50: 8000, catch6063: 11250, hsaSelf: 4400, hsaFamily: 8750, hsaCatch: 1000 },
    2027: { k401: 25500, catch50: 8500, catch6063: 11750, hsaSelf: 4500, hsaFamily: 9000, hsaCatch: 1000 }
  };

  var REGION_LABEL = { '48': '48 contiguous states + DC', AK: 'Alaska', HI: 'Hawaii' };
  var AGE_LABEL = { under50: 'Under 50', '50-59': 'Age 50–59', '60-63': 'Age 60–63', '64plus': 'Age 64+' };
  var HSA_LABEL = { none: 'No HSA (not on an HDHP)', self: 'HSA — self-only coverage', family: 'HSA — family coverage' };

  function num(v, d) { v = Number(v); return isFinite(v) ? v : (d === undefined ? 0 : d); }

  function defaults() {
    return {
      year: 2027,
      size: 1,
      region: '48',
      ageBand: 'under50',
      hsaCoverage: 'self',
      age55: false,
      agi: 70000,
      taxExempt: 0,
      foreignExcl: 0,
      ssNontax: 0,
      extra401k: 0,
      extraHsa: 0,
      already401k: 0,
      alreadyHsa: 0,
      benchmark: 8250
    };
  }

  function finalize(raw) {
    var o = defaults();
    for (var k in raw) if (raw[k] !== undefined && raw[k] !== null) o[k] = raw[k];
    o.year = Number(o.year) === 2026 ? 2026 : 2027;
    o.size = Math.min(20, Math.max(1, Math.round(num(o.size, 1))));
    o.region = (o.region === 'AK' || o.region === 'HI') ? o.region : '48';
    if (!AGE_LABEL[o.ageBand]) o.ageBand = 'under50';
    if (!HSA_LABEL[o.hsaCoverage]) o.hsaCoverage = 'self';
    o.age55 = !!o.age55;
    o.agi = Math.max(0, num(o.agi));
    o.taxExempt = Math.max(0, num(o.taxExempt));
    o.foreignExcl = Math.max(0, num(o.foreignExcl));
    o.ssNontax = Math.max(0, num(o.ssNontax));
    o.extra401k = Math.max(0, num(o.extra401k));
    o.extraHsa = Math.max(0, num(o.extraHsa));
    o.already401k = Math.max(0, num(o.already401k));
    o.alreadyHsa = Math.max(0, num(o.alreadyHsa));
    o.benchmark = Math.max(0, num(o.benchmark));
    return o;
  }

  function fplBase(year, region, size) {
    var t = FPL[year][region];
    if (size <= 8) return t.base[size - 1];
    return t.base[7] + t.add * (size - 8);
  }

  function kdLimit(year, ageBand) {
    var l = LIMITS[year];
    var extra = 0;
    if (ageBand === '50-59' || ageBand === '64plus') extra = l.catch50;
    else if (ageBand === '60-63') extra = l.catch6063;
    return l.k401 + extra;
  }

  function hsaLimit(year, coverage, age55) {
    var l = LIMITS[year];
    if (coverage === 'none') return 0;
    var base = coverage === 'family' ? l.hsaFamily : l.hsaSelf;
    return base + (age55 ? l.hsaCatch : 0);
  }

  /* Applicable percentage of household income at a given FPL ratio (1 = 100% FPL). */
  function applicablePct(year, ratio) {
    if (ratio > 4) return null;
    if (ratio < 0) ratio = 0;
    var bands = BANDS[year];
    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      if (ratio >= b[0] && (ratio < b[1] || (i === bands.length - 1 && ratio <= b[1]))) {
        return b[2] + (b[3] - b[2]) * (ratio - b[0]) / (b[1] - b[0]);
      }
    }
    return bands[bands.length - 1][3];
  }

  /* Premium tax credit (annual $) at a given household income. */
  function ptcAt(year, magi, fpl100, benchmark) {
    if (!(magi > 0) || !(fpl100 > 0)) return 0;
    var ratio = magi / fpl100;
    if (ratio < 1.0 || ratio > 4.0) return 0;
    var p = applicablePct(year, ratio);
    var expected = magi * p;
    return Math.max(0, benchmark - expected);
  }

  function expectedContributionAt(year, magi, fpl100) {
    var ratio = magi / fpl100;
    var p = applicablePct(year, ratio);
    return p === null ? 0 : magi * p;
  }

  function analyze(raw) {
    var inp = finalize(raw);
    var year = inp.year;
    var fpl100 = fplBase(year, inp.region, inp.size);
    var cliff = 4 * fpl100;

    var addOns = inp.taxExempt + inp.foreignExcl + inp.ssNontax;
    var magi0 = inp.agi + addOns;

    var kLimit = kdLimit(year, inp.ageBand);
    var hLimit = hsaLimit(year, inp.hsaCoverage, inp.age55);
    var room401k = Math.max(0, kLimit - inp.already401k);
    var roomHsa = Math.max(0, hLimit - inp.alreadyHsa);
    var totalRoom = room401k + roomHsa;

    var use401k = Math.min(inp.extra401k, room401k);
    var useHsa = Math.min(inp.extraHsa, roomHsa);
    var reduction = use401k + useHsa;
    var magi1 = Math.max(0, magi0 - reduction);

    var ratio0 = magi0 / fpl100;
    var ratio1 = magi1 / fpl100;
    var pct0 = applicablePct(year, ratio0);
    var pct1 = applicablePct(year, ratio1);
    var expected0 = expectedContributionAt(year, magi0, fpl100);
    var expected1 = expectedContributionAt(year, magi1, fpl100);
    var ptc0 = ptcAt(year, magi0, fpl100, inp.benchmark);
    var ptc1 = ptcAt(year, magi1, fpl100, inp.benchmark);
    var netPremium0 = Math.max(0, inp.benchmark - ptc0);
    var netPremium1 = Math.max(0, inp.benchmark - ptc1);

    var overCliff0 = magi0 > cliff;
    var overCliff1 = magi1 > cliff;
    var overBy = Math.max(0, magi0 - cliff);
    var headroom = Math.max(0, cliff - magi0);

    // Minimum pre-tax contribution needed to land at or under 400% FPL (at the line still qualifies)
    var needReduction = overCliff0 ? overBy : 0;
    var alloc401k = Math.min(needReduction, room401k);
    var allocHsa = Math.min(Math.max(0, needReduction - alloc401k), roomHsa);
    var escapePossible = !overCliff0 || (alloc401k + allocHsa >= needReduction - 1e-6);
    var magiAfterEscape = Math.max(0, magi0 - needReduction);
    var ptcAfterEscape = overCliff0
      ? (escapePossible ? ptcAt(year, magiAfterEscape, fpl100, inp.benchmark) : ptcAt(year, Math.max(0, magi0 - totalRoom), fpl100, inp.benchmark))
      : ptc0;

    var ptcAtCliff = ptcAt(year, cliff, fpl100, inp.benchmark); // credit available at exactly 400% FPL
    var minMagi = Math.max(0, magi0 - totalRoom);
    var ptcAtMax = ptcAt(year, minMagi, fpl100, inp.benchmark);

    // What a $1,000 raise does to the credit in your current band (inside the cliff)
    var per1000 = (!overCliff0 && magi0 > 0) ? (applicablePct(year, ratio0) || 0) * 1000 : 0;

    var belowFloor1 = ratio1 < 1.0;
    var medicaidRisk1 = ratio1 < 1.38;
    var belowFloor0 = ratio0 < 1.0;

    return {
      inp: inp,
      cfg: { fpl100: fpl100, cliff: cliff, kLimit: kLimit, hsaLimit: hLimit, limits: LIMITS[year], bands: BANDS[year] },
      magi: {
        agi: inp.agi,
        addOns: addOns,
        magi0: magi0,
        ratio0: ratio0,
        pct0: pct0,
        expected0: expected0,
        ptc0: ptc0,
        netPremium0: netPremium0,
        overCliff0: overCliff0,
        overBy: overBy,
        headroom: headroom,
        belowFloor0: belowFloor0
      },
      sim: {
        extra401k: inp.extra401k,
        extraHsa: inp.extraHsa,
        use401k: use401k,
        useHsa: useHsa,
        reduction: reduction,
        overLimit401k: inp.extra401k > room401k,
        overLimitHsa: inp.extraHsa > roomHsa,
        magi1: magi1,
        ratio1: ratio1,
        pct1: pct1,
        expected1: expected1,
        ptc1: ptc1,
        netPremium1: netPremium1,
        gain: ptc1 - ptc0,
        overCliff1: overCliff1,
        belowFloor1: belowFloor1,
        medicaidRisk1: medicaidRisk1
      },
      room: {
        kLimit: kLimit,
        hLimit: hLimit,
        room401k: room401k,
        roomHsa: roomHsa,
        totalRoom: totalRoom,
        minMagi: minMagi,
        ptcAtMax: ptcAtMax
      },
      escape: {
        needed: needReduction,
        alloc401k: alloc401k,
        allocHsa: allocHsa,
        possible: escapePossible,
        shortfall: Math.max(0, needReduction - totalRoom),
        magiAfter: magiAfterEscape,
        ptcAfter: ptcAfterEscape,
        ptcAtCliff: ptcAtCliff,
        per1000: per1000
      }
    };
  }

  return {
    FPL: FPL,
    BANDS: BANDS,
    LIMITS: LIMITS,
    REGION_LABEL: REGION_LABEL,
    AGE_LABEL: AGE_LABEL,
    HSA_LABEL: HSA_LABEL,
    defaults: defaults,
    finalize: finalize,
    fplBase: fplBase,
    kdLimit: kdLimit,
    hsaLimit: hsaLimit,
    applicablePct: applicablePct,
    ptcAt: ptcAt,
    expectedContributionAt: expectedContributionAt,
    analyze: analyze
  };
});
