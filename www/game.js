const WEAPONS_10 = [
  { id: "w1", name: "Cañón Láser", color: "#ffd400", label: "Amarillo", energy: 0, max: 100, unlocked: false, dmg: 26, cd: 160 },
  { id: "w2", name: "Metralleta", color: "#1e90ff", label: "Azul", energy: 0, max: 100, unlocked: false, dmg: 14, cd: 95 },
  { id: "w3", name: "Pulso Ígneo", color: "#ff3b30", label: "Rojo", energy: 0, max: 100, unlocked: false, dmg: 34, cd: 210 },
  { id: "w4", name: "Bio-Ácido", color: "#28cd41", label: "Verde", energy: 0, max: 100, unlocked: false, dmg: 22, cd: 150 },
  { id: "w5", name: "Vórtice", color: "#bf5af2", label: "Morado", energy: 0, max: 100, unlocked: false, dmg: 30, cd: 190 },
  { id: "w6", name: "Ráfaga Solar", color: "#ff9500", label: "Naranja", energy: 0, max: 100, unlocked: false, dmg: 25, cd: 140 },
  { id: "w7", name: "Criogénico", color: "#5ac8fa", label: "Cian", energy: 0, max: 100, unlocked: false, dmg: 20, cd: 155 },
  { id: "w8", name: "Rayo Rosa", color: "#ff2d55", label: "Rosa", energy: 0, max: 100, unlocked: false, dmg: 28, cd: 165 },
  { id: "w9", name: "Sísmico", color: "#a2845e", label: "Ámbar", energy: 0, max: 100, unlocked: false, dmg: 38, cd: 240 },
  { id: "w10", name: "Núcleo Alfa", color: "#ffffff", label: "Blanco", energy: 0, max: 100, unlocked: false, dmg: 45, cd: 180 }
];

const MISSIONS = [
  {
    id: 1,
    title: "Misión 1: Tierra (10 min máx.)",
    environment: "land",
    defaultForm: "vehicle",
    durationSec: 600,
    targetKills: 12,
    scrollSpeed: 1.35,
    spawnEveryMs: 1850,
    enemyHp: 38,
    enemySpeedY: 1.25,
    bossHp: 190,
    bgTop: "#2a1710",
    bgBottom: "#593019",
    accent: "#ff9500"
  },
  {
    id: 2,
    title: "Misión 2: Aire",
    environment: "air",
    defaultForm: "ship",
    durationSec: 240,
    targetKills: 14,
    scrollSpeed: 1.65,
    spawnEveryMs: 1650,
    enemyHp: 44,
    enemySpeedY: 1.5,
    bossHp: 230,
    bgTop: "#0c2240",
    bgBottom: "#2b6cb0",
    accent: "#5ac8fa"
  },
  {
    id: 3,
    title: "Misión 3: Mixta (Tierra/Aire/Robot)",
    environment: "mixed",
    defaultForm: "robot",
    durationSec: 300,
    targetKills: 16,
    scrollSpeed: 1.75,
    spawnEveryMs: 1550,
    enemyHp: 50,
    enemySpeedY: 1.6,
    bossHp: 270,
    bgTop: "#1a122e",
    bgBottom: "#3d2459",
    accent: "#bf5af2"
  },
  {
    id: 4,
    title: "Misión 4: Agua",
    environment: "water",
    defaultForm: "ship",
    durationSec: 270,
    targetKills: 18,
    scrollSpeed: 1.55,
    spawnEveryMs: 1600,
    enemyHp: 54,
    enemySpeedY: 1.4,
    bossHp: 310,
    bgTop: "#061e2b",
    bgBottom: "#0e4d64",
    accent: "#28cd41"
  }
];

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const state = {
  missionIndex: 0,
  elapsedSec: 0,
  kills: 0,
  boss: null,
  bossSpawned: false,
  campaignEnded: false,
  campaignResult: "",
  cheatsEnabled: false,
  scrollOffset: 0,
  lastSpawnMs: 0,
  lastShotMs: 0,
  selectedWeaponId: "w1",
  weapons: JSON.parse(JSON.stringify(WEAPONS_10)),
  player: {
    x: canvas.width * 0.5,
    y: canvas.height * 0.72,
    vx: 0,
    vy: 0,
    form: "vehicle",
    hull: 100,
    maxHull: 100,
    destroyedState: false,
    radius: 22
  },
  input: { ax: 0, ay: 0, firing: false },
  bullets: [],
  enemies: [],
  pickups: [],
  particles: []
};

