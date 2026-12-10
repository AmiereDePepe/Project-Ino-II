// =========================================================
// iMATRIK VALLEY — STARDEW-STYLE ACTION RPG ENGINE
// =========================================================

const TILE = 32;
const COLS = 24; // 768px
const ROWS = 15; // 480px

// 0=grass, 1=dirt path, 2=water, 3=village house/fence, 4=dark forest floor, 5=tree
const WORLD_MAP = [
  [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],
  [5,0,0,3,3,0,0,0,0,0,3,3,0,0,0,0,0,3,3,0,0,0,2,5],
  [5,0,0,3,3,0,0,0,0,0,3,3,0,0,0,0,0,3,3,0,0,2,2,5],
  [5,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,2,2,5],
  [5,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,5],
  [5,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,5],
  [5,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,5],
  [5,5,5,5,5,0,1,1,1,1,1,1,1,1,1,1,0,5,5,5,5,5,5,5],
  [5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5],
  [5,4,4,5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5,4,4,4,4,5],
  [5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5],
  [5,4,4,4,4,4,4,5,4,4,4,4,4,4,5,4,4,4,4,4,4,4,4,5],
  [5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5],
  [5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5],
  [5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5]
];

const GameState = {
  lang: "en",
  playerName: "Zarif",
  gender: "boy",
  hp: 100,
  maxHp: 100,
  coins: 50,
  missionsDone: 0,
  ownedItems: ["hat_none", "outfit_default", "weapon_wood", "pet_none"],
  equipped: {
    hat: "hat_none",
    outfit: "outfit_default",
    weapon: "weapon_wood",
    pet: "pet_none"
  },
  player: {
    x: 9 * TILE,
    y: 4 * TILE,
    w: 24,
    h: 26,
    speed: 2.8,
    dir: "down",
    attackTimer: 0,
    invulnTimer: 0
  },
  monsters: [],
  floatingTexts: [],
  keys: {},
  activeMission: null
};

function saveProgress() {
  localStorage.setItem("imatrik_valley_save", JSON.stringify({
    coins: GameState.coins,
    missionsDone: GameState.missionsDone,
    ownedItems: GameState.ownedItems,
    equipped: GameState.equipped
  }));
}

function loadProgress() {
  try {
    const raw = localStorage.getItem("imatrik_valley_save");
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.coins === "number") GameState.coins = data.coins;
    if (typeof data.missionsDone === "number") GameState.missionsDone = data.missionsDone;
    if (Array.isArray(data.ownedItems)) GameState.ownedItems = data.ownedItems;
    if (data.equipped) GameState.equipped = { ...GameState.equipped, ...data.equipped };
  } catch (e) {}
}

function spawnMonsters() {
  GameState.monsters = [
    { id: 1, name: "Green Slime", type: "slime", x: 5 * TILE, y: 10 * TILE, hp: 50, maxHp: 50, color: "#22c55e", coins: 12, vx: 1.1 },
    { id: 2, name: "Shadow Slime", type: "slime", x: 14 * TILE, y: 9 * TILE, hp: 50, maxHp: 50, color: "#a855f7", coins: 15, vx: -1.1 },
    { id: 3, name: "Forest Goblin", type: "goblin", x: 10 * TILE, y: 12 * TILE, hp: 90, maxHp: 90, color: "#ef4444", coins: 25, vx: 1.3 },
    { id: 4, name: "Stone Golem", type: "golem", x: 19 * TILE, y: 11 * TILE, hp: 120, maxHp: 120, color: "#64748b", coins: 35, vx: -0.9 }
  ];
}

function addFloatingText(x, y, text, color = "#facc15") {
  GameState.floatingTexts.push({ x, y, text, color, life: 55 });
}

function getWeaponDamage() {
  if (GameState.equipped.weapon === "weapon_flame") return 80;
  if (GameState.equipped.weapon === "weapon_iron") return 45;
  return 25;
}

function updateHUD() {
  document.getElementById("hud-hp").textContent = GameState.hp;
  document.getElementById("hud-coins").textContent = GameState.coins;
  document.getElementById("hud-missions").textContent = GameState.missionsDone;
  document.getElementById("shop-coins").textContent = GameState.coins;
}

