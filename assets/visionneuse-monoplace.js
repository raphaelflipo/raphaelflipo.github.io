import { dracoDecoderPath, lightweightModel, loadModel, preferLightweightModel } from './charger-modele-3d.js?v=3';
import { changeModelViewerOrbit, createCameraButtons, createFullscreen } from './commandes-3d.js';
import { restoreCamera, saveCamera } from './vues-3d.js';

const panel = document.querySelector('[data-model]');
const viewer = panel.querySelector('model-viewer');
const controls = panel.querySelector('.w13-controls');
const loadButton = panel.querySelector('.car-load');
const expand = panel.querySelector('.w13-expand');
const status = panel.querySelector('#car-status, #w13-status');
const views = [...controls.querySelectorAll('[data-view]')];
const drs = controls.querySelector('.w13-drs');
const slider = drs.querySelector('input');
const opening = drs.querySelector('output');
const [initialView] = views;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const english = document.documentElement.lang.startsWith('en');
const copy = english ? {
  before: 'Enter fullscreen',
  after: 'Exit fullscreen',
  dialog: '3D viewer for the',
  retry: 'Try again',
  error: 'The 3D view is unavailable. The rendered images are still available on this page.',
  loaded: 'Use the camera buttons or arrow keys to rotate. Home resets the view.',
  loading: 'Loading the',
  degrees: 'degrees',
  loadHd: 'Load HD model', loadLight: 'Load lighter model',
  hd: 'HD model.', light: 'Lighter model.'
} : {
  before: 'Passer en plein écran',
  after: 'Quitter le plein écran',
  dialog: 'Visionneuse 3D de la',
  retry: 'Réessayer',
  error: 'La vue 3D est indisponible. Les rendus restent accessibles sur cette page.',
  loaded: 'Les commandes de caméra et les flèches permettent de pivoter. La touche Début réinitialise la vue.',
  loading: 'Chargement de la',
  degrees: 'degrés',
  loadHd: 'Charger le modèle HD', loadLight: 'Charger le modèle léger',
  hd: 'Modèle HD.', light: 'Modèle léger.'
};
let compact = panel.clientWidth < 620;
let activeView;
let loading = false;
const sharedQuality = new URLSearchParams(location.search).get('qualite');
let lightRequested = sharedQuality === 'hd' ? false : sharedQuality === 'eco' || preferLightweightModel();
let activeLight = false;
let retainedCamera = null;
let retainedAngle = null;
let workshopRequested = false;
let photoRequested = false;
viewer.setAttribute('disable-zoom', '');
const quality = document.createElement('button');
quality.type = 'button';
quality.className = 'rf-btn rf-btn--outline';
quality.hidden = true;
loadButton.after(quality);

function updateQuality() {
  quality.hidden = !lightweightModel(panel.dataset.model);
  quality.textContent = lightRequested ? copy.loadHd : copy.loadLight;
  quality.setAttribute('aria-disabled', String(loading));
}

const cameraButtons = createCameraButtons(english, (yaw, pitch, zoom) => {
  changeModelViewerOrbit(viewer, yaw, pitch, zoom);
  activeView = null;
  for (const button of views) button.setAttribute('aria-pressed', 'false');
  panel.querySelector('.w16-observation')?.setAttribute('hidden', '');
});
controls.querySelector('.w13-angles').after(cameraButtons);

function openPhotoTools(){
  const photo=controls.querySelector('.car-workshop');
  if(!photoRequested || !photo || photo.hidden)return;
  photoRequested=false;photo.open=true;
  photo.querySelector('summary').focus();
}
document.querySelector('[data-open-photo]')?.addEventListener('click',()=>{
  photoRequested=true;
  if(panel.classList.contains('is-ready'))openPhotoTools();
  else loadButton.click();
});

function selectView(button) {
  const [azimuth, elevation, radius] = button.dataset.orbit.split(' ');
  const scale = compact && button.dataset.view !== 'front' ? Number(panel.dataset.cameraScale) : 1;
  viewer.cameraTarget = button.dataset.target;
  viewer.cameraOrbit = `${azimuth} ${elevation} ${parseFloat(radius) * scale}m`;
  viewer.fieldOfView = '28deg';
  activeView = button;
  for (const view of views) view.setAttribute('aria-pressed', String(view === button));
  if (reduceMotion.matches) viewer.jumpCameraToGoal();
}

for (const button of views) button.addEventListener('click', () => selectView(button));
function resetCamera() {
  selectView(initialView);
  panel.querySelector('.w16-observation')?.setAttribute('hidden', '');
}

controls.querySelector('[data-reset-camera]')?.addEventListener('click', resetCamera);
viewer.addEventListener('keydown', event => {
  if (event.key !== 'Home' || !viewer.loaded) return;
  event.preventDefault();
  resetCamera();
});
new ResizeObserver(() => {
  const next = panel.clientWidth < 620;
  if (compact === next) return;
  compact = next;
  if (activeView) selectView(activeView);
}).observe(panel);

viewer.addEventListener('camera-change', event => {
  if (event.detail.source !== 'user-interaction' || !activeView) return;
  activeView = null;
  for (const button of views) button.setAttribute('aria-pressed', 'false');
});

panel.addEventListener('workshop-camera-change', () => { activeView = null; });

function updateDrs() {
  const angle = Number(slider.value);
  // La dernière image du clip boucle sur la première dans le moteur 3D.
  const fraction = Math.min(angle / Number(slider.max), 1 - 1e-6);
  viewer.currentTime = viewer.duration * fraction;
  opening.value = `${angle}°`;
  slider.setAttribute('aria-valuetext', `${angle} ${copy.degrees}`);
}

slider.addEventListener('input', updateDrs);

