(() => {
  const gate = document.getElementById("calc-gate");
  const gateMsg = document.getElementById("calc-gate-msg");
  const app = document.getElementById("calc-app");

  const JOBS = {
    novice:     { name: "Novice",     hpF: 0,    hpB: 5, spF: 1, wt: 2000, bonus: { str:0, agi:0, vit:0, int:0, dex:0, luk:0 }, aspdBase: 150 },
    swordman:   { name: "Swordman",   hpF: 0.7,  hpB: 5, spF: 2, wt: 2800, bonus: { str:7, agi:2, vit:4, int:0, dex:3, luk:2 }, aspdBase: 156 },
    magician:   { name: "Magician",   hpF: 0.3,  hpB: 5, spF: 6, wt: 2200, bonus: { str:0, agi:4, vit:0, int:8, dex:3, luk:3 }, aspdBase: 148 },
    archer:     { name: "Archer",     hpF: 0.5,  hpB: 5, spF: 2, wt: 2600, bonus: { str:3, agi:3, vit:1, int:2, dex:7, luk:2 }, aspdBase: 154 },
    acolyte:    { name: "Acolyte",    hpF: 0.4,  hpB: 5, spF: 5, wt: 2400, bonus: { str:3, agi:2, vit:3, int:3, dex:3, luk:4 }, aspdBase: 150 },
    merchant:   { name: "Merchant",   hpF: 0.4,  hpB: 5, spF: 3, wt: 2800, bonus: { str:5, agi:1, vit:4, int:1, dex:5, luk:2 }, aspdBase: 152 },
    thief:      { name: "Thief",      hpF: 0.5,  hpB: 5, spF: 2, wt: 2400, bonus: { str:4, agi:4, vit:2, int:1, dex:4, luk:3 }, aspdBase: 158 },
    knight:     { name: "Knight",     hpF: 1.5,  hpB: 5, spF: 3, wt: 2800, bonus: { str:8, agi:2, vit:10,int:0, dex:6, luk:4 }, aspdBase: 158 },
    wizard:     { name: "Wizard",     hpF: 0.55, hpB: 5, spF: 9, wt: 2200, bonus: { str:1, agi:8, vit:1, int:12,dex:6, luk:2 }, aspdBase: 149 },
    hunter:     { name: "Hunter",     hpF: 0.85, hpB: 5, spF: 4, wt: 2600, bonus: { str:4, agi:6, vit:2, int:4, dex:10,luk:4 }, aspdBase: 156 },
    priest:     { name: "Priest",     hpF: 0.75, hpB: 5, spF: 8, wt: 2400, bonus: { str:5, agi:4, vit:5, int:5, dex:4, luk:7 }, aspdBase: 151 },
    blacksmith: { name: "Blacksmith", hpF: 0.9,  hpB: 5, spF: 4, wt: 3000, bonus: { str:6, agi:2, vit:6, int:2, dex:12,luk:2 }, aspdBase: 154 },
    assassin:   { name: "Assassin",   hpF: 1.1,  hpB: 5, spF: 4, wt: 2400, bonus: { str:6, agi:10,vit:2, int:4, dex:8, luk:0 }, aspdBase: 162 }
  };

  const WEAPON_DELAY = {
    hand: 0, dagger: 2, sword1: 4, sword2: 8, spear1: 5, spear2: 7,
    axe: 10, mace: 6, rod: 5, bow: 6, katar: 1, knuckle: 1
  };

  const STATS = ["str", "agi", "vit", "int", "dex", "luk"];
  const baseStats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 };

  async function checkMemberSession() {
    const cfg = window.STEELWOLVES_CONFIG || {};
    if (window.SteelWolvesAuth && typeof window.SteelWolvesAuth.getSession === "function") {
      return await window.SteelWolvesAuth.getSession();
    }
    if (cfg.sessionUrl) {
      try {
        const res = await fetch(cfg.sessionUrl, { credentials: "include" });
        if (!res.ok) return null;
        const data = await res.json();
        return data && data.authenticated ? data : null;
      } catch {
        return null;
      }
    }
    return null;
  }

  function statCost(val) {
    return Math.floor((val - 1) / 10) + 2;
  }

  function spentFor(val) {
    let total = 0;
    for (let i = 1; i < val; i++) total += statCost(i);
    return total;
  }

  function availablePoints(baseLv, isTrans) {
    let pts = isTrans ? 100 : 48;
    for (let i = 1; i < baseLv; i++) pts += Math.floor(i / 5) + 3;
    return pts;
  }

  function initCalculator() {
    const jobSelect = document.getElementById("jobSelect");
    Object.entries(JOBS).forEach(([key, job]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = job.name;
      jobSelect.appendChild(opt);
    });

    const tbody = document.getElementById("statsBody");
    STATS.forEach((k) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${k.toUpperCase()}</td>
        <td><input type="number" id="in_${k}" min="1" max="99" value="1"></td>
        <td>
          <button type="button" class="step-btn" data-stat="${k}" data-d="-1">&minus;</button>
          <button type="button" class="step-btn" data-stat="${k}" data-d="1">+</button>
        </td>
        <td id="bonus_${k}">0</td>
        <td id="req_${k}">2</td>
      `;
      tbody.appendChild(tr);
    });

    function recalc() {
      const job = JOBS[jobSelect.value] || JOBS.novice;
      const isBaby = document.getElementById("isBaby").checked;
      const isTrans = document.getElementById("isTrans").checked && !isBaby;
      const baseLv = Math.max(1, Math.min(99, parseInt(document.getElementById("baseLv").value || 1, 10)));
      const maxStat = isBaby ? 80 : 99;

      const bless = parseInt(document.getElementById("buffBless").value, 10);
      const incAgi = parseInt(document.getElementById("buffAgi").value, 10);
      const angelus = parseInt(document.getElementById("buffAngelus").value, 10);
      const impo = parseInt(document.getElementById("buffImpo").value, 10);
      const gloria = document.getElementById("buffGloria").checked ? 30 : 0;
      const pot = parseFloat(document.getElementById("buffPotion").value);
      const weapon = document.getElementById("weaponType").value;

      let spent = 0;
      const total = {};
      STATS.forEach((k) => {
        baseStats[k] = Math.max(1, Math.min(maxStat, baseStats[k]));
        document.getElementById(`in_${k}`).value = baseStats[k];
        spent += spentFor(baseStats[k]);

        let bonus = job.bonus[k] || 0;
        if (["str", "int", "dex"].includes(k)) bonus += bless;
        if (k === "agi" && incAgi > 0) bonus += incAgi + 2;
        if (k === "luk") bonus += gloria;

        total[k] = baseStats[k] + bonus;
        document.getElementById(`bonus_${k}`).textContent = bonus;
        document.getElementById(`req_${k}`).textContent = baseStats[k] >= maxStat ? "-" : statCost(baseStats[k]);
      });

      const rem = availablePoints(baseLv, isTrans) - spent;
      document.getElementById("outStatPts").textContent = rem;
      document.getElementById("outPtsTable").textContent = rem;

      let baseHp = 35 + baseLv * job.hpB;
      for (let i = 2; i <= baseLv; i++) baseHp += Math.round(job.hpF * i);
      let maxHp = Math.floor(baseHp * (1 + total.vit * 0.01));
      if (isTrans) maxHp = Math.floor(maxHp * 1.25);
      if (isBaby) maxHp = Math.floor(maxHp * 0.75);

      let maxSp = Math.floor((10 + baseLv * job.spF) * (1 + total.int * 0.01));
      if (isTrans) maxSp = Math.floor(maxSp * 1.25);
      if (isBaby) maxSp = Math.floor(maxSp * 0.75);

      const weight = job.wt + baseStats.str * 30;
      const hpRegen = Math.max(1, Math.floor(maxHp / 200) + Math.floor(total.vit / 5));
      const spRegen = Math.max(1, Math.floor(maxSp / 100) + Math.floor(total.int / 6) + 1);

      const mainAtkStat = weapon === "bow" ? total.dex : total.str;
      const atkStatus = mainAtkStat + Math.pow(Math.floor(mainAtkStat / 10), 2) + Math.floor(total.dex / 5) + Math.floor(total.luk / 5);
      const matkMin = total.int + Math.pow(Math.floor(total.int / 7), 2);
      const matkMax = total.int + Math.pow(Math.floor(total.int / 5), 2);
      const softDef = Math.floor(total.vit * (1 + angelus * 0.05));
      const softMdef = total.int + Math.floor(total.vit / 2);

      let aspd = job.aspdBase - (WEAPON_DELAY[weapon] || 0) + Math.floor(total.agi * 0.35 + total.dex * 0.08);
      aspd = Math.min(190, Math.floor(200 - (200 - aspd) * (1 - pot)));

      document.getElementById("outHP").textContent = maxHp;
      document.getElementById("outSP").textContent = maxSp;
      document.getElementById("outWeight").textContent = weight;
      document.getElementById("outHPR").textContent = `${hpRegen} / 6s`;
      document.getElementById("outSPR").textContent = `${spRegen} / 8s`;
      document.getElementById("outAtk").textContent = `${atkStatus} + ${impo * 5}`;
      document.getElementById("outMatk").textContent = `${matkMin} ~ ${matkMax}`;
      document.getElementById("outDef").textContent = `0 + ${softDef}`;
      document.getElementById("outMdef").textContent = `0 + ${softMdef}`;
      document.getElementById("outHit").textContent = baseLv + total.dex;
      document.getElementById("outFlee").textContent = `${baseLv + total.agi} + ${Math.floor(total.luk / 10) + 1}`;
      document.getElementById("outCrit").textContent = Math.floor(total.luk * 0.3) + 1;
      document.getElementById("outAspd").textContent = aspd;

      const resists = [
        ["Stun", Math.min(100, total.vit + Math.floor(total.luk * 0.33))],
        ["Poison", Math.min(100, total.vit)],
        ["Silence", Math.min(100, total.vit)],
        ["Bleeding", Math.min(100, total.vit)],
        ["Sleep", Math.min(100, total.int)],
        ["Stone", Math.min(100, Math.floor(total.int * 0.5 + total.luk * 0.33))],
        ["Freeze", Math.min(100, softMdef)],
        ["Curse", Math.min(100, total.luk)],
        ["Blind", Math.min(100, Math.floor((total.int + total.vit) * 0.5))],
        ["Confusion", Math.min(100, Math.floor((total.str + total.int) * 0.5))]
      ];
      document.getElementById("resistGrid").innerHTML = resists
        .map(([label, val]) => `<div class="calc-resist"><span>${label}</span><strong>${val}%</strong></div>`)
        .join("");
    }

    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest(".step-btn");
      if (!btn) return;
      const k = btn.dataset.stat;
      baseStats[k] = Math.max(1, baseStats[k] + parseInt(btn.dataset.d, 10));
      recalc();
    });

    STATS.forEach((k) => {
      document.getElementById(`in_${k}`).addEventListener("input", (e) => {
        baseStats[k] = parseInt(e.target.value || 1, 10);
        recalc();
      });
    });

    ["jobSelect", "isBaby", "isTrans", "baseLv", "jobLv", "weaponType",
     "buffBless", "buffAgi", "buffAngelus", "buffImpo", "buffGloria", "buffPotion"
    ].forEach((id) => document.getElementById(id).addEventListener("change", recalc));

    document.getElementById("resetBtn").addEventListener("click", () => {
      STATS.forEach((k) => { baseStats[k] = 1; });
      document.getElementById("baseLv").value = 1;
      document.getElementById("jobLv").value = 1;
      document.getElementById("isBaby").checked = false;
      document.getElementById("isTrans").checked = false;
      document.getElementById("buffBless").value = "0";
      document.getElementById("buffAgi").value = "0";
      document.getElementById("buffAngelus").value = "0";
      document.getElementById("buffImpo").value = "0";
      document.getElementById("buffGloria").checked = false;
      document.getElementById("buffPotion").value = "0";
      recalc();
    });

    recalc();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const session = await checkMemberSession();
    if (!session) {
      gateMsg.textContent = "Only verified SteelWolves Discord members can use the Stat Calculator.";
      return;
    }
    gate.hidden = true;
    app.hidden = false;
    initCalculator();
  });
})();
