/** Element lookups shared by the scene element and its painters. */
export const q = (root: ParentNode, selector: string): HTMLElement => {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`talk-scene: missing ${selector}`);
  return found;
};

export interface TurnNodes {
  root: HTMLElement;
  user: HTMLElement;
  work: HTMLElement;
  time: HTMLElement;
  tools: { root: HTMLElement; ico: HTMLElement }[];
  reply: HTMLElement;
  seen: HTMLElement;
  rest: HTMLElement;
  caret: HTMLElement;
}

/** The nodes of every `[data-turn]` in the transcript, in order. */
export const collectTurns = (host: ParentNode): TurnNodes[] =>
  [...host.querySelectorAll<HTMLElement>('[data-turn]')].map((root) => ({
    root,
    user: q(root, '[data-user]'),
    work: q(root, '[data-work]'),
    time: q(root, '[data-work-time]'),
    tools: [...root.querySelectorAll<HTMLElement>('[data-tool]')].map((tool) => ({
      root: tool,
      ico: q(tool, '[data-ico]'),
    })),
    reply: q(root, '[data-reply]'),
    seen: q(root, '[data-reply] [data-seen]'),
    rest: q(root, '[data-reply] [data-rest]'),
    caret: q(root, '[data-reply] [data-caret]'),
  }));
