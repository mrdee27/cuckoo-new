// Clockmaker's Apprentice player character with smooth procedural animations,
// responsive keyboard controls, physics, AABB collision detection, and dust particles.

import { clamp } from "../utils/helpers.js";

export class PlayerCharacter {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;

    // Floor & wall bounds aligned with the attic environment
    this.floorY = worldHeight - 28;
    this.leftWall = 36;
    this.rightWall = worldWidth - 36;

    // Character collision box (centered on x, bottom at y)
    this.width = 28;
    this.height = 56;
    this.x = worldWidth * 0.24;
    this.y = this.floorY;

    // Velocity & physics constants
    this.vx = 0;
    this.vy = 0;
    this.walkSpeed = 195;
    this.runSpeed = 325;
    this.accelGround = 1600;
    this.accelAir = 950;
    this.frictionGround = 1400;
    this.gravity = 1380;
    this.jumpForce = 540;
    this.maxFallSpeed = 760;

    // Platform collision boxes (low attic workbench/crates on edges)
    this.platforms = [
      { x: 42, baseX: 42, y: this.floorY - 46, w: 120, h: 12, phase: 0 },
      { x: worldWidth - 162, baseX: worldWidth - 162, y: this.floorY - 46, w: 120, h: 12, phase: Math.PI },
    ];

    // State & animation
    this.facing = 1; // 1 right, -1 left
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animState = "idle"; // idle | walk | run | jump | fall | interact | capture
    this.animTime = 0;
    this.interactTimer = 0;
    this.captureTimer = 0;
    this.runDustTimer = 0;
    this.dust = [];

    // Input state
    this.keys = {
      left: false,
      right: false,
      run: false,
      jumpHeld: false,
    };