state.weapons[0].unlocked = true;
state.weapons[0].energy = 100;

function getMission() {
  return MISSIONS[state.missionIndex];
}

function getFormPhysics(form) {
  if (form === "vehicle") return { accel: 0.42, drag: 0.90, mass: 1.35, radius: 22 };
  if (form === "robot") return { accel: 0.38, drag: 0.88, mass: 1.5, radius: 24 };
  return { accel: 0.48, drag: 0.92, mass: 1.0, radius: 20 };
}

function setPlayerForm(nextForm) {
  const prev = getFormPhysics(state.player.form);
  const next = getFormPhysics(nextForm);
  const ratio = Math.max(0.65, Math.min(1.25, prev.mass / next.mass));
  state.player.vx *= ratio;
  state.player.vy *= ratio;
  state.player.form = nextForm;
  state.player.radius = next.radius;
  const labelMap = { vehicle: "Vehículo", robot: "Robot", ship: "Nave" };
  document.getElementById("btnForm").textContent = `Forma: ${labelMap[nextForm]}`;
}

function applyMission(idx) {
  state.missionIndex = idx;
  state.elapsedSec = 0;
  state.kills = 0;
  state.boss = null;
  state.bossSpawned = false;
  state.bullets = [];
  state.enemies = [];
  state.pickups = [];
  state.particles = [];
  const m = getMission();
  setPlayerForm(m.defaultForm);
}
applyMission(0);

function getSelectedWeapon() {
  return state.weapons.find((w) => w.id === state.selectedWeaponId) || state.weapons[0];
}

function renderArsenalUI() {
  const bar = document.getElementById("arsenalBar");
  bar.innerHTML = "";
  for (const w of state.weapons) {
    const pct = Math.min(100, Math.round((w.energy / w.max) * 100));
    const btn = document.createElement("button");
    btn.className = "w-btn" + (w.id === state.selectedWeaponId ? " selected" : "") + (w.unlocked ? " ready" : "");
    btn.innerHTML = `
      <div style="color:${w.color};font-weight:bold;">${w.label}: ${w.name}</div>
      <div>${w.unlocked ? "ACTIVA" : pct + "%"}</div>
      <div class="meter"><div style="width:${pct}%;background:${w.color};"></div></div>
    `;
    btn.onclick = () => {
      state.selectedWeaponId = w.id;
      renderArsenalUI();
    };
    bar.appendChild(btn);
  }
}
renderArsenalUI();

function addEnergyToSelected(amount) {
  const w = getSelectedWeapon();
  const gain = state.cheatsEnabled ? amount * 2 : amount;
  w.energy = Math.min(w.max, w.energy + gain);
  if (w.energy >= w.max) {
    w.unlocked = true;
  }
  renderArsenalUI();
}

function repairMothership(amount) {
  const gain = state.cheatsEnabled ? amount * 2 : amount;
  state.player.hull = Math.min(state.player.maxHull, state.player.hull + gain);
  if (state.player.hull > 20) {
    state.player.destroyedState = false;
  }
}

