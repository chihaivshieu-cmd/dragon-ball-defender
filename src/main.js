/**
 * Main Entry — Saiyan Energy Interface UI Controller
 * Giữ nguyên 100% logic save, nâng cấp, vàng, máu, Wave, Boss & Chưởng Atomic.
 */
import { AssetLoader } from './engine/assetLoader.js';
import { SaveManager } from './engine/saveManager.js';
import { AudioManager } from './engine/audioManager.js';
import { GameEngine } from './engine/gameEngine.js';
import { UPGRADE_GROUPS, getUpgradeCost } from './data/upgrades.js';
import { CHARACTERS } from './data/characters.js';
import { SAIYAN_FORMS, getHighestUnlockedForm, getActiveEquippedForm, getFormById } from './data/forms.js';
import { QUESTS, getExpForNextLevel } from './data/quests.js';
import { ICONS, UPGRADE_ICON_MAP } from './ui/icons.js';

const saveManager = new SaveManager();
const audio = new AudioManager(saveManager.data.settings);
const assets = new AssetLoader();

const screens = {
  menu: document.getElementById('screen-menu'),
  game: document.getElementById('screen-game'),
  stageClear: document.getElementById('screen-stage-clear'),
  upgrade: document.getElementById('screen-upgrade'),
  quests: document.getElementById('screen-quests'),
  settings: document.getElementById('screen-settings'),
  gameOver: document.getElementById('screen-gameover'),
  pause: document.getElementById('screen-pause'),
};

let engine = null;
let returnScreenFromModal = 'menu';
let activeUpgradeTab = 'vitality';
let activeQuestTab = 'daily';
let pendingNextStage = 1;
let resetConfirmArmed = false;
let levelUpTimer = null;
let levelUpRaf = null;
let isPurchasing = false;
let previewFormOverride = null;

function triggerLevelUpCinematic(itemName, newLevel, categoryId = 'power', accentColor = '#FFD33D', splashUrl = null) {
  const overlay = document.getElementById('levelup-cinematic');
  const card = overlay?.querySelector('.levelup-card');
  const kicker = overlay?.querySelector('.levelup-kicker');
  const statLine = document.getElementById('levelup-stat-line');
  const canvas = document.getElementById('levelup-vfx-canvas');
  if (!overlay || !statLine || !canvas) return;

  if (levelUpTimer) clearTimeout(levelUpTimer);
  if (levelUpRaf) cancelAnimationFrame(levelUpRaf);

  const kickerMap = {
    vitality: 'VITALITY SURGE • SINH LỰC BÙNG NỔ',
    power: 'SAIYAN POWER AWAKENING • SỨC MẠNH',
    skills: 'TECHNIQUE MASTERY • KỸ NĂNG',
    saiyan: 'SUPER SAIYAN EVOLUTION • TIẾN HÓA!',
  };
  if (kicker) {
    kicker.textContent = kickerMap[categoryId] || 'SAIYAN POWER AWAKENING';
    kicker.style.color = accentColor;
  }
  if (card) card.style.borderTopColor = accentColor;

  statLine.textContent =
    categoryId === 'saiyan'
      ? `ĐÃ MỞ KHÓA: ${itemName.toUpperCase()}`
      : `${itemName.toUpperCase()} — CẤP ${newLevel}`;
  overlay.classList.remove('hidden');

  // Re-trigger CSS zoom/flash animations cleanly & swap to form-specific epic artwork!
  const art = overlay.querySelector('.levelup-art');
  const flash = overlay.querySelector('.levelup-flash');
  if (art) {
    art.src = splashUrl || 'assets/ui/saiyan_awakening.jpg';
    art.style.animation = 'none';
    void art.offsetWidth;
    art.style.animation = '';
  }
  if (flash) { flash.style.animation = 'none'; void flash.offsetWidth; flash.style.animation = ''; }

  const ctx = canvas.getContext('2d');
  const burstImg = assets.getByPath('assets/effects/explosion/level_up_burst_sheet_2048.png');
  const boltImg = assets.getByPath('assets/effects/electricity/plasma_bolt_loop_sheet_2048.png');
  const start = performance.now();

  function drawVfx(now) {
    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 61-frame golden Level Up Burst (8x8 @ 256x256)
    if (burstImg) {
      const f = Math.min(60, Math.floor(elapsed * 42));
      const sx = (f % 8) * 256;
      const sy = Math.floor(f / 8) * 256;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 1.55);
      ctx.drawImage(burstImg, sx, sy, 256, 256, 70, -40, 380, 380);
      ctx.restore();
    }

    // 64-frame Plasma Lightning around Goku
    if (boltImg) {
      const f = Math.floor(elapsed * 36) % 64;
      const sx = (f % 8) * 256;
      const sy = Math.floor(f / 8) * 256;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.72;
      ctx.drawImage(boltImg, sx, sy, 256, 256, 110, 10, 300, 300);
      ctx.restore();
    }

    if (elapsed < 1.65 && !overlay.classList.contains('hidden')) {
      levelUpRaf = requestAnimationFrame(drawVfx);
    }
  }
  levelUpRaf = requestAnimationFrame(drawVfx);

  levelUpTimer = setTimeout(() => {
    overlay.classList.add('hidden');
  }, 1650);
}