    this.bindInput();
  }

  bindInput() {
    window.addEventListener("keydown", (event) => {
      if (event.code === "KeyA" || event.code === "ArrowLeft") this.keys.left = true;
      else if (event.code === "KeyD" || event.code === "ArrowRight") this.keys.right = true;
      else if (event.code === "ShiftLeft" || event.code === "ShiftRight") this.keys.run = true;
      else if (event.code === "KeyW" || event.code === "ArrowUp") {
        if (!this.keys.jumpHeld) this.jumpBufferTimer = 0.14;
        this.keys.jumpHeld = true;
      } else if (event.code === "KeyE" || event.code === "KeyF") {
        this.triggerInteract();
      }
    });

    window.addEventListener("keyup", (event) => {
      if (event.code === "KeyA" || event.code === "ArrowLeft") this.keys.left = false;
      else if (event.code === "KeyD" || event.code === "ArrowRight") this.keys.right = false;
      else if (event.code === "ShiftLeft" || event.code === "ShiftRight") this.keys.run = false;
      else if (event.code === "KeyW" || event.code === "ArrowUp") this.keys.jumpHeld = false;
    });
  }

  triggerInteract() {
    if (this.captureTimer > 0.1) return;
    this.interactTimer = 0.48;
    this.spawnDust(this.x + this.facing * 20, this.y - 26, 5, "#f2d594");
  }

  triggerCapture() {
    this.captureTimer = 0.42;
    this.spawnDust(this.x, this.y - 48, 8, "#f7e7be");
  }

  spawnDust(x, y, count = 4, color = "rgba(217, 176, 97, 0.55)") {
    for (let i = 0; i < count; i += 1) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 70,
        vy: -20 - Math.random() * 55,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        r: 2 + Math.random() * 3,
        color,
      });
    }
  }

  update(dt, active = true, movingPlatforms = false) {
    this.animTime += dt;

    // Move side platforms smoothly along brass rails when enabled (Level 2+)
    for (const plat of this.platforms) {
      if (movingPlatforms) {
        const offset = Math.sin(this.animTime * 1.1 + plat.phase) * 70;
        const nextX = clamp(plat.baseX + offset, 36, this.worldWidth - plat.w - 36);
        const dx = nextX - plat.x;
        plat.x = nextX;
        // Carry player horizontally when standing on a moving platform
        if (
          this.grounded &&
          Math.abs(this.y - plat.y) < 3 &&
          this.x + this.width / 2 > plat.x &&
          this.x - this.width / 2 < plat.x + plat.w
        ) {
          this.x = clamp(this.x + dx, this.leftWall + this.width / 2, this.rightWall - this.width / 2);
        }
      } else {
        plat.x = plat.baseX;
      }
    }

    // Update dust particles always
    for (let i = this.dust.length - 1; i >= 0; i -= 1) {
      const p = this.dust[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      if (p.life <= 0) this.dust.splice(i, 1);
    }

    if (!active) {
      this.animState = "idle";
      return;
    }

    if (this.interactTimer > 0) this.interactTimer = Math.max(0, this.interactTimer - dt);
    if (this.captureTimer > 0) this.captureTimer = Math.max(0, this.captureTimer - dt);
    if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const targetSpeed = this.keys.run ? this.runSpeed : this.walkSpeed;
    const accel = this.grounded ? this.accelGround : this.accelAir;

    if (moveDir !== 0) {
      this.facing = moveDir;
      this.vx += moveDir * accel * dt;
      this.vx = clamp(this.vx, -targetSpeed, targetSpeed);
    } else if (this.grounded) {
      const decel = this.frictionGround * dt;
      if (Math.abs(this.vx) <= decel) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * decel;
    } else {
      this.vx *= 0.985;
    }

    // Jump with coyote time & jump buffer
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -this.jumpForce;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.spawnDust(this.x, this.y, 6);
    }

    // Gravity
    this.vy = Math.min(this.maxFallSpeed, this.vy + this.gravity * dt);

    const prevY = this.y;
    const wasGrounded = this.grounded;

    // Horizontal movement & wall collision
    this.x += this.vx * dt;
    const halfW = this.width / 2;
    if (this.x - halfW < this.leftWall) {
      this.x = this.leftWall + halfW;
      this.vx = 0;
    } else if (this.x + halfW > this.rightWall) {
      this.x = this.rightWall - halfW;
      this.vx = 0;
    }

    // Vertical movement & one-way platform + floor collision
    this.y += this.vy * dt;
    this.grounded = false;

    if (this.vy >= 0) {
      for (const plat of this.platforms) {
        const withinX = this.x + halfW > plat.x && this.x - halfW < plat.x + plat.w;
        if (withinX && prevY <= plat.y + 4 && this.y >= plat.y) {
          this.y = plat.y;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    if (!this.grounded && this.y >= this.floorY) {
      this.y = this.floorY;
      this.vy = 0;
      this.grounded = true;
    }

    if (this.grounded) {
      this.coyoteTimer = 0.1;
      if (!wasGrounded) {
        this.spawnDust(this.x, this.y, 7);
      }
    }

    // Running dust trail
    if (this.grounded && Math.abs(this.vx) > this.walkSpeed * 1.1) {
      this.runDustTimer -= dt;
      if (this.runDustTimer <= 0) {
        this.runDustTimer = 0.11;
        this.spawnDust(this.x - this.facing * 8, this.y - 2, 2);
      }
    }

    // Select animation state with smooth priority
    if (this.captureTimer > 0) this.animState = "capture";
    else if (this.interactTimer > 0) this.animState = "interact";
    else if (!this.grounded) this.animState = this.vy < 0 ? "jump" : "fall";
    else if (Math.abs(this.vx) > this.walkSpeed * 1.08) this.animState = "run";
    else if (Math.abs(this.vx) > 12) this.animState = "walk";
    else this.animState = "idle";
  }

  render(ctx) {
    // Draw subtle attic floorboard strip & low side workbenches for grounding
    ctx.save();
    ctx.fillStyle = "#1a110b";
    ctx.fillRect(0, this.floorY, this.worldWidth, this.worldHeight - this.floorY);
    ctx.fillStyle = "rgba(217, 176, 97, 0.22)";
    ctx.fillRect(0, this.floorY, this.worldWidth, 2);

    for (const plat of this.platforms) {
      ctx.fillStyle = "#2b1c12";
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = "rgba(217, 176, 97, 0.24)";
      ctx.fillRect(plat.x, plat.y, plat.w, 2);
      // Legs
      ctx.fillStyle = "#1b110b";
      ctx.fillRect(plat.x + 8, plat.y + plat.h, 8, this.floorY - (plat.y + plat.h));
      ctx.fillRect(plat.x + plat.w - 16, plat.y + plat.h, 8, this.floorY - (plat.y + plat.h));
    }

    // Draw dust particles
    for (const p of this.dust) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.7;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Ground contact shadow (shrinks slightly as character jumps higher)
    const heightAboveFloor = Math.max(0, this.floorY - this.y);
    const shadowScale = clamp(1 - heightAboveFloor / 260, 0.35, 1);
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(this.x, this.floorY + 2, 18 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Character body transform
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    const t = this.animTime;
    const isMoving = this.animState === "walk" || this.animState === "run";
    const freq = this.animState === "run" ? 13 : 8;
    const stride = isMoving ? Math.sin(t * freq) : 0;
    const bob = isMoving ? Math.abs(Math.sin(t * freq)) * (this.animState === "run" ? 4 : 2.2) : Math.sin(t * 2.4) * 1.2;
    const lean = this.animState === "run" ? 0.16 : this.animState === "walk" ? 0.06 : 0;

    if (this.animState === "jump") ctx.scale(0.94, 1.06);
    else if (this.animState === "fall") ctx.scale(1.04, 0.96);

    ctx.rotate(lean);

    // Back leg
    ctx.strokeStyle = "#1f1814";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -18 - bob);
    ctx.lineTo(-4 - stride * 9, -2);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = "#2b211b";
    ctx.beginPath();
    ctx.moveTo(4, -18 - bob);
    ctx.lineTo(4 + stride * 9, -2);
    ctx.stroke();

    // Trailing scarf / coat tail
    const sway = this.animState === "fall" ? -10 : Math.sin(t * 6) * 2.5 - (isMoving ? 6 : 0);
    ctx.fillStyle = "#8c3b2d";
    ctx.beginPath();
    ctx.moveTo(-6, -38 - bob);
    ctx.quadraticCurveTo(-18 + sway * 0.5, -26 - bob, -20 + sway, -14 - bob);
    ctx.lineTo(-11 + sway * 0.6, -15 - bob);
    ctx.lineTo(-2, -32 - bob);
    ctx.closePath();
    ctx.fill();

    // Clockmaker apprentice coat / torso
    ctx.fillStyle = "#2c3d4f";
    ctx.strokeStyle = "#d9b061";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-10, -40 - bob, 20, 24, 6);
    ctx.fill();
    ctx.stroke();

    // Brass belt buckle
    ctx.fillStyle = "#f2d594";
    ctx.fillRect(-3, -24 - bob, 6, 4);

    // Head
    ctx.fillStyle = "#e6c3a1";
    ctx.beginPath();
    ctx.arc(0, -48 - bob, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye (periodic blink)
    const blinking = Math.sin(t * 0.9) > 0.985;
    ctx.fillStyle = "#1c120b";
    if (blinking) {
      ctx.fillRect(3, -49 - bob, 3, 1.2);
    } else {
      ctx.beginPath();
      ctx.arc(4.5, -49 - bob, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clockmaker's cap with brass goggles
    ctx.fillStyle = "#3a2518";
    ctx.beginPath();
    ctx.arc(0, -51 - bob, 10, Math.PI, 0);
    ctx.lineTo(13, -51 - bob);
    ctx.lineTo(-10, -51 - bob);
    ctx.closePath();
    ctx.fill();

    // Goggle rim (cool blue glass glint)
    ctx.fillStyle = "#6fa3bf";
    ctx.strokeStyle = "#d9b061";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(4.5, -54.5 - bob, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front arm & brass winding key prop
    let armAngle = stride * 0.5;
    if (this.animState === "jump" || this.animState === "fall") armAngle = -0.7;
    else if (this.animState === "interact") armAngle = -1.2;
    else if (this.animState === "capture") armAngle = -2.25;

    ctx.save();
    ctx.translate(4, -36 - bob);
    ctx.rotate(armAngle);
    ctx.strokeStyle = "#364c61";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, 8);
    ctx.stroke();

    // Brass winding key held during interact / capture
    if (this.animState === "interact" || this.animState === "capture") {
      ctx.strokeStyle = "#f2d594";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(10, 8);
      ctx.lineTo(22, 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(25, 8, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // Golden sparkle aura on capture
      if (this.animState === "capture") {
        const g = ctx.createRadialGradient(25, 8, 1, 25, 8, 18);
        g.addColorStop(0, "rgba(255, 240, 190, 0.85)");
        g.addColorStop(1, "rgba(217, 176, 97, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(25, 8, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.restore();
  }
}