function renderNPCDirectory() {
  const list = document.getElementById("npc-directory");
  list.innerHTML = VILLAGE_NPCS.map((npc) => `
    <div class="npc-card-item">
      <div>
        <strong>${npc.icon} ${npc.name}</strong><br/>
        <span style="color:#94a3b8; font-size:0.78rem;">${npc.role[GameState.lang] || npc.role.en}</span>
      </div>
      <span class="reward-pill">+${npc.rewardCoins} 🪙</span>
    </div>
  `).join("");
}

// =========================================================
// CHARACTER RENDERER (USED IN WORLD + WARDROBE PREVIEW)
// =========================================================
function drawHeroCharacter(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const outfit = SHOP_ITEMS.find((i) => i.id === GameState.equipped.outfit) || SHOP_ITEMS[4];
  const hat = SHOP_ITEMS.find((i) => i.id === GameState.equipped.hat);
  const weapon = SHOP_ITEMS.find((i) => i.id === GameState.equipped.weapon);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(4, 24, 16, 4);

  // Legs
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(6, 19, 5, 7);
  ctx.fillRect(13, 19, 5, 7);

  // Outfit / Shirt
  ctx.fillStyle = outfit.color || (GameState.gender === "girl" ? "#ec4899" : "#2563eb");
  ctx.fillRect(4, 10, 16, 10);

  // Head
  ctx.fillStyle = "#fcd3a1";
  ctx.fillRect(6, 2, 12, 9);

  // Eyes
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(8, 5, 2, 2);
  ctx.fillRect(14, 5, 2, 2);

  // Girl Ponytail / Hair
  ctx.fillStyle = "#3f2e21";
  ctx.fillRect(5, 1, 14, 3);
  if (GameState.gender === "girl") {
    ctx.fillRect(17, 3, 3, 7);
  }

  // Equipped Hat
  if (hat && hat.id !== "hat_none") {
    ctx.fillStyle = hat.color;
    ctx.fillRect(4, -1, 16, 3);
    ctx.fillRect(7, -4, 10, 3);
  }

  // Equipped Weapon
  ctx.fillStyle = weapon ? weapon.color : "#a16207";
  ctx.fillRect(21, 8, 3, 12);
  ctx.fillRect(19, 15, 7, 2);

  ctx.restore();
}

function renderWardrobeShop() {
  const grid = document.getElementById("shop-items-grid");
  document.getElementById("preview-hero-name").textContent = GameState.playerName;
  updateHUD();

  // Draw zoomed character preview
  const pCanvas = document.getElementById("preview-canvas");
  const pCtx = pCanvas.getContext("2d");
  pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
  drawHeroCharacter(pCtx, 34, 28, 3.2);

  grid.innerHTML = SHOP_ITEMS.map((item) => {
    const isOwned = GameState.ownedItems.includes(item.id);
    const isEquipped = GameState.equipped[item.slot] === item.id;
    let btnLabel = `Buy (${item.price} 🪙)`;
    let btnClass = "buy-btn";
    if (isEquipped) {
      btnLabel = "✔ Equipped";
      btnClass += " equipped";
    } else if (isOwned) {
      btnLabel = "Equip";
      btnClass += " owned";
    }

    return `
      <div class="shop-item-card">
        <div class="item-icon">${item.icon}</div>
        <div class="item-slot">${item.slot} • ${item.bonus}</div>
        <h4>${item.name}</h4>
        <button type="button" class="${btnClass}" data-item-id="${item.id}">${btnLabel}</button>
      </div>
    `;
  }).join("");

  grid.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = SHOP_ITEMS.find((i) => i.id === btn.dataset.itemId);
      if (!item) return;

      if (!GameState.ownedItems.includes(item.id)) {
        if (GameState.coins < item.price) {
          SoundFX.wrong();
          alert("Not enough coins! Complete NPC missions or defeat monsters.");
          return;
        }
        GameState.coins -= item.price;
        GameState.ownedItems.push(item.id);
        SoundFX.coin();
      }

      GameState.equipped[item.slot] = item.id;
      if (item.id === "hat_knight") GameState.maxHp = 110;
      else if (item.id === "hat_crown") GameState.maxHp = 120;
      else GameState.maxHp = 100;
      GameState.hp = GameState.maxHp;

      saveProgress();
      renderWardrobeShop();
    });
  });
}