// Inject inline SVG icons into static placeholders
function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const key = el.dataset.icon;
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });
}

function showToast(message, variant = 'gold') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const item = document.createElement('div');
  item.className = `toast-item ${variant === 'danger' ? 'toast-danger' : variant === 'cyan' ? 'toast-cyan' : ''}`;
  item.textContent = message;
  stack.appendChild(item);
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transition = 'opacity 0.25s ease';
    setTimeout(() => item.remove(), 260);
  }, 2200);
}

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => {
    el.classList.toggle('active', k === name);
  });
}

function showOverlay(name) {
  screens[name].classList.add('active');
}

function hideOverlay(name) {
  screens[name].classList.remove('active');
}

function hasClaimableQuest() {
  const d = saveManager.data;
  return QUESTS.some((q) => !d.claimedQuests?.[q.id] && (d[q.metric] || 0) >= q.target);
}

function refreshMainMenu() {
  const d = saveManager.data;
  const btnContinue = document.getElementById('btn-continue');
  const lbl = document.getElementById('continue-stage-label');
  if (saveManager.hasSaveData()) {
    btnContinue.classList.remove('hidden');
    lbl.textContent = `Ải ${d.currentStage}`;
  } else {
    btnContinue.classList.add('hidden');
  }

  // Update Player Level / EXP / Gold strip
  const lv = d.playerLevel || 1;
  const exp = d.playerExp || 0;
  const need = getExpForNextLevel(lv);
  const lvEl = document.getElementById('menu-player-lv');
  const expTxt = document.getElementById('menu-exp-text');
  const expFill = document.getElementById('menu-exp-fill');
  const goldEl = document.getElementById('menu-gold-val');
  const formEl = document.getElementById('menu-active-form');
  const notifDot = document.getElementById('quest-notif-dot');

  if (lvEl) lvEl.textContent = lv;
  if (expTxt) expTxt.textContent = `${exp} / ${need} EXP`;
  if (expFill) expFill.style.width = `${Math.min(100, (exp / need) * 100)}%`;
  if (goldEl) goldEl.textContent = d.gold.toLocaleString('en-US');
  const equippedForm = getActiveEquippedForm(d);
  if (formEl) formEl.textContent = equippedForm ? equippedForm.shortName : 'Base';
  const menuHero = document.getElementById('menu-hero-img');
  if (menuHero) {
    menuHero.src = equippedForm ? equippedForm.idleSprite : 'assets/characters/goku/base/idle.png';
  }
  const menuAura = document.querySelector('.menu-hero-aura');
  if (menuAura) {
    const col = equippedForm ? equippedForm.auraColor : '#35D7FF';
    menuAura.style.background = `radial-gradient(circle, ${col}66, transparent 70%)`;
  }
  if (notifDot) notifDot.classList.toggle('hidden', !hasClaimableQuest());
}

// ==================== QUEST SYSTEM UI ====================
function openQuests() {
  renderQuestsUI();
  showOverlay('quests');
}