function spawnEnemy(nowMs) {
  const m = getMission();
  if (nowMs - state.lastSpawnMs < m.spawnEveryMs) return;
  state.lastSpawnMs = nowMs;
  if (state.bossSpawned) return;

  const margin = 36;
  const x = margin + Math.random() * Math.max(60, canvas.width - margin * 2);
  const wObj = state.weapons[Math.floor(Math.random() * state.weapons.length)];
  state.enemies.push({
    x,
    y: -28,
    vx: (Math.random() - 0.5) * 0.9,
    vy: m.enemySpeedY,
    hp: m.enemyHp,
    radius: 20,
    dropColor: wObj.color,
    dropWeaponId: wObj.id
  });
}

function spawnBoss() {
  const m = getMission();
  state.bossSpawned = true;
  state.boss = {
    x: canvas.width * 0.5,
    y: 95,
    vx: 1.4,
    vy: 0,
    hp: m.bossHp,
    maxHp: m.bossHp,
    radius: 38
  };
}

function spawnPickupsOnKill(x, y, enemyVel, dropColor, dropWeaponId) {
  state.pickups.push({
    kind: "battery",
    weaponId: dropWeaponId,
    color: dropColor,
    x,
    y,
    vx: (enemyVel.vx || 0) * 0.4,
    vy: 1.15,
    radius: 11,
    amount: 34
  });

  if (Math.random() < 0.55) {
    state.pickups.push({
      kind: "repair",
      color: "#00ffcc",
      x: x + 16,
      y,
      vx: 0.3,
      vy: 1.0,
      radius: 11,
      amount: state.player.destroyedState ? 28 : 16
    });
  }
}

function spawnSmokeOrSpark(x, y, color, count = 4) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -0.6 - Math.random() * 1.8,
      life: 24 + Math.random() * 16,
      color
    });
  }
}

function fireWeapon(nowMs) {
  const w = getSelectedWeapon();
  if (!w.unlocked && !state.cheatsEnabled) return;
  const cooldown = state.cheatsEnabled ? Math.max(60, w.cd * 0.65) : w.cd;
  if (nowMs - state.lastShotMs < cooldown) return;
  state.lastShotMs = nowMs;

  const p = state.player;
  state.bullets.push({
    x: p.x,
    y: p.y - p.radius - 6,
    vx: p.vx * 0.2,
    vy: -8.5,
    dmg: w.dmg,
    color: w.color,
    radius: 5
  });
}

function finishCampaign(reason) {
  state.campaignEnded = true;
  state.campaignResult = reason;
  document.getElementById("endTitle").textContent = reason;
  document.getElementById("endSummary").textContent =
    `Misión alcanzada: ${getMission().title} | Bajas: ${state.kills}`;
  document.getElementById("endOverlay").style.display = "flex";
}

function advanceMissionOrFinish() {
  if (state.missionIndex + 1 < MISSIONS.length) {
    applyMission(state.missionIndex + 1);
  } else {
    finishCampaign("¡Campaña completada! Todas las misiones cerradas.");
  }
}