controls.querySelector('.car-light')?.addEventListener('change', event => {
  panel.dataset.light = event.target.value;
  applyLighting();
});

const studioExposure = Number(viewer.getAttribute('exposure'));
const studioShadow = Number(viewer.getAttribute('shadow-intensity') ?? 0);

function applyLighting() {
  const light = panel.dataset.light === 'light';
  viewer.exposure = light ? 1.5 : studioExposure;
  viewer.shadowIntensity = light ? .42 : studioShadow;
}

const materialPicker = controls.querySelector('.car-surface');
const originalMaterials = new WeakMap();

function applySurface() {
  if (!materialPicker || !viewer.loaded) return;
  const clay = materialPicker.querySelector('input:checked').value === 'clay';
  panel.dataset.surface = clay ? 'clay' : 'livery';
  for (const material of viewer.model.materials) {
    const original = originalMaterials.get(material);
    if (clay === Boolean(original)) continue;
    const pbr = material.pbrMetallicRoughness;
    const decal = material.name.startsWith('Décal ');
    if (clay) {
      const textureSlots = [pbr.baseColorTexture, pbr.metallicRoughnessTexture, material.normalTexture,
        material.occlusionTexture, material.emissiveTexture];
      const saved = {
        textures: textureSlots.filter(Boolean).map(slot => [slot, slot.texture]),
        baseColor: pbr.baseColorFactor,
        metallic: pbr.metallicFactor,
        roughness: pbr.roughnessFactor,
        emissive: material.emissiveFactor,
        clearcoat: material.clearcoatFactor,
        alphaMode: material.getAlphaMode()
      };
      originalMaterials.set(material, saved);
      for (const [slot, texture] of saved.textures) {
        if (texture) slot.setTexture(null);
      }
      pbr.setBaseColorFactor(decal ? [0, 0, 0, 0] : [.37, .37, .37, 1]);
      pbr.setMetallicFactor(0);
      pbr.setRoughnessFactor(.72);
      material.setEmissiveFactor([0, 0, 0]);
      material.setClearcoatFactor(0);
      if (decal) material.setAlphaMode('BLEND');
    } else {
      for (const [slot, texture] of original.textures) {
        if (texture) slot.setTexture(texture);
      }
      pbr.setBaseColorFactor(original.baseColor);
      pbr.setMetallicFactor(original.metallic);
      pbr.setRoughnessFactor(original.roughness);
      material.setEmissiveFactor(original.emissive);
      material.setClearcoatFactor(original.clearcoat);
      if (decal) material.setAlphaMode(original.alphaMode);
      originalMaterials.delete(material);
    }
  }
}

materialPicker?.addEventListener('change', applySurface);

const fullscreen = createFullscreen(panel, expand, {
  className: 'is-expanded',
  label: `${copy.dialog} ${panel.dataset.car}`,
  enter: copy.before,
  exit: copy.after,
  text: false,
  update: () => { if (activeView) selectView(activeView); }
});

function finishLoading() {
  loading = false;
  loadButton.removeAttribute('aria-disabled');
  updateQuality();
}

function showError() {
  const focusWasInViewer = panel.contains(document.activeElement);
  finishLoading();
  panel.classList.remove('is-ready');
  delete panel.dataset.modelQuality;
  if (fullscreen.expanded()) fullscreen.close({ focus: false });
  controls.hidden = true;
  expand.hidden = true;
  loadButton.hidden = false;
  loadButton.textContent = copy.retry;
  status.textContent = copy.error;
  if (focusWasInViewer && document.activeElement !== quality) loadButton.focus({ preventScroll: true });
}

viewer.addEventListener('error', showError);
viewer.addEventListener('load', () => {
  const focusWasOnLoad = document.activeElement === loadButton;
  finishLoading();
  panel.classList.add('is-ready');
  controls.hidden = false;
  expand.hidden = false;
  loadButton.hidden = true;
  drs.hidden = !viewer.availableAnimations.includes('DRS');
  if (!drs.hidden) {
    viewer.animationName = 'DRS';
    viewer.pause();
    slider.value = retainedAngle ?? '0';
    updateDrs();
  }
  if (!retainedCamera || !restoreCamera(viewer, retainedCamera)) resetCamera();
  retainedCamera = null;
  retainedAngle = null;
  viewer.jumpCameraToGoal();
  applyLighting();
  applySurface();
  panel.dataset.modelQuality = activeLight ? 'light' : 'hd';
  status.textContent = `${copy.loaded} ${activeLight ? copy.light : copy.hd}`;
  if (focusWasOnLoad) initialView.focus({ preventScroll: true });
  if (!workshopRequested && controls.querySelector('.car-workshop')) {
    workshopRequested = true;
    import('./atelier-monoplace.js').then(({ setupWorkshop }) => setupWorkshop(panel, viewer, controls, views))
      .then(openPhotoTools).catch(() => { workshopRequested = false; });
  }
});

async function openModel() {
  if (loading) return;
  loading = true;
  loadButton.setAttribute('aria-disabled', 'true');
  updateQuality();
  status.textContent = `${copy.loading} ${panel.dataset.car}…`;
  const lightweight = lightRequested && lightweightModel(panel.dataset.model);
  activeLight = Boolean(lightweight);
  try {
    await loadModel(viewer, lightweight || panel.dataset.model, dracoDecoderPath, 2);
  } catch {
    showError();
  }
}

quality.addEventListener('click', () => {
  if (loading) return;
  retainedCamera = new URLSearchParams();
  saveCamera(viewer, retainedCamera);
  retainedAngle = viewer.loaded ? slider.value : null;
  lightRequested = !lightRequested;
  panel.classList.remove('is-ready');
  loadButton.hidden = false;
  openModel();
});

loadButton.hidden = false;
loadButton.addEventListener('click', openModel);
