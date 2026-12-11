(() => {
  const root = document.querySelector('.bada-onboarding');
  if (!root) return;
  mountBadaHeroWave(root);

  const stage = root.querySelector('.flow-stage');
  const layout = stage.closest('.flow-layout');
  const workflow = layout.closest('.workflow');
  const chapters = [...layout.querySelectorAll('.flow-chapter')];
  const links = [...stage.querySelectorAll('.flow-jumps a')];
  const ocean = createBadaOcean(stage, links.map((link) => link.textContent.trim()));
  if (!ocean) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const split = matchMedia('(min-width: 56rem), (min-width: 45rem) and (max-height: 32rem)');
  const visibleArea = .22;
  const last = chapters.length - 1;
  const clamp = (value) => Math.min(last, Math.max(-1, value));
  let centers = [];
  let stageHeight = 0;
  let stageTop = 0;
  let viewport = innerHeight;
  let visible = false;
  let frame = 0;
  let timer = 0;
  let measurements = 0;
  let scrollUntil = 0;
  let lastOffset = scrollY;
  let progress = -1;
  let position = -1;
  let previousFrame = 0;
  let settling;
  let jump;
  let active = null;

  function markCurrent(index) {
    if (index === active) return;
    if (active !== null && active >= 0) {
      links[active].removeAttribute('aria-current');
      chapters[active].classList.remove('is-current');
    }
    if (index >= 0) {
      links[index].setAttribute('aria-current', 'step');
      chapters[index].classList.add('is-current');
    }
    active = index;
  }

  function readingLine() {
    return split.matches ? viewport * .48 : (viewport + Math.min(stageTop + stageHeight, viewport)) / 2;
  }

  function measureScroll() {
    if (!centers.length) return;
    const reader = scrollY + readingLine();
    const next = centers.findIndex((y) => y >= reader);
    if (next <= 0) {
      progress = next === 0 ? -1 : last;
      return;
    }
    const previous = next - 1;
    progress = clamp(previous - 1 + (reader - centers[previous]) / (centers[next] - centers[previous]));
  }

  function requestFrame(immediate = true) {
    if (!visible || document.hidden || frame) return;
    if (immediate) {
      clearTimeout(timer);
      timer = 0;
      frame = requestAnimationFrame(render);
    } else if (!timer) {
      timer = setTimeout(() => {
        timer = 0;
        requestFrame();
      }, 35);
    }
  }

  function render(now) {
    frame = 0;
    if (!visible || document.hidden) return;

    const moving = !jump && !reduced.matches && now < scrollUntil;
    const target = jump?.index ?? (moving ? progress : Math.round(progress));
    const elapsed = previousFrame ? Math.min(65, now - previousFrame) : 16.7;
    previousFrame = now;
    if (reduced.matches) {
      settling = null;
      position = target;
    } else if (moving) {
      settling = null;
      position += (target - position) * (1 - Math.exp(-elapsed / 70));
    } else if (target !== position) {
      if (settling?.target !== target) {
        settling = { target, start: now, from: position, duration: Math.min(690, 235 + Math.abs(target - position) * 190) };
      }
      const fraction = Math.min(1, (now - settling.start) / settling.duration);
      position = fraction === 1 ? target : settling.from + (target - settling.from) * (1 - (1 - fraction) ** 3);
      if (fraction === 1) settling = null;
    }

    markCurrent(jump?.index ?? Math.round(position));
    ocean.render(position, reduced.matches ? 0 : now * .001);
    if (!reduced.matches) requestFrame(moving || settling !== null);
  }

  function measure() {
    measurements = 0;
    const { width, height } = stage.querySelector('.flow-visual').getBoundingClientRect();
    if (!width || !height) return;
    stageHeight = height;
    stageTop = parseFloat(getComputedStyle(stage).top) || 0;
    viewport = innerHeight;
    const offset = scrollY;
    const chapterCenters = chapters.map((article) => {
      const rect = article.getBoundingClientRect();
      return offset + rect.top + rect.height / 2;
    });
    const surface = Math.min(chapterCenters[0] - 120, offset + workflow.getBoundingClientRect().top + readingLine() - 12);
    centers = [surface, ...chapterCenters];
    ocean.resize(width, height, Math.min(devicePixelRatio || 1, split.matches ? 1.55 : 1.35));
    measureScroll();
    requestFrame();
  }

  function scheduleMeasure() {
    if (!measurements) measurements = requestAnimationFrame(measure);
  }

  function onScroll() {
    const offset = scrollY;
    if (jump && jump.offset !== null && Math.abs(jump.offset - offset) > 3) jump = null;
    if (lastOffset !== offset) scrollUntil = performance.now() + 112;
    lastOffset = offset;
    measureScroll();
    requestFrame();
  }

  function cancelJump() {
    jump = null;
  }

  function goToHash() {
    const index = links.findIndex((link) => link.hash === location.hash);
    jump = index < 0 ? null : { index, offset: null };
    measureScroll();
    requestFrame();
  }

  links.forEach((link, index) => link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    jump = { index, offset: null };
    requestFrame();
  }));

  const resizeObserver = new ResizeObserver(scheduleMeasure);
  [stage, layout, ...chapters].forEach((element) => resizeObserver.observe(element));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= visibleArea;
    if (!visible) {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = timer = previousFrame = 0;
      settling = null;
    } else {
      measureScroll();
      if (active === null) position = jump?.index ?? Math.round(progress);
      requestFrame();
    }
  }, { threshold: [visibleArea] }).observe(stage);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scrollend', () => {
    if (jump) jump.offset = scrollY;
  }, { passive: true });
  window.addEventListener('wheel', cancelJump, { passive: true });
  window.addEventListener('touchmove', cancelJump, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.target.closest?.('a, button, input, select, textarea, [contenteditable]')) return;
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancelJump();
  });
  window.addEventListener('hashchange', goToHash);
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('pageshow', scheduleMeasure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = timer = previousFrame = 0;
    } else requestFrame();
  });
  reduced.addEventListener('change', () => requestFrame());
  document.fonts.ready.then(scheduleMeasure);
  goToHash();
  measure();
})();