// =========================================================
// NPC MISSION & QUESTION MODAL
// =========================================================
function openNPCMission(npc) {
  const bank = QUESTION_BANK[npc.topicId];
  const questions = (bank && (bank[GameState.lang] || bank.en)) || [];
  if (questions.length === 0) return;

  GameState.activeMission = {
    npc,
    questions,
    index: 0,
    correctCount: 0
  };

  document.getElementById("mission-npc-icon").textContent = npc.icon;
  document.getElementById("mission-npc-name").textContent = npc.name;
  document.getElementById("mission-npc-role").textContent = npc.role[GameState.lang] || npc.role.en;
  document.getElementById("mission-dialogue").textContent = `"${npc.dialogue[GameState.lang] || npc.dialogue.en}"`;
  document.getElementById("mission-reward").textContent = npc.rewardCoins;
  document.getElementById("modal-mission").classList.remove("hidden");

  renderMissionQuestion();
}

function renderMissionQuestion() {
  const m = GameState.activeMission;
  const qObj = m.questions[m.index];
  document.getElementById("mission-progress").textContent = `Question ${m.index + 1} / ${m.questions.length}`;
  document.getElementById("mission-question").textContent = qObj.q;
  document.getElementById("mission-feedback").classList.add("hidden");
  document.getElementById("btn-next-question").classList.add("hidden");

  const optsWrap = document.getElementById("mission-options");
  optsWrap.innerHTML = qObj.options.map((opt) => `
    <button type="button" class="opt-btn">${opt}</button>
  `).join("");

  optsWrap.querySelectorAll(".opt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.textContent;
      const isRight = chosen === qObj.answer;
      optsWrap.querySelectorAll(".opt-btn").forEach((b) => {
        b.disabled = true;
        if (b.textContent === qObj.answer) b.classList.add("correct");
      });

      const fb = document.getElementById("mission-feedback");
      fb.classList.remove("hidden");

      if (isRight) {
        m.correctCount++;
        SoundFX.correct();
        fb.innerHTML = `✅ <strong>Correct!</strong> ${qObj.explanation}`;
      } else {
        btn.classList.add("wrong");
        SoundFX.wrong();
        fb.innerHTML = `❌ <strong>Answer: ${qObj.answer}</strong> — ${qObj.explanation}`;
      }

      const nextBtn = document.getElementById("btn-next-question");
      nextBtn.classList.remove("hidden");
      nextBtn.textContent = m.index + 1 < m.questions.length ? "Next Question ➔" : "Complete Mission & Claim Coins 🪙";
    });
  });
}

