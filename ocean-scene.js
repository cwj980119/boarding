function createBadaOcean(stage, names) {
  const canvas = stage.querySelector('.ocean-canvas');
  const image = stage.querySelector('.ocean-image');
  const caption = stage.querySelector('.ocean-discovery');
  const captionName = caption.querySelector('.ocean-name');
  const captionOperation = caption.querySelector('.ocean-operation');
  const context = canvas.getContext('2d');
  if (!context) return null;
  const drawLife = createBadaOceanLife(context);

  const worldWidth = Number(image.getAttribute('width'));
  const worldHeight = Number(image.getAttribute('height'));
  // All coordinates belong to one photograph. The first pose is the surface approach.
  const overview = { x: 628, y: 302, zoom: 1.035 };
  const stations = [
    { x: 638, y: 337, zoom: 1.77, pin: [744, 351], operation: '질문과 응답' },
    { x: 762, y: 614, zoom: 1.91, pin: [891, 534], operation: '실험 기록 탐색' },
    { x: 502, y: 857, zoom: 1.91, pin: [615, 790], operation: '측정값 시각화' },
    { x: 666, y: 1180, zoom: 1.83, pin: [808, 1114], operation: '조건별 결과 예측' },
  ];
  const route = [overview, ...stations];
  const tau = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
  const wrap = (value) => value - Math.floor(value);
  const ease = (value) => value * value * (3 - 2 * value);
  let width = 0;
  let height = 0;
  let density = 1;
  let camera;
  let lastPosition = NaN;
  let lastStation = -2;

  function spline(a, b, c, d, t) {
    return .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3);
  }

  function makeCurve(anchors) {
    const points = [];
    for (let i = 0; i < anchors.length - 1; i += 1) {
      const a = anchors[Math.max(0, i - 1)];
      const b = anchors[i];
      const c = anchors[i + 1];
      const d = anchors[Math.min(anchors.length - 1, i + 2)];
      for (let part = 0; part < 12; part += 1) {
        const t = part / 12;
        points.push([spline(a[0], b[0], c[0], d[0], t), spline(a[1], b[1], c[1], d[1], t)]);
      }
    }
    points.push(anchors[anchors.length - 1]);
    return points;
  }

  function along(curve, phase) {
    const index = clamp(phase) * (curve.length - 1);
    const a = curve[Math.floor(index)];
    const b = curve[Math.ceil(index)];
    return [mix(a[0], b[0], index % 1), mix(a[1], b[1], index % 1)];
  }

  const mainCurrent = makeCurve([
    [846, 94], [758, 221], [638, 346], [607, 458], [729, 577], [743, 639],
    [650, 755], [499, 862], [537, 1005], [647, 1091], [666, 1178], [739, 1275],
  ]);
  const inflows = [
    makeCurve([[799, 258], [753, 296], [698, 317], [638, 346]]),
    makeCurve([[479, 256], [489, 307], [558, 329], [638, 346]]),
  ];
  const questionTrace = makeCurve([[545, 378], [565, 364], [596, 372], [623, 361], [638, 346]]);
  const replyTrace = makeCurve([[641, 347], [656, 369], [679, 368], [707, 378], [727, 391]]);
  const measurementTrace = makeCurve([[438, 894], [466, 885], [491, 878], [514, 876], [535, 868], [559, 864], [584, 853]]);
  const jets = [
    makeCurve([[367, 1138], [469, 1161], [568, 1173], [640, 1158], [742, 1166], [844, 1199], [990, 1244]]),
    makeCurve([[353, 1194], [465, 1201], [567, 1177], [654, 1199], [746, 1183], [831, 1179], [993, 1154]]),
  ];
  const snow = Array.from({ length: 145 }, (_, i) => ({
    x: (i * 313 + 51) % worldWidth,
    y: (i * 613 + 93) % worldHeight,
    weight: .4 + (i * 7 % 21) / 21,
    phase: i * 2.399,
  }));

  function makeGlow(color) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 72;
    const surface = tile.getContext('2d');
    const gradient = surface.createRadialGradient(36, 36, 0, 36, 36, 36);
    gradient.addColorStop(0, color + 'c2');
    gradient.addColorStop(.2, color + '76');
    gradient.addColorStop(.52, color + '29');
    gradient.addColorStop(1, color + '00');
    surface.fillStyle = gradient;
    surface.fillRect(0, 0, 72, 72);
    return tile;
  }

  const cyan = makeGlow('#00C9E9');
  const mint = makeGlow('#8BE6D6');

  function positionCaption(position) {
    const index = Math.round(position);
    const station = stations[index];
    const focus = station ? ease(clamp(1 - Math.abs(position - index) / .39)) : 0;
    caption.style.opacity = focus.toFixed(3);
    if (!station || !focus) return;

    if (index !== lastStation) {
      captionName.textContent = names[index];
      captionOperation.textContent = station.operation;
      lastStation = index;
    }
    const x = camera.x + station.pin[0] * camera.scale;
    const y = camera.y + station.pin[1] * camera.scale;
    const left = x > width - (width < 500 ? 119 : 160);
    caption.dataset.side = left ? 'left' : 'right';
    // Move the text in screen space while its leader stays at a world-space point.
    caption.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(' + (left ? '-100%' : '0') + ',-50%)';
  }

  function moveCamera(position) {
    const progress = position + 1;
    const index = Math.floor(progress);
    const fraction = progress - index;
    const previous = route[Math.max(0, index - 1)];
    const first = route[index];
    const next = route[Math.min(route.length - 1, index + 1)];
    const after = route[Math.min(route.length - 1, index + 2)];
    const aheadX = spline(previous.x, first.x, next.x, after.x, fraction);
    const aheadY = spline(previous.y, first.y, next.y, after.y, fraction);
    const travel = Math.sin(Math.PI * fraction) ** 2;
    const zoom = mix(first.zoom, next.zoom, fraction) - travel * .16;
    const scale = Math.max(width / worldWidth, height / worldHeight) * zoom;
    const focusX = width * (width < 500 ? .49 : .57);
    const focusY = height * (width < 500 ? .44 : .47);
    const x = clamp(focusX - aheadX * scale, width - worldWidth * scale, 0);
    const y = clamp(focusY - aheadY * scale, height - worldHeight * scale, 0);
    camera = {
      x, y, scale,
      left: -x / scale, right: (width - x) / scale,
      top: -y / scale, bottom: (height - y) / scale,
    };
    image.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + scale.toFixed(5) + ')';
    positionCaption(position);
    lastPosition = position;
  }

  function resize(layoutWidth, layoutHeight, pixelRatio) {
    if (width === layoutWidth && height === layoutHeight && density === pixelRatio) return;
    width = layoutWidth;
    height = layoutHeight;
    density = pixelRatio;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    image.style.width = worldWidth + 'px';
    image.style.height = worldHeight + 'px';
    lastPosition = NaN;
  }

  function visible(first, last) {
    return camera.bottom + 25 >= first && camera.top - 25 <= last;
  }

  function line(curve, color, thickness) {
    context.beginPath();
    context.moveTo(...curve[0]);
    for (let i = 1; i < curve.length; i += 1) context.lineTo(...curve[i]);
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.stroke();
  }

  function glow(x, y, radius, tile = cyan) {
    context.drawImage(tile, x - radius, y - radius, radius * 2, radius * 2);
  }

  function trace(curve, time, count, color, length = .019) {
    context.beginPath();
    for (let i = 0; i < count; i += 1) {
      const phase = wrap(time + (i + .36) / count);
      const [x, y] = along(curve, phase);
      if (!visible(y - 9, y + 9)) continue;
      context.moveTo(...along(curve, Math.max(0, phase - length)));
      context.lineTo(x, y);
    }
    context.lineWidth = 1.35;
    context.strokeStyle = color;
    context.stroke();
  }

  function drawSnow(time) {
    context.beginPath();
    snow.forEach(({ x, y, weight, phase }) => {
      const py = (y + time * (4 + weight * 6)) % worldHeight;
      if (!visible(py, py)) return;
      const px = x + Math.sin(phase + time * .34) * 13;
      const size = weight * 1.04;
      context.moveTo(px + size, py);
      context.arc(px, py, size, 0, tau);
    });
    context.fillStyle = '#c6eff68c';
    context.fill();
  }

  function drawReceiver(time) {
    inflows.forEach((inflow, index) => {
      line(inflow, index ? '#80b9dd32' : '#a0eeed3c', .95);
      trace(inflow, time * (.22 - index * .036), 4, '#bdffef80');
    });
    line(questionTrace, '#8ce9fe62', .85);
    line(replyTrace, '#b4fff36b', .85);
    const phase = wrap(time * .34 + .15);
    const answering = phase >= .48;
    const tracePath = answering ? replyTrace : questionTrace;
    const position = answering ? (phase - .48) / .52 : phase / .48;
    const [x, y] = along(tracePath, position);
    const processing = Math.max(0, 1 - Math.abs(phase - .48) * 9);
    glow(638, 346, 24 + processing * 19, mint);
    glow(x, y, 15, answering ? mint : cyan);
    for (let i = 0; i < 3; i += 1) {
      const sample = position - i * .065;
      if (sample < 0) continue;
      const [px, py] = along(tracePath, sample);
      context.save();
      context.globalAlpha *= 1 - i * .25;
      context.beginPath();
      context.arc(px, py, 2.3 - i * .35, 0, tau);
      context.fillStyle = answering ? '#ccfff1' : '#baf3ff';
      context.fill();
      context.restore();
    }
  }

  function drawArchive(time) {
    const row = Math.floor(wrap(time * .19) * 3);
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const y = [572, 621, 672][shelf];
      const from = [676, 666, 650][shelf];
      const to = [844, 843, 830][shelf];
      const phase = wrap(time * .23 - shelf * .16);
      const head = mix(from, to, phase);
      const tail = Math.max(from, head - 39);
      line([[tail, y + (to - tail) * .06], [head, y + (to - head) * .06]], '#a8ffe3c9', 1.5);
      glow(head, y + (to - head) * .06, 21, mint);
      if (shelf === row) {
        const edge = y + (to - from) * .06 + 8;
        line([[from - 9, edge - 9], [from - 9, edge], [from, edge]], '#b8ffe8bf', 1.2);
        line([[to + 8, y + 1], [to + 8, y + 10], [to - 1, y + 10]], '#b8ffe8a3', 1.2);
      }
      // Light builds in discrete capsules as the scan crosses each shelf.
      for (let capsule = 0; capsule < 6; capsule += 1) {
        const x = mix(from + 10, to - 8, capsule / 5);
        const brightness = Math.max(.12, 1 - Math.abs(x - head + 13) * .038);
        context.save();
        context.globalAlpha *= brightness;
        glow(x, y + (to - x) * .06, 10, mint);
        context.restore();
      }
    }
  }

  function drawSurvey(time) {
    const phase = wrap(time * .24 + .18);
    const head = mix(435, 625, phase);
    // The light passes through just the visible contour sheets of the survey instrument.
    context.save();
    context.beginPath();
    context.moveTo(399, 902);
    context.quadraticCurveTo(471, 788, 526, 767);
    context.lineTo(569, 782);
    context.lineTo(624, 815);
    context.lineTo(560, 898);
    context.lineTo(416, 916);
    context.closePath();
    context.clip();
    const alpha = Math.sin(phase * Math.PI);
    context.globalAlpha *= alpha;
    glow(head - 11, mix(874, 821, phase), 36, mint);
    line([[head - 22, 925], [head + 19, 764]], '#b5fff16a', 1.1);
    context.restore();
    line(measurementTrace, '#b4fff46f', 1.5);
    const [x, y] = along(measurementTrace, phase);
    glow(x, y, 16, mint);
    line([along(measurementTrace, Math.max(0, phase - .11)), [x, y]], '#e1fff6ee', 1.4);
    glow(437, 927, 21 + Math.sin(time * .91) ** 2 * 8);
  }

  function drawChamber(time) {
    jets.forEach((jet, index) => {
      line(jet, index ? '#95f1dc3b' : '#61ddf94a', 1.25);
      trace(jet, time * (index ? .138 : .105) + index * .29, 10, index ? '#a1f8df8f' : '#83e5ffc2', .029);
    });
    for (const [index, coordinates] of [[574, 1170], [752, 1181]].entries()) {
      const [x, y] = coordinates;
      const phase = time * (index ? -.91 : .83) + index * 2.3;
      const px = x + Math.cos(phase) * 49;
      const py = y + Math.sin(phase) * 54;
      glow(px, py, 22, index ? mint : cyan);
      context.beginPath();
      context.ellipse(x, y, 48, 55, -.10, phase - .4, phase);
      context.strokeStyle = index ? '#aafdebbb' : '#89f1fccc';
      context.lineWidth = 1.7;
      context.stroke();
      glow(x, y + 5, 17 + Math.sin(phase) ** 2 * 5, index ? mint : cyan);
    }
  }

  const effects = [drawReceiver, drawArchive, drawSurvey, drawChamber];

  function render(position, time) {
    if (!camera || position !== lastPosition) moveCamera(position);
    const { x, y, scale } = camera;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale * density, 0, 0, scale * density, x * density, y * density);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    drawSnow(time);
    drawLife(time, camera);
    line(mainCurrent, '#72daf735', 1.05);
    trace(mainCurrent, time * .087, 18, '#b2f7ff9a');
    effects.forEach((draw, index) => {
      const { y: depth } = stations[index];
      if (!visible(depth - 157, depth + 157)) return;
      const discovery = ease(clamp(1 - Math.abs(position - index) / .92));
      context.save();
      context.globalAlpha = .16 + .84 * discovery;
      draw(time);
      context.restore();
    });
  }

  return { resize, render };
}
