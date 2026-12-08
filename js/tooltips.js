export function setControlLabel(button, label) {
  button.setAttribute('aria-label', label);
  button.dataset.tooltip = label;
  button.removeAttribute('title');
}

export function installTooltips() {
  const tooltip = document.createElement('div');
  tooltip.id = 'control-tooltip';
  // The button's accessible name already conveys this text to assistive technology.
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  document.body.append(tooltip);
  let activeButton;
  let hideTimer;

  function hide() {
    clearTimeout(hideTimer);
    tooltip.hidden = true;
    activeButton = undefined;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!activeButton?.matches(':hover, :focus-visible') && !tooltip.matches(':hover')) hide();
    }, 140);
  }

  function show(button) {
    clearTimeout(hideTimer);
    activeButton = button;
    const container = button.closest('dialog, .preview-panel.expanded') || document.fullscreenElement || document.body;
    if (tooltip.parentElement !== container) container.append(tooltip);
    tooltip.textContent = button.dataset.tooltip;
    tooltip.hidden = false;
    const target = button.getBoundingClientRect();
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const left = Math.min(window.innerWidth - width - 8, Math.max(8, target.left + (target.width - width) / 2));
    const top = target.bottom + height + 6 <= window.innerHeight ? target.bottom + 4 : target.top - height - 4;
    tooltip.style.left = left + 'px';
    tooltip.style.top = Math.max(4, top) + 'px';
  }

  for (const button of document.querySelectorAll('button[title], button[data-tooltip]')) {
    button.dataset.tooltip ||= button.title;
    button.removeAttribute('title');
    button.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') show(button); });
    button.addEventListener('pointerleave', scheduleHide);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(button); });
    button.addEventListener('blur', scheduleHide);
    button.addEventListener('click', hide);
  }
  tooltip.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  tooltip.addEventListener('pointerleave', scheduleHide);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !tooltip.hidden) {
      event.preventDefault();
      hide();
    }
  });
  document.addEventListener('fullscreenchange', hide);
  window.addEventListener('resize', hide);
  window.addEventListener('scroll', hide, { capture: true, passive: true });
}
