export function parseJSON(source: string): unknown {
  try { return JSON.parse(source); } catch { throw new Error('Invalid JSON. Check the file syntax.'); }
}