function update(dt, nowMs) {
  if (state.campaignEnded) return;

  const m = getMission();
  state.elapsedSec += (dt * 16.666) / 1000;
  if (state.elapsedSec >= m.durationSec) {
    finishCampaign("Tiempo de misión agotado (cierre sin bucle).");
    return;
  }

  state.scrollOffset = (state.scrollOffset + m.scrollSpeed * dt) % 10000;

  const p = state.player;
  const phys = getFormPhysics(p.form);
  p.vx = (p.vx + state.input.ax * phys.accel * dt) * Math.pow(phys.drag, dt);
  p.vy = (p.vy + state.input.ay * phys.accel * dt) * Math.pow(phys.drag, dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  const pad = p.radius + 10;
  p.x = Math.max(pad, Math.min(canvas.width - pad, p.x));
  p.y = Math.max(pad + 44, Math.min(canvas.height - 175, p.y));

  if (state.input.firing) {
    fireWeapon(nowMs);
  }

  spawnEnemy(nowMs);

  const nextBullets = [];
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y > -20) nextBullets.push(b);
  }
  state.bullets = nextBullets;

  const nextEnemies = [];
  for (const e of state.enemies) {
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.x < 24 || e.x > canvas.width - 24) e.vx *= -1;

    for (const b of state.bullets) {
      if (Math.hypot(e.x - b.x, e.y - b.y) <= e.radius + b.radius) {
        e.hp -= b.dmg;
        b.y = -999;
        spawnSmokeOrSpark(b.x, b.y, b.color, 3);
      }
    }
    state.bullets = state.bullets.filter((b) => b.y > -50);

    if (e.hp <= 0) {
      state.kills += 1;
      spawnSmokeOrSpark(e.x, e.y, e.dropColor, 7);
      spawnPickupsOnKill(e.x, e.y, e, e.dropColor, e.dropWeaponId);
      if (state.kills >= m.targetKills && !state.bossSpawned) {
        spawnBoss();
      }
      continue;
    }

    if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius) {
      if (!state.cheatsEnabled) {
        p.hull = Math.max(0, p.hull - 12);
        if (p.hull <= 0) p.destroyedState = true;
      }
      spawnSmokeOrSpark(e.x, e.y, "#ff5e3a", 6);
      continue;
    }

    if (e.y < canvas.height + 40) {
      nextEnemies.push(e);
    }
  }
  state.enemies = nextEnemies;

  if (state.boss) {
    const boss = state.boss;
    boss.x += boss.vx * dt;
    if (boss.x < 55 || boss.x > canvas.width - 55) boss.vx *= -1;

    for (const b of state.bullets) {
      if (Math.hypot(boss.x - b.x, boss.y - b.y) <= boss.radius + b.radius) {
        boss.hp -= b.dmg;
        b.y = -999;
        spawnSmokeOrSpark(b.x, b.y, b.color, 3);
      }
    }
    state.bullets = state.bullets.filter((b) => b.y > -50);

    if (boss.hp <= 0) {
      spawnSmokeOrSpark(boss.x, boss.y, "#ffd400", 18);
      state.boss = null;
      advanceMissionOrFinish();
      return;
    }
  }

  const nextPickups = [];
  for (const pk of state.pickups) {
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    if (pk.y > canvas.height + 30) continue;

    if (Math.hypot(pk.x - p.x, pk.y - p.y) <= pk.radius + p.radius + 10) {
      if (pk.kind === "battery") {
        const sel = getSelectedWeapon();
        if (sel.color === pk.color) {
          addEnergyToSelected(pk.amount);
        } else {
          const targetW = state.weapons.find((w) => w.id === pk.weaponId);
          if (targetW) {
            targetW.energy = Math.min(targetW.max, targetW.energy + Math.round(pk.amount * 0.45));
            if (targetW.energy >= targetW.max) targetW.unlocked = true;
            renderArsenalUI();
          }
        }
      } else if (pk.kind === "repair") {
        repairMothership(pk.amount);
      }
      continue;
    }
    nextPickups.push(pk);
  }
  state.pickups = nextPickups;

  if (p.hull < 55 || p.destroyedState) {
    if (Math.random() < 0.45) {
      spawnSmokeOrSpark(p.x + (Math.random() - 0.5) * 18, p.y + 8, "#8e8e93", 1);
    }
  }

  const nextParticles = [];
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life > 0) nextParticles.push(pt);
  }
  state.particles = nextParticles;

  document.getElementById("hudMission").textContent =
    `${m.title} | Bajas: ${state.kills}/${m.targetKills}`;
  document.getElementById("hudHull").textContent =
    p.destroyedState
      ? `Nodriza AVERIADA (${Math.round(p.hull)}%) - Recoge reparación`
      : `Nodriza: ${Math.round(p.hull)}%`;
}

