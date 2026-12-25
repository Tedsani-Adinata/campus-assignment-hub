const STORAGE_KEY = 'akademika:glass-preview';
export const GLASS_PREVIEW_CHANGE = 'akademika:glass-preview-change';

function applyGlassPreview(enabled: boolean) {
  if (enabled) document.documentElement.dataset.glassPreview = 'on';
  else delete document.documentElement.dataset.glassPreview;
}

export function restoreGlassPreview() {
  try {
    applyGlassPreview(localStorage.getItem(STORAGE_KEY) === 'on');
  } catch {
    // Follow the system preference when storage is unavailable.
  }
}

export function isGlassPreviewEnabled() {
  return document.documentElement.dataset.glassPreview === 'on';
}

export function setGlassPreview(enabled: boolean) {
  applyGlassPreview(enabled);
  try {
    if (enabled) localStorage.setItem(STORAGE_KEY, 'on');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The setting still works in the current page.
  }
  window.dispatchEvent(new Event(GLASS_PREVIEW_CHANGE));
}
