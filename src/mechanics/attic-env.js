// Detailed layered 2D clockmaker attic environment with parallax,
// arched windows, wooden shelves, hanging props, dust particles, and atmospheric lighting.

export class AtticEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.pointerX = 0; // normalized -1..1
    this.pointerY = 0; // normalized -1..1
    this.smoothX = 0;
    this.smoothY = 0;

    this.dust = this.createDust(64);
    this.hangingWeights = [
      { x: 0.08, len: 135, phase: 0.3, speed: 0.9, r: 9 },
      { x: 0.13, len: 185, phase: 1.4, speed: 0.72, r: 12 },
      { x: 0.87, len: 165, phase: 2.1, speed: 0.82, r: 11 },
      { x: 0.92, len: 125, phase: 0.8, speed: 1.05, r: 8 },
    ];
  }

  createDust(count) {
    const motes = [];
    for (let i = 0; i < count; i += 1) {
      const depth = 0.25 + Math.random() * 0.75; // parallax & size factor
      motes.push({
        x: Math.random(),
        y: Math.random(),
        depth,
        r: 0.7 + depth * 1.9,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.006 - Math.random() * 0.016,
        alpha: 0.14 + Math.random() * 0.36,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    return motes;
  }

  setPointer(normX, normY) {
    this.pointerX = Math.max(-1, Math.min(1, normX));
    this.pointerY = Math.max(-1, Math.min(1, normY));
  }

  update(dt, pendulumAngle = 0) {
    this.time += dt;
    // Blend subtle pointer parallax with gentle pendulum-driven drift
    const targetX = this.pointerX * 0.65 + pendulumAngle * 0.25;
    const targetY = this.pointerY * 0.45;
    const lerp = Math.min(1, dt * 4.5);
    this.smoothX += (targetX - this.smoothX) * lerp;
    this.smoothY += (targetY - this.smoothY) * lerp;

    for (const m of this.dust) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.03) {
        m.y = 1.03;
        m.x = Math.random();
      }
      if (m.x < -0.03) m.x = 1.03;
      if (m.x > 1.03) m.x = -0.03;
    }
  }

  drawWoodWallAndBeams(ctx, w, h, px, py) {
    // Subtle vertical walnut plank lines
    ctx.save();
    ctx.translate(px * 6, py * 3);
    ctx.strokeStyle = "rgba(10, 6, 3, 0.32)";
    ctx.lineWidth = 2;
    const plankW = 54;
    for (let x = -plankW; x < w + plankW; x += plankW) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();

      // Subtle warm highlight edge on each plank
      ctx.strokeStyle = "rgba(217, 176, 97, 0.025)";
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 2, h);
      ctx.stroke();
      ctx.strokeStyle = "rgba(10, 6, 3, 0.32)";
    }

    // Sloped attic roof beams (left & right rafters)
    ctx.fillStyle = "rgba(18, 11, 7, 0.82)";
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(w * 0.28, 0);
    ctx.lineTo(-40, h * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w + 40, 0);
    ctx.lineTo(w * 0.72, 0);
    ctx.lineTo(w + 40, h * 0.36);
    ctx.closePath();
    ctx.fill();

    // Horizontal ceiling tie-beam
    ctx.fillStyle = "#160e09";
    ctx.fillRect(-30, 0, w + 60, 26);
    ctx.fillStyle = "rgba(217, 176, 97, 0.08)";
    ctx.fillRect(-30, 24, w + 60, 2);

    ctx.restore();
  }

  drawArchedWindow(ctx, cx, cy, winW, winH, side) {
    ctx.save();
    ctx.translate(cx, cy);

    const archR = winW / 2;
    const rectH = winH - archR;

    // Window cutout clip path
    ctx.beginPath();
    ctx.arc(0, -rectH / 2, archR, Math.PI, 0, false);
    ctx.lineTo(archR, rectH / 2 + archR * 0.5);
    ctx.lineTo(-archR, rectH / 2 + archR * 0.5);
    ctx.closePath();

    // Twilight sky inside window
    const sky = ctx.createLinearGradient(0, -winH / 2, 0, winH / 2);
    sky.addColorStop(0, "#102033");
    sky.addColorStop(0.55, "#1f354d");
    sky.addColorStop(1, "#354d61");
    ctx.fillStyle = sky;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Soft drifting cloud wisps
    const drift = ((this.time * 4) % (winW * 1.8)) - winW * 0.9;
    ctx.fillStyle = "rgba(180, 210, 232, 0.1)";
    ctx.beginPath();
    ctx.ellipse(drift * 0.6, -winH * 0.12, winW * 0.55, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-drift * 0.4 + 14, winH * 0.06, winW * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pale moon / glow on left window
    if (side < 0) {
      const moon = ctx.createRadialGradient(-archR * 0.28, -winH * 0.16, 2, -archR * 0.28, -winH * 0.16, 34);
      moon.addColorStop(0, "rgba(235, 244, 255, 0.62)");
      moon.addColorStop(0.4, "rgba(160, 200, 230, 0.2)");
      moon.addColorStop(1, "rgba(160, 200, 230, 0)");
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(-archR * 0.28, -winH * 0.16, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Window mullions (crossbars)
    ctx.strokeStyle = "#17100b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -winH / 2 - 4);
    ctx.lineTo(0, winH / 2 + 10);
    ctx.moveTo(-archR, -winH * 0.06);
    ctx.lineTo(archR, -winH * 0.06);
    ctx.moveTo(-archR, winH * 0.2);
    ctx.lineTo(archR, winH * 0.2);
    ctx.stroke();

    ctx.restore();

    // Outer wooden frame
    ctx.strokeStyle = "#2b1c12";
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.strokeStyle = "rgba(111, 163, 191, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Window sill
    ctx.fillStyle = "#24170f";
    ctx.fillRect(-archR - 10, rectH / 2 + archR * 0.5 - 2, winW + 20, 10);
    ctx.fillStyle = "rgba(217, 176, 97, 0.1)";
    ctx.fillRect(-archR - 10, rectH / 2 + archR * 0.5 - 2, winW + 20, 2);

    ctx.restore();

    // Diagonal moonlight shaft into attic
    ctx.save();
    const beamDir = side < 0 ? 1 : -1;
    const beamGrad = ctx.createLinearGradient(cx, cy - 30, cx + beamDir * 280, cy + 280);
    beamGrad.addColorStop(0, "rgba(130, 180, 215, 0.11)");
    beamGrad.addColorStop(0.6, "rgba(111, 163, 191, 0.04)");
    beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx - archR * 0.85, cy - winH * 0.25);
    ctx.lineTo(cx + archR * 0.85, cy - winH * 0.25);
    ctx.lineTo(cx + beamDir * 310 + archR * 1.4, cy + 320);
    ctx.lineTo(cx + beamDir * 170 - archR * 1.1, cy + 320);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawShelf(ctx, x, y, width, props) {
    // Shelf bracket shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(x, y + 8, width, 6);

    // Corbel brackets
    ctx.fillStyle = "#1c120b";
    ctx.fillRect(x + 12, y + 8, 8, 18);
    ctx.fillRect(x + width - 20, y + 8, 8, 18);

    // Wooden plank
    ctx.fillStyle = "#2d1d13";
    ctx.fillRect(x, y, width, 9);
    ctx.fillStyle = "rgba(217, 176, 97, 0.18)";
    ctx.fillRect(x, y, width, 1.5);

    // Clockmaker props resting on shelf
    for (const p of props) {
      const px = x + p.offset;
      ctx.save();
      if (p.type === "books") {
        const colors = ["#3b2016", "#23303d", "#4a331d"];
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(px + i * 9, y - (24 + (i % 2) * 5), 8, 24 + (i % 2) * 5);
          ctx.fillStyle = "rgba(217, 176, 97, 0.28)";
          ctx.fillRect(px + i * 9 + 1, y - 16, 6, 1.5);
        }
      } else if (p.type === "belljar") {
        // Glass dome over tiny brass gear/clock
        ctx.fillStyle = "rgba(217, 176, 97, 0.32)";
        ctx.fillRect(px + 5, y - 14, 12, 14);
        ctx.strokeStyle = "rgba(180, 215, 235, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px + 11, y - 14, 11, Math.PI, 0);
        ctx.lineTo(px + 22, y);
        ctx.lineTo(px, y);
        ctx.closePath();
        ctx.fillStyle = "rgba(140, 190, 220, 0.08)";
        ctx.fill();
        ctx.stroke();
      } else if (p.type === "oilcan") {
        ctx.fillStyle = "#8c6239";
        ctx.beginPath();
        ctx.arc(px + 9, y - 7, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#b88a3e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 9, y - 13);
        ctx.lineTo(px + 18, y - 24);
        ctx.stroke();
      } else if (p.type === "clock") {
        ctx.fillStyle = "#22160f";
        ctx.strokeStyle = "#8c6239";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 12, y - 14, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#d9b061";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + 12, y - 14);
        ctx.lineTo(px + 12, y - 20);
        ctx.moveTo(px + 12, y - 14);
        ctx.lineTo(px + 17, y - 12);
        ctx.stroke();
      } else if (p.type === "vial") {
        ctx.fillStyle = "rgba(111, 163, 191, 0.25)";
        ctx.strokeStyle = "rgba(180, 215, 235, 0.35)";
        ctx.lineWidth = 1;
        ctx.fillRect(px, y - 18, 7, 18);
        ctx.strokeRect(px, y - 18, 7, 18);
        ctx.fillStyle = "#7b5836";
        ctx.fillRect(px + 1, y - 21, 5, 3);
      }
      ctx.restore();
    }
  }

  drawHangingLantern(ctx, x, y, len, swayPhase) {
    const angle = Math.sin(this.time * 0.85 + swayPhase) * 0.045;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Chain
    ctx.strokeStyle = "rgba(140, 98, 57, 0.65)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, len);
    ctx.stroke();
    ctx.setLineDash([]);

    // Lantern glow
    const flicker = 0.88 + 0.12 * Math.sin(this.time * 5.2 + swayPhase * 3);
    const glow = ctx.createRadialGradient(0, len + 16, 2, 0, len + 16, 72);
    glow.addColorStop(0, `rgba(242, 196, 108, ${(0.32 * flicker).toFixed(3)})`);
    glow.addColorStop(0.5, `rgba(207, 138, 54, ${(0.1 * flicker).toFixed(3)})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, len + 16, 72, 0, Math.PI * 2);
    ctx.fill();

    // Brass cap & cage
    ctx.fillStyle = "#3a2618";
    ctx.strokeStyle = "#8c6239";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, len + 4);
    ctx.lineTo(0, len - 6);
    ctx.lineTo(12, len + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm glass pane
    ctx.fillStyle = `rgba(255, 224, 152, ${(0.82 * flicker).toFixed(3)})`;
    ctx.fillRect(-7, len + 4, 14, 18);
    ctx.strokeStyle = "#5a3c22";
    ctx.strokeRect(-7, len + 4, 14, 18);

    // Base
    ctx.fillStyle = "#2b1c12";
    ctx.fillRect(-10, len + 22, 20, 4);

    ctx.restore();
  }

  drawHangingWeights(ctx, w, h, px, py) {
    ctx.save();
    ctx.translate(px * 18, py * 8);
    for (const hw of this.hangingWeights) {
      const x = hw.x * w;
      const bobY = hw.len + Math.sin(this.time * hw.speed + hw.phase) * 14;

      // Chain
      ctx.strokeStyle = "rgba(123, 88, 54, 0.48)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, bobY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pinecone / brass weight
      const grad = ctx.createLinearGradient(x - hw.r, bobY, x + hw.r, bobY);
      grad.addColorStop(0, "#4a311c");
      grad.addColorStop(0.45, "#b88a3e");
      grad.addColorStop(1, "#3b2514");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, bobY + hw.r * 1.3, hw.r * 0.72, hw.r * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawDust(ctx, w, h, px, py) {
    for (const m of this.dust) {
      const x = m.x * w + px * 26 * m.depth;
      const y = m.y * h + py * 14 * m.depth;
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.8 + m.twinkle);
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242, 218, 168, ${(m.alpha * pulse).toFixed(3)})`;
      ctx.fill();
    }
  }

  renderBack(ctx, w, h) {
    const px = -this.smoothX;
    const py = -this.smoothY;

    // Layer 1: Wood paneling & rafters
    this.drawWoodWallAndBeams(ctx, w, h, px, py);

    // Layer 2: Arched attic windows with moonlight shafts (far parallax)
    ctx.save();
    ctx.translate(px * 9, py * 5);
    this.drawArchedWindow(ctx, 130, 215, 118, 188, -1);
    this.drawArchedWindow(ctx, w - 130, 215, 118, 188, 1);
    ctx.restore();

    // Layer 3: Mid-ground wooden shelves on left and right edges (keeping center open for gameplay)
    ctx.save();
    ctx.translate(px * 14, py * 7);
    this.drawShelf(ctx, 26, 368, 178, [
      { type: "books", offset: 14 },
      { type: "belljar", offset: 60 },
      { type: "oilcan", offset: 102 },
      { type: "vial", offset: 140 },
    ]);
    this.drawShelf(ctx, w - 204, 368, 178, [
      { type: "clock", offset: 16 },
      { type: "vial", offset: 58 },
      { type: "belljar", offset: 88 },
      { type: "books", offset: 128 },
    ]);
    this.drawShelf(ctx, 36, 466, 152, [
      { type: "clock", offset: 22 },
      { type: "books", offset: 72 },
      { type: "vial", offset: 118 },
    ]);
    this.drawShelf(ctx, w - 188, 466, 152, [
      { type: "oilcan", offset: 20 },
      { type: "books", offset: 62 },
      { type: "clock", offset: 108 },
    ]);
    ctx.restore();

    // Layer 4: Hanging brass weights & lanterns
    this.drawHangingWeights(ctx, w, h, px, py);
    ctx.save();
    ctx.translate(px * 20, py * 9);
    this.drawHangingLantern(ctx, 238, 0, 74, 0.2);
    this.drawHangingLantern(ctx, w - 238, 0, 86, 1.9);
    ctx.restore();
  }

  renderFront(ctx, w, h) {
    const px = -this.smoothX;
    const py = -this.smoothY;

    // Floating dust motes catching light
    this.drawDust(ctx, w, h, px, py);

    // Gentle dark edge vignette so the central pendulum & aperture stay crystal-clear
    const vignette = ctx.createRadialGradient(w / 2, h * 0.5, h * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(8, 4, 2, 0.5)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }
}
