/**
 * Renderer3D — Real-Time Three.js 3D Cel-Shaded Anime Character & Flying Enemy Engine
 * - Articulated 3D Goku (đầu + tóc Saiyan 3D biến đổi theo 8 cấp Base/SSJ1/SSJ2/SSJ3/SSJ4/Red/Blue/UI,
 *   thân, vai, cánh tay, nắm đấm, chân, đai áo bay phấp phới) với chuyển động 3D thật:
 *   IDLE thở & thủ võ, PUNCH_LEFT / PUNCH_RIGHT xoay vai đấm thật, SKILL_CAST tụ chưởng Atomic,
 *   TRANSFORMING gồng sức mạnh, HURT lùi người, VICTORY!
 * - Quái 3D BAY LAO VÀO từ hai phía (nghiêng người kiểu Dragon Ball Z kèm luồng phản lực sau chân!)
 * - Boss Frieza 3D bay lơ lửng với đuôi uốn lượn & đòn lao tấn công!
 */

let THREE = null;

function createToonGradientMap(T) {
  const data = new Uint8Array([80, 155, 225, 255]);
  const tex = new T.DataTexture(data, 4, 1, T.RedFormat);
  tex.minFilter = T.NearestFilter;
  tex.magFilter = T.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function toonMat(T, color, gradientMap, emissive = 0x000000, emissiveIntensity = 0) {
  return new T.MeshToonMaterial({
    color,
    gradientMap,
    emissive,
    emissiveIntensity,
  });
}

function buildGoku3D(T, grad) {
  const root = new T.Group();

  const skinMat = toonMat(T, 0xffcfa3, grad);
  const giMat = toonMat(T, 0xff6200, grad);
  const shirtMat = toonMat(T, 0x10306b, grad);
  const bootMat = toonMat(T, 0x162d5c, grad);
  const redTrimMat = toonMat(T, 0xd92626, grad);
  const hairMat = toonMat(T, 0x151822, grad);
  const eyeMat = toonMat(T, 0x111111, grad);
  const whiteMat = toonMat(T, 0xffffff, grad);

  // Hips / Pelvis
  const hips = new T.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const pelvis = new T.Mesh(new T.BoxGeometry(0.46, 0.24, 0.28), giMat);
  hips.add(pelvis);

  // Belt + fluttering sash
  const belt = new T.Mesh(new T.BoxGeometry(0.50, 0.14, 0.32), shirtMat);
  belt.position.y = 0.12;
  hips.add(belt);

  const sashGroup = new T.Group();
  sashGroup.position.set(0.14, 0.08, 0.16);
  const sash1 = new T.Mesh(new T.BoxGeometry(0.08, 0.36, 0.04), shirtMat);
  sash1.position.y = -0.18;
  sashGroup.add(sash1);
  hips.add(sashGroup);

  // Torso
  const torso = new T.Group();
  torso.position.y = 0.18;
  hips.add(torso);

  const chest = new T.Mesh(new T.BoxGeometry(0.54, 0.56, 0.30), giMat);
  chest.position.y = 0.28;
  torso.add(chest);

  const undershirt = new T.Mesh(new T.BoxGeometry(0.32, 0.28, 0.32), shirtMat);
  undershirt.position.set(0, 0.42, 0.01);
  torso.add(undershirt);

  // Head + Face + Iconic 3D Spiky Saiyan Hair
  const headGroup = new T.Group();
  headGroup.position.y = 0.64;
  torso.add(headGroup);

  const head = new T.Mesh(new T.SphereGeometry(0.24, 16, 14), skinMat);
  head.scale.set(0.95, 1.06, 0.96);
  head.position.y = 0.18;
  headGroup.add(head);

  // Eyes
  const eyeL = new T.Mesh(new T.BoxGeometry(0.07, 0.045, 0.04), whiteMat);
  eyeL.position.set(-0.08, 0.20, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  headGroup.add(eyeL, eyeR);

  const pupilL = new T.Mesh(new T.BoxGeometry(0.036, 0.036, 0.05), eyeMat);
  pupilL.position.set(-0.08, 0.20, 0.215);
  const pupilR = pupilL.clone();
  pupilR.position.x = 0.08;
  headGroup.add(pupilL, pupilR);

  // Sculpted 3D Saiyan Hair Group
  const hairGroup = new T.Group();
  hairGroup.position.set(0, 0.28, -0.02);
  headGroup.add(hairGroup);

  const hairCrown = new T.Mesh(new T.SphereGeometry(0.245, 14, 12), hairMat);
  hairGroup.add(hairCrown);

  const spikeConfigs = [
    [0, 0.30, -0.02, 0.14, 0.42, 0, 0, 0],
    [-0.22, 0.22, -0.04, 0.12, 0.38, 0, 0, 0.65],
    [0.22, 0.22, -0.04, 0.12, 0.38, 0, 0, -0.65],
    [-0.28, 0.04, -0.04, 0.11, 0.34, 0, 0, 1.15],
    [0.28, 0.04, -0.04, 0.11, 0.34, 0, 0, -1.15],
    [-0.12, 0.28, 0.10, 0.10, 0.32, 0.35, 0, 0.3],
    [0.12, 0.28, 0.10, 0.10, 0.32, 0.35, 0, -0.3],
    [0, 0.14, -0.22, 0.13, 0.36, -0.75, 0, 0],
  ];
  for (const [x, y, z, r, h, rx, ry, rz] of spikeConfigs) {
    const spike = new T.Mesh(new T.ConeGeometry(r, h, 6), hairMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, ry, rz);
    hairGroup.add(spike);
  }

  // Extra SSJ3 long hair mane (hidden unless SSJ3)
  const ssj3Mane = new T.Mesh(new T.ConeGeometry(0.28, 1.05, 7), hairMat);
  ssj3Mane.position.set(0, -0.36, -0.22);
  ssj3Mane.rotation.x = Math.PI + 0.25;
  ssj3Mane.visible = false;
  hairGroup.add(ssj3Mane);

  // Arms helper
  function makeArm(sign) {
    const shoulder = new T.Group();
    shoulder.position.set(sign * 0.36, 0.48, 0);
    torso.add(shoulder);

    const sleeve = new T.Mesh(new T.SphereGeometry(0.13, 10, 10), giMat);
    shoulder.add(sleeve);

    const upper = new T.Mesh(new T.CylinderGeometry(0.088, 0.078, 0.34, 10), skinMat);
    upper.position.y = -0.18;
    shoulder.add(upper);

    const elbow = new T.Group();
    elbow.position.y = -0.35;
    shoulder.add(elbow);

    const forearm = new T.Mesh(new T.CylinderGeometry(0.076, 0.068, 0.30, 10), skinMat);
    forearm.position.y = -0.14;
    elbow.add(forearm);

    const wrist = new T.Mesh(new T.CylinderGeometry(0.078, 0.078, 0.11, 10), shirtMat);
    wrist.position.y = -0.22;
    elbow.add(wrist);

    const fist = new T.Mesh(new T.SphereGeometry(0.095, 10, 10), skinMat);
    fist.position.y = -0.32;
    elbow.add(fist);

    return { shoulder, elbow, fist };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs helper
  function makeLeg(sign) {
    const hip = new T.Group();
    hip.position.set(sign * 0.15, -0.10, 0);
    hips.add(hip);

    const thigh = new T.Mesh(new T.CylinderGeometry(0.12, 0.105, 0.44, 10), giMat);
    thigh.position.y = -0.22;
    hip.add(thigh);

    const knee = new T.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const shin = new T.Mesh(new T.CylinderGeometry(0.095, 0.085, 0.38, 10), bootMat);
    shin.position.y = -0.19;
    knee.add(shin);

    const trim = new T.Mesh(new T.CylinderGeometry(0.10, 0.10, 0.05, 10), redTrimMat);
    trim.position.y = -0.02;
    knee.add(trim);

    const foot = new T.Mesh(new T.BoxGeometry(0.14, 0.10, 0.24), bootMat);
    foot.position.set(0, -0.41, 0.05);
    knee.add(foot);

    return { hip, knee };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // 3D Energy Aura Shell & Atomic Charge Orb
  const auraMat = new T.MeshBasicMaterial({
    color: 0xffd33d,
    transparent: true,
    opacity: 0.0,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const auraMesh = new T.Mesh(new T.ConeGeometry(0.95, 2.35, 14, 1, true), auraMat);
  auraMesh.position.y = 1.15;
  root.add(auraMesh);

  const atomicOrbMat = new T.MeshBasicMaterial({
    color: 0xe040fb,
    transparent: true,
    opacity: 0.92,
  });
  const atomicOrb = new T.Mesh(new T.SphereGeometry(0.32, 16, 16), atomicOrbMat);
  atomicOrb.position.set(0, 1.35, 0.55);
  atomicOrb.visible = false;
  root.add(atomicOrb);

  return {
    root,
    hips,
    torso,
    headGroup,
    hairGroup,
    ssj3Mane,
    sashGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraMesh,
    auraMat,
    atomicOrb,
    mats: { hairMat, eyeMat, chestMat: giMat, skinMat },
  };
}

function buildFlyingEnemy3D(T, grad, typeId) {
  const root = new T.Group();

  const suitColor =
    typeId === 'frieza_elite' ? 0xc62828 : typeId === 'saibaman' ? 0x558b2f : 0x4527a0;
  const armorColor =
    typeId === 'frieza_elite' ? 0xffc928 : typeId === 'saibaman' ? 0x9ccc65 : 0xe0d6c2;
  const glowColor =
    typeId === 'frieza_elite' ? 0xff5252 : typeId === 'saibaman' ? 0x76ff03 : 0x35d7ff;

  const suitMat = toonMat(T, suitColor, grad);
  const armorMat = toonMat(T, armorColor, grad);
  const visorMat = toonMat(T, 0x1d4ed8, grad);
  const skinMat = toonMat(T, typeId === 'saibaman' ? 0x8bc34a : 0xffccb3, grad);

  // Flight pivot (tilted forward horizontally in Dragon Ball Z flying dash!)
  const body = new T.Group();
  body.position.y = 1.25;
  root.add(body);

  const torso = new T.Mesh(new T.BoxGeometry(0.46, 0.52, 0.28), armorMat);
  body.add(torso);

  // Shoulder pads (Saiyan/Frieza armor)
  const padL = new T.Mesh(new T.BoxGeometry(0.24, 0.08, 0.30), armorMat);
  padL.position.set(-0.34, 0.22, 0);
  padL.rotation.z = 0.22;
  const padR = padL.clone();
  padR.position.x = 0.34;
  padR.rotation.z = -0.22;
  body.add(padL, padR);

  // Head + Helmet
  const head = new T.Mesh(new T.SphereGeometry(0.22, 12, 12), skinMat);
  head.position.y = 0.42;
  body.add(head);

  const helmet = new T.Mesh(new T.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), visorMat);
  helmet.position.y = 0.44;
  body.add(helmet);

  // Arms swept back / forward for flying charge
  const armL = new T.Mesh(new T.CylinderGeometry(0.075, 0.065, 0.52, 8), suitMat);
  armL.position.set(-0.30, 0.05, 0.16);
  armL.rotation.x = -1.1;
  const armR = new T.Mesh(new T.CylinderGeometry(0.075, 0.065, 0.52, 8), suitMat);
  armR.position.set(0.30, 0.05, -0.14);
  armR.rotation.x = 0.85;
  body.add(armL, armR);

  // Legs trailing backward in flight
  const legL = new T.Mesh(new T.CylinderGeometry(0.09, 0.075, 0.68, 8), suitMat);
  legL.position.set(-0.12, -0.52, -0.06);
  legL.rotation.x = 0.22;
  const legR = legL.clone();
  legR.position.x = 0.12;
  legR.rotation.x = -0.15;
  body.add(legL, legR);

  // Glowing 3D Flight Jet Trail behind boots!
  const jetMat = new T.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const jet = new T.Mesh(new T.ConeGeometry(0.24, 1.15, 10), jetMat);
  jet.position.set(0, -1.15, 0);
  jet.rotation.x = Math.PI;
  body.add(jet);

  return { root, body, jet };
}

function buildBossFrieza3D(T, grad) {
  const root = new T.Group();
  const whiteMat = toonMat(T, 0xf3f4f6, grad);
  const purpleMat = toonMat(T, 0x7e22ce, grad, 0x581c87, 0.25);
  const eyeMat = toonMat(T, 0xff1744, grad, 0xff1744, 0.6);

  const body = new T.Group();
  body.position.y = 1.45;
  root.add(body);

  const torso = new T.Mesh(new T.CylinderGeometry(0.28, 0.22, 0.72, 12), whiteMat);
  body.add(torso);

  const chestGem = new T.Mesh(new T.SphereGeometry(0.18, 12, 10), purpleMat);
  chestGem.scale.set(1.2, 0.85, 0.65);
  chestGem.position.set(0, 0.14, 0.18);
  body.add(chestGem);

  const head = new T.Mesh(new T.SphereGeometry(0.26, 14, 14), whiteMat);
  head.position.y = 0.56;
  body.add(head);

  const crownGem = new T.Mesh(new T.SphereGeometry(0.21, 12, 10), purpleMat);
  crownGem.scale.set(0.95, 0.8, 1.0);
  crownGem.position.y = 0.70;
  body.add(crownGem);

  const eyeL = new T.Mesh(new T.BoxGeometry(0.075, 0.035, 0.04), eyeMat);
  eyeL.position.set(-0.09, 0.56, 0.23);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  body.add(eyeL, eyeR);

  // Arms
  const armL = new T.Mesh(new T.CylinderGeometry(0.08, 0.065, 0.64, 10), whiteMat);
  armL.position.set(-0.36, 0.12, 0.1);
  armL.rotation.z = 0.45;
  const armR = armL.clone();
  armR.position.x = 0.36;
  armR.rotation.z = -0.45;
  body.add(armL, armR);

  // Legs
  const legL = new T.Mesh(new T.CylinderGeometry(0.10, 0.075, 0.76, 10), whiteMat);
  legL.position.set(-0.14, -0.68, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  body.add(legL, legR);

  // Curling Tail
  const tail = new T.Group();
  tail.position.set(0, -0.25, -0.22);
  const t1 = new T.Mesh(new T.CylinderGeometry(0.055, 0.045, 0.9, 8), whiteMat);
  t1.rotation.x = -1.1;
  t1.position.set(0, -0.15, -0.38);
  tail.add(t1);
  body.add(tail);

  root.scale.setScalar(1.22);
  return { root, body, armL, armR, tail };
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ready = false;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.grad = null;
    this.goku = null;
    this.bossMesh = null;
    this.enemyMeshes = new Map();
    this.knockbacks = []; // Flying spun-back enemies after punch!
    this.currentFormId = 'base';
  }

  async init() {
    if (!this.canvas) return false;
    try {
      THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
      this.scene = new THREE.Scene();

      // Orthographic-feel low-FOV perspective camera aligned 1:1 with 1280x720 2D battlefield
      this.camera = new THREE.PerspectiveCamera(34, 1280 / 720, 0.1, 100);
      this.camera.position.set(0, 2.35, 11.4);
      this.camera.lookAt(0, 1.55, 0);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setSize(1280, 720, false);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setClearColor(0x000000, 0);

      // Anime 3-point Cel-Shading Lighting (Key Sun + Cool Rim + Warm Bounce)
      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x92400e, 0.95);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
      sun.position.set(4, 9, 7);
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x35d7ff, 0.85);
      rim.position.set(-6, 5, -5);
      this.scene.add(rim);

      this.grad = createToonGradientMap(THREE);
      this.goku = buildGoku3D(THREE, this.grad);
      this.goku.root.scale.setScalar(1.26);
      this.scene.add(this.goku.root);

      this.bossMesh = buildBossFrieza3D(THREE, this.grad);
      this.bossMesh.root.visible = false;
      this.scene.add(this.bossMesh.root);

      this.ready = true;
      return true;
    } catch (err) {
      console.warn('Three.js 3D renderer unavailable, falling back to 2D:', err);
      this.ready = false;
      return false;
    }
  }

  // Convert 2D canvas X (0..1280) to 3D world X (-6.4..+6.4)
  _toWorldX(px) {
    return ((px - 640) / 640) * 6.4;
  }

  _applyGokuForm(formObj) {
    const fId = formObj ? formObj.id : 'base';
    if (fId === this.currentFormId) return;
    this.currentFormId = fId;

    const { hairMat, eyeMat, chestMat } = this.goku.mats;
    const colorMap = {
      base: { hair: 0x151822, em: 0x000000, emI: 0, eye: 0x111111, chest: 0xff6200, aura: 0x35d7ff },
      ssj1: { hair: 0xffd700, em: 0xffb300, emI: 0.35, eye: 0x00e5ff, chest: 0xff6d00, aura: 0xffd33d },
      ssj2: { hair: 0xffe854, em: 0xffd33d, emI: 0.50, eye: 0x35d7ff, chest: 0xff6d00, aura: 0xffe854 },
      ssj3: { hair: 0xffc400, em: 0xff9100, emI: 0.55, eye: 0x00e5ff, chest: 0xff6d00, aura: 0xffae00 },
      ssj4: { hair: 0x18131d, em: 0x450a0a, emI: 0.25, eye: 0xffd33d, chest: 0xb91c1c, aura: 0xff4967 },
      ssg:  { hair: 0xff2a54, em: 0xff1744, emI: 0.55, eye: 0xff5252, chest: 0xff5500, aura: 0xff2a54 },
      ssb:  { hair: 0x35d7ff, em: 0x00b0ff, emI: 0.60, eye: 0x35d7ff, chest: 0xff6200, aura: 0x35d7ff },
      ui:   { hair: 0xf0f7ff, em: 0xbae6fd, emI: 0.70, eye: 0xe2e8f0, chest: 0xff6d00, aura: 0xe2f1ff },
    };
    const c = colorMap[fId] || colorMap.base;
    hairMat.color.setHex(c.hair);
    hairMat.emissive.setHex(c.em);
    hairMat.emissiveIntensity = c.emI;
    eyeMat.color.setHex(c.eye);
    chestMat.color.setHex(c.chest);
    this.goku.auraMat.color.setHex(c.aura);
    this.goku.ssj3Mane.visible = fId === 'ssj3';
  }

  spawnEnemyKnockback(enemy) {
    if (!this.ready) return;
    const meshObj = this.enemyMeshes.get(enemy);
    if (!meshObj) return;
    this.enemyMeshes.delete(enemy);
    this.knockbacks.push({
      mesh: meshObj,
      vx: enemy.side * 14,
      vy: 4.5,
      spin: enemy.side * 16,
      life: 0.38,
    });
  }

  clearAll() {
    if (!this.ready) return;
    for (const obj of this.enemyMeshes.values()) this.scene.remove(obj.root);
    this.enemyMeshes.clear();
    for (const kb of this.knockbacks) this.scene.remove(kb.mesh.root);
    this.knockbacks = [];
    if (this.bossMesh) this.bossMesh.root.visible = false;
  }

  syncAndRender(engine, dt) {
    if (!this.ready || !engine.player) return;

    const p = engine.player;
    const t = performance.now() * 0.001;
    const g = this.goku;

    this._applyGokuForm(p.activeForm);

    // Camera zoom-punch synced with 2D engine
    this.camera.position.z = 11.4 / Math.max(1, engine.cameraZoom || 1);

    // 1. Animate 3D Goku (ALWAYS anchored at x = 0 center!)
    const targetYaw = p.facing === 1 ? Math.PI * 0.44 : -Math.PI * 0.44;
    g.root.rotation.y += (targetYaw - g.root.rotation.y) * Math.min(1, dt * 22);
    g.root.position.set(0, 0, 0);

    // Default martial arts fighting stance
    const breath = Math.sin(t * 4.5);
    g.hips.position.y = 1.02 + breath * 0.03;
    g.torso.rotation.set(0.06, 0, 0);
    g.headGroup.rotation.set(-0.04, 0, 0);
    g.sashGroup.rotation.z = Math.sin(t * 7) * 0.25;
    g.leftLeg.hip.rotation.set(-0.18, 0, 0.14);
    g.leftLeg.knee.rotation.set(0.28, 0, 0);
    g.rightLeg.hip.rotation.set(0.18, 0, -0.14);
    g.rightLeg.knee.rotation.set(0.16, 0, 0);

    // Guard fists up!
    g.leftArm.shoulder.rotation.set(-0.95 + breath * 0.08, 0, 0.22);
    g.leftArm.elbow.rotation.set(-1.35, 0, 0);
    g.rightArm.shoulder.rotation.set(-0.75 - breath * 0.08, 0, -0.24);
    g.rightArm.elbow.rotation.set(-1.45, 0, 0);

    // Punch 3D animation (real torso twist + shoulder drive + extended fist!)
    if (p.punchAnimTimer > 0) {
      const prog = 1 - p.punchAnimTimer / 0.22;
      const snap = Math.sin(Math.min(1, prog) * Math.PI);
      g.torso.rotation.y = snap * 0.55;
      g.torso.rotation.x = 0.18 * snap;
      g.root.position.x = p.facing * snap * 0.45;
      // Lead right arm punches straight out!
      g.rightArm.shoulder.rotation.set(-1.55 * snap - 0.5, 0, -0.1);
      g.rightArm.elbow.rotation.set(-0.08, 0, 0);
      // Rear left arm pulls back
      g.leftArm.shoulder.rotation.set(0.55 * snap, 0, 0.35);
      g.leftArm.elbow.rotation.set(-1.7, 0, 0);
    }

    // Hurt stagger
    if (p.hurtTimer > 0) {
      g.torso.rotation.x = -0.42;
      g.headGroup.rotation.x = -0.3;
    }

    // Atomic Skill Cast (Levitates, charges 3D violet orb, thrusts arms outward!)
    if (engine.atomicFx) {
      const at = engine.atomicFx.timer;
      g.hips.position.y = 1.32 + Math.sin(t * 14) * 0.05;
      if (at < 0.35) {
        g.atomicOrb.visible = true;
        const sc = 0.6 + (at / 0.35) * 1.4;
        g.atomicOrb.scale.setScalar(sc);
        g.leftArm.shoulder.rotation.set(-1.3, 0.45, 0);
        g.rightArm.shoulder.rotation.set(-1.3, -0.45, 0);
        g.leftArm.elbow.rotation.set(-0.5, 0, 0);
        g.rightArm.elbow.rotation.set(-0.5, 0, 0);
      } else {
        g.atomicOrb.visible = false;
        g.leftArm.shoulder.rotation.set(-1.4, -0.9, 0.6);
        g.rightArm.shoulder.rotation.set(-1.4, 0.9, -0.6);
        g.leftArm.elbow.rotation.set(-0.1, 0, 0);
        g.rightArm.elbow.rotation.set(-0.1, 0, 0);
      }
    } else {
      g.atomicOrb.visible = false;
    }

    // Aura shell visibility
    if (p.activeForm || p.kaiokenTimer > 0 || engine.atomicFx) {
      g.auraMat.opacity = 0.24 + Math.sin(t * 18) * 0.08;
      g.auraMesh.rotation.y = t * 4.5;
      g.auraMesh.scale.set(1 + Math.sin(t * 15) * 0.06, 1, 1 + Math.cos(t * 15) * 0.06);
      if (engine.atomicFx) g.auraMat.color.setHex(0xe040fb);
      else if (p.activeForm) g.auraMat.color.setHex(parseInt(p.activeForm.auraColor.replace('#', ''), 16));
      else g.auraMat.color.setHex(0xff4967);
    } else {
      g.auraMat.opacity = 0;
    }

    // 2. Sync & Animate 3D FLYING ENEMIES (bay lao thẳng vào Goku!)
    const activeSet = new Set(engine.enemies);
    for (const [enemy, obj] of this.enemyMeshes.entries()) {
      if (!activeSet.has(enemy)) {
        this.scene.remove(obj.root);
        this.enemyMeshes.delete(enemy);
      }
    }

    for (const enemy of engine.enemies) {
      let obj = this.enemyMeshes.get(enemy);
      if (!obj) {
        obj = buildFlyingEnemy3D(THREE, this.grad, enemy.def.id);
        obj.root.scale.setScalar(1.08 * enemy.def.scale);
        this.scene.add(obj.root);
        this.enemyMeshes.set(enemy, obj);
      }
      const wx = this._toWorldX(enemy.x);
      // Swooping flight altitude curve (high at edges, diving smoothly toward Goku!)
      const distRatio = Math.min(1, Math.abs(enemy.x - 640) / 640);
      const flightY = 0.22 + distRatio * 0.85 + Math.sin(t * 9 + enemy.bobPhase) * 0.14;
      obj.root.position.set(wx, flightY, 0);
      // Face toward Goku & tilt forward horizontally in DBZ flying dash!
      obj.root.rotation.y = enemy.side === 1 ? -Math.PI * 0.5 : Math.PI * 0.5;
      obj.body.rotation.x = 0.68; // Nghiêng người bay lao tới!
      obj.jet.scale.y = 0.85 + Math.sin(t * 28 + enemy.bobPhase) * 0.28;
    }

    // Knockback flying enemies spinning out
    for (let i = this.knockbacks.length - 1; i >= 0; i--) {
      const kb = this.knockbacks[i];
      kb.life -= dt;
      kb.mesh.root.position.x += kb.vx * dt;
      kb.mesh.root.position.y += kb.vy * dt;
      kb.mesh.root.rotation.z += kb.spin * dt;
      if (kb.life <= 0) {
        this.scene.remove(kb.mesh.root);
        this.knockbacks.splice(i, 1);
      }
    }

    // 3. Sync 3D Boss Frieza
    if (engine.boss && engine.boss.state !== 'defeated') {
      const b = engine.boss;
      this.bossMesh.root.visible = true;
      this.bossMesh.root.position.set(this._toWorldX(b.x), 0.35 + Math.sin(t * 4) * 0.18, 0);
      this.bossMesh.root.rotation.y = b.side === 1 ? -Math.PI * 0.48 : Math.PI * 0.48;
      this.bossMesh.tail.rotation.y = Math.sin(t * 6) * 0.45;
      if (b.state === 'warning') {
        this.bossMesh.armL.rotation.x = -1.2;
        this.bossMesh.armR.rotation.x = -1.2;
      } else if (b.state === 'attack') {
        this.bossMesh.body.rotation.x = 0.55;
      } else {
        this.bossMesh.body.rotation.x = 0;
        this.bossMesh.armL.rotation.x = 0;
        this.bossMesh.armR.rotation.x = 0;
      }
    } else if (this.bossMesh) {
      this.bossMesh.root.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
