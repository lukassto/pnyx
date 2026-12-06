/**
 * Checks that an XML text is well formed enough for a test: a declaration, balanced tags,
 * quoted attributes and escaped text. Not a validator. Throws with the place of the first error.
 */
export function assertWellFormed(xml: string, name = 'xml'): void {
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, '');
  const stack: string[] = [];
  const re = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>|<[^>]*>|[^<]+/g;
  let m: RegExpExecArray | null;
  let seenRoot = false;
  while ((m = re.exec(body)) !== null) {
    const [whole, close, tag, , selfClose] = m;
    if (tag === undefined) {
      if (whole.startsWith('<')) throw new Error(`${name}: bad tag ${whole.slice(0, 60)}`);
      if (/&(?!(amp|lt|gt|quot|apos|#\d+);)/.test(whole))
        throw new Error(`${name}: bad entity in ${whole.slice(0, 60)}`);
      continue;
    }
    if (close === '/') {
      if (stack.pop() !== tag) throw new Error(`${name}: unbalanced </${tag}>`);
    } else if (selfClose !== '/') {
      if (stack.length === 0 && seenRoot) throw new Error(`${name}: second root <${tag}>`);
      stack.push(tag);
    }
    seenRoot = true;
  }
  if (stack.length > 0) throw new Error(`${name}: unclosed <${stack.at(-1)}>`);
}
