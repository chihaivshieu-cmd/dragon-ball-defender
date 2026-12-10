/**
 * GameEngine — Core 60 FPS 2D Anime Action Engine
 * - Cơ chế chiến đấu hai phía (Two-Side Defender)
 * - Kỹ năng 1: Chưởng Atomic (I Am Atomic) quét 2 phía & nổ cầu nguyên tử tím
 * - Kỹ năng 2: Kaioken
 * - Kỹ năng 3: Biến hình Super Saiyan 1
 * - Hệ thống 3 Wave / Ải & Boss Frieza (Ải 10) có cảnh báo + phản công
 */
import { CHARACTERS } from '../data/characters.js';
import { SKILLS } from '../data/skills.js';
import { ENEMY_TYPES, BOSSES, getStageConfig } from '../data/stages.js';
import { SAIYAN_FORMS, getUnlockedForms, getActiveEquippedForm } from '../data/forms.js';
import { CharacterAnimationController } from './animationController.js';
import { VFXEngine } from './vfxEngine.js';
import { Renderer3D } from './renderer3D.js';

export class GameEngine {
  constructor(canvas, canvas3D, assets, saveManager, audio, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = assets;
    this.saveManager = saveManager;
    this.audio = audio;
    this.callbacks = callbacks;

    this.anim = new CharacterAnimationController(assets);
    this.vfx = new VFXEngine(assets);
    this.renderer3D = new Renderer3D(canvas3D);

    // Logical virtual resolution (16:9 crisp anime canvas)
    this.W = 1280;
    this.H = 720;
    this.groundY = 555;
    this.centerX = this.W / 2;

    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTime = 0;

    this.state = 'idle'; // 'playing' | 'stage_clear' | 'game_over'
    this.stageConfig = null;
    this.stageNum = 1;
    this.waveIndex = 0;
    this.stageGoldEarned = 0;

    // Visual juice (Hitstop, Camera Zoom-Punch, Levitating Rocks, Speed Lines, Ground Shockwaves)
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.cameraZoom = 1.0;
    this.speedLinesTimer = 0;
    this.redFlash = 0;
    this.whiteFlash = 0;
    this.atomicFx = null;    // { timer, duration, phase, hitApplied }
    this.ssjSplashTimer = 0; // hiện splash SSJ ngắn khi biến hình

    // Ambient Namek dust & levitating Saiyan debris rocks
    this.ambientMotes = Array.from({ length: 28 }, () => ({
      x: Math.random() * this.W,
      y: Math.random() * this.H,
      r: 1.2 + Math.random() * 2.4,
      vx: -14 - Math.random() * 22,
      vy: -6 - Math.random() * 14,
      a: 0.25 + Math.random() * 0.45,
    }));
    this.levitatingRocks = Array.from({ length: 14 }, () => ({
      offsetX: (Math.random() * 2 - 1) * 195,
      y: Math.random() * 180,
      size: 4 + Math.random() * 7,
      speed: 55 + Math.random() * 90,
      rot: Math.random() * Math.PI * 2,
    }));
    this.groundRings = [];
    this.flyingKnockbacks = [];
    this.afterimages = [];
    this.activeSplashPath = 'assets/characters/goku/ssj1/splash.jpg';

    // Entities
    this.player = null;
    this.enemies = [];
    this.particles = [];
    this.popups = [];
    this.slashArcs = [];
    this.telegraphs = [];    // báo hiệu trước khi quái xuất hiện ở rìa màn hình
    this.boss = null;

    // Wave spawner
    this.waveRemainingToSpawn = 0;
    this.spawnTimer = 0;
    this.waveBannerTimer = 0;
    this.waveBannerText = '';
    this.stageClearDelay = 0;
  }

  async init() {
    await this.anim.loadCharacter(this.saveManager.data.selectedCharacter || 'goku');
    // Giữ renderer 2.5D Anime Movie-Quality sắc nét (chỉ bật WebGL 3D khi có file sculpted .glb thật)
    this.renderer3D.ready = false;
  }

  getPlayerStats() {
    const char = CHARACTERS[this.saveManager.data.selectedCharacter] || CHARACTERS.goku;
    const up = this.saveManager.data.upgrades;
    const base = char.baseStats;
    return {
      maxHearts: Math.min(5, base.maxHearts + (up.max_hearts || 0)),
      attackCooldown: Math.max(0.14, base.attackCooldown * (1 - (up.attack_speed || 0) * 0.07)),
      hitDelay: base.hitDelay,
      attackRange: base.attackRange + (up.attack_range || 0) * 22,
      bossDamage: base.bossDamage * (1 + (up.boss_damage || 0) * 0.25),
      pierceCount: 1 + (up.pierce_punch || 0),
      maxKi: base.maxKi,
      kiRegenMult: 1 + (up.ki_regen || 0) * 0.2,
      kiPerKill: base.kiPerKill * (1 + (up.ki_regen || 0) * 0.2),
      kiRegenPerSec: base.kiRegenPerSec * (1 + (up.ki_regen || 0) * 0.2),
      invulnDuration: base.invulnDuration + (up.invuln_time || 0) * 0.25,
    };
  }

