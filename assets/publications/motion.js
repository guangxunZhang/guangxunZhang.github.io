// Small, looping explanations of the papers. Each poster is the first frame.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 720,
    height = 480,
    tau = 2 * Math.PI;
  function layer(bg) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    ctx.lineCap = ctx.lineJoin = 'round';
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }
    return ctx;
  }
  function ease(t) {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  }
  function stroke(ctx, color, weight, dash = []) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function fill(ctx, color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  function path(ctx, f, from = 0, to = 1, n = 80) {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) ctx.lineTo(...f(from + ((to - from) * i) / n));
  }
  function line(ctx, a, b, color, weight, dash) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    stroke(ctx, color, weight, dash);
  }
  function ellipse(ctx, x, y, a, b) {
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, 0, 0, tau);
  }
  function dot(ctx, pos, color, r = 9) {
    ellipse(ctx, ...pos, r, r);
    fill(ctx, color);
    stroke(ctx, '#fff', 3);
  }
  function arrow(ctx, a, b, color, w = 4, s = 14) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [c, d] = [Math.cos(angle), Math.sin(angle)];
    line(ctx, a, [b[0] - s * c * 0.6, b[1] - s * d * 0.6], color, w);
    ctx.beginPath();
    ctx.moveTo(...b);
    ctx.lineTo(b[0] - s * c + s * d * 0.45, b[1] - s * d - s * c * 0.45);
    ctx.lineTo(b[0] - s * c - s * d * 0.45, b[1] - s * d + s * c * 0.45);
    fill(ctx, color);
  }
  function label(ctx, str, x, y, ink, size = 34, italic = true) {
    ctx.font = (italic ? 'italic ' : '') + size + 'px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.fillText(str, x, y);
  }

  // JIVE, Fig. 1. The center dog is the original sample, the other two
  // illustrate possible outcomes for opposite perturbations.
  function jive(samples) {
    const paper = layer('#f1ecfa');
    const ink = '#503387',
      deep = '#392362',
      accent = '#bf5025';
    const cx = 221,
      cy = 240,
      dx = 444,
      r = 56,
      a = 58,
      b = 151;
    // In singular vector coordinates the example Jacobian is diag(a/r, b/r).
    // Every point on the little circle maps to a point on the ellipse.
    const local = u => [cx + r * Math.cos(u), cy - r * Math.sin(u)];
    const mapped = u => [dx + a * Math.cos(u), cy - b * Math.sin(u)];
    const ray = (u, s) => {
      const p = local(u),
        q = mapped(u);
      return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * (0.3 * s + 0.7 * ease(s))];
    };
    const origin = 82;
    const incoming = u => [origin + (cx - origin) * u, cy - 10 * Math.sin(Math.PI * u) ** 2];
    // Density contours of the common starting distribution.
    for (let i = 9; i > 0; i--) {
      ellipse(paper, origin, cy, i * 5.8, i * 6.35);
      fill(paper, '#6334ad13');
      stroke(paper, '#5936994a', 1.45);
    }
    path(paper, incoming);
    stroke(paper, ink, 4);
    dot(paper, incoming(0), deep, 9);
    const rays = 12;
    for (let i = -rays; i <= rays; i++) {
      const angle = (Math.PI * i) / (2 * rays);
      path(paper, u => ray(angle, u));
      if (Math.abs(i) === rays) stroke(paper, ink + 'ad', 2.7);
      else stroke(paper, ink + '50', 1.65);
    }
    ellipse(paper, dx, cy, a, b);
    fill(paper, '#e0d3f7');
    stroke(paper, ink + 'c7', 2.4);
    ellipse(paper, cx, cy, r, r);
    fill(paper, '#faf8ff');
    stroke(paper, ink, 2.8);
    for (const [x, rx, ry] of [
      [cx, r, r],
      [dx, a, b],
    ]) {
      line(paper, [x, cy - ry], [x, cy + ry], ink + 'af', 2, [5, 6]);
      line(paper, [x - rx, cy], [x + rx, cy], ink + '70', 2, [5, 6]);
    }
    line(paper, [cx + r, cy], [dx - a, cy], ink, 2.4, [9, 10]);
    label(paper, 'δv', cx, cy - r - 31, deep, 41);
    label(paper, 'J', dx - 34, 60, deep, 40);
    label(paper, 't', dx - 19, 66, deep, 26);
    label(paper, 'δv', dx + 16, 60, deep, 40);
    const dogs = [
      [1336, 146, 95],
      [1428, 265, 148],
      [1554, 461, 111],
    ];
    const edge = 555;
    dogs.forEach(([sx, sy, size], i) => {
      const y = cy + (i - 1) * b;
      line(paper, [i === 1 ? dx + a : dx, y], [edge, y], ink + '9f', 2.5, i === 1 ? [7, 6] : []);
      paper.save();
      paper.beginPath();
      paper.roundRect(edge, y - 63, 126, 126, 13);
      paper.clip();
      paper.drawImage(samples, sx, sy, size, size, edge, y - 63, 126, 126);
      paper.restore();
      stroke(paper, '#ffffff', 5);
    });
    return (ctx, t) => {
      ctx.drawImage(paper.canvas, 0, 0);
      const cycle = 2 * t + 0.69;
      const phase = cycle % 1,
        sign = Math.floor(cycle) % 2 === 0 ? 1 : -1;
      // Each normalized power iteration of JᵀJ multiplies the slope by (b/a)².
      // Continuous exponents interpolate three steps, keeping the radius fixed.
      const iterations = 3 * ease((phase - 0.11) / 0.48);
      const angle = sign * Math.atan(0.11 * (b / a) ** (2 * iterations));
      const p = local(angle),
        q = mapped(angle);
      if (phase < 0.16) dot(ctx, incoming(phase / 0.16), deep, 9);
      ctx.save();
      for (let k = 0; k < rays; k++) {
        const progress = (k * 0.618 + 2 * t) % 1;
        // Fade the fine strokes before they reach the face of the ellipse.
        const u = progress * 0.48;
        const direction = ((2 * k + 1 - rays) * Math.PI) / (2 * rays);
        ctx.globalAlpha = 0.56 * Math.sin(progress * Math.PI);
        path(ctx, v => ray(direction, v), Math.max(0, u - 0.1), u, 8);
        stroke(ctx, ink, 2.4);
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = ease((phase - 0.045) / 0.09) * ease((1 - phase) / 0.12);
      path(ctx, s => ray(angle, s));
      stroke(ctx, accent, 3.6);
      arrow(ctx, [cx, cy], p, accent, 5.3, 16);
      arrow(ctx, [dx, cy], q, accent, 5.3, 16);
      const target = cy - sign * b;
      const u = (phase - 0.32) / 0.41;
      // Follow the perturbation first, then pick out the corresponding sample.
      if (u > 0.5) {
        ctx.save();
        ctx.globalAlpha *= ease((u - 0.5) / 0.18);
        line(ctx, q, [edge - 5, target], accent, 3);
        ctx.globalAlpha *= ease((u - 0.72) / 0.19);
        ctx.beginPath();
        ctx.roundRect(edge - 4, target - 67, 134, 134, 16);
        stroke(ctx, accent, 3.3);
        ctx.restore();
      }
      if (u > 0 && u < 1) {
        const position =
          u < 0.69 ? ray(angle, u / 0.69) : [q[0] + ((edge - 8 - q[0]) * (u - 0.69)) / 0.31, target];
        dot(ctx, position, accent, 9.5);
      }
      ctx.restore();
      dot(ctx, [cx, cy], deep, 9);
      dot(ctx, [dx, cy], deep, 9);
    };
  }

  // Stable Mean Flow, Fig. 1 and Algorithm 1. Both examples start δ apart.
  // The orange region marks expansion beyond δ, which incurs the squared
  // hinge penalty. The lower example illustrates the training target.
  function flow() {
    const paper = layer('#e7f2fa');
    const blue = '#204e94',
      green = '#007673',
      red = '#b04925';
    const radius = 46, start = 1 / 12, finish = 0.95;

    // Two illustrative paths, not sampled training data. Cubic interpolation
    // keeps the turns continuous, even where the two paths bend in opposite directions.
    function trajectory(points) {
      return u => {
        const position = u * (points.length - 1);
        const i = Math.min(Math.floor(position), points.length - 2);
        const t = position - i;
        const a = points[i], b = points[i + 1];
        const slopeA = (b - (points[i - 1] ?? a)) / 2;
        const slopeB = ((points[i + 2] ?? b) - a) / 2;
        return a + (b - a) * ease(t) + t * (1 - t) * ((1 - t) * slopeA - t * slopeB);
      };
    }
    const meanRef = trajectory([
      156, 150, 155, 176, 186, 143, 180, 189, 156, 170, 110, 135, 97,
      139, 163, 184, 128, 135, 192, 158, 182, 166, 100, 140, 142,
    ]);
    const meanNeighbor = trajectory([
      110, 104, 109, 130, 119, 95, 114, 94, 105, 42, 67, 50, 32,
      69, 107, 98, 52, 76, 34, 45, 119, 80, 60, 37, 72,
    ]);

    function lane(stable) {
      const ink = stable ? green : red;
      const steps = stable ? 80 : 320;
      const y = stable ? u => 397 - 26 * u + 1.75 * Math.sin(tau * u) : meanRef;
      const ref = u => [u * width, y(u)];
      const rim = (u, i) => [u * width, y(u) + i * radius];
      const sample = stable
        ? u => rim(u, -1 + 0.39 * ease((u - start) / (finish - start)))
        : u => [u * width, meanNeighbor(u)];
      function shadeToBoundary(edge, color) {
        path(paper, edge, 0, 1, steps);
        for (let i = steps; i >= 0; i--) paper.lineTo(...rim(i / steps, -1));
        fill(paper, color);
      }
      shadeToBoundary(u => rim(u, 1), '#c9e3f6');
      // The upper pair can move back inside the tube. Only shade excess separation.
      if (!stable) shadeToBoundary(u => [width * u, Math.min(meanNeighbor(u), y(u) - radius)], '#f9daca');
      for (let i = -8; i <= 8; i++) {
        path(paper, u => rim(u, i / 8), 0, 1, steps);
        if (Math.abs(i) === 8) stroke(paper, blue + '74', 2.4, [7, 7]);
        else stroke(paper, blue + '2e', 1.5);
      }
      path(paper, ref, 0, 1, steps);
      stroke(paper, blue, 5.2);
      path(paper, sample, 0, 1, steps);
      stroke(paper, ink, 5.2);
      label(
        paper,
        stable ? 'Stable Mean Flow' : 'Mean Flow',
        stable ? 184 : 132,
        stable ? 290 : 67,
        '#162e54',
        35,
        false
      );
      line(paper, ref(start), sample(start), blue, 2.8);
      dot(paper, ref(start), blue, 8);
      dot(paper, sample(start), ink, 8);
      label(paper, 'δ', 34, y(start) - 13, blue, 35);
      return (ctx, q) => {
        // Synchronous sampling at the same horizontal position.
        const u = start + (finish - start) * (0.73 * q + 0.27 * ease(q));
        ctx.save();
        for (let k = -5; k <= 5; k++) {
          if (!k) continue;
          const v = (q + 0.618 * (k + 5)) % 1;
          ctx.globalAlpha = 0.7 * Math.sin(Math.PI * v);
          path(ctx, z => rim(z, k / 8), Math.max(0, v - 0.085), v, 24);
          stroke(ctx, '#fff', 2.1);
        }
        ctx.restore();
        const [x, cy] = ref(u);
        const p = sample(u);
        ctx.save();
        ctx.globalAlpha = ease(q / 0.05) * ease((1 - q) / 0.095);
        if (cy - p[1] > radius) {
          line(ctx, [x, cy - radius], p, red, 3.5, [5, 7]);
          line(ctx, [x - 7, cy - radius], [x + 7, cy - radius], red, 3);
        }
        line(ctx, [x, cy], [x, Math.max(p[1], cy - radius)], blue, 3);
        for (const [f, inkColor] of [
          [sample, ink],
          [ref, blue],
        ]) {
          path(ctx, f, Math.max(start, u - 0.049), u, 16);
          stroke(ctx, inkColor, 6.4);
        }
        dot(ctx, [x, cy], blue, 11.5);
        dot(ctx, p, ink, 11.5);
        ctx.restore();
      };
    }
    const top = lane(false),
      bottom = lane(true);
    return (ctx, t) => {
      ctx.drawImage(paper.canvas, 0, 0);
      const q = (2 * t + 0.745) % 1;
      top(ctx, q);
      bottom(ctx, q);
    };
  }

  // Schematic feature pyramid. Both sides use nested crops from one CC0
  // micrograph. The tinted maps illustrate scale, not measured activations.
  function pyramid(slide) {
    const paper = layer('#f8edef'),
      colors = ['#53338c', '#9a2b64', '#b34737'];
    const left = [
        [161, 76, 94],
        [161, 206, 113],
        [161, 372, 136],
      ],
      x = 518,
      y = 240,
      size = 163;
    const crop = [0.25, 0.5, 1].map(f => slide.naturalWidth * f);
    const center = slide.naturalWidth / 2;
    function tile(ctx, x, y, w, source, color) {
      const h = w * 0.55;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x - w, y + 9);
      ctx.lineTo(x, y + h + 9);
      ctx.lineTo(x + w, y + 9);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      fill(ctx, color);
      ctx.save();
      ctx.transform(w / 2, -h / 2, w / 2, h / 2, x - w, y);
      ctx.drawImage(source, 0, 0, 2, 2);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      stroke(ctx, '#fffcfa', 4);
    }
    function patch(i, tint) {
      const side = crop[i],
        c = document.createElement('canvas');
      const res = tint ? [14, 33, 84][i] : 256;
      c.width = c.height = res;
      const v = c.getContext('2d');
      v.imageSmoothingQuality = 'high';
      v.drawImage(slide, center - side / 2, center - side / 2, side, side, 0, 0, res, res);
      if (tint) {
        v.globalCompositeOperation = 'color';
        v.fillStyle = ['#473680', '#9d2856', '#a64225'][i];
        v.fillRect(0, 0, res, res);
        v.globalCompositeOperation = 'overlay';
        v.globalAlpha = 0.4;
        v.drawImage(c, 0, 0);
        v.globalCompositeOperation = 'multiply';
        v.globalAlpha = 0.42;
        v.fillStyle = ['#9f91c3', '#ea9aae', '#ffbc91'][i];
        v.fillRect(0, 0, res, res);
      }
      return c;
    }
    const views = crop.map((_, i) => patch(i, false));
    function wire(i, u, d) {
      const [xx, yy, w] = left[i],
        start = xx + w,
        a = 1 - u;
      const end = x - size + 1;
      return [
        a ** 3 * start + 3 * a * a * u * (start + 51) + 3 * a * u * u * (end - 34) + u ** 3 * end,
        yy + (y + (i - 1) * d - yy) * ease(u),
      ];
    }
    left.forEach(([xx, yy, w], i) => tile(paper, xx, yy, w, patch(i, true), colors[i]));
    return (ctx, t) => {
      ctx.drawImage(paper.canvas, 0, 0);
      const q = (t * 2 + 0.34) % 1;
      // The three scales line up as the signals reach the output.
      const d = 12 + 49 * (1 - ease((q - 0.46) / 0.28) + ease((q - 0.8) / 0.2));
      for (let i = 2; i >= 0; i--) {
        path(ctx, u => wire(i, u, d));
        stroke(ctx, colors[i], 3.3);
        tile(ctx, x, y + (i - 1) * d, size, views[i], colors[i]);
        if (q < 0.67) dot(ctx, wire(i, q / 0.67, d), colors[i], 10);
      }
    };
  }

  const drawings = { jive, flow, pyramid };
  const duration = 7500;
  const scenes = new Map();
  let frame = 0,
    last = 0;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / 32) return;
    const delta = last ? Math.min(80, now - last) : 0;
    last = now;
    scenes.forEach(scene => {
      if (!scene.visible || !scene.paint) return;
      scene.time = (scene.time + delta) % duration;
      scene.paint(scene.ctx, scene.time / duration);
    });
  }

  async function load(scene, host) {
    scene.loading = true;
    let source;
    if (host.dataset.source) {
      source = new Image();
      source.src = host.dataset.source;
      try {
        await source.decode();
      } catch {
        return; // The static poster remains available.
      }
    }
    scene.ctx = layer();
    scene.paint = drawings[host.dataset.motion](source);
    scene.paint(scene.ctx, 0);
    host.append(scene.ctx.canvas);
  }

  function update() {
    let active = false;
    scenes.forEach((scene, host) => {
      const run = scene.visible && !document.hidden && !reduced.matches;
      if (scene.video) {
        if (!run) scene.video.pause();
        else if (scene.video.paused) scene.video.play().catch(() => {});
      } else if (run) {
        if (scene.paint) active = true;
        else if (!scene.loading) load(scene, host).then(update);
      }
    });
    if (active && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => (scenes.get(e.target).visible = e.isIntersecting));
    update();
  });
  document.querySelectorAll('.pub-art').forEach(host => {
    scenes.set(host, { video: host.querySelector('video'), visible: false, time: 0 });
    observer.observe(host);
  });
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
})();