function renderQuestsUI() {
  const d = saveManager.data;
  document.getElementById('quest-gold-display').textContent = d.gold;
  document.querySelectorAll('#quest-tabs .nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.qtab === activeQuestTab);
  });

  const listEl = document.getElementById('quest-list');
  const filtered = QUESTS.filter((q) => q.category === activeQuestTab);

  listEl.innerHTML = filtered
    .map((q) => {
      const val = Math.min(q.target, d[q.metric] || 0);
      const done = val >= q.target;
      const claimed = Boolean(d.claimedQuests?.[q.id]);
      const pct = Math.min(100, Math.round((val / q.target) * 100));

      return `
        <div class="upgrade-card" style="border-left-color: ${claimed ? '#22c55e' : done ? '#FFD33D' : '#35D7FF'}">
          <div class="up-icon-box"><img src="${q.icon}" alt="" class="quest-icon-img" /></div>
          <div class="up-info">
            <div class="up-title-row">
              <span class="up-title">${q.name}</span>
              <span class="up-status-badge ${claimed ? 'maxed' : done ? '' : 'locked'}">
                ${claimed ? 'Đã nhận' : done ? 'Hoàn thành!' : `${val} / ${q.target}`}
              </span>
            </div>
            <p class="up-desc">${q.desc}</p>
            <div class="up-meta-row">
              <div class="quest-progress-bar"><div class="quest-progress-fill" style="width:${pct}%"></div></div>
              <span class="up-next-effect">+${q.rewardGold} Vàng • +${q.rewardExp} EXP</span>
            </div>
          </div>
          <div class="up-action-col">
            <button class="saiyan-btn ${done && !claimed ? 'btn-primary' : 'btn-ghost'} btn-sm" data-claim-quest="${q.id}" ${done && !claimed ? '' : 'disabled'}>
              ${claimed ? 'Đã nhận' : done ? 'NHẬN THƯỞNG' : 'Đang làm'}
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-claim-quest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qid = btn.dataset.claimQuest;
      const q = QUESTS.find((x) => x.id === qid);
      if (!q || d.claimedQuests?.[qid]) return;
      if ((d[q.metric] || 0) < q.target) return;

      d.claimedQuests = d.claimedQuests || {};
      d.claimedQuests[qid] = true;
      d.gold += q.rewardGold;
      d.playerExp = (d.playerExp || 0) + q.rewardExp;
      d.playerLevel = d.playerLevel || 1;
      let need = getExpForNextLevel(d.playerLevel);
      while (d.playerExp >= need) {
        d.playerExp -= need;
        d.playerLevel += 1;
        need = getExpForNextLevel(d.playerLevel);
      }
      saveManager.save();
      audio.playCoinWin();
      showToast(`Nhận thưởng: +${q.rewardGold} Vàng & +${q.rewardExp} EXP!`, 'gold');
      renderQuestsUI();
      refreshMainMenu();
    });
  });
}

// ==================== HUD UPDATES ====================
function updateHud(info) {
  document.getElementById('hud-stage').textContent = `ẢI ${info.stage}`;
  document.getElementById('hud-wave').textContent = info.isBoss
    ? 'BOSS BATTLE'
    : `WAVE ${info.wave} / ${info.totalWaves}`;
  document.getElementById('hud-gold').textContent = info.gold;

  // Custom SVG Hearts
  const heartsBox = document.getElementById('hud-hearts');
  let html = '';
  for (let i = 0; i < info.maxHearts; i++) {
    html += `<span class="heart-svg ${i < info.hearts ? 'full' : 'empty'}">${ICONS.heart}</span>`;
  }
  heartsBox.innerHTML = html;

  // Ki Bar
  const kiPct = Math.max(0, Math.min(100, (info.ki / info.maxKi) * 100));
  document.getElementById('hud-ki-fill').style.width = `${kiPct}%`;
  document.getElementById('hud-ki-text').textContent = `${Math.floor(info.ki)} / ${info.maxKi}`;

  // Combo
  const comboEl = document.getElementById('hud-combo');
  if (info.combo >= 2) {
    comboEl.classList.remove('hidden');
    document.getElementById('hud-combo-num').textContent = info.combo;
  } else {
    comboEl.classList.add('hidden');
  }

  document.getElementById('boss-hud').classList.toggle('hidden', !info.isBoss);
}

function updateBossHud(boss) {
  if (!boss) return;
  const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
  document.getElementById('boss-name').textContent = boss.name;
  document.getElementById('boss-hp-text').textContent = `${pct}%`;
  document.getElementById('boss-bar-fill').style.width = `${pct}%`;
}

function updateSkillsHud(payload) {
  for (const [id, st] of Object.entries(payload.skills)) {
    const btn = document.getElementById(`skill-btn-${id}`);
    const mask = document.getElementById(`cd-mask-${id}`);
    const txt = document.getElementById(`cd-text-${id}`);
    if (!btn) continue;

    btn.classList.toggle('locked', !st.unlocked);
    btn.classList.toggle('no-ki', st.unlocked && !st.maxedInStage && payload.ki < st.kiCost && st.cooldown <= 0);

    // Cập nhật động nút Super Saiyan (SSJ1 -> SSJ2 -> SSJ3 -> SSJ4 -> Red -> Blue -> UI -> SSJ5 -> Angel Blue)
    if (id === 'ssj1') {
      const lbl = document.getElementById('ssj-orb-label');
      const kiBadge = document.getElementById('ssj-orb-ki');
      const ring = document.getElementById('ssj-orb-ring');
      const orbImg = document.getElementById('ssj-orb-img');
      if (lbl) lbl.textContent = st.nextFormLabel || 'SSJ 1';
      if (kiBadge) kiBadge.textContent = `${st.kiCost} KI`;
      if (ring && st.ringColor) ring.style.borderColor = st.ringColor;
      if (orbImg && st.activeSplash && !orbImg.src.endsWith(st.activeSplash)) {
        orbImg.src = st.activeSplash;
      }
    }

    if (st.cooldown > 0) {
      const deg = Math.min(360, (st.cooldown / st.maxCooldown) * 360);
      mask.style.setProperty('--cd-deg', `${deg}deg`);
      txt.textContent = st.cooldown >= 1 ? Math.ceil(st.cooldown) : st.cooldown.toFixed(1);
    } else {
      mask.style.setProperty('--cd-deg', '0deg');
      txt.textContent = '';
    }
  }
}

// ==================== UPGRADE & CHARACTER ARMORY (3 COLUMNS) ====================
function openUpgrade(fromScreen) {
  returnScreenFromModal = fromScreen;
  renderUpgradeUI();
  showOverlay('upgrade');
}

function calculatePowerLevel(up, highestForm) {
  let pl = 10000;
  pl += (up.max_hearts || 0) * 3500;
  pl += (up.ki_regen || 0) * 1800;
  pl += (up.invuln_time || 0) * 1500;
  pl += (up.boss_damage || 0) * 4200;
  pl += (up.attack_speed || 0) * 3200;
  pl += (up.attack_range || 0) * 2000;
  pl += (up.pierce_punch || 0) * 6000;
  pl += (up.skill_atomic || 0) * 5500;
  pl += (up.skill_kaioken || 0) * 4500;
  if (highestForm) pl += highestForm.powerBonus;
  return pl;
}

function renderCharacterPreview() {
  const up = saveManager.data.upgrades;
  const stats = engine ? engine.getPlayerStats() : CHARACTERS.goku.baseStats;
  const equippedForm = getActiveEquippedForm(saveManager.data);
  const displayForm = previewFormOverride ? getFormById(previewFormOverride) : equippedForm;

  const img = document.getElementById('preview-char-img');
  const aura = document.getElementById('preview-aura');
  const badge = document.getElementById('preview-form-badge');
  const plEl = document.getElementById('preview-power-level');
  const baseBtn = document.getElementById('btn-equip-base');

  img.src = displayForm ? displayForm.idleSprite : 'assets/characters/goku/base/idle.png';
  aura.style.setProperty('--preview-aura-color', displayForm ? displayForm.auraColor + '77' : 'rgba(53, 215, 255, 0.32)');
  badge.textContent = displayForm ? displayForm.shortName : 'Base Form';
  badge.style.color = displayForm ? displayForm.auraColor : '#FFD33D';
  if (plEl) plEl.textContent = calculatePowerLevel(up, displayForm || equippedForm).toLocaleString('en-US');
  if (baseBtn) baseBtn.classList.toggle('hidden', !equippedForm);

  const bossMult = displayForm ? displayForm.bossDamageMult : 1;
  const spdMult = displayForm ? displayForm.attackSpeedMult : 1;
  const pierceTotal = stats.pierceCount + (displayForm ? displayForm.pierceBonus : 0);

  const statsEl = document.getElementById('preview-stats');
  statsEl.innerHTML = `
    <div class="p-stat-row"><span>Số tim tối đa</span><strong>${stats.maxHearts} Tim</strong></div>
    <div class="p-stat-row"><span>Tốc độ đấm</span><strong>${(stats.attackCooldown / spdMult).toFixed(2)}s</strong></div>
    <div class="p-stat-row"><span>Phạm vi đánh</span><strong>${stats.attackRange} px</strong></div>
    <div class="p-stat-row"><span>Sát thương Boss</span><strong>${(stats.bossDamage * bossMult).toFixed(1)}% / đòn</strong></div>
    <div class="p-stat-row"><span>Đấm xuyên mục tiêu</span><strong>${pierceTotal} quái</strong></div>
  `;
}

function renderUpgradeUI(justPurchasedId = null) {
  document.getElementById('upgrade-gold-display').textContent = saveManager.data.gold.toLocaleString('en-US');
  const tabsEl = document.getElementById('upgrade-tabs');
  const listEl = document.getElementById('upgrade-list');
  const catHeader = document.getElementById('upgrade-category-header');

  const sidebarItems = [
    { id: 'vitality', label: 'Sinh lực', icon: 'vitality' },
    { id: 'power', label: 'Sức mạnh', icon: 'power' },
    { id: 'skills', label: 'Kỹ năng', icon: 'skills' },
    { id: 'saiyan', label: 'Super Saiyan', icon: 'saiyan' },
    { id: 'characters', label: 'Nhân vật', icon: 'characters' },
  ];

  tabsEl.innerHTML = sidebarItems
    .map(
      (t) => `
      <button class="nav-tab ${activeUpgradeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span class="tab-icon">${ICONS[t.icon]}</span>
        <span>${t.label}</span>
      </button>`
    )
    .join('');

  tabsEl.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      activeUpgradeTab = btn.dataset.tab;
      renderUpgradeUI();
    });
  });

  renderCharacterPreview();

  if (activeUpgradeTab === 'characters') {
    catHeader.innerHTML = `<h3>Danh sách nhân vật</h3><span>Mở rộng thêm ở các phiên bản sau</span>`;
    listEl.innerHTML = Object.values(CHARACTERS)
      .map((c) => {
        const isSelected = saveManager.data.selectedCharacter === c.id;
        return `
          <div class="upgrade-card">
            <div class="up-icon-box">${ICONS.characters}</div>
            <div class="up-info">
              <div class="up-title-row">
                <span class="up-title">${c.name}</span>
                <span class="up-status-badge ${c.comingSoon ? 'locked' : 'maxed'}">
                  ${c.comingSoon ? 'Sắp ra mắt' : isSelected ? 'Đang sử dụng' : 'Đã mở khóa'}
                </span>
              </div>
              <p class="up-desc">${c.title}${c.description ? ' — ' + c.description : ''}</p>
            </div>
            <div class="up-action-col">
              <button class="saiyan-btn btn-ghost btn-sm" disabled>
                ${c.comingSoon ? 'Chưa mở' : 'Mặc định'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');
    return;
  }

  const group = UPGRADE_GROUPS.find((g) => g.id === activeUpgradeTab) || UPGRADE_GROUPS[0];
  catHeader.innerHTML = `<h3>Nhánh ${group.name}</h3><span>${group.items.length} mục nâng cấp</span>`;

  listEl.innerHTML = group.items
    .map((item) => {
      const lv = saveManager.data.upgrades[item.id] || 0;
      const isMax = lv >= item.maxLevel;
      const reqMissing = item.requires && (saveManager.data.upgrades[item.requires] || 0) === 0;
      const cost = getUpgradeCost(item, lv);
      const canAfford = !isMax && !reqMissing && saveManager.data.gold >= cost;
      const iconKey = UPGRADE_ICON_MAP[item.id] || (item.formId ? 'saiyan' : 'power');
      const formObj = item.formId ? getFormById(item.formId) : null;
      const accent = formObj ? formObj.auraColor : group.color;

      let pips = '';
      for (let i = 0; i < item.maxLevel; i++) {
        pips += `<span class="up-pip ${i < lv ? 'filled' : ''}"></span>`;
      }

      const activeEq = getActiveEquippedForm(saveManager.data);
      const isEquipped = Boolean(isMax && item.formId && activeEq && activeEq.id === item.formId);

      const statusClass = isMax ? 'maxed' : reqMissing || (item.isUnlockable && lv === 0) ? 'locked' : '';
      const statusText = isEquipped
        ? 'Đang mặc'
        : isMax
        ? (item.formId ? 'Đã mở khóa' : 'Tối đa')
        : reqMissing
        ? 'Cần mở cấp trước'
        : item.isUnlockable && lv === 0
        ? 'Chưa mở khóa'
        : `Cấp ${lv} / ${item.maxLevel}`;

      const iconHtml =
        formObj && formObj.splash
          ? `<img src="${formObj.splash}" alt="${formObj.shortName}" class="up-splash-thumb" />`
          : ICONS[iconKey];

      const actionBtnHtml =
        isMax && item.formId
          ? `<button class="saiyan-btn ${isEquipped ? 'btn-cyan' : 'btn-secondary'} btn-sm" data-equip-form="${item.formId}" ${isEquipped ? 'disabled' : ''}>
               ${isEquipped ? 'ĐANG MẶC' : 'MẶC TRANG PHỤC'}
             </button>`
          : `<button class="saiyan-btn ${canAfford ? 'btn-primary' : 'btn-ghost'} btn-sm" data-upgrade-id="${item.id}" ${canAfford ? '' : 'disabled'}>
               ${isMax ? 'Đã tối đa' : reqMissing ? 'Chưa đủ ĐK' : 'MUA NÂNG CẤP'}
             </button>`;

      return `
        <div class="upgrade-card ${justPurchasedId === item.id ? 'purchased-flash' : ''}" data-preview-form="${item.formId || ''}" style="border-left-color: ${accent}">
          <div class="up-icon-box" style="color: ${accent}">${iconHtml}</div>
          <div class="up-info">
            <div class="up-title-row">
              <span class="up-title">${item.name}</span>
              <span class="up-status-badge ${statusClass}">${statusText}</span>
            </div>
            <p class="up-desc">${item.desc}</p>
            <div class="up-meta-row">
              <div class="up-pips">${pips}</div>
              <span class="up-next-effect">${isMax ? 'Đã mở khóa • Thay đổi trang phục & sức mạnh!' : item.effectText(lv)}</span>
            </div>
          </div>
          <div class="up-action-col">
            ${!isMax ? `<span class="up-price-tag ${saveManager.data.gold < cost ? 'cant-afford' : ''}">${cost} VÀNG</span>` : ''}
            ${actionBtnHtml}
          </div>
        </div>
      `;
    })
    .join('');

  // Hovering a Saiyan form card previews that form live on the right!
  listEl.querySelectorAll('.upgrade-card[data-preview-form]').forEach((card) => {
    const fId = card.dataset.previewForm;
    if (!fId) return;
    card.addEventListener('mouseenter', () => {
      previewFormOverride = fId;
      renderCharacterPreview();
    });
  });

  // Equip button for unlocked Saiyan forms
  listEl.querySelectorAll('[data-equip-form]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fId = btn.dataset.equipForm;
      const formObj = getFormById(fId);
      if (!formObj) return;
      saveManager.data.equippedForm = fId;
      saveManager.save();
      previewFormOverride = fId;
      audio.playPowerUp();
      showToast(`Goku đã mặc trang phục ${formObj.shortName}!`, 'gold');
      renderUpgradeUI();
      refreshMainMenu();
    });
  });

  listEl.querySelectorAll('[data-upgrade-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isPurchasing) return;
      const id = btn.dataset.upgradeId;
      const item = group.items.find((x) => x.id === id);
      if (!item) return;
      const lv = saveManager.data.upgrades[id] || 0;
      if (lv >= item.maxLevel) return;
      if (item.requires && (saveManager.data.upgrades[item.requires] || 0) === 0) return;
      const cost = getUpgradeCost(item, lv);
      if (saveManager.data.gold < cost) {
        showToast('Không đủ vàng để nâng cấp!', 'danger');
        return;
      }

      isPurchasing = true;
      saveManager.data.gold -= cost;
      saveManager.data.upgrades[id] = lv + 1;
      const formObj = item.formId ? getFormById(item.formId) : null;
      if (formObj) {
        saveManager.data.equippedForm = formObj.id;
        previewFormOverride = formObj.id;
      }
      saveManager.save();
      audio.playPowerUp();
      triggerLevelUpCinematic(
        item.name,
        lv + 1,
        group.id,
        formObj ? formObj.auraColor : group.color,
        formObj?.splash || null
      );
      renderUpgradeUI(id);
      refreshMainMenu();

      document.getElementById('clear-total-gold').textContent = saveManager.data.gold;
      document.getElementById('go-total-gold').textContent = saveManager.data.gold;
      setTimeout(() => { isPurchasing = false; }, 220);
    });
  });
}