  startStage(stageNum) {
    this.stageNum = stageNum;
    this.stageConfig = getStageConfig(stageNum);
    this.state = 'playing';
    this.paused = false;
    this.stageGoldEarned = 0;
    this.stageClearDelay = 0;

    const stats = this.getPlayerStats();
    const startForm = getActiveEquippedForm(this.saveManager.data);
    this.player = {
      x: this.centerX,
      y: this.groundY,
      facing: 1, // 1 = phải, -1 = trái
      hearts: stats.maxHearts,
      maxHearts: stats.maxHearts,
      ki: 50, // Bắt đầu với 50 Ki để người chơi có thể thử ngay Chưởng Atomic!
      maxKi: stats.maxKi,
      combo: 0,
      comboTimer: 0,
      attackCooldownTimer: 0,
      punchAnimTimer: 0,
      pendingHit: null, // { timer, side }
      invulnTimer: 0,
      hurtTimer: 0,
      kaiokenTimer: 0,
      activeForm: startForm,  // Tự động mặc trang phục/dạng đã nâng cấp ngay khi vào trận & GIỮ ĐẾN CUỐI TRẬN!
      cooldowns: { atomic: 0, kaioken: 0, ssj1: 0 },
      stats,
    };

    this.enemies = [];
    this.particles = [];
    this.popups = [];
    this.slashArcs = [];
    this.telegraphs = [];
    this.atomicFx = null;
    this.ssjSplashTimer = 0;
    this.boss = null;
    this.flyingKnockbacks = [];
    this.afterimages = [];
    this.activeSplashPath = startForm?.splash || 'assets/characters/goku/ssj1/splash.jpg';
    this.vfx.clear();
    this.renderer3D.clearAll();
    this.anim.setForm(startForm ? startForm.id : 'base');
    this.anim.setDirection(1);
    this.anim.playIdle();

    if (this.stageConfig.isBoss) {
      this._initBoss(this.stageConfig.bossId);
      this.audio.startBGM(true);
    } else {
      this.waveIndex = 0;
      this._startWave(0);
      this.audio.startBGM(false);
    }

    this._emitHud();
    this._emitSkills();

    if (!this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this._loop(t));
    }
  }

  stop() {
    this.running = false;
    this.paused = false;
    this.audio.stopBGM();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(val) {
    this.paused = val;
    if (!val) {
      this.lastTime = performance.now();
    }
  }

  _startWave(idx) {
    this.waveIndex = idx;
    const wave = this.stageConfig.waves[idx];
    this.waveRemainingToSpawn = wave.count;
    this.spawnTimer = 0.7;
    this.waveBannerText = `ẢI ${this.stageNum} — WAVE ${idx + 1}/${this.stageConfig.waves.length}`;
    this.waveBannerTimer = 1.8;
    this._emitHud();
  }

  _initBoss(bossId) {
    const def = BOSSES[bossId] || BOSSES.frieza;
    const scaleHp = 100; // GDD: Boss sử dụng thanh máu 100%
    this.boss = {
      def,
      name: def.name,
      hp: scaleHp,
      maxHp: scaleHp,
      side: 1, // bắt đầu ở bên phải Goku
      x: this.centerX + 260,
      y: this.groundY - 25,
      targetX: this.centerX + 220,
      state: 'idle', // idle | warning | attack | recovery | stagger | defeated
      stateTimer: 1.5,
      phaseIndex: 0,
      hitFlash: 0,
      comboLeft: 0,
      dashProgress: 0,
    };
    this.waveBannerText = `BOSS: ${def.name}`;
    this.waveBannerTimer = 2.4;
    this.audio.playBossWarning();
    if (this.callbacks.onBossUpdate) {
      this.callbacks.onBossUpdate(this.boss);
    }
  }

  // ==================== INPUT ACTIONS ====================
  attack(side) {
    if (this.state !== 'playing' || this.paused || !this.player) return;
    if (this.player.attackCooldownTimer > 0) return;

    const p = this.player;
    p.facing = side;

    let cd = p.stats.attackCooldown;
    if (p.kaiokenTimer > 0) cd /= SKILLS.kaioken.attackSpeedMult;
    if (p.activeForm) cd /= p.activeForm.attackSpeedMult;

    p.attackCooldownTimer = Math.max(0.10, cd);
    p.punchAnimTimer = 0.22;
    p.pendingHit = { timer: p.stats.hitDelay, side };

    // Chuyển trạng thái animation đấm trái/phải qua CharacterAnimationController
    this.anim.playPunch(side, 0.22);

    // Dư ảnh tốc độ anime (Afterimage Ghost Trail) giúp cú đấm mượt & sống động như Dragon Ball FighterZ!
    const punchSheet = p.activeForm ? p.activeForm.punchSheet : 'assets/characters/goku/base/punch_right/sheet.png';
    this.afterimages.push({
      sheet: punchSheet,
      x: p.x - side * 14,
      y: p.y,
      side,
      life: 0.20,
      maxLife: 0.20,
      color: p.activeForm ? p.activeForm.auraColor : '#35d7ff',
    });

    // Hiệu ứng luồng xung lực đấm HD (ion_thruster_loop_sheet_2048.png)
    this.vfx.spawn('punch_thruster', p.x + side * 92, p.y - 145, {
      size: 165,
      flipX: side === -1,
      alpha: 0.85,
      layer: 'front',
    });

    // Vệt đấm anime theo màu dạng biến hình hiện tại
    this.slashArcs.push({
      x: p.x + side * 82,
      y: p.y - 145,
      side,
      timer: 0.18,
      maxTimer: 0.18,
      color: p.activeForm ? p.activeForm.auraColor : p.kaiokenTimer > 0 ? '#ff4967' : '#35d7ff',
    });
  }

  _getNextTransformForm() {
    const unlocked = getUnlockedForms(this.saveManager.data.upgrades);
    if (unlocked.length === 0) return null;
    if (!this.player || !this.player.activeForm) return unlocked[0];
    const curIdx = unlocked.findIndex((f) => f.id === this.player.activeForm.id);
    if (curIdx >= 0 && curIdx + 1 < unlocked.length) return unlocked[curIdx + 1];
    return null; // Đã đạt dạng biến hình cao nhất đã mở trong trận này!
  }

  castSkill(skillId) {
    if (this.state !== 'playing' || this.paused || !this.player) return false;
    const skill = SKILLS[skillId];
    if (!skill) return false;

    const up = this.saveManager.data.upgrades;
    const p = this.player;

    // Xử lý biến hình Super Saiyan 7 cấp — GIỮ TRẠNG THÁI ĐẾN CUỐI TRẬN!
    if (skillId === 'ssj1') {
      const unlocked = getUnlockedForms(up);
      if (unlocked.length === 0) {
        this._spawnPopup(this.centerX, this.groundY - 210, 'CHƯA MỞ KHÓA SSJ!', '#94a3b8', 22);
        return false;
      }
      const nextForm = this._getNextTransformForm();
      if (!nextForm) {
        // Đã mặc dạng cao nhất đã mở -> kích hoạt Bùng Nổ Hào Quang (Full-Power Saiyan Surge)
        if (p.cooldowns.ssj1 > 0) return false;
        const surgeCost = 30;
        if (p.ki < surgeCost) {
          this._spawnPopup(this.centerX, this.groundY - 210, `CẦN ${surgeCost} KI!`, '#35d7ff', 22);
          return false;
        }
        p.ki = Math.max(0, p.ki - surgeCost);
        p.cooldowns.ssj1 = 5.5;
        this.activeSplashPath = p.activeForm.splash || 'assets/ui/saiyan_awakening.jpg';
        this.saveManager.data.transformsDone = (this.saveManager.data.transformsDone || 0) + 1;
        this.ssjSplashTimer = 0.85;
        this.whiteFlash = 0.55;
        this.cameraZoom = 1.09;
        this.speedLinesTimer = 0.9;
        this.groundRings.push({ x: this.centerX, y: this.groundY, r: 28, maxR: 480, color: p.activeForm.auraColor, life: 0.6, maxLife: 0.6 });
        this.anim.playTransformation(p.activeForm.id, 0.65);
        this.vfx.spawn('level_up_burst', p.x, p.y - 150, { size: 420, layer: 'front' });
        this.audio.playTransform();
        this._addShake(0.5, 14);
        this._spawnBurst(p.x, p.y - 140, p.activeForm.auraColor, 38);
        this._spawnPopup(this.centerX, this.groundY - 290, `${p.activeForm.shortName} BÙNG NỔ!`, p.activeForm.auraColor, 34);
        // Thổi bay quái trong bán kính 280px & gây choáng Boss
        for (const enemy of this.enemies) {
          if (enemy.alive && Math.abs(enemy.x - p.x) <= 280) {
            this._killEnemy(enemy, p.activeForm.auraColor);
          }
        }
        if (this.boss && this.boss.state !== 'defeated') {
          this._damageBoss(10 * p.activeForm.bossDamageMult, true);
          if (this.boss.state !== 'defeated') {
            this.boss.state = 'stagger';
            this.boss.stateTimer = 1.3;
          }
        }
        this._emitHud();
        this._emitSkills();
        return true;
      }
      if (p.cooldowns.ssj1 > 0) return false;
      if (p.ki < nextForm.kiCost) {
        this._spawnPopup(this.centerX, this.groundY - 210, `CẦN ${nextForm.kiCost} KI!`, '#35d7ff', 22);
        return false;
      }

      p.ki = Math.max(0, p.ki - nextForm.kiCost);
      p.cooldowns.ssj1 = 3.5; // Hồi ngắn để có thể lên tiếp SSJ2/SSJ3/Red/Blue/UI/SSJ5 khi đủ Ki!
      p.activeForm = nextForm; // GIỮ VĨNH VIỄN ĐẾN CUỐI TRẬN!
      this.activeSplashPath = nextForm.splash || 'assets/ui/saiyan_awakening.jpg';
      this.saveManager.data.transformsDone = (this.saveManager.data.transformsDone || 0) + 1;
      this.ssjSplashTimer = 0.85;
      this.whiteFlash = 0.65;
      this.cameraZoom = 1.09;
      this.speedLinesTimer = 0.95;
      this.groundRings.push({ x: this.centerX, y: this.groundY, r: 28, maxR: 460, color: nextForm.auraColor, life: 0.6, maxLife: 0.6 });
      this.anim.playTransformation(nextForm.id, 0.72);
      this.vfx.spawn('level_up_burst', p.x, p.y - 150, { size: 400, layer: 'front' });
      this.audio.playTransform();
      this._addShake(0.55, 14);
      this._spawnBurst(p.x, p.y - 140, nextForm.auraColor, 40);
      this._spawnPopup(this.centerX, this.groundY - 290, nextForm.banner, nextForm.auraColor, 34);
      this._emitHud();
      this._emitSkills();
      return true;
    }

    const isUnlocked =
      skill.unlockedByDefault ||
      (skillId === 'kaioken' && (up.skill_kaioken || 0) > 0);

    if (!isUnlocked) {
      this._spawnPopup(this.centerX, this.groundY - 210, 'CHƯA MỞ KHÓA!', '#94a3b8', 22);
      return false;
    }

    if (p.cooldowns[skillId] > 0) return false;
    if (p.ki < skill.kiCost) {
      this._spawnPopup(this.centerX, this.groundY - 210, 'KHÔNG ĐỦ KI!', '#35d7ff', 22);
      return false;
    }

    p.ki = Math.max(0, p.ki - skill.kiCost);

    if (skillId === 'atomic') {
      const lv = up.skill_atomic || 0;
      const cd = Math.max(4.5, skill.cooldown - lv * 0.7);
      p.cooldowns.atomic = cd;
      this.saveManager.data.atomicCasts = (this.saveManager.data.atomicCasts || 0) + 1;
      this.atomicFx = {
        timer: 0,
        duration: skill.duration,
        hitApplied: false,
        bossDmg: skill.bossDamage + lv * 4,
      };
      this.anim.playSkillCast(skill.duration * 0.72);
      this.vfx.spawn('magic_missile', this.centerX - 110, this.groundY - 145, {
        size: 190, vx: -420, flipX: true, layer: 'front',
      });
      this.vfx.spawn('magic_missile', this.centerX + 110, this.groundY - 145, {
        size: 190, vx: 420, flipX: false, layer: 'front',
      });
      this.audio.playAtomic();
      this._addShake(0.85, 16);
      this.cameraZoom = 1.08;
      this.speedLinesTimer = 1.1;
      this.groundRings.push({ x: this.centerX, y: this.groundY, r: 30, maxR: 540, color: '#e040fb', life: 0.65, maxLife: 0.65 });
      this._spawnPopup(this.centerX, this.groundY - 285, 'I AM ATOMIC!', '#e040fb', 34);
    } else if (skillId === 'kaioken') {
      const lv = Math.max(1, up.skill_kaioken || 1);
      p.cooldowns.kaioken = skill.cooldown;
      p.kaiokenTimer = skill.duration + (lv - 1) * 1.2;
      this.vfx.spawn('level_up_burst', p.x, p.y - 140, { size: 320, layer: 'front' });
      this.audio.playKaioken();
      this._addShake(0.3, 8);
      this.cameraZoom = 1.05;
      this.groundRings.push({ x: this.centerX, y: this.groundY, r: 24, maxR: 280, color: '#ff4566', life: 0.45, maxLife: 0.45 });
      this._spawnBurst(p.x, p.y - 135, '#ff1744', 24);
      this._spawnPopup(this.centerX, this.groundY - 270, 'KAIOKEN!', '#ff5252', 30);
    }

    this._emitHud();
    this._emitSkills();
    return true;
  }

  // ==================== UPDATE LOOP ====================
  _loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (!this.paused) {
      this._update(dt);
    }
    this._render();
    if (this.renderer3D.ready) {
      this.renderer3D.syncAndRender(this, this.paused ? 0 : dt);
    }
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    if (this.state !== 'playing') return;

    // Anime Hitstop freeze-frame for crisp impact weight
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.cameraZoom += (1.0 - this.cameraZoom) * Math.min(1, dt * 8);
      return;
    }

    const p = this.player;

    // Timers & camera spring
    this.cameraZoom += (1.0 - this.cameraZoom) * Math.min(1, dt * 7.5);
    if (this.speedLinesTimer > 0) this.speedLinesTimer = Math.max(0, this.speedLinesTimer - dt);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.redFlash > 0) this.redFlash = Math.max(0, this.redFlash - dt * 2.4);
    if (this.whiteFlash > 0) this.whiteFlash = Math.max(0, this.whiteFlash - dt * 2.2);
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    if (this.ssjSplashTimer > 0) this.ssjSplashTimer = Math.max(0, this.ssjSplashTimer - dt);

    // Update ambient motes, levitating rocks & ground shockwave rings
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -10) m.x = this.W + 10;
      if (m.y < -10) m.y = this.H + 10;
    }
    if (p.activeForm || p.kaiokenTimer > 0 || this.atomicFx) {
      for (const rk of this.levitatingRocks) {
        rk.y += rk.speed * dt;
        rk.rot += dt * 3.2;
        if (rk.y > 220) {
          rk.y = 0;
          rk.offsetX = (Math.random() * 2 - 1) * 195;
        }
      }
    }
    for (const gr of this.groundRings) {
      gr.life -= dt;
      const prog = 1 - gr.life / gr.maxLife;
      gr.r = 24 + prog * (gr.maxR - 24);
    }
    this.groundRings = this.groundRings.filter((g) => g.life > 0);

    // Update knocked-back spinning enemies in mid-air
    for (const kb of this.flyingKnockbacks) {
      kb.x += kb.vx * dt;
      kb.y += kb.vy * dt;
      kb.rot += kb.spin * dt;
      kb.life -= dt;
    }
    this.flyingKnockbacks = this.flyingKnockbacks.filter((k) => k.life > 0);
    for (const af of this.afterimages) af.life -= dt;
    this.afterimages = this.afterimages.filter((a) => a.life > 0);

    // Player timers
    if (p.attackCooldownTimer > 0) p.attackCooldownTimer = Math.max(0, p.attackCooldownTimer - dt);
    if (p.punchAnimTimer > 0) p.punchAnimTimer = Math.max(0, p.punchAnimTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.kaiokenTimer > 0) p.kaiokenTimer = Math.max(0, p.kaiokenTimer - dt);
    this.anim.update(dt);
    this.vfx.update(dt);
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.combo = 0;
    }

    // Skill cooldowns & passive Ki regen
    let skillChanged = false;
    for (const k of Object.keys(p.cooldowns)) {
      if (p.cooldowns[k] > 0) {
        p.cooldowns[k] = Math.max(0, p.cooldowns[k] - dt);
        skillChanged = true;
      }
    }
    p.ki = Math.min(p.maxKi, p.ki + p.stats.kiRegenPerSec * dt);

    // Pending punch hit detection (at animation impact frame)
    if (p.pendingHit) {
      p.pendingHit.timer -= dt;
      if (p.pendingHit.timer <= 0) {
        const hitSide = p.pendingHit.side;
        p.pendingHit = null;
        this._resolvePunchHit(hitSide);
      }
    }

    // Atomic skill effect update
    if (this.atomicFx) {
      this.atomicFx.timer += dt;
      // Trigger detonation damage at 0.35s
      if (!this.atomicFx.hitApplied && this.atomicFx.timer >= 0.35) {
        this.atomicFx.hitApplied = true;
        this._triggerAtomicExplosion(this.atomicFx.bossDmg);
      }
      if (this.atomicFx.timer >= this.atomicFx.duration) {
        this.atomicFx = null;
      }
    }

    // Update regular waves or Boss
    if (this.stageConfig.isBoss) {
      this._updateBoss(dt);
    } else {
      this._updateWaveSpawner(dt);
      this._updateEnemies(dt);
    }

    // Update visual effects
    this._updateParticles(dt);
    this._updatePopups(dt);
    this._updateSlashArcs(dt);
    this._updateTelegraphs(dt);

    // Emit HUD smoothly
    this._emitHud();
    if (skillChanged || p.kaiokenTimer > 0 || p.ssjTimer > 0 || true) {
      this._emitSkills();
    }
  }

  _resolvePunchHit(side) {
    const p = this.player;
    let range = p.stats.attackRange;
    if (p.kaiokenTimer > 0) range += SKILLS.kaioken.rangeBonus;
    if (p.activeForm) range += 32;

    // 1. Boss Battle hit check
    if (this.boss && this.boss.state !== 'defeated') {
      const b = this.boss;
      if (b.side === side) {
        // Phản công đúng thời điểm khi Boss đang Warning hoặc Attack!
        if (b.state === 'warning' || b.state === 'attack') {
          let dmg = p.stats.bossDamage * 2.1;
          if (p.kaiokenTimer > 0) dmg *= SKILLS.kaioken.bossDamageMult;
          if (p.activeForm) dmg *= p.activeForm.bossDamageMult;
          this._damageBoss(dmg, true);
          b.state = 'stagger';
          b.stateTimer = 1.4;
          b.dashProgress = 0;
          this.audio.playCounter();
          this._addShake(0.28, 12);
          this.hitstopTimer = 0.06;
          this.cameraZoom = 1.06;
          this.speedLinesTimer = 0.4;
          this._spawnPopup(b.x, b.y - 170, 'PHẢN CÔNG!', '#ffd700', 30);
          this._addCombo(2);
          return;
        }
        // Đánh thường lên Boss khi ở tầm đánh
        const dist = Math.abs(b.x - p.x);
        if (dist <= range + 95) {
          let dmg = p.stats.bossDamage;
          if (p.kaiokenTimer > 0) dmg *= SKILLS.kaioken.bossDamageMult;
          if (p.activeForm) dmg *= p.activeForm.bossDamageMult;
          if (b.state === 'stagger') dmg *= 1.35;
          this._damageBoss(dmg, false);
          this.audio.playPunchHit();
          this._addShake(0.12, 6);
          this._addCombo(1);
          return;
        }
      }
      this.audio.playPunchMiss();
      return;
    }

    // 2. Regular enemies hit check (strictly on the punched side)
    const candidates = this.enemies
      .filter((e) => e.alive && e.side === side && Math.abs(e.x - p.x) <= range)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));

    if (candidates.length === 0) {
      this.audio.playPunchMiss();
      return;
    }

    const maxHits = p.activeForm ? p.stats.pierceCount + p.activeForm.pierceBonus : p.stats.pierceCount;
    const targets = candidates.slice(0, maxHits);

    for (const enemy of targets) {
      this._killEnemy(enemy);
    }
    this.audio.playPunchHit();
    this._addShake(0.1, 5);
    this.hitstopTimer = 0.028;
    this.cameraZoom = Math.max(this.cameraZoom, 1.028);
    this.groundRings.push({ x: p.x + side * 60, y: this.groundY, r: 16, maxR: 150, color: '#32cfff', life: 0.28, maxLife: 0.28 });
  }

  _triggerAtomicExplosion(bossDmg) {
    this.whiteFlash = 0.55;
    this._addShake(0.7, 18);

    // Vaporize all active enemies on BOTH sides!
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    for (const enemy of aliveEnemies) {
      this._killEnemy(enemy, '#e040fb');
    }

    // Huge damage to Boss if in Boss Battle
    if (this.boss && this.boss.state !== 'defeated') {
      let dmg = bossDmg;
      if (this.player.activeForm) dmg *= 1 + (this.player.activeForm.bossDamageMult - 1) * 0.45;
      this._damageBoss(dmg, true);
      if (this.boss.state !== 'defeated') {
        this.boss.state = 'stagger';
        this.boss.stateTimer = 1.6;
      }
    }

    // Massive violet-cyan shockwave particles
    for (let i = 0; i < 75; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 220 + Math.random() * 680;
      this.particles.push({
        x: this.centerX,
        y: this.groundY - 95,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 9,
        color: i % 3 === 0 ? '#00e5ff' : i % 2 === 0 ? '#e040fb' : '#ffffff',
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1.0,
      });
    }
  }

  _killEnemy(enemy, fxColor = '#ffb300') {
    enemy.alive = false;
    // Quái bị đấm văng xoay ngược lên không trung kiểu Dragon Ball!
    this.flyingKnockbacks.push({
      def: enemy.def,
      side: enemy.side,
      x: enemy.x,
      y: enemy.flightY || (enemy.y - 45),
      vx: enemy.side * 720,
      vy: -240,
      rot: 0,
      spin: enemy.side * 16,
      life: 0.28,
      maxLife: 0.28,
    });
    const p = this.player;
    this._addCombo(1);

    const comboBonus = p.combo >= 10 ? 2 : p.combo >= 5 ? 1 : 0;
    const goldGain = enemy.def.gold + comboBonus;
    this.stageGoldEarned += goldGain;
    this.saveManager.data.gold += goldGain;
    this.saveManager.data.totalKills += 1;
    this._grantExp(8);

    p.ki = Math.min(p.maxKi, p.ki + p.stats.kiPerKill);

    // HD 512px Hit Spark + Explosion Sprite Sheet VFX
    this.vfx.spawn('hit_spark_hd', enemy.x, enemy.y - 115, { size: 220, layer: 'front' });
    this.vfx.spawn('explosion_hd', enemy.x, enemy.y - 105, { size: 250, layer: 'front' });
    this._spawnBurst(enemy.x, enemy.y - 95, fxColor, 14);
    this._spawnPopup(enemy.x, enemy.y - 155, `+${goldGain}G`, '#ffd700', 22);
  }

  _grantExp(amount) {
    const d = this.saveManager.data;
    d.playerExp = (d.playerExp || 0) + amount;
    d.playerLevel = d.playerLevel || 1;
    let need = 100 + (d.playerLevel - 1) * 75;
    while (d.playerExp >= need) {
      d.playerExp -= need;
      d.playerLevel += 1;
      need = 100 + (d.playerLevel - 1) * 75;
    }
  }

  _addCombo(amount) {
    const p = this.player;
    p.combo += amount;
    p.comboTimer = 2.6;
    if (p.combo > this.saveManager.data.bestCombo) {
      this.saveManager.data.bestCombo = p.combo;
    }
  }

  _damagePlayer() {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    p.hearts = Math.max(0, p.hearts - 1);
    p.invulnTimer = p.stats.invulnDuration;
    p.hurtTimer = 0.28;
    p.combo = 0;
    this.anim.playHurt(0.28);
    this.redFlash = 0.75;
    this._addShake(0.32, 11);
    this.audio.playPlayerHurt();
    this._spawnPopup(p.x, p.y - 245, '-1 ❤️', '#ff1744', 28);

    if (p.hearts <= 0) {
      this._triggerGameOver();
    }
  }

  // ==================== WAVE & ENEMIES ====================
  _updateWaveSpawner(dt) {
    if (this.stageClearDelay > 0) {
      this.stageClearDelay -= dt;
      if (this.stageClearDelay <= 0) {
        this._triggerStageClear();
      }
      return;
    }

    if (this.waveRemainingToSpawn > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const wave = this.stageConfig.waves[this.waveIndex];
        const side = Math.random() < 0.5 ? -1 : 1;
        this._spawnEnemy(side);
        this.waveRemainingToSpawn--;

        // Có thể xuất hiện đồng thời 2 phía nhưng đảm bảo đủ khoảng cách để người chơi phản ứng
        if (this.waveRemainingToSpawn > 0 && Math.random() < wave.dualChance) {
          this._spawnEnemy(-side, 110); // lệch 110px để kịp đánh từng bên
          this.waveRemainingToSpawn--;
        }

        const jitter = 0.85 + Math.random() * 0.3;
        this.spawnTimer = wave.spawnInterval * jitter;
      }
    } else if (this.enemies.length === 0) {
      // Xong wave hiện tại
      if (this.waveIndex + 1 < this.stageConfig.waves.length) {
        this._startWave(this.waveIndex + 1);
      } else {
        this.stageClearDelay = 0.7;
      }
    }
  }

  _spawnEnemy(side, extraOffset = 0) {
    const pool = this.stageConfig.pool;
    const typeId = pool[Math.floor(Math.random() * pool.length)];
    const def = ENEMY_TYPES[typeId] || ENEMY_TYPES.frieza_soldier;
    const speed = def.speed * this.stageConfig.speedMult * (0.94 + Math.random() * 0.12);

    const startX = side === -1 ? -60 - extraOffset : this.W + 60 + extraOffset;
    this.enemies.push({
      def,
      side,
      x: startX,
      y: this.groundY,
      speed,
      alive: true,
      bobPhase: Math.random() * Math.PI * 2,
    });

    // Dấu hiệu báo trước ở mép màn hình
    this.telegraphs.push({
      side,
      timer: 0.45,
      maxTimer: 0.45,
    });
  }

  _updateEnemies(dt) {
    const dangerDist = 62;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.bobPhase += dt * 11;
      e.x += -e.side * e.speed * dt;

      if (Math.abs(e.x - this.centerX) <= dangerDist) {
        e.alive = false;
        this._damagePlayer();
      }
    }
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  // ==================== BOSS FRIEZA ====================
  _updateBoss(dt) {
    const b = this.boss;
    if (!b) return;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4);

    if (b.state === 'defeated') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        this._triggerStageClear();
      }
      return;
    }

    // Xác định Phase theo % máu (100% / 70% / 35%)
    const hpPct = (b.hp / b.maxHp) * 100;
    let newPhase = 0;
    if (hpPct <= 35) newPhase = 2;
    else if (hpPct <= 70) newPhase = 1;
    if (newPhase !== b.phaseIndex) {
      b.phaseIndex = newPhase;
      this.waveBannerText = `FRIEZA: ${b.def.phases[newPhase].name.toUpperCase()}`;
      this.waveBannerTimer = 2.0;
      this._addShake(0.45, 12);
      this._spawnBurst(b.x, b.y - 100, '#c084fc', 32);
      this.audio.playBossWarning();
    }

    const phase = b.def.phases[b.phaseIndex];
    b.stateTimer -= dt;

    // Di chuyển mượt về targetX
    b.x += (b.targetX - b.x) * Math.min(1, dt * 8);

    if (b.state === 'idle') {
      b.targetX = this.centerX + b.side * 235;
      if (b.stateTimer <= 0) {
        // Có thể dịch chuyển sang phía đối diện
        if (Math.random() < 0.58) {
          this._spawnBurst(b.x, b.y - 90, '#a855f7', 14);
          b.side = -b.side;
          b.x = this.centerX + b.side * 340;
          b.targetX = this.centerX + b.side * 235;
        }
        b.state = 'warning';
        b.stateTimer = phase.warningTime;
        b.comboLeft = phase.comboCount;
        this.audio.playBossWarning();
      }
    } else if (b.state === 'warning') {
      b.targetX = this.centerX + b.side * 210;
      if (b.stateTimer <= 0) {
        b.state = 'attack';
        b.stateTimer = 0.28;
      }
    } else if (b.state === 'attack') {
      b.targetX = this.centerX + b.side * 70;
      if (b.stateTimer <= 0) {
        // Người chơi không kịp phản công -> trúng đòn!
        this._damagePlayer();
        b.comboLeft--;
        if (b.comboLeft > 0 && this.state === 'playing') {
          b.side = -b.side;
          b.x = this.centerX + b.side * 310;
          b.state = 'warning';
          b.stateTimer = phase.warningTime * 0.92;
          this.audio.playBossWarning();
        } else {
          b.state = 'recovery';
          b.stateTimer = 0.95;
          b.targetX = this.centerX + b.side * 245;
        }
      }
    } else if (b.state === 'recovery' || b.state === 'stagger') {
      b.targetX = this.centerX + b.side * 245;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = phase.attackInterval * 0.55;
      }
    }

    if (this.callbacks.onBossUpdate) {
      this.callbacks.onBossUpdate(b);
    }
  }

  _damageBoss(dmg, isCrit = false) {
    const b = this.boss;
    if (!b || b.state === 'defeated') return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 1.0;
    this.player.ki = Math.min(this.player.maxKi, this.player.ki + (isCrit ? 12 : 6));
    this.vfx.spawn('hit_spark_hd', b.x, b.y - 130, { size: isCrit ? 300 : 210, layer: 'front' });
    this._spawnBurst(b.x, b.y - 115, isCrit ? '#ffd700' : '#32cfff', isCrit ? 20 : 10);
    this._spawnPopup(b.x, b.y - 165, `-${Math.round(dmg)}%`, isCrit ? '#ffd700' : '#ffffff', isCrit ? 28 : 22);

    if (b.hp <= 0) {
      b.state = 'defeated';
      b.stateTimer = 1.3;
      this.whiteFlash = 0.7;
      this._addShake(0.8, 16);
      this._spawnBurst(b.x, b.y - 100, '#e040fb', 50);
      this._spawnPopup(b.x, b.y - 160, 'BOSS DEFEATED!', '#ffd700', 36);
      this.saveManager.data.bossDefeated = true;
      this.saveManager.data.bossDefeatedCount = (this.saveManager.data.bossDefeatedCount || 0) + 1;
      this._grantExp(120);
      // Mở khóa Super Saiyan 1 tự động sau khi hạ Boss ải 10!
      if ((this.saveManager.data.upgrades.skill_ssj1 || 0) === 0) {
        this.saveManager.data.upgrades.skill_ssj1 = 1;
      }
    }

    if (this.callbacks.onBossUpdate) {
      this.callbacks.onBossUpdate(b);
    }
  }

  // ==================== END STATES ====================
  _triggerStageClear() {
    this.state = 'stage_clear';
    this.anim.playVictory();
    this.audio.stopBGM();
    this.audio.playLevelComplete();

    const bonus = this.stageConfig.rewardGold;
    this.stageGoldEarned += bonus;
    this.saveManager.data.gold += bonus;
    this._grantExp(this.stageConfig.isBoss ? 140 : 45);

    if (this.stageNum + 1 > this.saveManager.data.highestStage) {
      this.saveManager.data.highestStage = this.stageNum + 1;
    }
    this.saveManager.data.currentStage = this.stageNum + 1;
    this.saveManager.save();

    if (this.callbacks.onStageClear) {
      this.callbacks.onStageClear({
        stage: this.stageNum,
        isBoss: this.stageConfig.isBoss,
        goldEarned: this.stageGoldEarned,
        stageBonus: bonus,
        totalGold: this.saveManager.data.gold,
        unlockedSSJ: this.stageConfig.isBoss && this.stageNum === 10,
      });
    }
  }

  _triggerGameOver() {
    this.state = 'game_over';
    this.audio.stopBGM();
    this.saveManager.save();

    if (this.callbacks.onGameOver) {
      this.callbacks.onGameOver({
        stage: this.stageNum,
        goldEarned: this.stageGoldEarned,
        totalGold: this.saveManager.data.gold,
        bestCombo: this.saveManager.data.bestCombo,
      });
    }
  }

  // ==================== VFX HELPERS ====================
  _addShake(time, intensity) {
    if (this.saveManager.data.settings.screenShake === false) return;
    this.shakeTime = Math.max(this.shakeTime, time);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 340;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3 + Math.random() * 6,
        color,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
      });
    }
  }

  _spawnPopup(x, y, text, color, size = 24) {
    this.popups.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
  }

  _updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  _updatePopups(dt) {
    for (const pop of this.popups) {
      pop.y -= 55 * dt;
      pop.life -= dt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);
  }

  _updateSlashArcs(dt) {
    for (const arc of this.slashArcs) arc.timer -= dt;
    this.slashArcs = this.slashArcs.filter((arc) => arc.timer > 0);
  }

  _updateTelegraphs(dt) {
    for (const t of this.telegraphs) t.timer -= dt;
    this.telegraphs = this.telegraphs.filter((t) => t.timer > 0);
  }

  // ==================== RENDER ====================
  _render() {
    const ctx = this.ctx;
    ctx.save();

    // Dynamic Camera Zoom-Punch centered on Goku
    if (this.cameraZoom > 1.001) {
      ctx.translate(this.centerX, this.H * 0.54);
      ctx.scale(this.cameraZoom, this.cameraZoom);
      ctx.translate(-this.centerX, -this.H * 0.54);
    }

    // Screen Shake
    if (this.shakeTime > 0) {
      const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
      const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    // 1. Background: Bright Lush Earth Arena (Stages 1-9) & Dramatic Planet Namek (Boss Stage 10)
    const isBossStage = this.stageConfig && this.stageConfig.isBoss;
    const bg = this.assets.get(isBossStage ? 'bg_namek' : 'bg_earth') || this.assets.get('bg_namek');
    if (bg) {
      ctx.drawImage(bg, 0, 0, this.W, this.H);
      const grad = ctx.createLinearGradient(0, 0, 0, this.H);
      grad.addColorStop(0, isBossStage ? 'rgba(6, 12, 28, 0.32)' : 'rgba(6, 16, 36, 0.14)');
      grad.addColorStop(0.65, 'rgba(6, 12, 28, 0.02)');
      grad.addColorStop(1, 'rgba(6, 12, 28, 0.34)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.W, this.H);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Darken backdrop slightly during Atomic charge/detonation
    if (this.atomicFx) {
      const a = Math.sin((this.atomicFx.timer / this.atomicFx.duration) * Math.PI);
      ctx.fillStyle = `rgba(18, 4, 38, ${0.65 * a})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // 2. Ground Attack Range + Expanding Shockwave Rings + Ambient Motes
    this._renderGroundZone(ctx);
    this._renderAmbientAndRocks(ctx);

    // 3. Edge Telegraphs (báo hiệu quái xuất hiện)
    this._renderTelegraphs(ctx);

    // 4. Enemies & Boss + Back VFX Layer (chỉ vẽ sprite 2D nếu Three.js 3D không khả dụng)
    this.vfx.renderLayer(ctx, 'back');
    if (!this.renderer3D.ready) {
      this._renderEnemies(ctx);
      if (this.boss) this._renderBoss(ctx);
    }

    // 5. Player (Goku 3D vẽ trên WebGL layer; vẽ aura HD & dự phòng 2D ở đây)
    if (this.player) this._renderPlayer(ctx);

    // 6. Front HD VFX Layer + Slash arcs + Atomic Explosion VFX
    this.vfx.renderLayer(ctx, 'front');
    this._renderSlashArcs(ctx);
    if (this.atomicFx) this._renderAtomicEffect(ctx);

    // 7. Particles & Popups
    this._renderParticles(ctx);
    this._renderPopups(ctx);

    // 8. Epic Transformation Cut-In Banner (hiển thị đúng hình dạng biến hình: SSJ1 / Blue / UI / SSJ5!)
    if (this.ssjSplashTimer > 0) {
      const splash = this.assets.getByPath(this.activeSplashPath) || this.assets.get('goku_ssj1_splash');
      if (splash) {
        const p = Math.min(1, this.ssjSplashTimer * 2.2);
        const stripH = 260;
        const stripY = (this.H - stripH) / 2;
        ctx.save();
        ctx.globalAlpha = Math.min(0.94, p);
        // Diagonal anime cut-in clip
        ctx.beginPath();
        ctx.moveTo(0, stripY + 26);
        ctx.lineTo(this.W, stripY - 26);
        ctx.lineTo(this.W, stripY + stripH - 26);
        ctx.lineTo(0, stripY + stripH + 26);
        ctx.closePath();
        ctx.clip();
        const scale = Math.max(this.W / splash.width, (stripH + 80) / splash.height);
        const dw = splash.width * scale;
        const dh = splash.height * scale;
        ctx.drawImage(splash, (this.W - dw) / 2, stripY + stripH / 2 - dh * 0.35, dw, dh);
        ctx.restore();

        // Glowing cut-in border lines
        ctx.save();
        ctx.strokeStyle = this.player?.activeForm?.auraColor || '#FFD33D';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, stripY + 26); ctx.lineTo(this.W, stripY - 26);
        ctx.moveTo(0, stripY + stripH + 26); ctx.lineTo(this.W, stripY + stripH - 26);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 9. Wave / Boss Banner
    if (this.waveBannerTimer > 0) {
      const alpha = Math.min(1, this.waveBannerTimer * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10, 15, 30, 0.72)';
      ctx.fillRect(0, 128, this.W, 64);
      ctx.fillStyle = '#ffd700';
      ctx.font = '900 34px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.waveBannerText, this.centerX, 160);
      ctx.restore();
    }

    // 10. Anime Speed Lines & Screen Flashes
    if (this.speedLinesTimer > 0) {
      this._renderSpeedLines(ctx);
    }
    if (this.redFlash > 0) {
      ctx.fillStyle = `rgba(255, 23, 68, ${this.redFlash * 0.45})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    if (this.whiteFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.whiteFlash * 0.75})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    ctx.restore();
  }

  _renderGroundZone(ctx) {
    if (!this.player) return;
    let range = this.player.stats.attackRange;
    if (this.player.kaiokenTimer > 0) range += SKILLS.kaioken.rangeBonus;
    if (this.player.ssjTimer > 0) range += 28;

    // Subtle ground attack zone markers (left & right reach)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(this.centerX - range, this.groundY - 12);
    ctx.lineTo(this.centerX - range, this.groundY + 18);
    ctx.moveTo(this.centerX + range, this.groundY - 12);
    ctx.lineTo(this.centerX + range, this.groundY + 18);
    ctx.stroke();

    // Ground ellipse under Goku
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.centerX, this.groundY + 4, 56, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderAmbientAndRocks(ctx) {
    // Sunlit ambient energy motes across Planet Namek
    ctx.save();
    for (const m of this.ambientMotes) {
      ctx.globalAlpha = m.a;
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expanding ground shockwave ellipses
    for (const gr of this.groundRings) {
      const alpha = Math.max(0, gr.life / gr.maxLife);
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = gr.color;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.ellipse(gr.x, gr.y + 4, gr.r, gr.r * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Levitating Saiyan debris stones around Goku during Saiyan Forms / Kaioken / Atomic
    if (this.player && (this.player.activeForm || this.player.kaiokenTimer > 0 || this.atomicFx)) {
      for (const rk of this.levitatingRocks) {
        const a = Math.sin((rk.y / 220) * Math.PI);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.translate(this.centerX + rk.offsetX, this.groundY - rk.y);
        ctx.rotate(rk.rot);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = this.atomicFx ? '#e040fb' : this.player.activeForm ? this.player.activeForm.auraColor : '#ff4566';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-rk.size, -rk.size * 0.4);
        ctx.lineTo(0, -rk.size);
        ctx.lineTo(rk.size, -rk.size * 0.2);
        ctx.lineTo(rk.size * 0.5, rk.size * 0.8);
        ctx.lineTo(-rk.size * 0.7, rk.size * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  _renderSpeedLines(ctx) {
    const alpha = Math.min(0.6, this.speedLinesTimer * 0.8);
    const t = performance.now() * 0.02;
    ctx.save();
    ctx.translate(this.centerX, this.H * 0.5);
    ctx.strokeStyle = this.atomicFx ? `rgba(224, 64, 251, ${alpha})` : `rgba(255, 201, 40, ${alpha})`;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + Math.sin(t + i) * 0.03;
      const r1 = 360 + (i % 3) * 45;
      const r2 = 760;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderPlayer(ctx) {
    const p = this.player;
    ctx.save();

    // Blinking when invulnerable after hit
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const activeForm = p.activeForm;
    const isKaioken = p.kaiokenTimer > 0;

    // 1. Vòng năng lượng dưới chân Goku (hover_pad_glow_loop_sheet_2048.png)
    this.vfx.drawLoop(ctx, 'hover_pad_glow', p.x, p.y - 4, 190, 56, { alpha: 0.72 });

    // 2. Hào quang HD Sprite Sheet phía sau Goku theo đúng màu dạng biến hình (SSJ1/2/3/4/Red/Blue/UI)
    if (this.atomicFx) {
      this.vfx.drawLoop(ctx, 'loading_ring', p.x, p.y - 150, 320, 320, { alpha: 0.8 });
      this.vfx.drawLoop(ctx, 'energy_orb', p.x, p.y - 155, 220, 220, { alpha: 0.75 });
    } else if (activeForm) {
      this._drawAura(ctx, p.x, p.y - 145, activeForm.auraColor, activeForm.lightningColor, 1.35);
      this.vfx.drawLoop(ctx, 'qi_aura_hd', p.x, p.y - 155, 390, 390, { alpha: 0.78 });
      if (activeForm.hasLightning) {
        this.vfx.drawLoop(ctx, 'plasma_bolt', p.x, p.y - 155, 310, 310, { alpha: 0.82 });
      }
    } else if (isKaioken) {
      this.vfx.drawLoop(ctx, 'fire_loop_hd', p.x, p.y - 155, 370, 370, { alpha: 0.85 });
      this.vfx.drawLoop(ctx, 'notification_pulse', p.x, p.y - 150, 260, 260, { alpha: 0.42 });
    }

    // 2B. Dư ảnh tốc độ anime phía sau Goku khi đấm nhanh
    for (const af of this.afterimages) {
      const img = this.assets.getByPath(af.sheet);
      if (!img) continue;
      const fw = img.width / 6;
      const fh = img.height;
      const drawH = 315;
      const drawW = drawH * (fw / fh);
      ctx.save();
      ctx.globalAlpha = (af.life / af.maxLife) * 0.42;
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(af.x, af.y);
      ctx.scale(af.side === -1 ? -1 : 1, 1);
      ctx.drawImage(img, fw * 2, 0, fw, fh, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
    }

    // 3. Nếu Three.js 3D chưa sẵn sàng thì dùng fallback 2D; khi 3D hoạt động thì Goku 3D vẽ trực tiếp trên WebGL!
    if (!this.renderer3D.ready) {
      this.anim.render(ctx, p.x, p.y, 315);
    }

    ctx.restore();
  }

  _drawAura(ctx, cx, cy, outerColor, innerColor, scale = 1) {
    const t = performance.now() * 0.008;
    ctx.save();
    const r = (95 + Math.sin(t * 2) * 8) * scale;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
    grad.addColorStop(0, innerColor + 'cc');
    grad.addColorStop(0.55, outerColor + '88');
    grad.addColorStop(1, outerColor + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.8, r * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged anime energy sparks
    ctx.strokeStyle = innerColor;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const ang = t + i * 1.57;
      const sx = cx + Math.cos(ang) * 48 * scale;
      const sy = cy + Math.sin(ang) * 72 * scale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang + 0.5) * 22, sy - 24);
      ctx.lineTo(sx + Math.cos(ang - 0.4) * 14, sy - 46);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderEnemies(ctx) {
    // 1. Quái BAY LAO VÀO từ trên không (nghiêng thân kiểu Dragon Ball + luồng phản lực HD sau chân!)
    for (const e of this.enemies) {
      const img = this.assets.get(`enemy_${e.def.id}`);
      const distRatio = Math.min(1, Math.abs(e.x - this.centerX) / 560);
      const swoopAltitude = 26 + distRatio * 105 + Math.sin(e.bobPhase * 1.1) * 12;
      const drawY = e.y - swoopAltitude;
      e.flightY = drawY;
      const drawH = 190 * e.def.scale;

      ctx.save();
      // Bóng mờ trên mặt đất thu nhỏ theo độ cao bay
      const shadowScale = Math.max(0.45, 1 - swoopAltitude / 240);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 4, 38 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Luồng phản lực bay HD phía sau lưng/chân quái!
      this.vfx.drawLoop(
        ctx,
        'punch_thruster',
        e.x + e.side * 58,
        drawY - 58,
        155,
        95,
        { alpha: 0.78, flipX: e.side === 1 }
      );

      // Vệt gió tốc độ
      ctx.strokeStyle = e.def.tint ? e.def.tint + '88' : 'rgba(53, 215, 255, 0.55)';
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 2; s++) {
        const ly = drawY - 55 - s * 36;
        ctx.beginPath();
        ctx.moveTo(e.x + e.side * 35, ly);
        ctx.lineTo(e.x + e.side * (105 + s * 25), ly - 10);
        ctx.stroke();
      }

      ctx.translate(e.x, drawY - drawH * 0.5);
      // Nghiêng thân lao tới Goku kiểu bay Dragon Ball Z!
      ctx.rotate(e.side === 1 ? -0.46 : 0.46);
      ctx.scale(e.side === 1 ? -1 : 1, 1);

      if (img) {
        const drawW = drawH * (img.width / img.height);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.fillStyle = e.def.tint || '#7c3aed';
        ctx.fillRect(-30, -75, 60, 150);
      }
      ctx.restore();
    }

    // 2. Quái bị đấm văng xoay tròn trên không trước khi nổ
    for (const kb of this.flyingKnockbacks) {
      const img = this.assets.get(`enemy_${kb.def.id}`);
      if (!img) continue;
      const drawH = 180 * kb.def.scale;
      const drawW = drawH * (img.width / img.height);
      ctx.save();
      ctx.globalAlpha = Math.max(0, kb.life / kb.maxLife);
      ctx.translate(kb.x, kb.y - drawH * 0.4);
      ctx.rotate(kb.rot);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
  }

  _renderBoss(ctx) {
    const b = this.boss;
    const img = this.assets.get('boss_frieza');
    const floatY = Math.sin(performance.now() * 0.005) * 12;

    ctx.save();
    // Boss shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(b.x, this.groundY + 6, 68, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss purple tyrant aura + HD warning pulse when preparing attack
    this._drawAura(ctx, b.x, b.y - 125 + floatY, '#9333ea', '#e879f9', 1.2);
    if (b.state === 'warning') {
      this.vfx.drawLoop(ctx, 'notification_pulse', b.x, b.y - 135 + floatY, 320, 320, { alpha: 0.9 });
    }

    ctx.translate(b.x, b.y + floatY);
    // Frieza sprite faces left by default; flip if on left side (-1)
    ctx.scale(b.side === -1 ? -1 : 1, 1);

    if (b.hitFlash > 0) {
      ctx.filter = 'brightness(2.2)';
    }

    const drawH = 265;
    if (img) {
      const drawW = drawH * (img.width / img.height);
      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    } else {
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(-55, -240, 110, 240);
    }
    ctx.restore();

    // Cảnh báo phản công trực quan khi Boss chuẩn bị ra đòn!
    if (b.state === 'warning') {
      ctx.save();
      const pulse = 0.8 + Math.sin(performance.now() * 0.035) * 0.2;
      ctx.translate(b.x, b.y - 285);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-130, -28, 260, 50, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 19px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const hint = b.side === -1 ? '⚡ PHẢN CÔNG TRÁI [A / ←]' : '⚡ PHẢN CÔNG PHẢI [D / →]';
      ctx.fillText(hint, 0, -2);
      ctx.restore();
    } else if (b.state === 'stagger') {
      ctx.save();
      ctx.fillStyle = '#ffd700';
      ctx.font = '900 22px "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHOÁNG! TẤN CÔNG NGAY!', b.x, b.y - 275);
      ctx.restore();
    }
  }

  _renderAtomicEffect(ctx) {
    const fx = this.atomicFx;
    const t = fx.timer;
    const cx = this.centerX;
    const cy = this.groundY - 95;

    ctx.save();
    if (t < 0.35) {
      // Phase 1: Tụ cầu năng lượng nguyên tử + vòng quỹ đạo Atomic
      const p = t / 0.35;
      const r = 30 + p * 75;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#e040fb');
      grad.addColorStop(1, 'rgba(123, 31, 162, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Rotating atomic orbital rings
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI) / 3 + t * 8);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.45, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Phase 2: Bùng nổ cầu Atomic khổng lồ quét sạch 2 phía màn hình!
      const p = (t - 0.35) / (fx.duration - 0.35);
      const radius = 90 + Math.pow(p, 0.55) * 900;
      const alpha = Math.max(0, 1 - Math.pow(p, 1.4));

      // Glowing violet dome
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.35, `rgba(224, 64, 251, ${alpha * 0.88})`);
      grad.addColorStop(0.7, `rgba(106, 27, 154, ${alpha * 0.58})`);
      grad.addColorStop(1, 'rgba(74, 20, 140, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Bright outer atomic shockwave rings
      ctx.strokeStyle = `rgba(0, 229, 255, ${alpha})`;
      ctx.lineWidth = 8 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(240, 171, 252, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderSlashArcs(ctx) {
    for (const arc of this.slashArcs) {
      const p = arc.timer / arc.maxTimer;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 10 * p;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (arc.side === 1) {
        ctx.arc(arc.x, arc.y, 70, -0.75, 0.75);
      } else {
        ctx.arc(arc.x, arc.y, 70, Math.PI - 0.75, Math.PI + 0.75);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderTelegraphs(ctx) {
    for (const t of this.telegraphs) {
      const a = t.timer / t.maxTimer;
      const x = t.side === -1 ? 34 : this.W - 34;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ff3d00';
      ctx.beginPath();
      ctx.arc(x, this.groundY - 90, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', x, this.groundY - 89);
      ctx.restore();
    }
  }

  _renderParticles(ctx) {
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderPopups(ctx) {
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = `900 ${pop.size}px "Segoe UI", Tahoma, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  _emitHud() {
    if (!this.callbacks.onHudUpdate || !this.player) return;
    this.callbacks.onHudUpdate({
      stage: this.stageNum,
      isBoss: this.stageConfig.isBoss,
      wave: this.waveIndex + 1,
      totalWaves: this.stageConfig.waves.length || 1,
      gold: this.saveManager.data.gold,
      hearts: this.player.hearts,
      maxHearts: this.player.maxHearts,
      ki: this.player.ki,
      maxKi: this.player.maxKi,
      combo: this.player.combo,
      activeForm: this.player.activeForm,
      isKaioken: this.player.kaiokenTimer > 0,
    });
  }

  _emitSkills() {
    if (!this.callbacks.onSkillUpdate || !this.player) return;
    const up = this.saveManager.data.upgrades;
    const p = this.player;
    const atomicMaxCd = Math.max(4.5, SKILLS.atomic.cooldown - (up.skill_atomic || 0) * 0.7);
    const unlockedForms = getUnlockedForms(up);
    const nextForm = this._getNextTransformForm();
    this.callbacks.onSkillUpdate({
      ki: p.ki,
      skills: {
        atomic: {
          unlocked: true,
          cooldown: p.cooldowns.atomic,
          maxCooldown: atomicMaxCd,
          kiCost: SKILLS.atomic.kiCost,
          active: Boolean(this.atomicFx),
        },
        kaioken: {
          unlocked: (up.skill_kaioken || 0) > 0,
          cooldown: p.cooldowns.kaioken,
          maxCooldown: SKILLS.kaioken.cooldown,
          kiCost: SKILLS.kaioken.kiCost,
          active: p.kaiokenTimer > 0,
        },
        ssj1: {
          unlocked: unlockedForms.length > 0,
          cooldown: p.cooldowns.ssj1,
          maxCooldown: nextForm ? 3.5 : 5.5,
          kiCost: nextForm ? nextForm.kiCost : 30,
          active: Boolean(p.activeForm),
          maxedInStage: false,
          isSurge: unlockedForms.length > 0 && !nextForm,
          nextFormLabel: nextForm ? nextForm.shortName : (p.activeForm ? p.activeForm.shortName : 'SSJ 1'),
          ringColor: nextForm ? nextForm.auraColor : (p.activeForm ? p.activeForm.auraColor : '#FFD33D'),
          activeSplash: nextForm ? nextForm.splash : (p.activeForm ? p.activeForm.splash : 'assets/characters/goku/ssj1/splash.jpg'),
        },
      },
    });
  }
}
