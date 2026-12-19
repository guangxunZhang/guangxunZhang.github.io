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

  // JIVE, laid out after Fig. 1 of the paper and built up in the order it reads.
  // A sample leaves Gaussian noise. At an early point x_t a small perturbation is
  // drawn from the leading singular directions v1..v3 of the endpoint Jacobian.
  // The perturbed samples fill a much larger volume around the original endpoint.
  // The image crops come from that figure.
  function jive(samples) {
    const themes = {
      light: {
        bg: '#f3f1f9', ink: '#34588c', text: '#2b4876', volume: '#bccbe1', tag: '#e7edf6',
        frame: '#ffffff', shadow: 'rgba(34,54,96,.28)',
      },
      dark: {
        bg: '#181a22', ink: '#8fb2e2', text: '#c5d5ee', volume: '#2a3a57', tag: '#222b3d',
        frame: '#55617a', shadow: 'rgba(0,0,0,.55)',
      },
    };
    const serif = 'Newsreader,Georgia,serif';
    const deg = Math.PI / 180;
    const tint = (hex, o) => hex + Math.round(255 * o).toString(16).padStart(2, '0');
    const N = [92, 232],
      R = 68,
      X = [258, 232],
      r = 37,
      E = [520, 232],
      A = 160,
      B = 124;
    // Source square in the figure, then offset from the ellipsoid centre and drawn size.
    const cards = [
      [1428, 265, 148, 4, -6, 112], // the original endpoint
      [1170, 252, 98, -142, -34, 84],
      [1336, 146, 95, -56, -108, 82],
      [1654, 132, 113, 104, -108, 88],
      [1750, 323, 108, 148, 16, 86],
      [1554, 461, 111, 62, 118, 86],
      [1215, 455, 108, -118, 100, 88],
    ];
    const home = [E[0] + cards[0][3], E[1] + cards[0][4]];
    const X1 = [E[0] - 80, E[1] + 10];
    const bezier = (a, b, c, d) => u => {
      const v = 1 - u;
      return [0, 1].map(i => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]);
    };
    const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const arrive = bezier(N, [N[0] + 62, N[1] - 2], [X[0] - 78, X[1] - 26], X);
    const onward = bezier(X, [X[0] + 70, X[1] - 4], [X1[0] - 70, X1[1] + 14], X1);
    const on = (a, s = 1) => [E[0] + s * A * Math.cos(a * deg), E[1] - s * B * Math.sin(a * deg)];
    // The cone runs from the small sphere to the left side of the ellipsoid.
    const U0 = [X[0] + r * Math.cos(58 * deg), X[1] - r * Math.sin(58 * deg)],
      L0 = [U0[0], 2 * X[1] - U0[1]];
    const rays = cards.slice(1).map(([, , , dx, dy]) => {
      const end = [E[0] + dx, E[1] + dy];
      return bezier(X, [X[0] + 64, X[1] + dy * 0.1], [end[0] - 76, end[1] - dy * 0.3], end);
    });
    const axes = [
      [[X[0] + r * 1.3, X[1]], X[0] + 19, X[1] - 11],
      [[X[0], X[1] - r * 1.55], X[0] + 14, X[1] - r * 1.55 + 13],
      [[X[0] - r * 1.08, X[1] + r * 1.02], X[0] - r * 1.08 - 20, X[1] + r * 1.02 + 15],
    ];

    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const cloud = [];
    while (cloud.length < 120) {
      const radius = 25 * Math.sqrt(-2 * Math.log(1 - rand())),
        angle = tau * rand();
      const speck = [N[0] + radius * Math.cos(angle), N[1] + radius * Math.sin(angle), 1 + 1.3 * rand(), tau * rand(), 1 + Math.floor(3 * rand())];
      if (radius < R - 5) cloud.push(speck);
    }

    function card(ctx, c, k, [x, y], scale, opacity) {
      if (opacity <= 0) return;
      const [sx, sy, side, , , size] = cards[k],
        s = size * scale,
        box = [x - s / 2, y - s / 2, s, s, s * 0.15];
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.roundRect(...box);
      ctx.shadowColor = c.shadow;
      ctx.shadowBlur = 14 * jive.scale;
      ctx.shadowOffsetY = 4 * jive.scale;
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
      stroke(ctx, c.frame, 3.5);
      ctx.restore();
    }
    function pop(u) {
      const v = Math.min(1, Math.max(0, u)) - 1;
      return 1 + 2.4 * v * v * v + 1.4 * v * v;
    }
    function point(ctx, c, pos, radius = 6) {
      ellipse(ctx, ...pos, radius, radius);
      fill(ctx, c.ink);
      stroke(ctx, c.bg, 2.2);
    }
    function words(ctx, str, x, y, color, size = 25) {
      ctx.font = size + 'px ' + serif;
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(str, x, y);
    }
    function math(ctx, base, sub, x, y, color, size = 27) {
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.font = 'italic ' + size + 'px ' + serif;
      ctx.fillText(base, x + 2, y);
      ctx.textAlign = 'left';
      ctx.font = 'italic ' + Math.round(size * 0.68) + 'px ' + serif;
      ctx.fillText(sub, x + 3, y + size * 0.22);
    }
    function faded(ctx, opacity, draw) {
      if (opacity <= 0) return;
      ctx.save();
      ctx.globalAlpha = opacity;
      draw();
      ctx.restore();
    }

    return (ctx, t) => {
      const c = themes[mode()];
      // Everything except the noise and the time axis fades before the loop restarts.
      const out = 1 - ease((t - 0.945) / 0.05);
      const show = (from, span = 0.04) => ease((t - from) / span) * out;
      const soft = tint(c.ink, 0.55);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, width, height);

      // Time axis.
      arrow(ctx, [N[0], 424], [702, 424], tint(c.ink, 0.4), 1.5, 9);
      for (const x of [N[0], X[0], E[0]]) line(ctx, [x, 416], [x, 424], soft, 1.5);
      words(ctx, 'Gaussian noise', N[0], 457, c.text);
      words(ctx, 'Image distribution', E[0], 457, c.text);
      ctx.font = 'italic 25px ' + serif;
      const lead = ctx.measureText('t').width;
      ctx.font = '25px ' + serif;
      const range = ' ∈ [0, 0.2]',
        start = X[0] - (lead + ctx.measureText(range).width) / 2;
      ctx.textAlign = 'left';
      ctx.fillText(range, start + lead, 457);
      ctx.font = 'italic 25px ' + serif;
      ctx.fillText('t', start, 457);

      // Gaussian noise.
      const halo = ctx.createRadialGradient(...N, 0, ...N, R);
      halo.addColorStop(0, tint(c.ink, 0.3));
      halo.addColorStop(1, tint(c.ink, 0.03));
      ellipse(ctx, ...N, R, R);
      fill(ctx, halo);
      stroke(ctx, soft, 1.6, [0.1, 5.4]);
      for (const [x, y, radius, phase, speed] of cloud) {
        ctx.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(phase + tau * speed * t));
        ellipse(ctx, x, y, radius, radius);
        fill(ctx, c.ink);
      }
      ctx.globalAlpha = 1;
      math(ctx, 'x', '0', N[0] - 4, N[1] + 33, c.text);

      const toX = ease((t - 0.017) / 0.068),
        toE = ease((t - 0.2) / 0.068);

      // The cone sweeps forward from the perturbation sphere and opens with the
      // endpoint volume, whose slowly turning grid lets it read as a solid.
      const cone = ease((t - 0.36) / 0.07),
        volume = ease((t - 0.37) / 0.1),
        s = 0.55 + 0.45 * volume;
      faded(ctx, cone > 0 ? out : 0, () => {
        ctx.beginPath();
        ctx.rect(X[0], 0, (E[0] - X[0]) * cone, height);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(...U0);
        for (let a = 128; a <= 232; a += 4) ctx.lineTo(...on(a, s));
        ctx.lineTo(...L0);
        ctx.closePath();
        fill(ctx, tint(c.ink, 0.1));
        line(ctx, U0, on(128, s), soft, 1.5);
        line(ctx, L0, on(232, s), soft, 1.5);
      });
      faded(ctx, ease((t - 0.37) / 0.045) * out, () => {
        const grid = tint(c.ink, 0.3);
        ellipse(ctx, ...E, A * s, B * s);
        fill(ctx, c.volume);
        ellipse(ctx, ...E, A * s, B * s * 0.3);
        stroke(ctx, grid, 1.2);
        for (const turn of [0, 2.2]) {
          ellipse(ctx, ...E, A * s * (0.56 + 0.3 * Math.sin(tau * 2 * t + turn)), B * s);
          stroke(ctx, grid, 1.2);
        }
        ellipse(ctx, ...E, A * s, B * s);
        stroke(ctx, c.ink, 2);
      });

      // The unperturbed sample: solid up to x_t, dashed onward to its endpoint x_1.
      faded(ctx, out, () => {
        if (toX > 0) {
          path(ctx, arrive, 0, toX);
          stroke(ctx, c.ink, 2.6);
        }
        if (toE > 0) {
          path(ctx, onward, 0, toE);
          stroke(ctx, c.ink, 2.2, [7, 6]);
        }
      });

      // Perturbed samples leave x_t one after another and travel out to the
      // boundary of the endpoint volume. Each image appears only once its sample lands.
      const flights = rays.map((ray, j) => {
        const leave = 0.47 + 0.032 * j;
        return { ray, go: ease((t - leave) / 0.07), landed: (t - leave - 0.07) / 0.05 };
      });
      for (const { ray, go, landed } of flights)
        faded(ctx, go > 0 && landed < 1 ? out * (1 - ease(landed)) : 0, () => {
          path(ctx, ray, 0, go, 40);
          stroke(ctx, c.ink, 2, [6, 6]);
        });

      // Samples keep streaming through the cone once everything is in place.
      const steady = show(0.75);
      if (steady > 0)
        rays.forEach((ray, j) => {
          const u = (4 * t + 0.37 * j) % 1;
          faded(ctx, 0.75 * steady * Math.sin(Math.PI * u), () => {
            ellipse(ctx, ...ray(0.08 + 0.8 * u), 3.6, 3.6);
            fill(ctx, c.ink);
          });
        });

      // Local perturbation space at x_t.
      const grown = ease((t - 0.085) / 0.038);
      faded(ctx, grown * out, () => {
        const s = r * (0.5 + 0.5 * grown);
        const shade = ctx.createRadialGradient(X[0], X[1] + 7, 0, ...X, s);
        shade.addColorStop(0, tint(c.ink, 0.42));
        shade.addColorStop(1, tint(c.ink, 0.1));
        ellipse(ctx, ...X, s, s);
        fill(ctx, shade);
        stroke(ctx, c.ink, 1.8);
        ellipse(ctx, ...X, s, s * 0.3);
        stroke(ctx, soft, 1.2);
        ellipse(ctx, ...X, s * (0.5 + 0.32 * Math.sin(tau * 3 * t)), s);
        stroke(ctx, soft, 1.2);
      });
      axes.forEach(([tip, x, y], i) => {
        const reach = ease((t - 0.118 - 0.023 * i) / 0.034);
        faded(ctx, reach * out, () => {
          arrow(ctx, X, mix(X, tip, reach), c.ink, 1.9, 9);
          math(ctx, 'v', String(i + 1), x, y, c.text, 23);
        });
      });
      faded(ctx, show(0.085), () => math(ctx, 'x', 't', X[0] - 2, X[1] + r + 34, c.text));
      faded(ctx, show(0.17), () => {
        words(ctx, 'Local perturbation', 306, 50, c.text);
        words(ctx, 'space', 306, 78, c.text);
        arrow(ctx, [320, 90], [X[0] + r * Math.cos(35 * deg) + 3, X[1] - r * Math.sin(35 * deg) - 3], c.ink, 1.5, 9);
      });
      faded(ctx, show(0.72), () => {
        words(ctx, 'Maximal endpoint volume', 566, 50, c.text);
        const [x, y] = on(80);
        arrow(ctx, [566, 62], [x + 1, y - 4], c.ink, 1.5, 9);
      });

      // x_1 and the image it decodes to.
      faded(ctx, show(0.266, 0.025), () => {
        line(ctx, X1, [home[0] - 50, X1[1] - 5], c.ink, 1.8);
        point(ctx, c, X1, 5);
        math(ctx, 'x', '1', X1[0] - 5, X1[1] - 12, c.text, 24);
      });
      card(ctx, c, 0, home, 0.7 + 0.3 * pop((t - 0.28) / 0.047), ease((t - 0.28) / 0.025) * out);
      flights.forEach(({ ray, go, landed }, j) => {
        if (go > 0 && go < 1) point(ctx, c, ray(go), 5.5);
        if (landed > 0) card(ctx, c, j + 1, ray(1), 0.7 + 0.3 * pop(landed), ease(landed * 2) * out);
      });
      faded(ctx, show(0.317), () => {
        const y = home[1] + cards[0][5] / 2 + 5;
        ctx.beginPath();
        ctx.roundRect(home[0] - 77, y, 154, 24, 7);
        fill(ctx, tint(c.tag, 0.94));
        words(ctx, 'original endpoint', home[0], y + 18, c.text, 18);
      });

      if (toX > 0 && toX < 1) point(ctx, c, arrive(toX), 6.5);
      if (toE > 0 && toE < 1) point(ctx, c, onward(toE), 5.5);
      point(ctx, c, N, 6);
      faded(ctx, toX >= 1 ? out : 0, () => point(ctx, c, X, 5.5));
    };
  }
  jive.scale = 2;
  jive.span = 13000;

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
    const left = 58, right = 652, delta = 28, bracket = right + 28;
    const x = u => left + (right - left) * u;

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
      const samples = [], gaps = [];

      function lane(title, titleY, color, ref, neighbor) {
        paper.font = '36px Georgia,serif';
        paper.textAlign = 'left';
        paper.fillStyle = navy;
        paper.fillText(title, 36, titleY);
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
        gaps.push({from: ref(1), to: neighbor(1), color});
        for (const [curve, ink] of [[ref, blue], [neighbor, color]]) {
          path(trajectories, u => [x(u), curve(u)], 0, 1, steps);
          stroke(trajectories, ink + 'a0', 3.6);
          const start = [left, curve(0)], end = [right, curve(1)];
          samples.push({start, end, ink, curve});
          // Stop just short of the output dot so the arrowhead remains distinct.
          const tip = [right - 17, end[1] - 17 * (end[1] - start[1]) / (right - left)];
          arrow(prediction, start, tip, c.ring + 'df', 9, 26);
          arrow(prediction, start, tip, ink, 5, 21);
          dot(prediction, end, ink, 11, c.ring);
        }
      }

      lane('Mean Flow', 54, c.red, ...wild);
      lane('Stable Mean Flow', 303, c.green, stable, u => stable(u) - delta + 4 * ease(u));

      line(paper, [left, 441], [285, 441], navy, 2.5);
      label(paper, '1 step', 355, 451, navy, 34, false);
      arrow(paper, [425, 441], [right, 441], navy, 2.5, 16);
      return {paper, trajectories, prediction, samples, gaps, ring: c.ring};
    }
    const built = {};

    return (ctx, t) => {
      const theme = mode();
      const {paper, trajectories, prediction, samples, gaps, ring} = built[theme] || (built[theme] = build(themes[theme]));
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
      // A head rides each trajectory while it is being integrated.
      if (progress > 0 && progress < 1)
        for (const {curve, ink} of samples) dot(ctx, [x(progress), curve(progress)], ink, 6, ring);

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
        // Then measure how far apart the two outputs ended up.
        const measured = ease((phase - jump - 0.02) / 0.1);
        for (const {from, to, color} of gaps) {
          const reach = from + (to - from) * measured;
          line(ctx, [bracket, from], [bracket, reach], color, 2.8);
          line(ctx, [bracket - 6, from], [bracket + 6, from], color, 2.8);
          line(ctx, [bracket - 6, reach], [bracket + 6, reach], color, 2.8);
        }
        ctx.restore();
      }
      for (const {start, ink} of samples) dot(ctx, start, ink, landed ? 11 - 3 * opacity : 11, ring);
    };
  }
  flow.span = 9000;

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
        // The signals leave one after another, each with a short tail.
        const u = (q - 0.05 * i) / 0.58;
        if (u <= 0 || u >= 1) continue;
        ctx.save();
        ctx.globalAlpha = 0.36;
        for (let j = 1; j <= 3; j++) {
          path(ctx, v => wire(i, v, d), Math.max(0, u - 0.09 * j), u, 14);
          stroke(ctx, colors[i], 12 - 2.4 * j);
        }
        ctx.restore();
        dot(ctx, wire(i, u, d), colors[i], 10, theme === 'dark' ? bg : '#fff');
      }
      // A single outline spreads from the stack as the three scales fuse.
      const fused = (q - 0.7) / 0.2;
      if (fused > 0 && fused < 1) {
        const w = size * (1 + 0.16 * ease(fused)),
          h = w * 0.55;
        ctx.save();
        ctx.globalAlpha = 0.75 * (1 - fused);
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.lineTo(x, y - h);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        stroke(ctx, colors[1], 4);
        ctx.restore();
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
