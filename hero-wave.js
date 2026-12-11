function mountBadaHeroWave(root) {
  const image = root.querySelector('.hero-image');
  const canvas = root.querySelector('.hero-wave');
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let nextFrame = 0;
  let visible = false;
  let crop;

  function measure() {
    if (!image.naturalWidth) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const density = Math.min(1.2, devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);

    const [positionX, positionY] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * 1.03;
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const x = (image.naturalWidth - sourceWidth) * positionX / 100;
    const y = (image.naturalHeight - sourceHeight) * positionY / 100;
    const first = width * .24;
    const count = width >= 800 ? 52 : 36;
    const stripeWidth = (width - first) / count;
    crop = {
      height, scale, sourceHeight, y,
      strips: Array.from({ length: count }, (_, index) => {
        const left = first + index * stripeWidth;
        const size = Math.min(stripeWidth + 1.5, width - left);
        return { left, size, sourceX: x + left / scale, weight: (index / count) ** 1.4 };
      }),
    };
    context.drawImage(image, x, y, sourceWidth, sourceHeight, 0, 0, width, height);
  }

  function draw(now) {
    frame = 0;
    const { height, scale, sourceHeight, strips, y } = crop;
    const seconds = now * .001;
    const swell = Math.min(7, height * .011);

    for (const { left, size, sourceX, weight } of strips) {
      const ripple = Math.sin(left * .018 - seconds * 1.42) + .28 * Math.sin(left * .052 - seconds * 2.1);
      const offset = weight * swell * ripple / scale;
      const sourceTop = Math.min(image.naturalHeight - sourceHeight, Math.max(0, y + offset));
      context.drawImage(image, sourceX, sourceTop, size / scale, sourceHeight, left, 0, size, height);
    }

    canvas.classList.add('is-moving');
    nextFrame = setTimeout(() => {
      nextFrame = 0;
      reconcile();
    }, 28);
  }

  function reconcile() {
    const animate = visible && !document.hidden && !reducedMotion.matches && crop;
    if (animate && !frame && !nextFrame) frame = requestAnimationFrame(draw);
    if (!animate) {
      cancelAnimationFrame(frame);
      clearTimeout(nextFrame);
      frame = 0;
      nextFrame = 0;
      canvas.classList.remove('is-moving');
    }
  }

  function resize() {
    measure();
    reconcile();
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .19;
    reconcile();
  }, { threshold: [.19] }).observe(canvas);
  image.addEventListener('load', resize);
  reducedMotion.addEventListener('change', reconcile);
  document.addEventListener('visibilitychange', reconcile);
  resize();
}