// ==================== SETTINGS UI (2-STEP RESET CONFIRM) ====================
function disarmResetConfirm() {
  resetConfirmArmed = false;
  const btn = document.getElementById('btn-reset-save');
  const cancelBtn = document.getElementById('btn-reset-cancel');
  const hint = document.getElementById('reset-save-hint');
  btn.textContent = 'Xóa dữ liệu';
  btn.classList.remove('confirming');
  cancelBtn.classList.add('hidden');
  hint.textContent = 'Cảnh báo: Không thể hoàn tác sau khi xác nhận lần hai.';
}

function openSettings(fromScreen) {
  returnScreenFromModal = fromScreen;
  disarmResetConfirm();
  const s = saveManager.data.settings;
  const musicEl = document.getElementById('opt-music');
  const sfxEl = document.getElementById('opt-sfx');
  musicEl.value = Math.round(s.musicVolume * 100);
  sfxEl.value = Math.round(s.sfxVolume * 100);
  document.getElementById('opt-music-val').textContent = `${musicEl.value}%`;
  document.getElementById('opt-sfx-val').textContent = `${sfxEl.value}%`;
  document.getElementById('opt-controls').value = s.controlScheme || 'both';
  document.getElementById('opt-shake').checked = s.screenShake !== false;
  const muteEl = document.getElementById('opt-mute');
  if (muteEl) muteEl.checked = Boolean(s.muteAll);
  const vfxEl = document.getElementById('opt-vfx');
  if (vfxEl) vfxEl.value = s.vfxQuality || 'high';
  const rmEl = document.getElementById('opt-reduce-motion');
  if (rmEl) rmEl.checked = Boolean(s.reduceMotion);
  showOverlay('settings');
}

