/* Folio's local, dependency-free textured paper curl renderer. */
class PaperTurn {
  constructor(paper, getImage, complete) {
    this.paper = paper; this.getImage = getImage; this.complete = complete;
    this.active = null; this.raf = 0; this.cache = new Map();
  }
  image(page) {
    if (!page) return null;
    if (!this.cache.has(page.src)) {
      const image = new Image(); image.src = page.src;
      this.cache.set(page.src, image);
      // Keep the working set bounded, since uploaded textbooks can be large.
      if (this.cache.size > 16) this.cache.delete(this.cache.keys().next().value);
    }
    return this.cache.get(page.src);
  }
  warm(pages) { pages.forEach(p => this.image(p)) }
  clearCache() { this.cache.clear() }
  cancel() { cancelAnimationFrame(this.raf); this.raf = 0; if (this.active) { this.active.canvas.remove(); this.paper.classList.remove('turning'); this.active = null } }
  begin({ from, to, dir, corner = 0.5, animation = true }) {
    if (this.active) return false;
    const imgs = [...this.paper.querySelectorAll(':scope > img, :scope > .empty-leaf')];
    if (!imgs.length) return false;
    const bounds = this.paper.getBoundingClientRect();
    const rects = imgs.map(im => im.getBoundingClientRect());
    const height = rects[0].height, left = rects[0].width, right = rects[1]?.width || left;
    if (height < 1 || left < 1) return false;
    const total = left + right, pad = Math.max(10, Math.round(height * .20)), sidePad = Math.round(total * .06);
    const canvas = document.createElement('canvas');
    canvas.className = 'turn-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const cw = total + 2 * sidePad, ch = height + 2 * pad;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(cw, ch));
    canvas.width = Math.max(1, Math.round(cw * dpr)); canvas.height = Math.max(1, Math.round(ch * dpr));
    Object.assign(canvas.style, { width: cw + 'px', height: ch + 'px', left: -sidePad + 'px', top: -pad + 'px' });
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr); ctx.translate(sidePad, pad);
    const old = [this.image(this.getImage(from)), this.image(this.getImage(from + 1))];
    const next = [this.image(this.getImage(to)), this.image(this.getImage(to + 1))];
    this.active = { canvas, ctx, from, to, dir, corner, animation, old, next, height, left, right, total, pad, sidePad, cw, ch, t: 0, twist: 0 };
    this.paper.append(canvas); this.paper.classList.add('turning'); this.draw(0, 0); return true;
  }
  sheet(ctx, img, x, y, w, h) {
    ctx.fillStyle = '#f8f8f5'; ctx.fillRect(x, y, w, h);
    if (img?.complete && img.naturalWidth) {
      const r = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r;
      ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    }
  }
  draw(t, twist = 0) {
    const a = this.active; if (!a) return;
    t = Math.max(0, Math.min(1, t)); a.t = t; a.twist = twist;
    const { ctx, height: h, left: l, right: r, dir, old, next, pad, sidePad, cw, ch } = a;
    ctx.clearRect(-sidePad, -pad, cw, ch);
    // The facing pages stay flat while the turning leaf exposes the new spread.
    const leftImg = dir > 0 ? old[0] : next[0], rightImg = dir > 0 ? next[1] : old[1];
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.30)'; ctx.shadowBlur = 13; ctx.shadowOffsetY = 4;
    this.sheet(ctx, leftImg, 0, 0, l, h); this.sheet(ctx, rightImg, l, 0, r, h); ctx.restore();
    const power = Math.sin(Math.PI * t);
    const shade = ctx.createLinearGradient(l - 20, 0, l + 20, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(.48, 'rgba(0,0,0,.20)'); shade.addColorStop(.52, 'rgba(0,0,0,.22)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade; ctx.fillRect(l - 20, 0, 40, h);
    // A flexible sheet is sampled into textured strips. Each strip has its own tangent,
    // projected depth and surface normal, so the bend and reverse face remain visible.
    const length = dir > 0 ? r : l, backLength = dir > 0 ? l : r;
    const front = dir > 0 ? old[1] : old[0], back = dir > 0 ? next[0] : next[1];
    const base = Math.PI * t, curve = (1.45 + Math.abs(twist) * .5) * power;
    const n = 96, points = []; let x = l, z = 0;
    function tangent(s) { return base + curve * (s - .46) }
    function pt(s, x, z) {
      const depth = Math.max(0, z);
      const persp = 1 + Math.min(.18, depth / Math.max(1, h) * .14);
      const tilt = twist * power * s * s * h * .14;
      return { x, z, top: (h - h * persp) / 2 + tilt, bottom: (h + h * persp) / 2 + tilt };
    }
    points.push(pt(0, x, z));
    for (let k = 0; k < n; k++) {
      const s = (k + .5) / n, theta = tangent(s);
      const width = (length + (backLength - length) * t) / n;
      x += dir * Math.cos(theta) * width;
      z += Math.sin(theta) * width;
      points.push(pt((k + 1) / n, x, z));
    }
    // Soft cast shadow follows the curved leaf.
    if (power > .001) {
      ctx.save(); ctx.globalAlpha = .25 * power; ctx.filter = 'blur(' + Math.max(5, h * .032) + 'px)';
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(l, 0);
      for (const p of points) ctx.lineTo(p.x + dir * p.z * .15, p.top + Math.abs(p.z) * .06);
      for (const p of [...points].reverse()) ctx.lineTo(p.x + dir * p.z * .15, p.bottom + Math.abs(p.z) * .06);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const strips = Array.from({ length: n }, (_, k) => ({ k, depth: (points[k].z + points[k + 1].z) / 2 })).sort((a, b) => a.depth - b.depth);
    for (const { k } of strips) {
      const p = points[k], q = points[k + 1], s0 = k / n, s1 = (k + 1) / n;
      const theta = tangent((s0 + s1) / 2), isFront = Math.cos(theta) >= 0;
      const img = isFront ? front : back;
      const dx = q.x - p.x;
      if (Math.abs(dx) < .035) continue;
      // Source coordinates follow the actual orientation of each printed face.
      const reversed = isFront ? dir < 0 : dir > 0;
      const u0 = reversed ? 1 - s0 : s0, u1 = reversed ? 1 - s1 : s1;
      ctx.save();
      // A subpixel overlap hides thin seams between adjacent strips.
      const extend = Math.sign(dx) * .65;
      ctx.beginPath(); ctx.moveTo(p.x - extend * .25, p.top); ctx.lineTo(q.x + extend, q.top); ctx.lineTo(q.x + extend, q.bottom); ctx.lineTo(p.x - extend * .25, p.bottom); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#fafaf7'; ctx.fillRect(Math.min(p.x, q.x) - 1, Math.min(p.top, q.top) - 1, Math.abs(dx) + 2, Math.max(p.bottom, q.bottom) - Math.min(p.top, q.top) + 2);
      if (img?.complete && img.naturalWidth) {
        // Approximate each narrow trapezoid as an affine patch; 96 patches read as a continuous sheet.
        const minX = Math.min(p.x, q.x), maxX = Math.max(p.x, q.x);
        const hgt = ((p.bottom - p.top) + (q.bottom - q.top)) / 2;
        const top = (p.top + q.top) / 2;
        const sourceX = Math.min(u0, u1) * img.naturalWidth, sourceW = Math.max(1, Math.abs(u1 - u0) * img.naturalWidth);
        const orientation = Math.sign(dx) * Math.sign(u1 - u0);
        ctx.translate(orientation < 0 ? maxX : minX, top); ctx.scale(orientation < 0 ? -1 : 1, 1);
        ctx.drawImage(img, sourceX, 0, sourceW, img.naturalHeight, 0, 0, Math.abs(dx) + .75, hgt);
        ctx.restore(); ctx.save(); ctx.beginPath(); ctx.moveTo(p.x - extend * .25, p.top); ctx.lineTo(q.x + extend, q.top); ctx.lineTo(q.x + extend, q.bottom); ctx.lineTo(p.x - extend * .25, p.bottom); ctx.closePath(); ctx.clip();
      }
      const normal = Math.abs(Math.cos(theta)), shadow = power * (.29 * (1 - normal) + .07 * (isFront ? 0 : 1));
      if (shadow > 0) { ctx.fillStyle = 'rgba(25,30,28,' + shadow + ')'; ctx.fillRect(Math.min(p.x, q.x) - 1, Math.min(p.top, q.top) - 1, Math.abs(dx) + 2, Math.max(p.bottom, q.bottom) - Math.min(p.top, q.top) + 2) }
      ctx.restore();
    }
    // A narrow paper edge is visible as the leaf rotates through the vertical position.
    const edge = points.at(-1); ctx.strokeStyle = 'rgba(255,255,250,' + (.48 * power) + ')'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(edge.x, edge.top); ctx.lineTo(edge.x, edge.bottom); ctx.stroke();
  }
  settle(commit = true) {
    if (!this.active) return; cancelAnimationFrame(this.raf);
    const a = this.active, start = a.t, end = commit ? 1 : 0, twist = a.twist;
    const duration = a.animation ? Math.max(110, 680 * Math.abs(end - start)) : 0;
    let first;
    const frame = now => {
      if (this.active !== a) return; if (first === undefined) first = now;
      const d = duration ? Math.min(1, (now - first) / duration) : 1;
      const k = d < .5 ? 2 * d * d : 1 - Math.pow(-2 * d + 2, 2) / 2;
      this.draw(start + (end - start) * k, twist * (1 - k));
      if (d < 1) this.raf = requestAnimationFrame(frame);
      else { const target = a.to; this.cancel(); if (commit) this.complete(target) }
    }; this.raf = requestAnimationFrame(frame);
  }
}
