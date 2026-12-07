import { XMLParser, XMLValidator } from 'fast-xml-parser';
export type XmlNode = { [key: string]: XmlNode[] | string | Record<string, string> };
export function readXML(source: string): XmlNode[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('DTD and entity declarations are not supported.');
  const valid = XMLValidator.validate(source);
  if (valid !== true) throw new Error(`Invalid XML: ${valid.err.msg}`);
  return new XMLParser({ preserveOrder: true, ignoreAttributes: false, attributeNamePrefix: '', trimValues: false, parseTagValue: false, processEntities: true }).parse(source);
}
export function tag(node: XmlNode) { return Object.keys(node).find(k => k !== ':@') ?? ''; }
export function children(node: XmlNode): XmlNode[] { const value = node[tag(node)]; return Array.isArray(value) ? value : []; }
export function attrs(node: XmlNode): Record<string, string> { return (node[':@'] ?? {}) as Record<string, string>; }
export function plain(nodes: XmlNode[]): string { return nodes.map(n => tag(n) === '#text' ? String(n['#text']) : plain(children(n))).join(''); }
