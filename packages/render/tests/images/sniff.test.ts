import { describe, expect, it } from 'vitest';
import { sniffImage } from '../../src/images/sniff';
import { png } from '../fixtures/deck';

const text = (value: string): Uint8Array => new TextEncoder().encode(value);

describe('image sniffing', () => {
  it('reads png, gif, jpeg and webp sizes', () => {
    expect(sniffImage(png(1600, 900))).toEqual({ mime: 'image/png', width: 1600, height: 900 });
    expect(
      sniffImage(
        new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xc8, 0x00, 0, 0]),
      ),
    ).toEqual({ mime: 'image/gif', width: 320, height: 200 });
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0x02, 0x58, 0x03, 0x20, 3, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(sniffImage(jpeg)).toEqual({ mime: 'image/jpeg', width: 800, height: 600 });
    const webp = new Uint8Array(30);
    webp.set(text('RIFF'), 0);
    webp.set(text('WEBPVP8X'), 8);
    webp.set([0x1f, 0x03, 0x00], 24);
    webp.set([0xc7, 0x01, 0x00], 27);
    expect(sniffImage(webp)).toEqual({ mime: 'image/webp', width: 800, height: 456 });
  });

  it('recognises svg and refuses everything else', () => {
    expect(
      sniffImage(text('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>'))?.mime,
    ).toBe('image/svg+xml');
    expect(sniffImage(text('<html><svg></svg></html>'))).toBeUndefined();
    expect(sniffImage(text('MZ not an image'))).toBeUndefined();
    expect(sniffImage(new Uint8Array())).toBeUndefined();
  });

  const webpOf = (kind: string): Uint8Array => {
    const bytes = new Uint8Array(32);
    bytes.set(text('RIFF'), 0);
    bytes.set(text(`WEBP${kind}`), 8);
    return bytes;
  };

  it('reads the size of lossy and lossless webp and gives only the type for other chunks', () => {
    const lossy = webpOf('VP8 ');
    lossy.set([0x40, 0x01], 26);
    lossy.set([0xf0, 0x00], 28);
    expect(sniffImage(lossy)).toEqual({ mime: 'image/webp', width: 320, height: 240 });
    const lossless = webpOf('VP8L');
    const bits = 99 + 49 * 2 ** 14;
    lossless.set([bits & 0xff, (bits >> 8) & 0xff, (bits >> 16) & 0xff, (bits >>> 24) & 0xff], 21);
    expect(sniffImage(lossless)).toEqual({ mime: 'image/webp', width: 100, height: 50 });
    expect(sniffImage(webpOf('ANIM'))).toEqual({ mime: 'image/webp' });
  });

  it('masks the two scale bits of a lossy webp size', () => {
    const lossy = webpOf('VP8 ');
    lossy.set([0x40, 0xc1], 26);
    lossy.set([0xf0, 0x40], 28);
    expect(sniffImage(lossy)).toMatchObject({ width: 320, height: 240 });
  });

  it('skips other jpeg segments and tables to find the frame header', () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc4, 0, 4, 0, 0, 0xff, 0xc2, 0, 17, 8, 0x01, 0x00,
      0x02, 0x00, 3, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(sniffImage(jpeg)).toEqual({ mime: 'image/jpeg', width: 512, height: 256 });
  });

  it('gives only the type for a jpeg without a readable frame header', () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4]))).toEqual({
      mime: 'image/jpeg',
    });
    expect(
      sniffImage(new Uint8Array([0xff, 0xd8, 0x00, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toEqual({ mime: 'image/jpeg' });
    const lossless = new Uint8Array([0xff, 0xd8, 0xff, 0xc8, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(sniffImage(lossless)).toEqual({ mime: 'image/jpeg' });
  });

  it('refuses a truncated png and a truncated gif header', () => {
    expect(
      sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    ).toBeUndefined();
    expect(sniffImage(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBeUndefined();
  });

  it('recognises an svg that starts with a comment, and refuses RIFF that is not webp', () => {
    expect(sniffImage(text('<!-- logo --> <svg viewBox="0 0 1 1"/>'))?.mime).toBe('image/svg+xml');
    expect(sniffImage(text('  \n<SVG>'))?.mime).toBe('image/svg+xml');
    const wav = new Uint8Array(16);
    wav.set(text('RIFF'), 0);
    wav.set(text('WAVEfmt '), 8);
    expect(sniffImage(wav)).toBeUndefined();
  });
});
