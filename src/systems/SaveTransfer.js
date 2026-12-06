import { exportSave, importSave } from '../game/save.js';

/**
 * Save backup without a backend: download the JSON, or load one back.
 * Both helpers only touch the DOM; the schema work stays in save.js.
 */
export function downloadSave() {
  const payload = exportSave();
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `boilerplate-survivor-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { ok: true, bytes: payload.length };
}

/**
 * Opens a file picker and calls `onResult` with the importSave() result
 * (or { ok: false, reason } when the file cannot be read).
 */
export function pickSaveFile(onResult = () => {}) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';

  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) {
      onResult({ ok: false, reason: 'no-file' });
      return;
    }

    try {
      const text = await file.text();
      onResult(importSave(text));
    } catch {
      onResult({ ok: false, reason: 'unreadable' });
    }
  });

  input.click();
  return input;
}

/** Short human-readable line for the settings panel. */
export function describeResult(result) {
  if (!result) return '';
  if (result.ok && result.bytes) return `EXPORTED ${Math.round(result.bytes / 1024)} KB`;
  if (result.ok) return 'SAVE LOADED';
  if (result.reason === 'json') return 'FAILED: NOT JSON';
  if (result.reason === 'shape') return 'FAILED: NOT A SAVE';
  if (result.reason === 'no-file') return 'CANCELLED';
  return 'FAILED: UNREADABLE';
}
