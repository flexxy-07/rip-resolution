import type { Grave } from '../types/grave';
import { renderStoryPosterBlob } from './tombstoneCanvas';

export function buildShareUrl(grave: Grave): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${grave.encoded}`;
}

function slugifyFilename(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return cleaned || 'resolution';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function downloadGravePng(grave: Grave): Promise<string> {
  const blob = await renderStoryPosterBlob(grave);
  const filename = `rip-${slugifyFilename(grave.input.nickname)}-${grave.id.slice(0, 6)}.png`;
  triggerBlobDownload(blob, filename);
  return filename;
}

export type ShareOutcome =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'fallback'; copiedLink: boolean };

/**
 * Generates a 1080×1920 PNG and invokes the Web Share API when available,
 * gracefully falling back to downloading the PNG and copying the share link.
 */
export async function shareGrave(grave: Grave): Promise<ShareOutcome> {
  const url = buildShareUrl(grave);
  const title = `RIP ${grave.input.nickname}’s resolution`;
  const text = `My 2027 resolution "${grave.input.resolution}" dies on ${grave.deathLabel}. Bet on whether I’ll make it:`;

  const blob = await renderStoryPosterBlob(grave);
  const filename = `rip-${slugifyFilename(grave.input.nickname)}-${grave.id.slice(0, 6)}.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title, text, url });
      return { status: 'shared' };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { status: 'cancelled' };
      }
      // Any other share failure falls through to download + copy link
    }
  }

  triggerBlobDownload(blob, filename);
  const copiedLink = await copyToClipboard(url);
  return { status: 'fallback', copiedLink };
}
