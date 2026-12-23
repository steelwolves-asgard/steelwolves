/* ===== SteelWolves Stat Calculator =====
   Only members who are logged in can see the calculator (see js/auth.js).
   The formulas are the classic (pre-renewal) Ragnarok formulas, the same ones
   used by the RateMyServer stat calculator, with job data from calc-data.js.

   Want a different cap? Change the numbers just below. */

(function () {
  "use strict";

  var SETTINGS = {
    maxBaseLevel: 100,   // highest Base Level you can type in
    maxStat: 99,         // highest points you can put into one stat
    defaultMaxAspd: 190  // the "Max ASPD" box starts here
  };

  var DATA = window.SW_CALC_DATA;
  var KEYS = ["str", "agi", "vit", "int", "dex", "luk"];

  var WEAPON_LABELS = {
    Fist: "Bare hand", Dagger: "Dagger", "1hSword": "One-handed Sword", "2hSword": "Two-handed Sword",
    "1hSpear": "One-handed Spear", "2hSpear": "Two-handed Spear", "1hAxe": "One-handed Axe",
    "2hAxe": "Two-handed Axe", Mace: "Mace", "2hMace": "Two-handed Mace", Staff: "Rod & Staff",
    "2hStaff": "Two-handed Staff", Bow: "Bow", Knuckle: "Knuckle", Musical: "Instrument", Whip: "Whip",
    Book: "Book", Katar: "Katar", Revolver: "Revolver", Rifle: "Rifle", Gatling: "Gatling Gun",
    Shotgun: "Shotgun", Grenade: "Grenade Launcher", Huuma: "Huuma Shuriken"
  };

  // Weapons that use Dex for the main attack number instead of Str
  var RANGED = { Bow: 1, Musical: 1, Whip: 1, Revolver: 1, Rifle: 1, Gatling: 1, Shotgun: 1, Grenade: 1 };

  // ---------- the maths (no page code in here) ----------

  function clamp(n, lo, hi) {
    n = Math.floor(Number(n));
    if (!isFinite(n)) n = lo;
    return Math.min(hi, Math.max(lo, n));
  }

  function findJob(id) {
    for (var i = 0; i < DATA.jobs.length; i++) {
      if (DATA.jobs[i].id === id) return DATA.jobs[i];
    }
    return DATA.jobs[0];
  }

  // stats given by the job level (already added up)
  function jobBonus(job, jobLevel) {
    var b = [0, 0, 0, 0, 0, 0];
    for (var i = 0; i < job.bonus.length; i++) {
      if (job.bonus[i][0] <= jobLevel) b = job.bonus[i].slice(1);
    }
    return b;
  }

  // points needed to raise a stat from n to n + 1
  function stepCost(n) {
    return n < 100 ? Math.floor((n - 1) / 10) + 2 : 4 * Math.floor((n - 100) / 5) + 16;
  }

  // points spent to bring a stat from 1 up to value
  function pointsFor(value) {
    var total = 0;
    for (var n = 1; n < value; n++) total += stepCost(n);
    return total;
  }

  function totalPoints(baseLevel) {
    var table = DATA.statPoints;
    return table[Math.min(baseLevel, table.length) - 1];
  }

  function baseHp(job, level) {
    var hp = 35 + Math.floor(level * (job.hpInc / 100));
    for (var i = 2; i <= level; i++) hp += Math.floor((job.hpFactor / 100) * i + 0.5);
    if ((job.id === "ninja" || job.id === "gunslinger") && level >= 10) hp += 90;
    if (job.id === "supernovice" && level >= 99) hp += 2000;
    return hp;
  }

  function baseSp(job, level) {
    var sp = 10 + Math.floor(level * (job.spInc / 100));
    for (var i = 2; i <= level; i++) sp += Math.floor((job.spFactor / 100) * i + 0.5);
    if (job.id === "ninja") sp = level >= 10 ? sp - 22 : 11 + 3 * level;
    if (job.id === "gunslinger") sp = level >= 10 ? sp - 18 : 9 + 3 * level;
    return sp;
  }

  function calculate(inp) {
    var job = findJob(inp.job);
    var baseLv = clamp(inp.baseLevel, 1, SETTINGS.maxBaseLevel);
    var jobLv = clamp(inp.jobLevel, 1, job.maxJob);
    var weapon = job.aspd[inp.weapon] ? inp.weapon : "Fist";
    var buffs = inp.buffs || {};
    var maxAspd = clamp(inp.maxAspd, 190, 199);

    var points = [], gear = [], bonus = jobBonus(job, jobLv), total = [];
    for (var i = 0; i < 6; i++) {
      points[i] = clamp(inp.stats[i], 1, SETTINGS.maxStat);
      gear[i] = clamp(inp.gear[i], -99, 99);
      total[i] = points[i] + bonus[i] + gear[i];
    }

    // buffs raise the totals
    var blessing = clamp(buffs.blessing || 0, 0, 10);
    var incAgi = clamp(buffs.agi || 0, 0, 10);
    var angelus = clamp(buffs.angelus || 0, 0, 10);
    var impo = clamp(buffs.impo || 0, 0, 5);
    var wind = clamp(buffs.wind || 0, 0, 10);
    var potion = [0, 100, 150, 200].indexOf(Number(buffs.potion)) >= 0 ? Number(buffs.potion) : 0;
    total[0] += blessing;                         // Str
    total[1] += incAgi ? incAgi + 2 : 0;          // Agi
    total[3] += blessing;                         // Int
    total[4] += blessing;                         // Dex
    if (buffs.gloria) total[5] += 30;             // Luk
    for (i = 0; i < 6; i++) total[i] = Math.max(0, total[i]);

    var str = total[0], agi = total[1], vit = total[2], int_ = total[3], dex = total[4], luk = total[5];

    // points spent
    var spent = 0, perStat = [];
    for (i = 0; i < 6; i++) { perStat[i] = pointsFor(points[i]); spent += perStat[i]; }
    var pointsAll = totalPoints(baseLv);

    // HP / SP
    var upper = job.trans ? 1.25 : 1;
    var rankerMul = (inp.ranker && job.tk) ? 3 : 1;
    var hpMul = vit > 0 ? 1 + vit * 0.01 : 1;
    var spMul = int_ > 0 ? 1 + int_ * 0.01 : 1;
    // classic rule: each point of Vit / Int that comes from gear also adds 1 HP / SP
    var maxHp = Math.max(1, Math.floor(baseHp(job, baseLv) * hpMul * upper * rankerMul + gear[2]));
    var maxSp = Math.max(1, Math.floor(baseSp(job, baseLv) * spMul * upper * rankerMul + gear[3]));

    var weight = Math.floor((job.weight + 300 * str) / 10);

    // regeneration
    var hpTick = Math.floor(vit / 5) + Math.max(1, Math.floor(maxHp / 200));
    var spTick = 1 + Math.floor(int_ / 6) + Math.floor(maxSp / 100);
    if (int_ >= 120) spTick += Math.floor((int_ - 120) / 2) + 4;

    // attack
    var main = RANGED[weapon] ? dex : str;
    var side = RANGED[weapon] ? str : dex;
    var tens = Math.floor(main / 10);
    var atkBase = main + tens * tens + Math.floor(side / 5) + Math.floor(luk / 5);
    var atkBonus = clamp(inp.bonusAtk, 0, 9999) + impo * 5;

    var matkMin = int_ + Math.pow(Math.floor(int_ / 7), 2);
    var matkMax = int_ + Math.pow(Math.floor(int_ / 5), 2);

    var softDef = vit + Math.floor(vit * angelus * 5 / 100);
    var hardDef = clamp(inp.hardDef, 0, 9999);
    var hardMdef = clamp(inp.hardMdef, 0, 9999);
    var softMdef = int_ + Math.floor(vit / 2);

    var hit = baseLv + dex;
    var flee = baseLv + agi + wind;
    var dodge = Math.floor((luk + 10) / 10);
    var crit = Math.floor((10 + Math.floor(luk * 10 / 3)) / 10);

    // attack speed
    var amotion = job.aspd[weapon];
    amotion -= Math.floor(amotion * (4 * agi + dex) / 1000);
    amotion = Math.floor(amotion * (1000 - potion) / 1000);
    amotion = Math.max(amotion, (200 - maxAspd) * 10);
    amotion = Math.min(amotion, 2000);
    var aspd = Math.floor((2000 - amotion) / 10);

    // status resistances (percent)
    function pct(n) { return Math.min(100, Math.max(0, n)); }
    var resist = {
      Stun: pct(3 + vit), Poison: pct(3 + vit), Silence: pct(3 + vit), Bleeding: pct(3 + vit),
      Sleep: pct(3 + int_), "Stone Curse": pct(3 + hardMdef), Freeze: pct(3 + hardMdef),
      Curse: pct(3 + luk), Blind: pct(3 + Math.floor((vit + int_) / 2)),
      Confusion: pct(3 + Math.floor((str + int_) / 2))
    };

    return {
      job: job, baseLevel: baseLv, jobLevel: jobLv, weapon: weapon,
      points: points, bonus: bonus, gear: gear, total: total, perStat: perStat,
      pointsTotal: pointsAll, pointsSpent: spent, pointsLeft: pointsAll - spent,
      maxHp: maxHp, maxSp: maxSp, weight: weight, hpTick: hpTick, spTick: spTick,
      atk: [atkBase, atkBonus], matk: [matkMin, matkMax],
      def: [hardDef, softDef], mdef: [hardMdef, softMdef],
      hit: hit, flee: [flee, dodge], crit: crit, aspd: aspd, resist: resist
    };
  }

  window.SWCalc = { calculate: calculate, pointsFor: pointsFor, settings: SETTINGS };

  // ---------- the page ----------

  var $ = function (id) { return document.getElementById(id); };
  var app = $("calc-app");
  if (!app || !DATA) return; // not on the calculator page

  var locked = $("calc-locked");
  var wired = false;

  function option(value, text) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = text;
    return o;
  }

  function fillLevels(select, max) {
    select.appendChild(option("0", "- Level -"));
    for (var i = 1; i <= max; i++) select.appendChild(option(String(i), "Lv " + i));
  }

  function fillJobs() {
    var sel = $("job");
    var groups = [
      ["first", "Novice and first jobs"], ["second", "Second jobs"], ["expanded", "Expanded jobs"],
      ["trans", "Transcendent jobs"]
    ];
    // Novice and the first jobs, then second jobs, then the rest
    groups.forEach(function (g) {
      var og = document.createElement("optgroup");
      og.label = g[1];
      DATA.jobs.forEach(function (j) {
        if (j.group === g[0]) og.appendChild(option(j.id, j.name));
      });
      sel.appendChild(og);
    });
  }

  function fillWeapons(job, keep) {
    var sel = $("weapon");
    sel.textContent = "";
    Object.keys(job.aspd).forEach(function (w) {
      sel.appendChild(option(w, WEAPON_LABELS[w] || w));
    });
    sel.value = job.aspd[keep] ? keep : "Fist";
  }

  function readInputs() {
    return {
      job: $("job").value,
      baseLevel: $("baselv").value,
      jobLevel: $("joblv").value,
      weapon: $("weapon").value,
      maxAspd: $("maxaspd").value,
      ranker: $("ranker").checked,
      stats: KEYS.map(function (k) { return $("s-" + k).value; }),
      gear: KEYS.map(function (k) { return $("g-" + k).value; }),
      bonusAtk: $("x-atk").value,
      hardDef: $("x-def").value,
      hardMdef: $("x-mdef").value,
      buffs: {
        blessing: $("b-blessing").value, agi: $("b-agi").value, angelus: $("b-angelus").value,
        impo: $("b-impo").value, wind: $("b-wind").value, potion: $("b-potion").value,
        gloria: $("b-gloria").checked
      }
    };
  }

  function setText(id, text) { $(id).textContent = text; }

  function render() {
    var r = calculate(readInputs());

    KEYS.forEach(function (k, i) {
      setText("j-" + k, r.bonus[i] ? "+ " + r.bonus[i] : "0");
      setText("t-" + k, String(r.total[i]));
      setText("p-" + k, String(r.perStat[i]));
    });

    setText("o-points", String(r.pointsLeft));
    setText("points-of", "(" + r.pointsSpent + " of " + r.pointsTotal + " used)");
    $("points-line").classList.toggle("over", r.pointsLeft < 0);

    setText("o-hp", String(r.maxHp));
    setText("o-sp", String(r.maxSp));
    setText("o-weight", String(r.weight));
    setText("o-hpregen", r.hpTick + " per 6s standing (per 3s sitting)");
    setText("o-spregen", r.spTick + " per 8s standing (per 4s sitting)");

    setText("o-atk", r.atk[0] + " + " + r.atk[1]);
    setText("o-matk", r.matk[0] + " ~ " + r.matk[1]);
    setText("o-def", r.def[0] + " + " + r.def[1]);
    setText("o-mdef", r.mdef[0] + " + " + r.mdef[1]);
    setText("o-hit", String(r.hit));
    setText("o-flee", r.flee[0] + " + " + r.flee[1]);
    setText("o-crit", String(r.crit));
    setText("o-aspd", String(r.aspd));

    var list = $("resist-list");
    list.textContent = "";
    Object.keys(r.resist).forEach(function (name) {
      var li = document.createElement("li");
      var label = document.createElement("span");
      label.textContent = name;
      var value = document.createElement("strong");
      value.textContent = r.resist[name] + "%";
      li.appendChild(label);
      li.appendChild(value);
      list.appendChild(li);
    });
  }

  // after the player finishes typing, show the corrected number in the box
  function tidy(input, lo, hi) {
    input.value = String(clamp(input.value === "" ? lo : input.value, lo, hi));
  }

  function syncJob(keepWeapon) {
    var job = findJob($("job").value);
    var jl = $("joblv");
    jl.max = String(job.maxJob);
    tidy(jl, 1, job.maxJob);
    fillWeapons(job, keepWeapon);
    var rk = $("ranker");
    rk.disabled = !job.tk;
    if (!job.tk) rk.checked = false;
    $("ranker-wrap").classList.toggle("is-off", !job.tk);
  }

  function resetAll() {
    $("job").value = "novice";
    $("baselv").value = "1";
    $("joblv").value = "1";
    $("maxaspd").value = String(SETTINGS.defaultMaxAspd);
    $("ranker").checked = false;
    KEYS.forEach(function (k) { $("s-" + k).value = "1"; $("g-" + k).value = "0"; });
    ["x-atk", "x-def", "x-mdef"].forEach(function (id) { $(id).value = "0"; });
    ["b-blessing", "b-agi", "b-angelus", "b-impo", "b-wind"].forEach(function (id) { $(id).value = "0"; });
    $("b-potion").value = "0";
    $("b-gloria").checked = false;
    syncJob("Fist");
    render();
  }

  function wire() {
    if (wired) return;
    wired = true;

    fillJobs();
    $("baselv").max = String(SETTINGS.maxBaseLevel);
    var asp = $("maxaspd");
    for (var a = 190; a <= 199; a++) asp.appendChild(option(String(a), String(a)));
    fillLevels($("b-blessing"), 10);
    fillLevels($("b-agi"), 10);
    fillLevels($("b-angelus"), 10);
    fillLevels($("b-impo"), 5);
    fillLevels($("b-wind"), 10);
    KEYS.forEach(function (k) { $("s-" + k).max = String(SETTINGS.maxStat); });

    app.addEventListener("input", render);
    app.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "job") syncJob($("weapon").value);
      else if (t.id === "baselv") tidy(t, 1, SETTINGS.maxBaseLevel);
      else if (t.id === "joblv") tidy(t, 1, findJob($("job").value).maxJob);
      else if (/^s-/.test(t.id)) tidy(t, 1, SETTINGS.maxStat);
      else if (/^g-/.test(t.id)) tidy(t, -99, 99);
      else if (/^x-/.test(t.id)) tidy(t, 0, 9999);
      render();
    });
    $("reset").addEventListener("click", resetAll);

    resetAll();
  }

  // ---------- members only ----------

  function applyAccess() {
    var auth = window.SteelWolvesAuth;
    var isMember = !!(auth && auth.getMember());
    locked.hidden = isMember;
    app.hidden = !isMember;
    if (isMember) wire();
  }

  applyAccess();
  document.addEventListener("sw-auth-change", applyAccess);
})();
