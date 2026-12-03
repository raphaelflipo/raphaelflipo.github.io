const focusable = 'a[href], button, select, input, textarea, summary, [tabindex]:not([tabindex="-1"])';

export function createFullscreen(panel, button, { className, label, enter, exit, update, text = true }) {
  const outside = [];
  const originalRole = panel.getAttribute('role');
  const originalLabel = panel.getAttribute('aria-label');
  const originalModal = panel.getAttribute('aria-modal');
  let wasOpen = false;
  let opening = false;
  let restoreFocus = true;
  const expanded = () => document.fullscreenElement === panel || panel.classList.contains(className);

  function notify() {
    const open = expanded();
    const caption = open ? exit : enter;
    button.setAttribute('aria-pressed', String(open));
    button.setAttribute('aria-label', caption);
    button.title = caption;
    if (text) button.textContent = caption;
    if (wasOpen && !open && restoreFocus && !button.hidden && !button.disabled) {
      button.focus({ preventScroll: true });
    }
    wasOpen = open;
    update?.();
  }

  function fallback(open) {
    panel.classList.toggle(className, open);
    if (open) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('aria-label', label);
      for (let child = panel; child !== document.body; child = child.parentElement) {
        for (const sibling of child.parentElement.children) {
          if (sibling === child || sibling.inert) continue;
          sibling.inert = true;
          outside.push(sibling);
        }
      }
      button.focus({ preventScroll: true });
    } else {
      for (const [attribute, value] of [['role', originalRole], ['aria-label', originalLabel], ['aria-modal', originalModal]]) {
        if (value === null) panel.removeAttribute(attribute);
        else panel.setAttribute(attribute, value);
      }
      for (const sibling of outside.splice(0)) sibling.inert = false;
    }
    notify();
  }

  async function close({ focus = true } = {}) {
    restoreFocus = focus;
    if (panel.classList.contains(className)) fallback(false);
    if (document.fullscreenElement === panel) {
      try { await document.exitFullscreen(); } catch { notify(); }
    }
  }

  button.addEventListener('click', async () => {
    if (opening || button.disabled) return;
    if (expanded()) {
      await close();
      return;
    }
    restoreFocus = true;
    opening = true;
    try {
      if (!document.fullscreenEnabled || !panel.requestFullscreen) throw new Error();
      await panel.requestFullscreen();
      button.focus({ preventScroll: true });
      notify();
    } catch {
      if (!document.fullscreenElement && !button.disabled) fallback(true);
    } finally {
      opening = false;
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (wasOpen || document.fullscreenElement === panel) notify();
  });
  document.addEventListener('keydown', event => {
    if (!panel.classList.contains(className)) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      fallback(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...panel.querySelectorAll(focusable)].filter(item =>
      !item.matches(':disabled, [tabindex="-1"]') && item.getClientRects().length &&
      getComputedStyle(item).visibility === 'visible');
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement !== edge && panel.contains(document.activeElement)) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0])?.focus();
  });
  notify();
  return { close, expanded };
}

export function createCameraButtons(english, move, { zoom = true } = {}) {
  const group = document.createElement('div');
  group.className = 'scene-camera-buttons';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', english ? 'Camera controls' : 'Commandes de caméra');
  const directions = [
    ['←', 'Pivoter à gauche', 'Rotate left', -.2, 0, 1],
    ['→', 'Pivoter à droite', 'Rotate right', .2, 0, 1],
    ['↑', 'Pivoter vers le haut', 'Rotate up', 0, .17, 1],
    ['↓', 'Pivoter vers le bas', 'Rotate down', 0, -.17, 1],
    ['−', 'Zoom arrière', 'Zoom out', 0, 0, 1 / 1.18],
    ['+', 'Zoom avant', 'Zoom in', 0, 0, 1.18]
  ];
  for (const [glyph, french, englishLabel, ...orbit] of zoom ? directions : directions.slice(0, 4)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = glyph;
    button.title = english ? englishLabel : french;
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => move(...orbit));
    group.append(button);
  }
  return group;
}

export function changeModelViewerOrbit(viewer, yaw, pitch, zoom) {
  if (!viewer.loaded) return;
  const { theta, phi, radius } = viewer.getCameraOrbit();
  viewer.cameraOrbit = `${theta + yaw}rad ${Math.max(.018, Math.min(3.124, phi - pitch))}rad ${radius / zoom}m`;
  viewer.jumpCameraToGoal();
}
