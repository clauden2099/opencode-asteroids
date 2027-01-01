'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// -- Skins ------------------------------------------------------------------
const SKINS = [
  { name: 'Clásica', stroke: '#ffffff', flame: 'rgba(255, 130, 0, 0.85)', scale: 1, scoreMult: 1 },
  { name: 'Neón',    stroke: '#00ffff', flame: 'rgba(0, 255, 180, 0.9)', scale: 1, scoreMult: 1 },
  { name: 'Roja',    stroke: '#ff5a5a', flame: 'rgba(255, 220, 80, 0.9)', scale: 1, scoreMult: 1 },
  { name: 'Dorada',  stroke: '#ffd76a', flame: 'rgba(255, 120, 0, 0.9)', scale: 1, scoreMult: 1 },
  { name: 'Morada',  stroke: '#c84bff', flame: 'rgba(255, 120, 255, 0.9)', scale: 2, scoreMult: 2 },
];

const SKIN_STORAGE_KEY = 'asteroids_skin';
let skinIndex = 0;
{
  const saved = Number(localStorage.getItem(SKIN_STORAGE_KEY));
  if (Number.isInteger(saved) && saved >= 0 && saved < SKINS.length) skinIndex = saved;
}
const currentSkin = () => SKINS[skinIndex];
function cycleSkin() {
  skinIndex = (skinIndex + 1) % SKINS.length;
  try { localStorage.setItem(SKIN_STORAGE_KEY, String(skinIndex)); } catch (_) { /* ignore */ }
}

function scoreMultiplier() {
  return currentSkin().scoreMult || 1;
}