// =========================================================
// WORLD COLLISION & GAME LOOP
// =========================================================
function isBlocked(nx, ny, w, h) {
  const pts = [
    [nx + 2, ny + 6],
    [nx + w - 2, ny + 6],
    [nx + 2, ny + h - 2],
    [nx + w - 2, ny + h - 2]
  ];
  return pts.some(([px, py]) => {
    const c = Math.floor(px / TILE);
    const r = Math.floor(py / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
    return [2, 3, 5].includes(WORLD_MAP[r][c]);
  });
}

function triggerInteract() {
  const p = GameState.player;
  const px = p.x + p.w / 2;
  const py = p.y + p.h / 2;

  const nearbyNPC = VILLAGE_NPCS.find((npc) => {
    const nx = npc.x * TILE + TILE / 2;
    const ny = npc.y * TILE + TILE / 2;
    return Math.hypot(px - nx, py - ny) < 52;
  });

  if (nearbyNPC) {
    openNPCMission(nearbyNPC);
  }
}

function triggerSwordAttack() {
  const p = GameState.player;
  if (p.attackTimer > 0) return;
  p.attackTimer = 14;
  SoundFX.slash();

  const px = p.x + p.w / 2;
  const py = p.y + p.h / 2;
  const dmg = getWeaponDamage();

  for (let i = GameState.monsters.length - 1; i >= 0; i--) {
    const mon = GameState.monsters[i];
    const dist = Math.hypot(px - (mon.x + 14), py - (mon.y + 14));
    if (dist < 56) {
      mon.hp -= dmg;
      SoundFX.hit();
      addFloatingText(mon.x, mon.y - 6, `-${dmg} HP`, "#ef4444");
      if (mon.hp <= 0) {
        GameState.coins += mon.coins;
        GameState.hp = Math.min(GameState.maxHp, GameState.hp + 10);
        SoundFX.coin();
        addFloatingText(mon.x, mon.y - 18, `+${mon.coins} 🪙`, "#facc15");
        GameState.monsters.splice(i, 1);
        updateHUD();
        saveProgress();
      }
    }
  }
}

function startWorldLoop() {
  const canvas = document.getElementById("world-canvas");
  const ctx = canvas.getContext("2d");

  const loop = () => {
    const p = GameState.player;
    const modalOpen = !document.getElementById("modal-mission").classList.contains("hidden")
      || !document.getElementById("modal-wardrobe").classList.contains("hidden")
      || !document.getElementById("modal-sheets").classList.contains("hidden");

    if (!modalOpen) {
      let dx = 0, dy = 0;
      const spd = GameState.equipped.outfit === "outfit_ranger" ? 3.5 : p.speed;
      if (GameState.keys["ArrowLeft"] || GameState.keys["KeyA"]) { dx = -spd; p.dir = "left"; }
      if (GameState.keys["ArrowRight"] || GameState.keys["KeyD"]) { dx = spd; p.dir = "right"; }
      if (GameState.keys["ArrowUp"] || GameState.keys["KeyW"]) { dy = -spd; p.dir = "up"; }
      if (GameState.keys["ArrowDown"] || GameState.keys["KeyS"]) { dy = spd; p.dir = "down"; }

      if (dx !== 0 && !isBlocked(p.x + dx, p.y, p.w, p.h)) p.x += dx;
      if (dy !== 0 && !isBlocked(p.x, p.y + dy, p.w, p.h)) p.y += dy;
    }

    if (p.attackTimer > 0) p.attackTimer--;
    if (p.invulnTimer > 0) p.invulnTimer--;

    // Zone indicator
    const inForest = p.y >= 8 * TILE;
    document.getElementById("zone-indicator").textContent = inForest
      ? "🌲 Dark Monster Woods (Press SPACE to Slash!)"
      : "🏡 Kampung iMatrik (Walk to an NPC & press E)";

    // Draw Tilemap
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = WORLD_MAP[r][c];
        const tx = c * TILE, ty = r * TILE;
        if (t === 0) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#22c55e" : "#16a34a";
          ctx.fillRect(tx, ty, TILE, TILE);
        } else if (t === 1) {
          ctx.fillStyle = "#d97706";
          ctx.fillRect(tx, ty, TILE, TILE);
        } else if (t === 2) {
          ctx.fillStyle = "#0284c7";
          ctx.fillRect(tx, ty, TILE, TILE);
        } else if (t === 3) {
          ctx.fillStyle = "#991b1b";
          ctx.fillRect(tx, ty, TILE, TILE);
          ctx.fillStyle = "#fef3c7";
          ctx.fillRect(tx + 6, ty + 10, 20, 22);
        } else if (t === 4) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#14532d" : "#166534";
          ctx.fillRect(tx, ty, TILE, TILE);
        } else if (t === 5) {
          ctx.fillStyle = "#15803d";
          ctx.fillRect(tx, ty, TILE, TILE);
          ctx.font = "24px serif";
          ctx.fillText("🌲", tx + 4, ty + 25);
        }
      }
    }

    // Draw NPCs
    VILLAGE_NPCS.forEach((npc) => {
      const nx = npc.x * TILE;
      const ny = npc.y * TILE;
      ctx.fillStyle = npc.shirtColor;
      ctx.fillRect(nx + 6, ny + 12, 20, 14);
      ctx.fillStyle = "#fcd3a1";
      ctx.fillRect(nx + 8, ny + 3, 16, 10);
      ctx.fillStyle = npc.hatColor;
      ctx.fillRect(nx + 6, ny, 20, 4);

      // Name & prompt tag
      ctx.fillStyle = "rgba(15,23,42,0.8)";
      ctx.fillRect(nx - 10, ny - 18, 52, 15);
      ctx.fillStyle = "#facc15";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(npc.name, nx - 6, ny - 7);
    });

    // Update & Draw Monsters
    GameState.monsters.forEach((mon) => {
      mon.x += mon.vx;
      if (mon.x < 2 * TILE || mon.x > 21 * TILE) mon.vx *= -1;

      // Monster body
      ctx.fillStyle = mon.color;
      ctx.fillRect(mon.x + 2, mon.y + 6, 26, 20);
      ctx.fillStyle = "#fff";
      ctx.fillRect(mon.x + 7, mon.y + 11, 4, 4);
      ctx.fillRect(mon.x + 19, mon.y + 11, 4, 4);

      // HP Bar
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(mon.x, mon.y - 4, 30, 4);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(mon.x, mon.y - 4, 30 * (mon.hp / mon.maxHp), 4);

      // Touch damage to player
      if (p.invulnTimer === 0 && Math.hypot(p.x - mon.x, p.y - mon.y) < 24) {
        GameState.hp = Math.max(10, GameState.hp - 10);
        p.invulnTimer = 45;
        SoundFX.wrong();
        addFloatingText(p.x, p.y - 10, "-10 HP", "#ef4444");
        updateHUD();
      }
    });

    // Draw Companion Pet if equipped
    if (GameState.equipped.pet !== "pet_none") {
      const petIcon = GameState.equipped.pet === "pet_cat" ? "🐈" : "🤖";
      ctx.font = "18px serif";
      ctx.fillText(petIcon, p.x - 18, p.y + 22);
    }

    // Draw Player Hero
    drawHeroCharacter(ctx, p.x, p.y, 1);

    // Draw Sword Slash Arc
    if (p.attackTimer > 0) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x + 12, p.y + 14, 28, 0, Math.PI * 1.4);
      ctx.stroke();
    }

    // Floating Damage / Coin Popups
    for (let i = GameState.floatingTexts.length - 1; i >= 0; i--) {
      const ft = GameState.floatingTexts[i];
      ft.y -= 0.6;
      ft.life--;
      ctx.fillStyle = ft.color;
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(ft.text, ft.x, ft.y);
      if (ft.life <= 0) GameState.floatingTexts.splice(i, 1);
    }

    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}