function draw() {
  const m = getMission();
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, m.bgTop);
  grad.addColorStop(1, m.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  const spacing = 48;
  const offset = state.scrollOffset % spacing;
  for (let y = offset; y < canvas.height; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  for (const pk of state.pickups) {
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, pk.radius, 0, Math.PI * 2);
    ctx.fillStyle = pk.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  }

  for (const e of state.enemies) {
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#2c3545";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = e.dropColor;
    ctx.stroke();
  }

  if (state.boss) {
    const b = state.boss;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#4a1525";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ff3b30";
    ctx.stroke();

    const hpPct = Math.max(0, b.hp / b.maxHp);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(b.x - 45, b.y - b.radius - 16, 90, 8);
    ctx.fillStyle = "#ff3b30";
    ctx.fillRect(b.x - 45, b.y - b.radius - 16, 90 * hpPct, 8);
  }

  for (const bl of state.bullets) {
    ctx.beginPath();
    ctx.arc(bl.x, bl.y, bl.radius, 0, Math.PI * 2);
    ctx.fillStyle = bl.color;
    ctx.fill();
  }

  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hull >= 85 && !p.destroyedState) {
    ctx.shadowColor = m.accent;
    ctx.shadowBlur = 14;
  }
  ctx.beginPath();
  if (p.form === "robot") {
    ctx.rect(-p.radius * 0.8, -p.radius * 0.8, p.radius * 1.6, p.radius * 1.6);
  } else if (p.form === "vehicle") {
    ctx.roundRect(-p.radius, -p.radius * 0.75, p.radius * 2, p.radius * 1.5, 6);
  } else {
    ctx.moveTo(0, -p.radius - 6);
    ctx.lineTo(p.radius, p.radius);
    ctx.lineTo(-p.radius, p.radius);
    ctx.closePath();
  }
  ctx.fillStyle = p.destroyedState ? "#5c5346" : m.accent;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.destroyedState ? "#ff3b30" : "#ffffff";
  ctx.stroke();
  ctx.restore();

  for (const pt of state.particles) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 16.666, 2.5);
  lastTime = now;
  update(dt, now);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

document.querySelectorAll(".pad button[data-dir]").forEach((btn) => {
  const dir = btn.dataset.dir;
  const setDir = (active) => {
    if (dir === "left") state.input.ax = active ? -1 : 0;
    if (dir === "right") state.input.ax = active ? 1 : 0;
    if (dir === "up") state.input.ay = active ? -1 : 0;
    if (dir === "down") state.input.ay = active ? 1 : 0;
    if (dir === "center" && active) {
      state.input.ax = 0;
      state.input.ay = 0;
    }
  };
  btn.addEventListener("pointerdown", () => setDir(true));
  btn.addEventListener("pointerup", () => setDir(false));
  btn.addEventListener("pointerleave", () => setDir(false));
});

const fireBtn = document.getElementById("btnFire");
fireBtn.addEventListener("pointerdown", () => (state.input.firing = true));
fireBtn.addEventListener("pointerup", () => (state.input.firing = false));
fireBtn.addEventListener("pointerleave", () => (state.input.firing = false));

const formsOrder = ["vehicle", "robot", "ship"];
document.getElementById("btnForm").onclick = () => {
  const next = formsOrder[(formsOrder.indexOf(state.player.form) + 1) % formsOrder.length];
  setPlayerForm(next);
};

document.getElementById("btnRepairPulse").onclick = () => {
  repairMothership(state.cheatsEnabled ? 50 : 10);
};

document.getElementById("btnCheat").onclick = (e) => {
  state.cheatsEnabled = !state.cheatsEnabled;
  e.target.textContent = `Trucos: ${state.cheatsEnabled ? "ON" : "OFF"}`;
  renderArsenalUI();
};

document.getElementById("btnRestartCampaign").onclick = () => {
  document.getElementById("endOverlay").style.display = "none";
  state.campaignEnded = false;
  state.player.hull = 100;
  state.player.destroyedState = false;
  state.weapons = JSON.parse(JSON.stringify(WEAPONS_10));
  state.weapons[0].unlocked = true;
  state.weapons[0].energy = 100;
  state.selectedWeaponId = "w1";
  renderArsenalUI();
  applyMission(0);
};