function addScore(points) {
  score += points * scoreMultiplier();
}
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.shield        = 0;
    this.tripleShot    = 0;
    this.dead          = false;
  }

  get scale() {
    return currentSkin().scale || 1;
  }

  get radius() {
    return 12 * this.scale;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260;  // px/s^2
    const DRAG   = 0.987;
    const thrust = THRUST * (this.speedBoost > 0 ? 2 : 1);

    if (keys['ArrowLeft']  || keys['KeyA']) this.angle -= ROT * dt;
    if (keys['ArrowRight'] || keys['KeyD']) this.angle += ROT * dt;

    this.thrusting = !!(keys['ArrowUp'] || keys['KeyW']);
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
    }

    if (keys['KeyS']) {
      const brake = Math.exp(-4 * dt);
      this.vx *= brake;
      this.vy *= brake;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21 * this.scale;
    const step = 22 * this.scale;
    const make = (d) => new Bullet(
      wrap(this.x + Math.cos(this.angle) * d, W),
      wrap(this.y + Math.sin(this.angle) * d, H),
      this.angle
    );
    if (this.tripleShot > 0) return [make(NOSE), make(NOSE + step), make(NOSE + step * 2)];
    return [make(NOSE)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = currentSkin();
    const s = this.scale;

    if (this.shield > 0) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = 'rgba(80, 220, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(80, 220, 255, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = skin.stroke;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo( 20 * s,  0);        // nariz
    ctx.lineTo(-12 * s, -9 * s);    // ala izquierda
    ctx.lineTo( -7 * s,  0);        // muesca trasera
    ctx.lineTo(-12 * s,  9 * s);    // ala derecha
    ctx.closePath();
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8 * s, -4 * s);
      ctx.lineTo(-8 * s - rand(6, 14) * s, 0);
      ctx.lineTo(-8 * s,  4 * s);
      ctx.strokeStyle = skin.flame;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// -- Power-up ---------------------------------------------------------------
class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = 14;
    this.ttl = 8;
    this.dead = false;
    this.bob = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.ttl -= dt;
    this.bob += dt * 3;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    if (this.ttl < 2 && Math.floor(this.ttl * 10) % 2 === 0) return;
    const color = this.type === 'shield' ? '#7f7' : this.type === 'triple' ? '#f7f' : '#4df';
    const label = this.type === 'shield' ? 'ESC' : this.type === 'triple' ? '3X' : 'VEL';
    ctx.save();
    ctx.translate(this.x, this.y + Math.sin(this.bob) * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
}

// -- ShootingStar ------------------------------------------------------------
class ShootingStar {
  constructor() {
    const side = randInt(0, 3);
    const margin = 30;
    if (side === 0) {
      this.x = -margin; this.y = rand(0, H);
      this.vx = rand(260, 360); this.vy = rand(-120, 120);
    } else if (side === 1) {
      this.x = W + margin; this.y = rand(0, H);
      this.vx = -rand(260, 360); this.vy = rand(-120, 120);
    } else if (side === 2) {
      this.x = rand(0, W); this.y = -margin;
      this.vx = rand(-120, 120); this.vy = rand(260, 360);
    } else {
      this.x = rand(0, W); this.y = H + margin;
      this.vx = rand(-120, 120); this.vy = -rand(260, 360);
    }
    this.radius = 14;
    this.ttl = rand(3.5, 5.5);
    this.dead = false;
    this.rot = rand(0, Math.PI * 2);
    this.rotSpeed = rand(-4, 4);
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.rotSpeed * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);

    const mag = Math.hypot(this.vx, this.vy) || 1;
    const tx = -this.vx / mag * 28;
    const ty = -this.vy / mag * 28;
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.rotate(this.rot);
    ctx.strokeStyle = '#ffd76a';
    ctx.fillStyle = 'rgba(255, 215, 100, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const spikes = 5;
    const outer = this.radius;
    const inner = this.radius * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps, shootingStars;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let shootingStarTimer;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship      = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  shootingStarTimer = rand(6, 10);
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  shootingStars = [];
  shootingStarTimer = rand(5, 9);
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  powerUps = [];
  shootingStars = [];
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

const POWER_UP_TYPES = ['speed', 'shield', 'triple'];

function trySpawnPowerUp(x, y) {
  const type = POWER_UP_TYPES[randInt(0, POWER_UP_TYPES.length - 1)];
  if (!powerUps.some(p => p.type === type) && Math.random() < 0.15) {
    powerUps.push(new PowerUp(x, y, type));
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));

  // Estrella fugaz: aparici?n ocasional
  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    shootingStars.push(new ShootingStar());
    shootingStarTimer = rand(8, 14);
  }
  shootingStars.forEach(s => s.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        addScore(POINTS[a.size]);
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        trySpawnPowerUp(a.x, a.y);
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Power-ups: mover, recoger y expirar
  powerUps.forEach(p => p.update(dt));
  for (const p of powerUps) {
    if (!p.dead && !ship.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed') ship.speedBoost = 5;
      else if (p.type === 'shield') ship.shield = 1;
      else if (p.type === 'triple') ship.tripleShot = 5;
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Estrella fugaz: colisiones
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!b.dead && !s.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        addScore(150);
        explode(s.x, s.y, 12);
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);
  shootingStars = shootingStars.filter(s => !s.dead);

  // Nave vs asteroide / estrella fugaz
  if (ship.invincible <= 0) {
    let shieldAbsorbed = false;
    const shieldSplits = [];
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (ship.shield > 0) {
          ship.shield--;
          a.dead = true;
          addScore(POINTS[a.size]);
          explode(a.x, a.y, a.size * 5);
          shieldSplits.push(...a.split());
          trySpawnPowerUp(a.x, a.y);
          shieldAbsorbed = true;
          break;
        } else {
          killShip();
          break;
        }
      }
    }
    if (shieldSplits.length || shieldAbsorbed) {
      asteroids = asteroids.filter(a => !a.dead).concat(shieldSplits);
    }
    if (state === 'playing' && !shieldAbsorbed) {
      for (const s of shootingStars) {
        if (!s.dead && dist(ship, s) < ship.radius + s.radius * 0.85) {
          if (ship.shield > 0) {
            ship.shield--;
            s.dead = true;
            addScore(150);
            explode(s.x, s.y, 12);
            shieldAbsorbed = true;
            break;
          } else {
            killShip();
            break;
          }
        }
      }
      if (shieldAbsorbed) shootingStars = shootingStars.filter(s => !s.dead);
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = currentSkin();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo( 9,  0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3,  0);
  ctx.lineTo(-6,  5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  if (ship && !ship.dead) {
    let hudY = 48;
    ctx.textAlign = 'left';
    ctx.font = '14px monospace';
    if (ship.speedBoost > 0) {
      ctx.fillStyle = '#4df';
      ctx.fillText(`VEL x2  ${ship.speedBoost.toFixed(1)}s`, 14, hudY);
      hudY += 18;
    }
    if (ship.tripleShot > 0) {
      ctx.fillStyle = '#f7f';
      ctx.fillText(`3X  ${ship.tripleShot.toFixed(1)}s`, 14, hudY);
      hudY += 18;
    }
    if (ship.shield > 0) {
      ctx.fillStyle = '#7f7';
      ctx.fillText('ESCUDO ACTIVO', 14, hudY);
      hudY += 18;
    }
    const mult = scoreMultiplier();
    if (mult > 1) {
      ctx.fillStyle = '#d8a6ff';
      ctx.fillText(`PUNTOS x${mult}`, 14, hudY);
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '12px monospace';
  ctx.fillText(`NAVE: ${currentSkin().name}  (C cambiar)`, 14, H - 12);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  powerUps.forEach(p => p.draw());
  shootingStars.forEach(s => s.draw());
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   -   ESPACIO PARA REINICIAR   -   C CAMBIAR NAVE`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
