import { describe, expect, it } from 'vitest';
import { generateJsonSchemas, parsePnyxFile, serializePnyxFile } from '../../src/index';

const MARKS = {
  deck: 'abc',
  title: 'T',
  marks: [{ kind: 'pin', slideId: 'one', x: 0.25, y: 0.5, text: 'fix' }],
};

describe('pnyx files', () => {
  it('writes the header first, the payload keys in order, LF and a final newline', () => {
    const text = serializePnyxFile('marks', { marks: [], title: 'T', deck: 'abc' });
    expect(text.ok && text.value).toBe(
      '{\n  "pnyx": "marks",\n  "v": 1,\n  "deck": "abc",\n  "title": "T",\n  "marks": []\n}\n',
    );
  });
  it('round trips every kind', () => {
    const cases = [
      ['marks', MARKS],
      ['session', { port: 4173, token: 'tok', pid: 7, lan: false }],
      ['batch', { operations: [{ op: 'setNotes', target: 'a', notes: 'x' }] }],
      ['settings', { profile: 'laptop', values: { pointerStyle: 'ring' } }],
    ] as const;
    for (const [kind, payload] of cases) {
      const text = serializePnyxFile(kind, payload);
      const back = text.ok ? parsePnyxFile(text.value) : text;
      expect(back.ok && back.value.kind, kind).toBe(kind);
      expect(back.ok && back.value.payload, kind).toEqual(payload);
    }
  });
  it('keeps the settings of the presenter page and refuses an unknown value or key', () => {
    const ok = serializePnyxFile('settings', {
      profile: 'projector',
      values: { boxWidth: 'bold', pointerFade: '5', markColor: '#aa00cc' },
    });
    expect(ok.ok && ok.value).toContain('"profile": "projector"');
    expect(serializePnyxFile('settings', { values: { boxWidth: 'huge' } }).ok).toBe(false);
    expect(serializePnyxFile('settings', { values: { nope: 'x' } }).ok).toBe(false);
  });
  it('refuses what it cannot read, with stable codes', () => {
    const code = (text: string) => {
      const r = parsePnyxFile(text);
      return !r.ok && r.error[0]?.code;
    };
    expect(code('{nope')).toBe('E_FILE_NOT_JSON');
    expect(code('a: [1')).toBe('E_FILE_NOT_YAML');
    expect(code('nope')).toBe('E_FILE_HEADER_MISSING');
    expect(code('[]')).toBe('E_FILE_HEADER_MISSING');
    expect(code('{"v":1}')).toBe('E_FILE_HEADER_MISSING');
    expect(code('{"pnyx":"cats","v":1}')).toBe('E_FILE_KIND_UNKNOWN');
    expect(code('{"pnyx":"marks","v":2,"deck":"a","marks":[]}')).toBe('E_FILE_VERSION_UNSUPPORTED');
    expect(code('{"pnyx":"marks","v":1,"deck":"a"}')).toBe('E_FILE_PAYLOAD_INVALID');
    expect(
      code('{"pnyx":"session","v":1,"port":1,"token":"t","pid":1,"lan":false,"extra":1}'),
    ).toBe('E_FILE_PAYLOAD_INVALID');
  });
  it('has a JSON Schema per kind with the header', () => {
    const s = generateJsonSchemas();
    for (const kind of [
      'marks',
      'session',
      'batch',
      'settings',
      'theme',
      'template',
      'layout',
    ] as const)
      expect(JSON.stringify(s[kind]), kind).toContain(`"const":"${kind}"`);
  });

  it('names the file and the field when a payload is not valid', () => {
    const r = parsePnyxFile(
      '{"pnyx":"marks","v":1,"deck":"a"}',
      undefined,
      'layouts/x/layout.pnyx',
    );
    expect(!r.ok && r.error[0]?.message).toContain('"layouts/x/layout.pnyx"');
    expect(!r.ok && r.error[0]?.message).toContain('is not valid at "');
  });
});
