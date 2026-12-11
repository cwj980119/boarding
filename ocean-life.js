function createBadaOceanLife(context) {
  const fullTurn = Math.PI * 2;
  const fishBody = new Path2D('M -8 0 Q -5 -1 -2 -3.2 Q 4 -5 9 -1 Q 10 0 9 1 Q 5 4 0 3.1 Q -5 2 -8 0 Z');
  const fishFlank = new Path2D('M -6 .4 Q 0 1 3.2 .7 Q 7 .1 9 -.4 Q 7 2.1 3.8 2.6 Q -1 3.3 -6 .4 Z');
  const fishFins = new Path2D('M -3 -2.5 Q -2.8 -3.7 -4.5 -5.7 Q 1 -5.7 3.9 -3.1 M -.4 .4 Q -4.2 2.2 -3 4.7 Q .8 4 1.9 1 Z');
  const schools = [
    { x: 713, y: 179, spread: 192, count: 21, pace: .27, phase: .16, size: .73, color: '#619db3', light: '#b0dee0' },
    { x: 531, y: 275, spread: 111, count: 13, pace: .32, phase: 4.3, size: .55, color: '#29637b', light: '#7dbaca' },
    { x: 784, y: 478, spread: 139, count: 16, pace: .23, phase: 2.7, size: .89, color: '#557e92', light: '#bdc5a3' },
    { x: 430, y: 715, spread: 100, count: 15, pace: .25, phase: 3.8, size: .63, color: '#568f98', light: '#a4dbcf' },
    { x: 696, y: 813, spread: 80, count: 9, pace: .24, phase: 2, size: 1.01, color: '#507b85', light: '#a5c8b7' },
    { x: 728, y: 975, spread: 132, count: 13, pace: .23, phase: 5.2, size: .69, color: '#3b677e', light: '#98bbc8' },
    { x: 483, y: 1108, spread: 105, count: 10, pace: .21, phase: 2.5, size: .94, color: '#406c88', light: '#7fc4cc' },
    { x: 785, y: 1286, spread: 97, count: 9, pace: .19, phase: .38, size: .64, color: '#426e81', light: '#7ebeb7' },
  ].map((school) => ({
    ...school,
    fish: Array.from({ length: school.count }, (_, index) => {
      const offset = index * 2.39996;
      const radius = Math.sqrt((index + .5) / school.count);
      return {
        x: Math.cos(offset) * radius * school.spread * .53,
        y: Math.sin(offset) * radius * (14 + school.spread * .065),
        size: school.size * (.62 + (index * 17 % 21) / 26),
        phase: offset,
      };
    }),
  }));
  const rays = [
    { x: 579, y: 491, size: .91, roam: 67, phase: .5, pace: .16, opacity: .67 },
    { x: 713, y: 1065, size: .65, roam: 49, phase: 2.1, pace: .12, opacity: .65 },
  ];
  const jellies = [
    { x: 611, y: 690, size: .53, phase: 1.2, color: '#9adce6' },
    { x: 690, y: 747, size: .8, phase: 3, color: '#b8c5ee' },
    { x: 741, y: 806, size: .4, phase: 2, color: '#81e1d9' },
    { x: 486, y: 996, size: .52, phase: 2.3, color: '#98cddc' },
    { x: 572, y: 1053, size: .68, phase: .3, color: '#9fbfe9' },
    { x: 609, y: 1306, size: .4, phase: 4.8, color: '#9edeee' },
  ];

  function renderSchool(school, time, inFrame) {
    const phase = time * school.pace + school.phase;
    const centerX = school.x + Math.sin(phase) * school.spread * .28;
    const centerY = school.y + Math.sin(phase * 1.57) * 9;
    if (!inFrame(centerX, centerY, school.spread * .56 + 12, 53)) return;

    for (const fish of school.fish) {
      const rhythm = time * 3.8 + fish.phase;
      const turn = Math.tanh(Math.cos(phase + Math.sin(fish.phase) * .14) * 3);
      const x = centerX + fish.x + Math.sin(rhythm * .37) * 3.4;
      const y = centerY + fish.y + Math.sin(rhythm * .61) * 2.4 + fish.x * Math.sin(phase) * .075;
      if (!inFrame(x, y, 14, 8)) continue;

      context.save();
      context.translate(x, y);
      context.rotate(Math.cos(rhythm * .74) * .1 + Math.cos(phase * 1.57) * .14 * turn);
      context.scale(fish.size * turn, fish.size);
      context.globalAlpha = .43 + Math.abs(turn) * .34;
      context.fillStyle = school.color;
      context.fill(fishFins);
      context.beginPath();
      const beat = Math.sin(rhythm * 1.8);
      context.moveTo(-6, 0);
      context.quadraticCurveTo(-10, -1.4, -14 + beat * 2.1, -4 + beat * 1.5);
      context.lineTo(-12.4 + beat * 1.7, beat * .5);
      context.lineTo(-14 + beat * 2.1, 3.6 + beat * 1.2);
      context.quadraticCurveTo(-10, 1.4, -6, 0);
      context.fill();
      context.fillStyle = '#234759';
      context.fill(fishBody);
      context.fillStyle = school.color;
      context.fill(fishFlank);
      context.beginPath();
      context.moveTo(-4.6, -1.7);
      context.quadraticCurveTo(1.5, -3.2, 6.2, -2);
      context.strokeStyle = school.light;
      context.lineWidth = .63;
      context.stroke();
      context.restore();
    }
  }

  function renderRay(ray, time, inFrame) {
    const phase = time * ray.pace + ray.phase;
    const x = ray.x + Math.sin(phase) * ray.roam;
    const y = ray.y + Math.sin(phase * 1.3) * 15;
    if (!inFrame(x, y, 79 * ray.size, 53 * ray.size)) return;
    const turn = Math.tanh(Math.cos(phase) * 2.8);
    const wave = Math.sin(time * 1.7 + ray.phase);
    const wing = wave * 13;

    context.save();
    context.globalAlpha = ray.opacity;
    context.translate(x, y);
    context.rotate(Math.sin(phase) * .12);
    context.scale(ray.size * turn, ray.size);
    context.beginPath();
    context.moveTo(-13, 3);
    context.bezierCurveTo(-36, 3, -55, 15 + wave * 7, -73, 8 + wave * 4);
    context.strokeStyle = '#638b9a';
    context.lineWidth = 1.35;
    context.stroke();

    const back = context.createLinearGradient(0, -27, 1, 27);
    back.addColorStop(0, '#528b9e');
    back.addColorStop(.35, '#33596e');
    back.addColorStop(.64, '#25495f');
    back.addColorStop(1, '#112b40');
    context.beginPath();
    context.moveTo(22, -4);
    context.bezierCurveTo(7, -15, -8, -17, -32, -38 + wing);
    context.bezierCurveTo(-43, -42 + wing, -31, -15, -25, -8);
    context.quadraticCurveTo(-22, 0, -30, 5);
    context.quadraticCurveTo(-18, 12, -15, 19 + wing * .39);
    context.bezierCurveTo(-11, 23, -5, 29 - wing, -8, 38 - wing);
    context.bezierCurveTo(7, 30 - wing, 18, 15, 22, 5);
    context.quadraticCurveTo(27, 1, 22, -4);
    context.fillStyle = back;
    context.fill();
    context.strokeStyle = '#86adbc64';
    context.lineWidth = .83;
    context.stroke();
    context.beginPath();
    context.moveTo(9, -2);
    context.quadraticCurveTo(-13, -9, -28, -28 + wing * .76);
    context.moveTo(8, 3);
    context.quadraticCurveTo(1, 15, -5, 24 - wing * .61);
    context.strokeStyle = '#86adbc4f';
    context.lineWidth = 2.1;
    context.stroke();
    context.beginPath();
    context.moveTo(20, 4);
    context.quadraticCurveTo(18, 11, 27, 11);
    context.moveTo(20, -4);
    context.quadraticCurveTo(23, -8, 27, -5);
    context.stroke();
    context.restore();
  }

  function renderJelly(jelly, time, inFrame) {
    const phase = time * .83 + jelly.phase;
    const x = jelly.x + Math.sin(time * .16 + jelly.phase) * 19;
    const y = jelly.y + Math.sin(time * .23 + jelly.phase) * 20 + Math.cos(phase) * 3;
    if (!inFrame(x, y, 27 * jelly.size, 77 * jelly.size)) return;
    const spread = 1 + Math.sin(phase) * .17;
    const dome = 22 - Math.sin(phase) * 4;

    context.save();
    context.translate(x, y);
    context.rotate(Math.sin(phase * .63) * .16);
    context.scale(jelly.size, jelly.size);
    for (let strand = 0; strand < 9; strand += 1) {
      const base = (strand - 4) * 3.55 * spread;
      const flow = Math.sin(phase * 1.3 + strand * 1.47);
      const length = 34 + strand * 11 % 24;
      context.beginPath();
      context.moveTo(base, 1);
      context.bezierCurveTo(base + 11 * flow, 18, base - 8 * flow, length - 17, base + 12 * flow, length + 3 * flow);
      context.strokeStyle = jelly.color + (strand % 3 === 0 ? '70' : '42');
      context.lineWidth = strand % 3 === 0 ? 1.04 : .65;
      context.stroke();
    }
    const gel = context.createLinearGradient(0, -dome, 0, 7);
    gel.addColorStop(0, jelly.color + 'a3');
    gel.addColorStop(.45, jelly.color + '32');
    gel.addColorStop(1, jelly.color + '65');
    context.beginPath();
    context.moveTo(-21 * spread, 1);
    context.bezierCurveTo(-19 * spread, -dome - 4, 17 * spread, -dome - 7, 21 * spread, 1);
    context.bezierCurveTo(17 * spread, 7, -16 * spread, 8, -21 * spread, 1);
    context.fillStyle = gel;
    context.fill();
    context.strokeStyle = jelly.color + 'a1';
    context.lineWidth = 1.1;
    context.stroke();

    context.beginPath();
    for (let rib = -2; rib <= 2; rib += 1) {
      context.moveTo(rib * 4, -dome * .64);
      context.quadraticCurveTo(rib * 8.3 * spread, -dome * .45, rib * 7.5 * spread, 3);
    }
    context.globalAlpha = .6 + Math.sin(phase) ** 2 * .4;
    context.strokeStyle = jelly.color + '63';
    context.lineWidth = .8;
    context.stroke();
    context.restore();
  }

  return function drawLife(time, { left, right, top, bottom }) {
    const inFrame = (x, y, radiusX, radiusY) => x + radiusX >= left && x - radiusX <= right
      && y + radiusY >= top && y - radiusY <= bottom;
    for (const school of schools) renderSchool(school, time, inFrame);
    for (const ray of rays) renderRay(ray, time, inFrame);
    for (const jelly of jellies) renderJelly(jelly, time, inFrame);
  };
}
