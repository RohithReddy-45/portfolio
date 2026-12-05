const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
let resetStatus: ReturnType<typeof setTimeout>;
copyButton?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyButton.dataset.email ?? '');
    if (copyStatus) copyStatus.textContent = 'Copied!';
  } catch {
    if (copyStatus) copyStatus.textContent = 'Select the address to copy.';
  }
  clearTimeout(resetStatus);
  resetStatus = setTimeout(() => { if (copyStatus) copyStatus.textContent = ''; }, 3000);
});


const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const name = document.querySelector<HTMLElement>('.kinetic-name');
const letters = Array.from(document.querySelectorAll<HTMLElement>('.name-letter'));
let pointerFrame = 0;
name?.addEventListener('pointermove', (event) => {
  if (reduceMotion.matches || !finePointer.matches) return;
  cancelAnimationFrame(pointerFrame);
  pointerFrame = requestAnimationFrame(() => {
    for (const letter of letters) {
      const box = letter.getBoundingClientRect();
      const distance = event.clientX - (box.left + box.width / 2);
      const lift = Math.max(0, 1 - Math.abs(distance) / 100);
      letter.style.transform = `translateY(${-lift * 12}px) rotate(${distance > 0 ? -lift * 5 : lift * 5}deg)`;
    }
  });
});
function resetName() {
  cancelAnimationFrame(pointerFrame);
  for (const letter of letters) letter.style.transform = '';
}
name?.addEventListener('pointerleave', resetName);
reduceMotion.addEventListener('change', () => {
  resetName();
  if (reduceMotion.matches) {
    for (const letter of letters) {
      for (const animation of letter.getAnimations()) animation.cancel();
    }
  }
});
let replayAnimations: Animation[] = [];
document.getElementById('replay-intro')?.addEventListener('click', () => {
  if (reduceMotion.matches) return;
  resetName();
  for (const animation of replayAnimations) animation.cancel();
  replayAnimations = letters.map((letter,index) => letter.animate([
    { transform: 'translateY(0) rotate(0)' },
    { transform: 'translateY(-12px) rotate(-6deg)', offset: 0.4 },
    { transform: 'translateY(0) rotate(0)' },
  ], { duration: 500, delay: index * 30, easing: 'cubic-bezier(.23,1,.32,1)' }));
});

const filterButtons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
const projectRows = document.querySelectorAll<HTMLDetailsElement>('.project');
const projectCount = document.getElementById('project-count');
const filterStatus = document.getElementById('filter-status');
for (const button of filterButtons) {
  button.addEventListener('click', (event) => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    for (const other of filterButtons) other.setAttribute('aria-pressed', String(other === button));
    let visible = 0;
    for (const row of projectRows) {
      row.hidden = button.dataset.filter !== 'all' && !row.dataset.platforms?.split(' ').includes(button.dataset.filter!);
      for (const animation of row.getAnimations()) animation.cancel();
      if (!row.hidden) {
        if (!reduceMotion.matches && event.detail > 0) row.animate([
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 180, delay: visible * 20, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
        visible++;
      }
    }
    if (projectCount) projectCount.textContent = String(visible);
    if (filterStatus) filterStatus.textContent = `${visible} ${button.textContent?.trim()} projects shown`;
  });
}


if (!reduceMotion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reduceMotion.matches) entry.target.animate([
        { opacity: 0.4, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 450, easing: 'cubic-bezier(.23,1,.32,1)' });
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.1 });
  document.querySelectorAll('main > section').forEach(section => reveal.observe(section));
}

export {};