// ==================== UNIVERSAL VIEWPORT & AUTO-LANDSCAPE (ZALO / IOS / ANDROID / PC) ====================
function syncViewportLayout() {
  const vv = window.visualViewport;
  const vw = Math.floor(vv ? vv.width : window.innerWidth);
  const vh = Math.floor(vv ? vv.height : window.innerHeight);

  document.documentElement.style.setProperty('--vvw', `${vw}px`);
  document.documentElement.style.setProperty('--vvh', `${vh}px`);

  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const isPortrait = vh > vw;

  // Nếu đang mở trên điện thoại ở chế độ dọc (vd: trong Zalo / Messenger / khóa xoay) -> tự xoay ngang 90 độ bằng CSS!
  const forceLandscape = isTouch && isPortrait && vw <= 920;
  document.body.classList.toggle('force-landscape', forceLandscape);

  // Chiều cao thực tế của khung game sau khi xoay (nếu force-landscape thì chiều cao game = vw)
  const effectiveHeight = forceLandscape ? vw : vh;
  document.body.classList.toggle('mobile-compact', effectiveHeight <= 540);
}

window.addEventListener('resize', syncViewportLayout);
window.addEventListener('orientationchange', () => setTimeout(syncViewportLayout, 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportLayout);
}
syncViewportLayout();