// =========================================================
// INITIALIZATION & EVENT WIRING
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  loadProgress();
  spawnMonsters();
  updateHUD();
  renderNPCDirectory();

  document.getElementById("pick-en").addEventListener("click", () => {
    GameState.lang = "en";
    document.getElementById("pick-en").classList.add("active");
    document.getElementById("pick-bm").classList.remove("active");
    renderNPCDirectory();
  });

  document.getElementById("pick-bm").addEventListener("click", () => {
    GameState.lang = "bm";
    document.getElementById("pick-bm").classList.add("active");
    document.getElementById("pick-en").classList.remove("active");
    renderNPCDirectory();
  });

  document.getElementById("btn-lang").addEventListener("click", () => {
    GameState.lang = GameState.lang === "en" ? "bm" : "en";
    renderNPCDirectory();
  });

  document.getElementById("pick-boy").addEventListener("click", () => {
    GameState.gender = "boy";
    document.getElementById("pick-boy").classList.add("active");
    document.getElementById("pick-girl").classList.remove("active");
  });

  document.getElementById("pick-girl").addEventListener("click", () => {
    GameState.gender = "girl";
    document.getElementById("pick-girl").classList.add("active");
    document.getElementById("pick-boy").classList.remove("active");
  });

  document.getElementById("btn-random-name").addEventListener("click", () => {
    const names = ["Zarif", "Aisyah", "Harith", "Nadia", "Adam", "Sofia"];
    document.getElementById("player-name").value = names[Math.floor(Math.random() * names.length)];
  });

  document.getElementById("btn-enter-world").addEventListener("click", () => {
    const typed = document.getElementById("player-name").value.trim();
    if (typed) GameState.playerName = typed;
    document.getElementById("screen-start").classList.remove("active");
    document.getElementById("screen-game").classList.add("active");
    startWorldLoop();
  });

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    GameState.keys[e.code] = true;
    if (e.code === "KeyE") triggerInteract();
    if (e.code === "Space") {
      if (document.getElementById("screen-game").classList.contains("active")) {
        e.preventDefault();
        triggerSwordAttack();
      }
    }
  });
  window.addEventListener("keyup", (e) => {
    GameState.keys[e.code] = false;
  });

  // Touch Pad Controls
  document.querySelectorAll(".pad-btn[data-key]").forEach((btn) => {
    const k = btn.dataset.key;
    btn.addEventListener("mousedown", () => (GameState.keys[k] = true));
    btn.addEventListener("mouseup", () => (GameState.keys[k] = false));
    btn.addEventListener("touchstart", (e) => { e.preventDefault(); GameState.keys[k] = true; });
    btn.addEventListener("touchend", () => (GameState.keys[k] = false));
  });
  document.getElementById("pad-interact").addEventListener("click", triggerInteract);
  document.getElementById("pad-attack").addEventListener("click", triggerSwordAttack);

  // Mission Next / Complete Button
  document.getElementById("btn-next-question").addEventListener("click", () => {
    const m = GameState.activeMission;
    if (m.index + 1 < m.questions.length) {
      m.index++;
      renderMissionQuestion();
    } else {
      const earned = Math.round((m.correctCount / m.questions.length) * m.npc.rewardCoins);
      GameState.coins += earned;
      GameState.missionsDone++;
      SoundFX.coin();
      updateHUD();
      saveProgress();
      document.getElementById("quest-tracker").textContent = `✅ Completed ${m.npc.name}'s Mission (+${earned} 🪙)!`;
      document.getElementById("modal-mission").classList.add("hidden");
    }
  });

  document.getElementById("close-mission").addEventListener("click", () => {
    document.getElementById("modal-mission").classList.add("hidden");
  });

  // Wardrobe Modal
  document.getElementById("btn-wardrobe").addEventListener("click", () => {
    renderWardrobeShop();
    document.getElementById("modal-wardrobe").classList.remove("hidden");
  });
  document.getElementById("close-wardrobe").addEventListener("click", () => {
    document.getElementById("modal-wardrobe").classList.add("hidden");
  });

  // Sheets Modal
  document.getElementById("btn-sheets").addEventListener("click", () => {
    document.getElementById("modal-sheets").classList.remove("hidden");
  });
  document.getElementById("close-sheets").addEventListener("click", () => {
    document.getElementById("modal-sheets").classList.add("hidden");
  });

  document.getElementById("btn-sync-sheets").addEventListener("click", async () => {
    const status = document.getElementById("sheet-status");
    status.textContent = "Syncing Google Sheets...";
    try {
      const msg = await syncAllGoogleSheets({
        questionsUrl: document.getElementById("input-sheet-questions").value.trim(),
        npcsUrl: document.getElementById("input-sheet-npcs").value.trim(),
        itemsUrl: document.getElementById("input-sheet-items").value.trim()
      }, GameState.lang);
      status.textContent = msg;
      renderNPCDirectory();
    } catch (err) {
      status.textContent = "⚠️ Could not load CSV link. Ensure 'Publish to Web → CSV' is enabled.";
    }
  });

  document.getElementById("btn-respawn-monsters").addEventListener("click", spawnMonsters);

  document.getElementById("btn-sound").addEventListener("click", (e) => {
    SoundFX.enabled = !SoundFX.enabled;
    e.target.textContent = SoundFX.enabled ? "🔊 Sound ON" : "🔇 Sound OFF";
  });
});
