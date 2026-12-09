export type BibleFileInfo = { name: string; size: number };
export function pickBibleFile(onSelected?: (info: BibleFileInfo) => void): Promise<{ name: string; size: number; text: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,.usfm,.sfm,.usx,.xml';
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0]; if (!file) { resolve(null); return; }
      if (file.size > 64 * 1024 * 1024) { reject(new Error('Bible files must be smaller than 64 MB.')); return; }
      onSelected?.({ name: file.name, size: file.size });
      setTimeout(() => { void file.text().then(text => resolve({ name: file.name, size: file.size, text }), reject); }, 32);
    };
    input.click();
  });
}
export async function exportBibleFile(id: string, source: string) {
  const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `${id.replace(/[^a-z0-9-]/gi, '_')}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
