/* ACA MAGI Calculator & 400% FPL Subsidy Cliff Checker — UI layer */
(function () {
  'use strict';
  var E = window.ACAEngine;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function fmt(n) {
    var neg = n < 0;
    var s = Math.round(Math.abs(n)).toLocaleString('en-US');
    return (neg ? '−$' : '$') + s;
  }
  function fmtSigned(n) {
    if (Math.abs(n) < 0.5) return '$0';
    return (n > 0 ? '+$' : '−$') + Math.round(Math.abs(n)).toLocaleString('en-US');
  }
  function pct(r) { return (Math.round(r * 1000) / 10) + '%'; }
  function pct2(r) { return (Math.round(r * 10000) / 100) + '%'; }
  function pctv(v) { return (Math.round(v * 10) / 10) + '%'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function num(id) { var v = Number($(id).value); return isFinite(v) ? v : 0; }
  function chk(id) { return !!$(id).checked; }

  /* ----------------------------------------------------------- input */
  function readInput() {
    return {
      year: Number($('#year').value),
      size: num('#size'),
      region: $('#region').value,
      ageBand: $('#ageBand').value,
      hsaCoverage: $('#hsaCoverage').value,
      age55: chk('#age55'),
      agi: num('#agi'),
      taxExempt: num('#taxExempt'),
      foreignExcl: num('#foreignExcl'),
      ssNontax: num('#ssNontax'),
      already401k: num('#already401k'),
      alreadyHsa: num('#alreadyHsa'),
      extra401k: num('#extra401k'),
      extraHsa: num('#extraHsa'),
      benchmark: num('#benchmark')
    };
  }

  function applyInput(o) {
    $('#year').value = o.year;
    $('#size').value = o.size;
    $('#region').value = o.region;
    $('#ageBand').value = o.ageBand;
    $('#hsaCoverage').value = o.hsaCoverage;
    $('#age55').checked = !!o.age55;
    $('#agi').value = o.agi;
    $('#taxExempt').value = o.taxExempt;
    $('#foreignExcl').value = o.foreignExcl;
    $('#ssNontax').value = o.ssNontax;
    $('#already401k').value = o.already401k;
    $('#alreadyHsa').value = o.alreadyHsa;
    $('#extra401k').value = o.extra401k;
    $('#extraHsa').value = o.extraHsa;
    $('#benchmark').value = o.benchmark;
  }

  function toQuery(o) {
    var p = new URLSearchParams();
    p.set('y', o.year); p.set('sz', o.size); p.set('rg', o.region); p.set('ag', o.ageBand); p.set('hc', o.hsaCoverage);
    p.set('a55', o.age55 ? '1' : '0');
    p.set('agi', o.agi); p.set('te', o.taxExempt); p.set('fe', o.foreignExcl); p.set('ss', o.ssNontax);
    p.set('a4', o.already401k); p.set('ah', o.alreadyHsa); p.set('e4', o.extra401k); p.set('eh', o.extraHsa);
    p.set('bp', o.benchmark);
    return p.toString();
  }

  function fromQuery() {
    var q = new URLSearchParams((location.hash || '').replace(/^#/, '') || location.search);
    var o = E.defaults();
    if (!q.get('y')) return o;
    function n(k, d) { var v = q.get(k); return v === null || v === '' ? d : Number(v); }
    o.year = n('y', o.year); o.size = n('sz', o.size); o.region = q.get('rg') || o.region;
    o.ageBand = q.get('ag') || o.ageBand; o.hsaCoverage = q.get('hc') || o.hsaCoverage;
    o.age55 = q.get('a55') === '1';
    o.agi = n('agi', o.agi); o.taxExempt = n('te', o.taxExempt); o.foreignExcl = n('fe', o.foreignExcl); o.ssNontax = n('ss', o.ssNontax);
    o.already401k = n('a4', o.already401k); o.alreadyHsa = n('ah', o.alreadyHsa);
    o.extra401k = n('e4', o.extra401k); o.extraHsa = n('eh', o.extraHsa);
    o.benchmark = n('bp', o.benchmark);
    return o;
  }

  function syncUrl(o) {
    try { history.replaceState(null, '', location.pathname + '#' + toQuery(o)); } catch (e) { /* ignore */ }
  }

  /* ----------------------------------------------------------- render */
  function render(r, inp) {
    var v = $('#verdict');
    v.classList.remove('bad', 'warn', 'good');
    var big, sub;
    var over0 = r.magi.overCliff0;
    var over1 = r.sim.overCliff1;
    var need = r.escape.needed;

    if (over0 && over1) {
      v.classList.add('bad');
      big = 'Over the 400% FPL cliff by ' + fmt(Math.max(0, r.sim.magi1 - r.cfg.cliff)) +
        ' — premium tax credit: ' + fmt(r.sim.ptc1) + '/yr';
      if (r.escape.possible) {
        sub = 'You are ' + fmt(need - r.sim.reduction) + ' short. Add ' + fmt(need - r.sim.reduction) +
          ' more pre-tax to your 401(k)/HSA (room left: ' + fmt(r.room.room401k - r.sim.use401k) + ' + ' + fmt(r.room.roomHsa - r.sim.useHsa) +
          ') to get under ' + fmt(r.cfg.cliff) + ' and ' +
          (r.escape.ptcAtCliff > 0
            ? 'restore up to ' + fmt(r.escape.ptcAtCliff) + '/yr.'
            : 'reach the cliff — note that even at the line your expected contribution (' + fmt(r.cfg.cliff * (E.applicablePct(inp.year, 4) || 0)) + ') exceeds the benchmark premium (' + fmt(inp.benchmark) + '), so the credit would still be $0. Check your benchmark premium.');
      } else {
        sub = 'Even maxing out pre-tax room (' + fmt(r.room.totalRoom) + ') leaves you ' + fmt(r.escape.shortfall) +
          ' over the ' + fmt(r.cfg.cliff) + ' cliff. You need another ' + fmt(r.escape.shortfall) + ' of above-the-line reductions, or more income to a pre-tax account.';
      }
    } else if (over0 && !over1) {
      v.classList.add('good');
      big = 'Back under the cliff — ' + fmt(r.sim.reduction) + ' pre-tax contribution restores ' + fmt(r.sim.ptc1) + '/yr premium tax credit';
      sub = 'ACA MAGI falls from ' + fmt(r.magi.magi0) + ' (' + pctv(r.magi.ratio0 * 100) + ' FPL) to ' + fmt(r.sim.magi1) + ' (' + pctv(r.sim.ratio1 * 100) +
        ' FPL). Credit jumps ' + fmt(r.sim.ptc0) + ' → ' + fmt(r.sim.ptc1) + '/yr (' + fmt(r.sim.ptc1 / 12) + '/month); net benchmark premium ' +
        fmt(r.sim.netPremium0) + ' → ' + fmt(r.sim.netPremium1) + '/yr.' + (r.sim.medicaidRisk1 ? ' Careful: below 138% FPL in Medicaid-expansion states you would move to Medicaid.' : '');
    } else if (!over0 && r.sim.gain > 0.5) {
      v.classList.add('good');
      big = 'Inside the cliff — your extra ' + fmt(r.sim.reduction) + ' pre-tax adds ' + fmt(r.sim.gain) + '/yr of premium tax credit';
      sub = 'ACA MAGI ' + fmt(r.magi.magi0) + ' → ' + fmt(r.sim.magi1) + ' (' + pctv(r.sim.ratio1 * 100) + ' FPL). Credit ' + fmt(r.magi.ptc0) + ' → ' + fmt(r.sim.ptc1) +
        '/yr · ' + fmt(r.sim.netPremium1) + '/yr net benchmark premium.' + (r.sim.medicaidRisk1 ? ' Note: below 138% FPL in expansion states you would be in Medicaid, not PTC.' : '');
    } else if (!over0 && r.magi.belowFloor0) {
      v.classList.add('warn');
      big = 'Below 100% FPL — no premium tax credit (Medicaid or coverage gap)';
      sub = 'ACA MAGI ' + fmt(r.magi.magi0) + ' is ' + pctv(r.magi.ratio0 * 100) + ' of the ' + fmt(r.cfg.fpl100) + ' FPL for a household of ' + inp.size +
        '. The premium tax credit starts at 100% FPL (' + fmt(r.cfg.fpl100) + ') — and in Medicaid-expansion states above 138% FPL (' + fmt(Math.round(r.cfg.fpl100 * 1.38)) + ').';
    } else if (r.sim.belowFloor1) {
      v.classList.add('warn');
      big = 'Your extra contribution pushes ACA MAGI below 100% FPL — you would lose the credit';
      sub = 'ACA MAGI drops from ' + fmt(r.magi.magi0) + ' to ' + fmt(r.sim.magi1) + ' (' + pctv(r.sim.ratio1 * 100) +
        ' FPL). Below 100% FPL (' + fmt(r.cfg.fpl100) + ') there is no premium tax credit — reduce the extra deferral.';
    } else {
      v.classList.add('good');
      big = 'Inside the cliff — ' + fmt(r.magi.headroom) + ' of MAGI room before your ' + fmt(r.escape.ptcAtCliff) + '/yr credit vanishes';
      sub = 'ACA MAGI ' + fmt(r.magi.magi0) + ' = ' + pctv(r.magi.ratio0 * 100) + ' of the ' + fmt(r.cfg.fpl100) + ' FPL (400% cliff ' + fmt(r.cfg.cliff) + '). Credit ' +
        fmt(r.magi.ptc0) + '/yr · expected contribution ' + fmt(r.magi.expected0) + ' (' + pct(r.magi.pct0) + ') · net benchmark premium ' + fmt(r.magi.netPremium0) + '/yr.';
    }
    $('#verdictBig').textContent = big;
    $('#verdictSub').textContent = sub;

    var statusCard;
    if (over1) {
      statusCard = { k: '400% FPL cliff', v: 'OVER by ' + fmt(Math.max(0, r.sim.magi1 - r.cfg.cliff)), s: 'Above ' + fmt(r.cfg.cliff) + ' → $0 premium tax credit', c: 'neg' };
    } else {
      statusCard = { k: '400% FPL cliff', v: 'Inside — ' + fmt(Math.max(0, r.cfg.cliff - r.sim.magi1)) + ' room', s: 'Cliff at ' + fmt(r.cfg.cliff) + ' · you are at ' + pctv(r.sim.ratio1 * 100) + ' FPL', c: 'pos' };
    }
    var ptcSub = r.sim.ptc1 > 0
      ? '≈ ' + fmt(r.sim.ptc1 / 12) + '/mo · expected contribution ' + fmt(r.sim.expected1) + ' (' + pct(r.sim.pct1) + ')'
      : (over1 ? 'Lost entirely above 400% FPL' : 'No credit at this income');
    $('#statGrid').innerHTML = [
      { k: 'ACA MAGI', v: fmt(r.sim.magi1), s: inp.extra401k + inp.extraHsa > 0 ? 'Before extra contributions ' + fmt(r.magi.magi0) : 'AGI ' + fmt(inp.agi) + ' + add-backs ' + fmt(r.magi.addOns), c: '' },
      { k: '% of Federal Poverty Level', v: pctv(r.sim.ratio1 * 100), s: '100% FPL = ' + fmt(r.cfg.fpl100) + ' · ' + E.REGION_LABEL[inp.region] + ' · hh ' + inp.size, c: r.sim.ratio1 > 4 ? 'neg' : '' },
      statusCard,
      { k: 'Premium tax credit / yr', v: fmt(r.sim.ptc1), s: ptcSub, c: r.sim.ptc1 > 0 ? 'pos' : 'neg' }
    ].map(function (t) {
      return '<div class="stat ' + t.c + '"><div class="k">' + t.k + '</div><div class="v">' + t.v + '</div><div class="s">' + t.s + '</div></div>';
    }).join('');

    // escape box
    var escHtml;
    if (over0) {
      if (r.escape.possible) {
        escHtml = '<div class="esc-title">Escape plan · get ACA MAGI to ' + fmt(r.cfg.cliff) + ' (400% FPL) or less</div>' +
          '<div class="esc-grid">' +
          '<div><span class="esc-k">Required reduction</span><span class="esc-v">' + fmt(r.escape.needed) + '</span></div>' +
          '<div><span class="esc-k">401(k)/403(b)/457(b) deferral</span><span class="esc-v">' + fmt(r.escape.alloc401k) + ' <small>of ' + fmt(r.room.room401k) + ' room</small></span></div>' +
          '<div><span class="esc-k">HSA contribution</span><span class="esc-v">' + fmt(r.escape.allocHsa) + ' <small>of ' + fmt(r.room.roomHsa) + ' room</small></span></div>' +
          '<div><span class="esc-k">Credit restored / yr</span><span class="esc-v good">+' + fmt(r.escape.ptcAfter) + '</span></div>' +
          '</div>' +
          (r.escape.ptcAfter > 0 ? '' : '<div class="esc-note">At 400% FPL your expected contribution already exceeds the benchmark premium you entered, so the credit would stay $0 — check the benchmark premium for your household.</div>') +
          '<div class="esc-actions"><button id="escapeBtn" class="btn small primary" type="button">Apply escape plan</button>' +
          '<button id="maxBtn" class="btn small" type="button">Max out pre-tax room (' + fmt(r.room.totalRoom) + ')</button>' +
          '<span class="dim small">Pre-tax 401(k)/HSA dollars lower AGI dollar-for-dollar. At exactly 400% FPL you still qualify.</span></div>';
      } else {
        escHtml = '<div class="esc-title">Escape plan · not reachable with 401(k) + HSA alone</div>' +
          '<div class="esc-grid">' +
          '<div><span class="esc-k">Over the cliff by</span><span class="esc-v bad">' + fmt(r.escape.needed) + '</span></div>' +
          '<div><span class="esc-k">Total room left</span><span class="esc-v">' + fmt(r.room.totalRoom) + '</span></div>' +
          '<div><span class="esc-k">Still over after maxing out</span><span class="esc-v bad">' + fmt(r.escape.shortfall) + '</span></div>' +
          '<div><span class="esc-k">Best credit if maxed</span><span class="esc-v">' + fmt(r.room.ptcAtMax) + ' <small>at MAGI ' + fmt(r.room.minMagi) + '</small></span></div>' +
          '</div>' +
          '<div class="esc-actions"><button id="maxBtn" class="btn small" type="button">Max out pre-tax room (' + fmt(r.room.totalRoom) + ')</button>' +
          '<span class="dim small">Other levers: pre-tax IRA if eligible, pre-tax payroll deductions (FSA), or deferring income — or accept the cliff.</span></div>';
      }
    } else {
      escHtml = '<div class="esc-title">What if income comes in higher? · your subsidy at stake</div>' +
        '<div class="esc-grid">' +
        '<div><span class="esc-k">Room before the cliff</span><span class="esc-v">' + fmt(r.magi.headroom) + '</span></div>' +
        '<div><span class="esc-k">Credit at the 400% line</span><span class="esc-v">' + fmt(r.escape.ptcAtCliff) + ' / yr</span></div>' +
        '<div><span class="esc-k">Credit lost if $1 over</span><span class="esc-v bad">−' + fmt(r.magi.ptc0) + ' / yr</span></div>' +
        '<div><span class="esc-k">Credit cut per +$1,000 MAGI</span><span class="esc-v">' + fmt(r.escape.per1000) + ' <small>' + pct(r.magi.pct0) + ' band</small></span></div>' +
        '</div>' +
        '<div class="esc-actions"><button id="maxBtn" class="btn small" type="button">Max out pre-tax room (' + fmt(r.room.totalRoom) + ')</button>' +
        '<span class="dim small">Use the fields above to test an extra 401(k) or HSA contribution.</span></div>';
    }
    $('#escapeBox').innerHTML = escHtml;

    // compare table
    function row(label, a, b, c, cls) {
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td><td>' + a + '</td><td>' + b + '</td><td>' + c + '</td></tr>';
    }
    var tr = '';
    tr += row('ACA MAGI', fmt(r.magi.magi0), fmt(r.sim.magi1), fmt(r.cfg.cliff), 'hl');
    tr += row('% of Federal Poverty Level (100% = ' + fmt(r.cfg.fpl100) + ')', pctv(r.magi.ratio0 * 100), pctv(r.sim.ratio1 * 100), '400.0%', 'hl');
    tr += row('Applicable percentage', r.magi.pct0 === null ? '— (over 400%)' : pct2(r.magi.pct0), r.sim.pct1 === null ? '— (over 400%)' : pct2(r.sim.pct1), pct2(E.applicablePct(inp.year, 4)), 'sub-row');
    tr += row('Your expected contribution', fmt(r.magi.expected0), fmt(r.sim.expected1), fmt(r.cfg.cliff * E.applicablePct(inp.year, 4)));
    tr += row('Benchmark Silver premium (annual, before credit)', fmt(inp.benchmark), fmt(inp.benchmark), fmt(inp.benchmark), 'sub-row');
    tr += row('Premium tax credit — annual', fmt(r.magi.ptc0), fmt(r.sim.ptc1), fmt(r.escape.ptcAtCliff), 'win');
    tr += row('Premium tax credit — monthly', fmt(r.magi.ptc0 / 12), fmt(r.sim.ptc1 / 12), fmt(r.escape.ptcAtCliff / 12));
    tr += row('Net benchmark premium after credit (annual)', fmt(r.magi.netPremium0), fmt(r.sim.netPremium1), fmt(inp.benchmark - r.escape.ptcAtCliff));
    tr += row('Over / (under) the 400% FPL cliff', r.magi.overCliff0 ? 'OVER by ' + fmt(r.magi.overBy) : 'inside (' + fmt(r.magi.headroom) + ' room)',
      r.sim.overCliff1 ? 'OVER by ' + fmt(Math.max(0, r.sim.magi1 - r.cfg.cliff)) : 'inside (' + fmt(Math.max(0, r.cfg.cliff - r.sim.magi1)) + ' room)', 'At the line (eligible)', 'sub-row');
    $('#compareBody').innerHTML = tr;

    // room detail
    var dr = '';
    function drow(label, val, cls) { dr += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td><td>' + val + '</td></tr>'; }
    drow('Estimated AGI (before extra pre-tax contributions)', fmt(inp.agi));
    drow('Tax-exempt interest (Form 1040 line 2a)', '+' + fmt(inp.taxExempt), 'sub-row');
    drow('Foreign earned income + housing exclusion (Form 2555 lines 45 & 50)', '+' + fmt(inp.foreignExcl), 'sub-row');
    drow('Nontaxable Social Security (line 6a − 6b)', '+' + fmt(inp.ssNontax), 'sub-row');
    drow('ACA MAGI (Form 8962 line 2a)', fmt(r.magi.magi0), 'hl');
    drow('401(k)/403(b)/457(b) limit — ' + E.AGE_LABEL[inp.ageBand], fmt(r.room.kLimit), 'sub-row');
    drow('· already deferred this year', '−' + fmt(inp.already401k), 'sub-row');
    drow('· room left for extra deferral', fmt(r.room.room401k), '');
    drow('HSA limit — ' + E.HSA_LABEL[inp.hsaCoverage] + (inp.age55 ? ' + age 55 catch-up' : ''), fmt(r.room.hLimit), 'sub-row');
    drow('· already contributed this year', '−' + fmt(inp.alreadyHsa), 'sub-row');
    drow('· room left for extra HSA contribution', fmt(r.room.roomHsa), '');
    drow('Extra 401(k)/403(b)/457(b) deferral used in this simulation', fmt(r.sim.use401k), 'hl');
    drow('Extra HSA contribution used in this simulation', fmt(r.sim.useHsa), 'hl');
    drow('ACA MAGI after extra contributions', fmt(r.sim.magi1), 'hl');
    drow('400% FPL cliff (' + inp.year + ' coverage · ' + E.REGION_LABEL[inp.region] + ' · household of ' + inp.size + ')', fmt(r.cfg.cliff), 'sub-row');
    drow('Minimum extra pre-tax contribution to reach the 400% line', r.escape.needed > 0 ? fmt(r.escape.needed) : '$0 (already inside)', '');
    drow('Credit at the 400% line (annual)', fmt(r.escape.ptcAtCliff), 'sub-row');
    drow('Best credit if pre-tax room is maxed out', fmt(r.room.ptcAtMax) + ' at MAGI ' + fmt(r.room.minMagi), 'sub-row');
    $('#detailBody').innerHTML = dr;

    // why cards
    var cards = [];
    cards.push({
      t: 'The cliff is a cliff, not a phase-out',
      d: 'For 2026 and 2027 the enhanced ACA subsidies are gone: the premium tax credit is available only at or below 400% of the Federal Poverty Level (' + fmt(r.cfg.cliff) +
        ' for your household). One dollar over that line cuts the credit from ' + fmt(r.escape.ptcAtCliff) + ' to $0 — not phased down. And starting in 2026, OBBBA repealed the repayment caps, so excess advance credit is clawed back in full on your return.'
    });
    cards.push({
      t: 'ACA MAGI is not your AGI',
      d: 'Form 8962 starts with AGI and adds back tax-exempt interest, the nontaxable part of Social Security (incl. tier 1 railroad retirement), and the foreign earned income and housing exclusions from Form 2555. Right now your add-backs are ' +
        fmt(r.magi.addOns) + ', so ACA MAGI is ' + fmt(r.magi.magi0) + ' — ' + fmt(r.magi.addOns) + ' higher than AGI.'
    });
    cards.push({
      t: 'How much pre-tax room you have',
      d: 'For ' + inp.year + ' you can still defer ' + fmt(r.room.room401k) + ' into a 401(k)/403(b)/457(b) and contribute ' + fmt(r.room.roomHsa) +
        ' to an HSA (' + E.HSA_LABEL[inp.hsaCoverage] + ') — ' + fmt(r.room.totalRoom) + ' combined. Every dollar lowers ACA MAGI by one dollar. Maxing it out brings MAGI to ' +
        fmt(r.room.minMagi) + ' (' + pctv(r.room.minMagi / r.cfg.fpl100 * 100) + ' FPL) and the credit to ' + fmt(r.room.ptcAtMax) + '/yr.'
    });
    cards.push({
      t: 'Don’t overshoot the floor',
      d: 'PTC starts at 100% FPL (' + fmt(r.cfg.fpl100) + '). In Medicaid-expansion states, households below 138% FPL (' + fmt(Math.round(r.cfg.fpl100 * 1.38)) +
        ') go to Medicaid and get no premium tax credit; in non-expansion states the credit starts at 100% FPL with a coverage gap below it. With your numbers the simulated MAGI is ' +
        fmt(r.sim.magi1) + ' (' + pctv(r.sim.ratio1 * 100) + ' FPL)' + (r.sim.medicaidRisk1 ? ' — below 138% FPL, so check your state’s Medicaid rules.' : '.')
    });
    $('#why').innerHTML = cards.map(function (c) {
      return '<div class="whycard"><div class="t">' + esc(c.t) + '</div><div class="d">' + esc(c.d) + '</div></div>';
    }).join('');

    var msg;
    if (over0 && r.escape.possible) {
      msg = '<strong>Bottom line:</strong> you are over the cliff by ' + fmt(r.escape.needed) + '. Adding <strong>' + fmt(r.escape.needed) +
        '</strong> of pre-tax deferral (from your ' + fmt(r.room.totalRoom) + ' of remaining 401(k) + HSA room) lands ACA MAGI exactly on the 400% line — still eligible — and brings back about <strong>' +
        fmt(r.escape.ptcAfter) + '</strong> a year (' + fmt(r.escape.ptcAfter / 12) + '/month) of premium tax credit.';
    } else if (over0 && !r.escape.possible) {
      msg = '<strong>Bottom line:</strong> the cliff gap (' + fmt(r.escape.needed) + ') is larger than your remaining pre-tax room (' + fmt(r.room.totalRoom) +
        '). Maxing out lowers MAGI to ' + fmt(r.room.minMagi) + ', still ' + fmt(r.escape.shortfall) + ' over the line — you would get $0 credit. Consider whether you can cut the gap another way before year-end.';
    } else {
      msg = '<strong>Bottom line:</strong> you are inside the cliff with ' + fmt(r.magi.headroom) + ' of room. Each extra $1,000 of ACA MAGI in your band cuts the credit by ' +
        fmt(r.escape.per1000) + '; crossing the line by $1 would wipe out the whole ' + fmt(r.magi.ptc0) + '/yr credit. A year-end pre-tax contribution is the simplest insurance.';
    }
    $('#callout').innerHTML = msg;
  }

  /* ----------------------------------------------------------- outputs */
  function summaryText(r, inp) {
    var L = [];
    L.push('ACA MAGI & 400% FPL Subsidy Cliff Checker (' + inp.year + ' coverage)');
    L.push('Household of ' + inp.size + ' · ' + E.REGION_LABEL[inp.region] + ' · 100% FPL ' + fmt(r.cfg.fpl100) + ' · 400% FPL cliff ' + fmt(r.cfg.cliff));
    L.push('AGI ' + fmt(inp.agi) + ' + add-backs ' + fmt(r.magi.addOns) + ' = ACA MAGI ' + fmt(r.magi.magi0) + ' (' + pctv(r.magi.ratio0 * 100) + ' FPL)');
    L.push('Status: ' + (r.magi.overCliff0 ? 'OVER the 400% FPL cliff by ' + fmt(r.magi.overBy) : 'inside the cliff (' + fmt(r.magi.headroom) + ' room)'));
    L.push('Premium tax credit: ' + fmt(r.magi.ptc0) + '/yr (' + fmt(r.magi.ptc0 / 12) + '/mo) · benchmark premium ' + fmt(inp.benchmark) + '/yr');
    if (r.escape.needed > 0) {
      L.push('To reach the 400% line: reduce MAGI by ' + fmt(r.escape.needed) + ' → 401(k) ' + fmt(r.escape.alloc401k) + ' + HSA ' + fmt(r.escape.allocHsa) +
        (r.escape.possible ? ' → credit restored to ' + fmt(r.escape.ptcAfter) + '/yr' : ' → NOT reachable (short ' + fmt(r.escape.shortfall) + ')'));
    }
    L.push('Pre-tax room: 401(k)/403(b)/457(b) ' + fmt(r.room.room401k) + ' · HSA ' + fmt(r.room.roomHsa) + ' · total ' + fmt(r.room.totalRoom));
    L.push('Your simulation: extra 401(k) ' + fmt(r.sim.use401k) + ' + HSA ' + fmt(r.sim.useHsa) + ' → MAGI ' + fmt(r.sim.magi1) + ' (' + pctv(r.sim.ratio1 * 100) + ' FPL) · credit ' + fmt(r.sim.ptc1) + '/yr');
    L.push('Estimate only, not tax or insurance advice · ' + location.origin + '/aca-magi-cliff/');
    return L.join('\n');
  }

  function copyText(text, msgEl, label) {
    function done() { if (msgEl) { msgEl.textContent = label || 'Copied!'; setTimeout(function () { msgEl.textContent = ''; }, 2200); } }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  /* ----------------------------------------------------------- canvas card */
  function fitText(ctx, text, maxWidth, size, weight) {
    var s = size;
    while (s > 12 && ctx.measureText(text).width > maxWidth) { s -= 1; ctx.font = (weight || 700) + ' ' + s + 'px Arial, sans-serif'; }
    return s;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y + r, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapLines(ctx, text, x, y, maxW, lh) {
    var words = text.split(' '), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = words[i]; yy += lh; }
      else line = t;
    }
    if (line) ctx.fillText(line, x, yy);
  }
  function drawCard(r, inp) {
    var cv = document.createElement('canvas'); cv.width = 1200; cv.height = 675;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 1200, 675); g.addColorStop(0, '#071322'); g.addColorStop(1, '#0c2233');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1200, 675);
    ctx.fillStyle = '#60a5fa'; ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('ACA MAGI & 400% FPL SUBSIDY CLIFF · ' + inp.year + ' COVERAGE', 56, 64);
    ctx.fillStyle = '#e7eef8'; ctx.font = '800 44px Arial, sans-serif';
    var over = r.sim.overCliff1;
    var title = over
      ? 'Over the 400% FPL cliff by ' + fmt(Math.max(0, r.sim.magi1 - r.cfg.cliff)) + ' — credit $0/yr'
      : (r.magi.overCliff0 ? 'Back under the cliff — ' + fmt(r.sim.ptc1) + '/yr credit restored'
        : 'Inside the cliff — ' + fmt(Math.max(0, r.cfg.cliff - r.sim.magi1)) + ' of MAGI room');
    fitText(ctx, title, 1088, 44, 800); ctx.fillText(title, 56, 122);
    ctx.fillStyle = '#93a4bd'; ctx.font = '400 20px Arial, sans-serif';
    ctx.fillText('Household of ' + inp.size + ' · ' + E.REGION_LABEL[inp.region] + ' · 100% FPL ' + fmt(r.cfg.fpl100) + ' · 400% FPL cliff ' + fmt(r.cfg.cliff) + ' · benchmark premium ' + fmt(inp.benchmark) + '/yr', 56, 160);

    function panel(x, k, v, sub, accent) {
      roundRect(ctx, x, 196, 348, 250, 22); ctx.fillStyle = '#0f1c2f'; ctx.fill();
      ctx.strokeStyle = '#22344f'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = accent; ctx.font = '700 19px Arial, sans-serif'; ctx.fillText(k, x + 26, 240);
      ctx.fillStyle = '#e7eef8'; ctx.font = '800 42px Arial, sans-serif'; ctx.fillText(v, x + 26, 310);
      ctx.fillStyle = '#93a4bd'; ctx.font = '400 17px Arial, sans-serif';
      wrapLines(ctx, sub, x + 26, 348, 296, 25);
    }
    panel(56, 'ACA MAGI', fmt(r.sim.magi1), 'AGI ' + fmt(inp.agi) + ' + add-backs ' + fmt(r.magi.addOns) + (r.sim.reduction > 0 ? ' − pre-tax ' + fmt(r.sim.reduction) : ''), '#60a5fa');
    panel(426, '% OF FEDERAL POVERTY LEVEL', pctv(r.sim.ratio1 * 100), 'Cliff at 400% (' + fmt(r.cfg.cliff) + ') · ' + (over ? 'OVER by ' + fmt(r.sim.magi1 - r.cfg.cliff) : fmt(r.cfg.cliff - r.sim.magi1) + ' of room'), over ? '#f87171' : '#34d399');
    panel(796, 'PREMIUM TAX CREDIT / YR', fmt(r.sim.ptc1), 'Expected contribution ' + fmt(r.sim.expected1) + ' (' + (r.sim.pct1 === null ? 'over 400%' : pct(r.sim.pct1)) + ') · net premium ' + fmt(r.sim.netPremium1) + '/yr', r.sim.ptc1 > 0 ? '#34d399' : '#f87171');

    ctx.fillStyle = '#e7eef8'; ctx.font = '700 20px Arial, sans-serif';
    if (r.escape.needed > 0) {
      ctx.fillText(r.escape.possible
        ? 'Escape plan: reduce MAGI by ' + fmt(r.escape.needed) + ' → 401(k) ' + fmt(r.escape.alloc401k) + ' + HSA ' + fmt(r.escape.allocHsa) + ' restores ' + fmt(r.escape.ptcAfter) + '/yr'
        : 'Gap ' + fmt(r.escape.needed) + ' > pre-tax room ' + fmt(r.room.totalRoom) + ' — still ' + fmt(r.escape.shortfall) + ' over the line after maxing out', 56, 492);
    } else {
      ctx.fillText('Headroom ' + fmt(r.magi.headroom) + ' · credit at the 400% line ' + fmt(r.escape.ptcAtCliff) + '/yr · every +$1,000 MAGI cuts ' + fmt(r.escape.per1000) + ' · room: 401(k) ' + fmt(r.room.room401k) + ' + HSA ' + fmt(r.room.roomHsa), 56, 492);
    }
    ctx.fillStyle = '#93a4bd'; ctx.font = '400 18px Arial, sans-serif';
    ctx.fillText('MAGI = AGI + tax-exempt interest + nontaxable Social Security + foreign earned income/housing exclusion (Form 8962 line 2a).', 56, 534);
    ctx.fillText('2026–2027: enhanced subsidies expired; 400% FPL cliff is back; OBBBA §71101 repealed the repayment caps from 2026 (full clawback).', 56, 566);
    ctx.fillText('Estimate only — not tax or insurance advice. FPL: 2025 guidelines for 2026 coverage, 2026 guidelines for 2027 coverage.', 56, 598);
    ctx.fillStyle = '#60a5fa'; ctx.font = '700 19px Arial, sans-serif';
    ctx.fillText('loodatools.com/aca-magi-cliff/', 56, 644);
    return cv;
  }

  function downloadUrl(url, revoke, name) {
    var a = document.createElement('a'); a.href = url; a.download = name || 'aca-magi-cliff-result.png';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    if (window.gtag) { try { window.gtag('event', 'card_download', { source: 'aca_magi_cliff' }); } catch (e) { /* ignore */ } }
  }

  /* ----------------------------------------------------------- main */
  var current = null;

  function recalc(sync) {
    var raw = readInput();
    var inp = E.finalize(raw);
    var r = E.analyze(inp);
    current = { r: r, inp: inp, raw: raw };
    render(r, inp);
    bindDynamic();
    if (sync !== false) syncUrl(raw);
  }

  function bindDynamic() {
    var eb = $('#escapeBtn');
    if (eb) eb.addEventListener('click', function () {
      if (!current) return;
      var r = current.r;
      $('#extra401k').value = Math.ceil(r.escape.alloc401k);
      $('#extraHsa').value = Math.ceil(r.escape.allocHsa);
      recalc();
    });
    var mb = $('#maxBtn');
    if (mb) mb.addEventListener('click', function () {
      if (!current) return;
      var r = current.r;
      $('#extra401k').value = Math.floor(r.room.room401k);
      $('#extraHsa').value = Math.floor(r.room.roomHsa);
      recalc();
    });
  }

  function init() {
    applyInput(fromQuery());
    recalc(false);
    $$('#calculator input, #calculator select').forEach(function (el) {
      el.addEventListener('input', function () { recalc(); });
      el.addEventListener('change', function () { recalc(); });
    });
    $('#resetBtn').addEventListener('click', function () { applyInput(E.defaults()); recalc(); });
    var presets = {
      presetA: { year: 2027, size: 1, region: '48', ageBand: 'under50', hsaCoverage: 'self', age55: false, agi: 70000, taxExempt: 0, foreignExcl: 0, ssNontax: 0, already401k: 0, alreadyHsa: 0, extra401k: 0, extraHsa: 0, benchmark: 8250 },
      presetB: { year: 2027, size: 4, region: '48', ageBand: 'under50', hsaCoverage: 'family', age55: false, agi: 140000, taxExempt: 0, foreignExcl: 0, ssNontax: 0, already401k: 0, alreadyHsa: 0, extra401k: 0, extraHsa: 0, benchmark: 22000 },
      presetC: { year: 2027, size: 1, region: '48', ageBand: 'under50', hsaCoverage: 'self', age55: false, agi: 58000, taxExempt: 0, foreignExcl: 0, ssNontax: 0, already401k: 0, alreadyHsa: 0, extra401k: 0, extraHsa: 0, benchmark: 8250 }
    };
    Object.keys(presets).forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('click', function () { applyInput(presets[id]); recalc(); });
    });
    $('#copyBtn').addEventListener('click', function () {
      if (current) copyText(summaryText(current.r, current.inp), $('#copyMsg'), 'Summary copied!');
    });
    $('#linkBtn').addEventListener('click', function () {
      var url = location.origin + location.pathname + '?' + toQuery(current.raw);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { $('#copyMsg').textContent = 'Link copied!'; setTimeout(function () { $('#copyMsg').textContent = ''; }, 2200); })
          .catch(function () { prompt('Copy this link', url); });
      } else prompt('Copy this link', url);
    });
    $('#pngBtn').addEventListener('click', function () {
      if (!current) return;
      var cv = drawCard(current.r, current.inp);
      if (cv.toBlob) {
        cv.toBlob(function (blob) { if (blob) downloadUrl(URL.createObjectURL(blob), true); else downloadUrl(cv.toDataURL('image/png'), false); }, 'image/png');
      } else downloadUrl(cv.toDataURL('image/png'), false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
