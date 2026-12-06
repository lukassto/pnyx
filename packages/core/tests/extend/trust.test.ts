import { describe, expect, it } from 'vitest';
import { applyOperations } from '../../src/ops/apply';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { resolveLook } from '../../src/model/look';

const HEAD = '---\ntitle: Test\n';
const html = '::: html\nhtml: "<p>Hello</p>"\n:::\n';

describe('trust levels', () => {
  it('refuses html slides in a strict deck, with a hint', () => {
    const parsed = parseDeck(`${HEAD}---\n\n${html}`);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.error[0]?.code).toBe('E_TRUST_REQUIRED');
      expect(parsed.error[0]?.fix).toContain('trust: extended');
    }
  });

  it('accepts them when the deck says extended, and warns about removed markup', () => {
    const src = `${HEAD}trust: extended\n---\n\n::: html\nhtml: "<p onclick=\\"x\\">Hi</p><script>1</script>"\n:::\n`;
    const parsed = parseDeck(src);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.warnings.map((w) => w.code)).toContain('E_TRUST_HTML_TAG');
      expect(parsed.value.warnings.map((w) => w.code)).toContain('E_TRUST_HTML_ATTR');
      expect(serializeDeck(parsed.value.deck)).toContain('trust: extended');
    }
  });

  it('refuses unknown frontmatter fields and suggests the right one', () => {
    const parsed = parseDeck(`${HEAD}trsut: extended\n---\n\n::: title\ntitle: A\n:::\n`);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error[0]?.fix ?? parsed.error[0]?.message).toContain('trust');
  });

  it('needs confirmTrust to raise the level', () => {
    const base = parseDeck(`${HEAD}---\n\n::: title\ntitle: A\n:::\n`);
    if (!base.ok) throw new Error('fixture');
    const batch = {
      operations: [{ op: 'setMeta', meta: { ...base.value.deck.meta, trust: 'extended' } }],
    };
    const refused = applyOperations(base.value.deck, batch);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error[0]?.code).toBe('E_TRUST_CONFIRM_REQUIRED');
    const allowed = applyOperations(base.value.deck, { ...batch, confirmTrust: true });
    expect(allowed.ok).toBe(true);
  });
});

describe('look fields', () => {
  const deck = (body: string) => {
    const parsed = parseDeck(`${HEAD}---\n\n${body}`);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    return parsed.value.deck;
  };
  const body =
    '::: title\ntitle: A\nbackground: aurora\nclass: lead\n:::\n\n---\n\n' +
    '::: statement\ntext: B\n_background: "#112233"\n_transition: zoom\n:::\n\n---\n\n' +
    '::: statement\ntext: C\nbackground: none\n:::\n\n---\n\n::: statement\ntext: D\n:::\n';

  it('scopes directives to following slides, with a spot form for one slide', () => {
    const looks = resolveLook(deck(body).slides);
    expect(looks[0]).toMatchObject({ background: 'aurora', class: 'lead' });
    expect(looks[1]).toMatchObject({ background: '#112233', class: 'lead', transition: 'zoom' });
    expect(looks[2]?.background).toBeUndefined();
    expect(looks[2]?.class).toBe('lead');
    expect(looks[3]?.transition).toBeUndefined();
  });

  it('round-trips through the serializer', () => {
    const first = deck(body);
    const again = parseDeck(serializeDeck(first));
    expect(again.ok && again.value.deck).toEqual(first);
  });

  it.each([
    ['background: javascript:alert(1)', 'E_SCHEMA_BACKGROUND_INVALID'],
    ['background: "image:../x.png"', 'E_SCHEMA_BACKGROUND_INVALID'],
    ['class: pnx-stage', 'E_SCHEMA_RESERVED_NAME'],
    ['transition: spin', 'E_SCHEMA_INVALID_VALUE'],
    ['style:\n  accent: red', 'E_SCHEMA_INVALID_COLOR'],
    ['style:\n  color: "#fff"', 'E_SCHEMA_UNKNOWN_FIELD'],
    ['_unknown: 1', 'E_SCHEMA_UNKNOWN_FIELD'],
  ])('refuses %s', (field, code) => {
    const parsed = parseDeck(`${HEAD}---\n\n::: statement\ntext: B\n${field}\n:::\n`);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error[0]?.code).toBe(code);
  });
});
