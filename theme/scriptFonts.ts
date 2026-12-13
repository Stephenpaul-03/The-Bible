export function indicScript(text: string) {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'Tamil';
  if (/[\u0900-\u097F]/.test(text)) return 'Devanagari';
  return undefined;
}

export function scriptFontStyle(text: string, bold = false) {
  const script = indicScript(text);
  if (!script) return undefined;
  return { fontFamily: `NotoSans${script}-${bold ? 'Bold' : 'Regular'}`, fontWeight: 'normal', letterSpacing: 0 } as const;
}
