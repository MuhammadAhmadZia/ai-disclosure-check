import { createServer } from 'node:http';

export const serve = (routes) => new Promise((res) => {
  const s = createServer((req, r) => {
    const u = new URL(req.url, 'http://x');
    const h = routes[u.pathname];
    if (!h) { r.statusCode = 404; return r.end('not found'); }
    r.setHeader('content-type', h.type || 'text/html');
    r.end(typeof h.body === 'function' ? h.body(req) : h.body);
  }).listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${s.address().port}`, close: () => new Promise((rr) => s.close(rr)) }));
});

const IPTC = (t) => `http://cv.iptc.org/newscodes/digitalsourcetype/${t}`;

/** A JPEG with an APP11 JUMBF segment holding a C2PA-labelled box and, optionally, an IPTC digital source type. */
export function jpegWithC2pa(sourceType) {
  const jumbf = Buffer.concat([Buffer.from([0, 0, 0, 40]), Buffer.from('jumb'), Buffer.from([0, 0, 0, 24]), Buffer.from('jumdc2pa\0'), Buffer.from(sourceType ? IPTC(sourceType) : 'c2pa.actions')]);
  const app11 = Buffer.concat([Buffer.from([0xff, 0xeb]), Buffer.from([(jumbf.length + 2) >> 8, (jumbf.length + 2) & 0xff]), jumbf]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app11, Buffer.from([0xff, 0xd9])]);
}

/** A JPEG with only an XMP packet naming the source type (no C2PA). */
export function jpegWithXmp(sourceType) {
  const xmp = `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description Iptc4xmpExt:DigitalSourceType="${IPTC(sourceType)}"/></rdf:RDF></x:xmpmeta>`;
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), Buffer.from([0, xmp.length + 2]), Buffer.from(xmp), Buffer.from([0xff, 0xd9])]);
}

/** A PNG with a caBX chunk (C2PA). */
export function pngWithCabx(sourceType) {
  const body = Buffer.concat([Buffer.from('jumb'), Buffer.from('jumdc2pa'), Buffer.from(IPTC(sourceType))]);
  const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), len, Buffer.from('caBX'), body, Buffer.alloc(4)]);
}

export const plainJpeg = () => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
