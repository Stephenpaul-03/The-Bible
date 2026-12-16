import { backupSizeLimit, type BackupFile } from './archive';
export function pickBackupFiles(): Promise<BackupFile[] | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,.zip'; input.multiple = true;
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const files = Array.from(input.files ?? []);
      if (!files.length) { resolve(null); return; }
      if (files.length > 16 || files.reduce((size, file) => size + file.size, 0) > backupSizeLimit) { reject(new Error('Select up to 16 backup files, totalling less than 128 MB.')); return; }
      void Promise.all(files.map(async file => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }))).then(resolve, reject);
    };
    input.click();
  });
}
export async function saveBackupFile(output: BackupFile) {
  const blob = new Blob([new Uint8Array(output.bytes).buffer], { type: output.name.endsWith('.zip') ? 'application/zip' : 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = output.name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
