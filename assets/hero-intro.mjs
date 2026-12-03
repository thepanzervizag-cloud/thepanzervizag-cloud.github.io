// Homepage only: animate the existing logo without replacing the live hero gradient.
const documentRoot = document.documentElement;
const pending = 'pz-intro-pending';
const running = 'pz-intro-running';

async function playIntro() {
  if (!documentRoot.classList.contains(pending)) return;
  const home = document.getElementById('panzer-home');
  const logo = home?.querySelector('.pz-head .pz-main-logo');
  const selectors = '.pz-head .pz-nav,.pz-head .pz-menu,.pz-hero > .pz-eyebrow,.pz-hero > #pz-headline,.pz-hero > .pz-intro,.pz-hero > .pz-search,.pz-hero > .pz-motion-toggle';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = window.visualViewport ?? window;
  const interactions = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin'];
  const animations = new Set();
  let timeout;
  let stopped = false;
  let introWidth, introHeight;

  function checkViewport() {
    if (introWidth != null && (
      Math.abs((viewport.width ?? innerWidth) - introWidth) > 4 ||
      Math.abs((viewport.height ?? innerHeight) - introHeight) > 4
    )) stop();
  }
  function checkScroll() { if (window.scrollY > 1) stop(); }

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timeout);
    documentRoot.classList.remove(pending, running);
    for (const animation of animations) animation.cancel();
    for (const type of interactions) window.removeEventListener(type, stop, true);
    viewport.removeEventListener('resize', checkViewport);
    window.removeEventListener('scroll', checkScroll, true);
    motion.removeEventListener('change', stop);
    window.removeEventListener('pagehide', stop);
  }

  try {
    if (!logo || motion.matches || window.scrollY > 1 || document.hidden) return;
    for (const type of interactions) window.addEventListener(type, stop, {capture: true, passive: true});
    viewport.addEventListener('resize', checkViewport, {passive: true});
    window.addEventListener('scroll', checkScroll, {capture: true, passive: true});
    motion.addEventListener('change', stop);
    window.addEventListener('pagehide', stop);
    await logo.decode();
    if (stopped || !documentRoot.classList.contains(pending)) return;
    if (!home.querySelector('.pz-atmosphere')) return;
    const rect = logo.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const vw = introWidth = viewport.width ?? window.innerWidth;
    const vh = introHeight = viewport.height ?? window.innerHeight;
    const dx = vw / 2 + (viewport.offsetLeft ?? 0) - (rect.left + rect.width / 2);
    const dy = vh / 2 + (viewport.offsetTop ?? 0) - (rect.top + rect.height / 2);
    const scale = Math.min(vw * 0.70, vh * 0.55, 390) / rect.width;
    const center = size => `translate(${dx}px, ${dy}px) scale(${size})`;

    documentRoot.classList.add(running);
    timeout = setTimeout(stop, 2350);
    const appearDuration = 225;
    const centerHold = 500;
    const flightDuration = appearDuration + centerHold + 755;
    const logoFlight = logo.animate([
      {transform: center(scale * 0.94), opacity: 0, offset: 0, easing: 'ease-out'},
      {transform: center(scale), opacity: 1, offset: appearDuration / flightDuration},
      {transform: center(scale), opacity: 1, offset: (appearDuration + centerHold) / flightDuration, easing: 'cubic-bezier(.45,0,.2,1)'},
      {transform: 'translate(0px, 0px) scale(1)', opacity: 1, offset: 1}
    ], {duration: flightDuration, fill: 'both'});
    animations.add(logoFlight);
    // Keep the resting layout and controls in place; only their opacity changes.
    const reveals = [...home.querySelectorAll(selectors)]
      .filter(node => node.getClientRects().length)
      .map((node, i) => node.animate([{opacity: 0}, {opacity: 1}], {
        duration: 380, delay: flightDuration + Math.min(i, 5) * 35, easing: 'ease-out', fill: 'both'
      }));
    for (const animation of reveals) animations.add(animation);
    await Promise.all([...animations].map(animation => animation.finished));
  } catch {
    // A failed load or an interrupted animation leaves the normal homepage visible.
  } finally {
    stop();
  }
}

void playIntro();
