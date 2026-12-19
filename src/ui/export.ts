/**
 * Captures the WebGL canvas as a PNG download.
 */
export function exportCanvasPng(canvas: HTMLCanvasElement, filename: string): void {
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `${filename}.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * Copies the current shareable seed URL to clipboard.
 */
export async function copyShareUrl(hash: string): Promise<boolean> {
  const url = `${window.location.origin}${window.location.pathname}#seed=${hash}`;
  window.history.replaceState(null, '', `#seed=${hash}`);
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