// ==================== GAME FLOW ====================
async function enterMobileLandscapeFullscreen() {
  const isTouchDevice =
    window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!isTouchDevice) return;
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch {}
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch {}
  setTimeout(syncViewportLayout, 150);
}

function launchStage(stageNum) {
  enterMobileLandscapeFullscreen();
  showScreen('game');
  engine.startStage(stageNum);
}

async function init() {
  hydrateIcons();
  await assets.loadAll();

  const canvas = document.getElementById('game-canvas');
  const canvas3D = document.getElementById('game-canvas-3d');
  engine = new GameEngine(canvas, canvas3D, assets, saveManager, audio, {
    onHudUpdate: updateHud,
    onBossUpdate: updateBossHud,
    onSkillUpdate: updateSkillsHud,
    onStageClear: (res) => {
      pendingNextStage = res.stage + 1;
      document.getElementById('clear-title').textContent = res.isBoss
        ? `Đánh bại Boss Frieza — Ải ${res.stage}`
        : `Chiến thắng Ải ${res.stage}`;
      document.getElementById('clear-gold-earned').textContent = `+${res.goldEarned}`;
      document.getElementById('clear-total-gold').textContent = res.totalGold;
      document.getElementById('next-stage-desc').textContent =
        pendingNextStage % 10 === 0
          ? `Chuẩn bị Boss Frieza ở Ải ${pendingNextStage}`
          : `Bước vào Ải ${pendingNextStage}`;
      document.getElementById('clear-unlock-banner').classList.toggle('hidden', !res.unlockedSSJ);
      showOverlay('stageClear');
    },
    onGameOver: (res) => {
      document.getElementById('go-stage').textContent = res.stage;
      document.getElementById('go-gold').textContent = `+${res.goldEarned}`;
      document.getElementById('go-total-gold').textContent = res.totalGold;
      showOverlay('gameOver');
    },
  });

  await engine.init();
  refreshMainMenu();

  // Click anywhere on Level Up Cinematic to dismiss immediately
  const luOverlay = document.getElementById('levelup-cinematic');
  if (luOverlay) {
    luOverlay.addEventListener('pointerdown', () => {
      if (levelUpTimer) clearTimeout(levelUpTimer);
      if (levelUpRaf) cancelAnimationFrame(levelUpRaf);
      luOverlay.classList.add('hidden');
    });
  }

  // Main Menu
  document.getElementById('btn-play').addEventListener('click', () => {
    audio.playClick();
    launchStage(1);
  });

  document.getElementById('btn-continue').addEventListener('click', () => {
    audio.playClick();
    launchStage(saveManager.data.currentStage || 1);
  });

  document.getElementById('btn-menu-upgrade').addEventListener('click', () => {
    audio.playClick();
    openUpgrade('menu');
  });

  document.getElementById('btn-menu-quests')?.addEventListener('click', () => {
    audio.playClick();
    openQuests();
  });

  document.getElementById('btn-quests-close')?.addEventListener('click', () => {
    audio.playClick();
    hideOverlay('quests');
    refreshMainMenu();
  });

  document.querySelectorAll('#quest-tabs .nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      activeQuestTab = btn.dataset.qtab;
      renderQuestsUI();
    });
  });

  document.getElementById('btn-menu-settings').addEventListener('click', () => {
    audio.playClick();
    openSettings('menu');
  });

  // Circular Skill Orbs (Click / Touch)
  document.querySelectorAll('.skill-orb').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      engine.castSkill(btn.dataset.skill);
    });
  });

  // Mobile Touch Zones: Chạm nửa trái = Đấm trái, Chạm nửa phải = Đấm phải (không delay)
  function bindTouchZone(elId, side) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      audio.unlock();
      engine.attack(side);
      el.classList.add('tap-flash');
      setTimeout(() => el.classList.remove('tap-flash'), 110);
    });
  }
  bindTouchZone('touch-zone-left', -1);
  bindTouchZone('touch-zone-right', 1);

  // Đăng ký PWA Service Worker (Network-First để điện thoại tự nhận bản mới nhất khi PC cập nhật)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Pause
  document.getElementById('btn-pause').addEventListener('click', () => {
    audio.playClick();
    engine.setPaused(true);
    showOverlay('pause');
  });

  document.getElementById('btn-pause-resume').addEventListener('click', () => {
    audio.playClick();
    hideOverlay('pause');
    engine.setPaused(false);
  });

  document.getElementById('btn-pause-settings').addEventListener('click', () => {
    audio.playClick();
    openSettings('pause');
  });

  document.getElementById('btn-pause-menu').addEventListener('click', () => {
    audio.playClick();
    engine.stop();
    refreshMainMenu();
    showScreen('menu');
  });

  // Stage Clear
  document.getElementById('btn-next-stage').addEventListener('click', () => {
    audio.playClick();
    hideOverlay('stageClear');
    launchStage(pendingNextStage);
  });

  document.getElementById('btn-clear-upgrade').addEventListener('click', () => {
    audio.playClick();
    openUpgrade('stageClear');
  });

  document.getElementById('btn-clear-settings').addEventListener('click', () => {
    audio.playClick();
    openSettings('stageClear');
  });

  // Upgrade Close + Test Gold + Equip Base
  document.getElementById('btn-upgrade-close').addEventListener('click', () => {
    audio.playClick();
    previewFormOverride = null;
    hideOverlay('upgrade');
    if (returnScreenFromModal === 'menu') refreshMainMenu();
  });

  document.getElementById('btn-test-gold')?.addEventListener('click', () => {
    saveManager.data.gold = (saveManager.data.gold || 0) + 999999;
    saveManager.save();
    audio.playCoinWin();
    showToast('Đã nạp +999,999 Vàng để test nâng cấp!', 'gold');
    renderUpgradeUI();
    refreshMainMenu();
  });

  document.getElementById('btn-equip-base')?.addEventListener('click', () => {
    saveManager.data.equippedForm = 'base';
    previewFormOverride = null;
    saveManager.save();
    audio.playClick();
    showToast('Đã chuyển Goku về Dạng Thường (Base)', 'cyan');
    renderUpgradeUI();
    refreshMainMenu();
  });

  // Settings Controls
  document.getElementById('opt-music').addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    document.getElementById('opt-music-val').textContent = `${e.target.value}%`;
    saveManager.data.settings.musicVolume = val;
    audio.setVolumes(val, saveManager.data.settings.sfxVolume);
    saveManager.save();
  });

  document.getElementById('opt-sfx').addEventListener('input', (e) => {
    const val = Number(e.target.value) / 100;
    document.getElementById('opt-sfx-val').textContent = `${e.target.value}%`;
    saveManager.data.settings.sfxVolume = val;
    audio.setVolumes(saveManager.data.settings.musicVolume, val);
    saveManager.save();
  });

  document.getElementById('opt-controls').addEventListener('change', (e) => {
    saveManager.data.settings.controlScheme = e.target.value;
    saveManager.save();
    showToast('Đã cập nhật cấu hình bàn phím', 'cyan');
  });

  document.getElementById('opt-shake').addEventListener('change', (e) => {
    saveManager.data.settings.screenShake = e.target.checked;
    saveManager.save();
  });

  document.getElementById('opt-mute')?.addEventListener('change', (e) => {
    saveManager.data.settings.muteAll = e.target.checked;
    audio.setMuted(e.target.checked);
    saveManager.save();
  });

  document.getElementById('opt-vfx')?.addEventListener('change', (e) => {
    saveManager.data.settings.vfxQuality = e.target.value;
    saveManager.save();
    showToast(`Chất lượng VFX: ${e.target.value.toUpperCase()}`, 'cyan');
  });

  document.getElementById('opt-reduce-motion')?.addEventListener('change', (e) => {
    saveManager.data.settings.reduceMotion = e.target.checked;
    if (e.target.checked) saveManager.data.settings.screenShake = false;
    saveManager.save();
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    audio.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  document.getElementById('btn-settings-close').addEventListener('click', () => {
    audio.playClick();
    disarmResetConfirm();
    hideOverlay('settings');
  });

  document.getElementById('btn-settings-menu').addEventListener('click', () => {
    audio.playClick();
    disarmResetConfirm();
    engine.stop();
    refreshMainMenu();
    showScreen('menu');
  });

  // 2-step Reset Save confirmation
  document.getElementById('btn-reset-save').addEventListener('click', () => {
    audio.playClick();
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      const btn = document.getElementById('btn-reset-save');
      btn.textContent = 'Xác nhận xóa?';
      btn.classList.add('confirming');
      document.getElementById('btn-reset-cancel').classList.remove('hidden');
      document.getElementById('reset-save-hint').textContent =
        'Bấm "Xác nhận xóa?" thêm một lần nữa để xóa sạch vàng & tiến trình.';
      return;
    }
    saveManager.reset();
    disarmResetConfirm();
    engine.stop();
    refreshMainMenu();
    showScreen('menu');
    showToast('Đã xóa toàn bộ dữ liệu lưu', 'danger');
  });

  document.getElementById('btn-reset-cancel').addEventListener('click', () => {
    audio.playClick();
    disarmResetConfirm();
  });

  // Game Over
  document.getElementById('btn-go-retry').addEventListener('click', () => {
    audio.playClick();
    hideOverlay('gameOver');
    launchStage(engine.stageNum);
  });

  document.getElementById('btn-go-upgrade').addEventListener('click', () => {
    audio.playClick();
    openUpgrade('gameOver');
  });

  document.getElementById('btn-go-menu').addEventListener('click', () => {
    audio.playClick();
    engine.stop();
    refreshMainMenu();
    showScreen('menu');
  });

  // Keyboard Controls (no auto-repeat)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (!screens.game.classList.contains('active')) return;
    if (
      screens.stageClear.classList.contains('active') ||
      screens.gameOver.classList.contains('active') ||
      screens.upgrade.classList.contains('active') ||
      screens.settings.classList.contains('active')
    ) {
      return;
    }

    if (e.code === 'Escape') {
      if (screens.pause.classList.contains('active')) {
        hideOverlay('pause');
        engine.setPaused(false);
      } else {
        engine.setPaused(true);
        showOverlay('pause');
      }
      return;
    }

    if (engine.paused) return;

    const scheme = saveManager.data.settings.controlScheme || 'both';
    const allowWasd = scheme === 'both' || scheme === 'wasd';
    const allowArrows = scheme === 'both' || scheme === 'arrows';

    if ((allowWasd && e.code === 'KeyA') || (allowArrows && e.code === 'ArrowLeft')) {
      e.preventDefault();
      audio.unlock();
      engine.attack(-1);
    } else if ((allowWasd && e.code === 'KeyD') || (allowArrows && e.code === 'ArrowRight')) {
      e.preventDefault();
      audio.unlock();
      engine.attack(1);
    } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
      e.preventDefault();
      audio.unlock();
      engine.castSkill('atomic');
    } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
      e.preventDefault();
      audio.unlock();
      engine.castSkill('kaioken');
    } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
      e.preventDefault();
      audio.unlock();
      engine.castSkill('ssj1');
    }
  });
}

init();
