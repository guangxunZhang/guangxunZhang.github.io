// Small, looping explanations of the papers. Static posters double as reduced-motion views.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 720,
    height = 480,
    tau = 2 * Math.PI;
  // Covers follow the page theme, so each drawing keeps a light and a dark palette.
  const mode = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  function layer(bg, scale = 1) {
    const c = document.createElement('canvas');
    c.width = width * scale;
    c.height = height * scale;
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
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
  function dot(ctx, pos, color, r = 9, ring = '#fff') {
    ellipse(ctx, ...pos, r, r);
    fill(ctx, color);
    stroke(ctx, ring, 3);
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

  // JIVE in three beats. A sample flows from noise to an image. A random nudge at
  // an early point barely moves the endpoint. Nudges of the same size along the
  // leading singular directions of the endpoint Jacobian fan out into new images.
  // The crops come from Fig. 1 of the paper, the centre one is the original sample.
  function jive(samples) {
    const themes = {
      light: {
        bg: '#f3effa', ink: '#241a3d', muted: '#6d6780', blue: '#235ba8', violet: '#57068c',
        warm: '#c2551f', grey: '#8a8794', frame: '#ffffff', shadow: 'rgba(52,28,96,.24)',
      },
      dark: {
        bg: '#1a1821', ink: '#eceaf3', muted: '#a3a0ae', blue: '#74bdf7', violet: '#b8a3dc',
        warm: '#f0a06a', grey: '#8f8c9a', frame: '#3b3847', shadow: 'rgba(0,0,0,.55)',
      },
    };
    const tint = (hex, o) => hex + Math.round(255 * o).toString(16).padStart(2, '0');
    const within = (t, from, to, fade = 0.025) => ease((t - from) / fade) * ease((to - t) / fade);
    const N = [84, 240],
      X = [236, 240],
      r = 44,
      reach = [400, 212],
      size = 94;
    const crops = [
      [1336, 146, 95],
      [1654, 132, 113],
      [1428, 265, 148],
      [1554, 461, 111],
      [1170, 252, 98],
    ];
    const angles = [56, 28, 0, -28, -56];
    const original = 2;
    const dir = a => [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)];
    const rim = a => [X[0] + r * dir(a)[0], X[1] + r * dir(a)[1]];
    // The endpoints land on a much larger ellipse than the ring they started on.
    const land = a => [X[0] + reach[0] * dir(a)[0], X[1] + reach[1] * dir(a)[1]];
    const bezier = (a, b, c, d) => u => {
      const v = 1 - u;
      return [0, 1].map(i => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]);
    };
    const C = land(0);
    const arrive = u => [N[0] + (X[0] - N[0]) * u, N[1] + 9 * Math.sin(tau * u)];
    const onward = u => [X[0] + (C[0] - X[0]) * u, X[1]];
    const branches = angles.map(a => {
      const s = rim(a),
        e = land(a),
        d = dir(a);
      return bezier(s, [s[0] + 58 * d[0], s[1] + 58 * d[1]], [e[0] - 74, e[1] + (s[1] - e[1]) * 0.1], e);
    });
    const stray = -42,
      near = [C[0] + 11, C[1] + 11];
    const random = bezier(rim(stray), [304, 301], [500, 262], near);
    // Inner branches leave first.
    const order = [1, 3, 0, 4];

    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const cloud = [];
    while (cloud.length < 150) {
      const radius = 25 * Math.sqrt(-2 * Math.log(1 - rand())),
        angle = tau * rand();
      const dot = [N[0] + radius * Math.cos(angle), N[1] + radius * Math.sin(angle), 1.3 + 1.5 * rand(), tau * rand(), 1 + Math.floor(3 * rand())];
      if (radius < 62) cloud.push(dot);
    }

    function card(ctx, c, k, [x, y], scale, opacity, edge) {
      if (opacity <= 0) return;
      const [sx, sy, side] = crops[k],
        s = size * scale,
        box = [x - s / 2, y - s / 2, s, s, s * 0.15];
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.roundRect(...box);
      ctx.shadowColor = c.shadow;
      ctx.shadowBlur = 16 * jive.scale;
      ctx.shadowOffsetY = 5 * jive.scale;
      fill(ctx, c.frame);
      ctx.shadowColor = 'transparent';
      ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(samples, sx, sy, side, side, ...box.slice(0, 4));
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.roundRect(...box);
      stroke(ctx, edge, 3.5);
      ctx.restore();
    }
    function pop(u) {
      const v = Math.min(1, Math.max(0, u)) - 1;
      return 1 + 2.4 * v * v * v + 1.4 * v * v;
    }
    function point(ctx, c, pos, color, radius = 7) {
      ellipse(ctx, ...pos, radius, radius);
      fill(ctx, color);
      stroke(ctx, c.bg, 2.6);
    }
    function math(ctx, sub, x, y, color) {
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.font = 'italic 31px Newsreader,Georgia,serif';
      ctx.fillText('x', x + 3, y);
      ctx.textAlign = 'left';
      ctx.font = 'italic 20px Newsreader,Georgia,serif';
      ctx.fillText(sub, x + 4, y + 7);
    }
    function caption(ctx, c, opacity, tag, color, lines) {
      if (opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.textAlign = 'left';
      ctx.font = '600 19px Inter,system-ui,sans-serif';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '2.6px';
      ctx.fillStyle = color;
      ctx.fillText(tag, 34, 50);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.font = '500 26px Inter,system-ui,sans-serif';
      ctx.fillStyle = c.ink;
      lines.forEach((text, i) => ctx.fillText(text, 34, 87 + 33 * i));
      ctx.restore();
    }

    return (ctx, t) => {
      const c = themes[mode()];
      // Everything except the noise fades before the loop restarts.
      const out = 1 - ease((t - 0.945) / 0.05);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, width, height);

      const halo = ctx.createRadialGradient(...N, 0, ...N, 76);
      halo.addColorStop(0, tint(c.blue, 0.2));
      halo.addColorStop(1, tint(c.blue, 0));
      ellipse(ctx, ...N, 76, 76);
      fill(ctx, halo);
      for (const [x, y, radius, phase, speed] of cloud) {
        ctx.globalAlpha = 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(phase + tau * speed * t));
        ellipse(ctx, x, y, radius, radius);
        fill(ctx, c.blue);
      }
      ctx.globalAlpha = 1;
      math(ctx, '0', N[0], N[1] + 96, c.muted);

      const toX = ease((t - 0.02) / 0.07),
        toC = ease((t - 0.09) / 0.07);
      const ring = ease((t - 0.2) / 0.04) * out;
      const spread = order.map((k, j) => {
        const start = 0.5 + 0.03 * j;
        return {
          k,
          aim: ease((t - 0.45 - 0.015 * j) / 0.04) * out,
          grow: ease((t - start) / 0.12),
          landed: (t - start - 0.1) / 0.06,
        };
      });

      // The region the endpoints sweep out.
      const cone = ease((t - 0.58) / 0.12) * out;
      if (cone > 0) {
        const wash = ctx.createLinearGradient(X[0], 0, C[0], 0);
        wash.addColorStop(0, tint(c.warm, 0));
        wash.addColorStop(1, tint(c.warm, 0.17));
        ctx.save();
        ctx.globalAlpha = cone;
        path(ctx, branches[0]);
        for (let i = 0; i <= 40; i++) ctx.lineTo(...land(56 - (112 * i) / 40));
        for (let i = 80; i >= 0; i--) ctx.lineTo(...branches[4](i / 80));
        fill(ctx, wash);
        path(ctx, u => land(66 - 132 * u));
        stroke(ctx, tint(c.warm, 0.5), 2, [3, 9]);
        ctx.restore();
      }

      // The unperturbed sample.
      const course = ctx.createLinearGradient(N[0], 0, C[0], 0);
      course.addColorStop(0, c.blue);
      course.addColorStop(1, c.violet);
      ctx.save();
      ctx.globalAlpha = out;
      if (toX > 0) {
        path(ctx, arrive, 0, toX);
        stroke(ctx, course, 3.4);
      }
      if (toC > 0) {
        path(ctx, onward, 0, toC, 2);
        stroke(ctx, course, 3.4);
      }
      ctx.restore();

      if (ring > 0) {
        ctx.save();
        ctx.globalAlpha = ring;
        ellipse(ctx, ...X, r * (0.6 + 0.4 * ring), r * (0.6 + 0.4 * ring));
        fill(ctx, tint(c.violet, 0.07));
        stroke(ctx, tint(c.violet, 0.6), 2);
        ctx.restore();
        math(ctx, 't', X[0] - 14, X[1] + r + 34, tint(c.muted, ring));
      }

      // A nudge in a random direction comes back to almost the same image.
      const loose = within(t, 0.23, 0.43);
      if (loose > 0) {
        const grown = ease((t - 0.27) / 0.08);
        ctx.save();
        ctx.globalAlpha = loose;
        const tip = rim(stray),
          reachIn = ease((t - 0.23) / 0.04);
        arrow(ctx, X, [X[0] + (tip[0] - X[0]) * reachIn, X[1] + (tip[1] - X[1]) * reachIn], c.grey, 3.4, 11);
        if (grown > 0) {
          path(ctx, random, 0, grown);
          stroke(ctx, c.grey, 3, [7, 7]);
        }
        ctx.restore();
        const slide = ease((t - 0.335) / 0.05);
        if (slide > 0) card(ctx, c, original, [C[0] + 11 * slide, C[1] + 11 * slide], 1, loose * slide, c.grey);
      }

      // Nudges along the leading singular directions land far apart.
      for (const { k, aim, grow } of spread) {
        if (aim <= 0) continue;
        const tip = rim(angles[k]);
        ctx.save();
        ctx.globalAlpha = aim;
        if (grow > 0) {
          path(ctx, branches[k], 0, grow);
          stroke(ctx, tint(c.warm, 0.22), 9);
          path(ctx, branches[k], 0, grow);
          stroke(ctx, c.warm, 3.2);
        }
        arrow(ctx, X, [X[0] + (tip[0] - X[0]) * aim, X[1] + (tip[1] - X[1]) * aim], c.warm, 3.4, 11);
        ctx.restore();
      }
      // Once everything has landed, small pulses keep travelling outward.
      const steady = ease((t - 0.7) / 0.04) * out;
      if (steady > 0)
        spread.forEach(({ k }, j) => {
          const u = (5 * t + 0.29 * j) % 1;
          ctx.save();
          ctx.globalAlpha = steady * Math.sin(Math.PI * u);
          ellipse(ctx, ...branches[k](u * 0.86), 4.6, 4.6);
          fill(ctx, c.warm);
          ctx.restore();
        });

      card(ctx, c, original, C, 0.7 + 0.3 * pop((t - 0.148) / 0.06), ease((t - 0.148) / 0.03) * out, c.frame);
      for (const { k, grow, landed } of spread) {
        if (grow > 0 && landed < 0.35) point(ctx, c, branches[k](grow), c.warm, 6.5);
        card(ctx, c, k, land(angles[k]), 0.7 + 0.3 * pop(landed), ease(landed * 2) * out, c.frame);
      }

      if (t > 0.02 && t < 0.16) point(ctx, c, t < 0.09 ? arrive(toX) : onward(toC), c.violet, 7.5);
      point(ctx, c, N, c.blue, 6.5);
      if (t > 0.085) {
        ctx.save();
        ctx.globalAlpha = out;
        point(ctx, c, X, c.violet, 7);
        ctx.restore();
      }

      caption(ctx, c, within(t, 0.01, 0.2), 'SAMPLE', c.violet, ['Noise flows to an image.']);
      caption(ctx, c, within(t, 0.22, 0.43), 'RANDOM NUDGE', c.muted, ['The image changes little.']);
      caption(ctx, c, within(t, 0.45, 0.945), 'JIVE NUDGE', c.warm, ['Steered by the Jacobian:', 'diverse images.']);
    };
  }
  jive.scale = 2;
  jive.span = 10000;

  // The same pair of nearby inputs is evaluated once by each model.
  // Draw the trajectories first, then reveal both predictions in a single frame.
  function flow() {
    const themes = {
      light: {
        bg: '#e7f2fa', ink: '#162e54', blue: '#204e94', green: '#007673', red: '#b04925',
        band: '#cce5f7', excess: '#f9dbcc', ring: '#ffffff',
      },
      dark: {
        bg: '#121a24', ink: '#dde8f6', blue: '#7ab6f0', green: '#4ccdbd', red: '#f09068',
        band: '#1a3046', excess: '#50291d', ring: '#121a24',
      },
    };
    const left = 58, right = 652, delta = 28;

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
    const wild = [
      trajectory([156, 158, 182, 135, 207, 172, 182, 113, 154, 214, 175, 198,
        126, 105, 196, 155, 211, 202, 86, 124, 191, 164, 216, 158, 229]),
      trajectory([128, 130, 151, 102, 169, 122, 136, 82, 106, 128, 52, 97,
        68, 29, 139, 81, 115, 63, 32, 79, 56, 118, 41, 65, 28]),
    ];
    const stable = u => 375 - 22 * u + 3 * Math.sin(tau * u);

    function build(c) {
      const paper = layer(c.bg);
      const trajectories = layer();
      const prediction = layer();
      const navy = c.ink, blue = c.blue;
      const samples = [];

      function lane(title, titleY, color, ref, neighbor) {
        paper.font = '36px Georgia,serif';
        paper.textAlign = 'left';
        paper.fillStyle = navy;
        paper.fillText(title, 36, titleY);
        const x = u => left + (right - left) * u;
        const rim = (u, offset) => [x(u), ref(u) + delta * offset];
        const steps = 320;
        function shadeToBoundary(edge, tint) {
          path(trajectories, edge, 0, 1, steps);
          for (let i = steps; i >= 0; i--) trajectories.lineTo(...rim(i / steps, -1));
          fill(trajectories, tint);
        }
        shadeToBoundary(u => rim(u, 1), c.band);
        // Only the part beyond the initial separation is excess expansion.
        shadeToBoundary(u => [x(u), Math.min(neighbor(u), ref(u) - delta)], c.excess);
        for (let i = -5; i <= 5; i++) {
          path(trajectories, u => rim(u, i / 5), 0, 1, steps);
          if (Math.abs(i) === 5) stroke(trajectories, blue + '62', 2, [6, 7]);
          else stroke(trajectories, blue + '31', 1.5);
        }
        line(paper, [left, ref(0)], [left, neighbor(0)], navy, 2.5);
        label(paper, 'δ', 29, ref(0) - delta / 2 + 10, navy, 33);
        const bracket = right + 28;
        line(prediction, [bracket, ref(1)], [bracket, neighbor(1)], color, 2.8);
        for (const [curve, ink] of [[ref, blue], [neighbor, color]]) {
          path(trajectories, u => [x(u), curve(u)], 0, 1, steps);
          stroke(trajectories, ink + 'a0', 3.6);
          const start = [left, curve(0)], end = [right, curve(1)];
          samples.push({start, end, ink});
          // Stop just short of the output dot so the arrowhead remains distinct.
          const tip = [right - 17, end[1] - 17 * (end[1] - start[1]) / (right - left)];
          arrow(prediction, start, tip, c.ring + 'df', 9, 26);
          arrow(prediction, start, tip, ink, 5, 21);
          line(prediction, [bracket - 6, end[1]], [bracket + 6, end[1]], color, 2.8);
          dot(prediction, end, ink, 11, c.ring);
        }
      }

      lane('Mean Flow', 54, c.red, ...wild);
      lane('Stable Mean Flow', 303, c.green, stable, u => stable(u) - delta + 4 * ease(u));

      line(paper, [left, 441], [285, 441], navy, 2.5);
      label(paper, '1 step', 355, 451, navy, 34, false);
      arrow(paper, [425, 441], [right, 441], navy, 2.5, 16);
      return {paper, trajectories, prediction, samples, ring: c.ring};
    }
    const built = {};

    return (ctx, t) => {
      const theme = mode();
      const {paper, trajectories, prediction, samples, ring} = built[theme] || (built[theme] = build(themes[theme]));
      ctx.drawImage(paper.canvas, 0, 0);
      const phase = (2 * t) % 1;
      const drawn = 0.4, jump = 0.54;
      const progress = ease(phase / drawn);
      const revealWidth = left + (right - left + 2) * progress;
      const opacity = ease((1 - phase) / 0.09);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(trajectories.canvas, 0, 0, revealWidth, height, 0, 0, revealWidth, height);
      ctx.restore();

      const landed = phase >= jump;
      const pulse = landed ? 1 - ease((phase - jump) / 0.18) : ease((phase - drawn) / (jump - drawn));
      if (pulse > 0) {
        const radius = 13 + 14 * (1 - pulse);
        ctx.save();
        ctx.globalAlpha = 0.8 * pulse;
        for (const {start, end, ink} of samples) {
          const point = landed ? end : start;
          ellipse(ctx, ...point, radius, radius);
          stroke(ctx, ink, 3.5);
        }
        ctx.restore();
      }
      // Reveal all arrows and outputs in one frame. Fade only on loop reset.
      if (landed) {
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.drawImage(prediction.canvas, 0, 0);
        ctx.restore();
      }
      for (const {start, ink} of samples) dot(ctx, start, ink, landed ? 11 - 3 * opacity : 11, ring);
    };
  }

  // Schematic feature pyramid. Both sides use nested crops from one CC0
  // micrograph. The tinted maps illustrate scale, not measured activations.
  function pyramid(slide) {
    const themes = {
      light: { bg: '#f8edef', edge: '#fffcfa', colors: ['#53338c', '#9a2b64', '#b34737'] },
      dark: { bg: '#1e1619', edge: '#3b2b31', colors: ['#9a84dc', '#d9679f', '#e88366'] },
    };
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
    function tile(ctx, x, y, w, source, color, edge) {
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
      stroke(ctx, edge, 4);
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
    const maps = crop.map((_, i) => patch(i, true));
    const papers = {};
    function build({ bg, edge, colors }) {
      const paper = layer(bg);
      left.forEach(([xx, yy, w], i) => tile(paper, xx, yy, w, maps[i], colors[i], edge));
      return paper;
    }
    return (ctx, t) => {
      const theme = mode(),
        { bg, edge, colors } = themes[theme];
      const paper = papers[theme] || (papers[theme] = build(themes[theme]));
      ctx.drawImage(paper.canvas, 0, 0);
      const q = (t * 2 + 0.34) % 1;
      // The three scales line up as the signals reach the output.
      const d = 12 + 49 * (1 - ease((q - 0.46) / 0.28) + ease((q - 0.8) / 0.2));
      for (let i = 2; i >= 0; i--) {
        path(ctx, u => wire(i, u, d));
        stroke(ctx, colors[i], 3.3);
        tile(ctx, x, y + (i - 1) * d, size, views[i], colors[i], edge);
        if (q < 0.67) dot(ctx, wire(i, q / 0.67, d), colors[i], 10, theme === 'dark' ? bg : '#fff');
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
    scenes.forEach((scene, host) => {
      if (!scene.visible || !scene.paint) return;
      scene.time = (scene.time + delta) % scene.span;
      // data-frame pins one moment of the loop, which is how the posters are rendered.
      scene.paint(scene.ctx, host.dataset.frame ? +host.dataset.frame : scene.time / scene.span);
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
    const drawing = drawings[host.dataset.motion];
    scene.span = drawing.span || duration;
    scene.ctx = layer(null, drawing.scale);
    scene.paint = drawing(source);
    scene.paint(scene.ctx, +host.dataset.frame || 0);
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
