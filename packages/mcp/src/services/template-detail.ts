// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok, parseDeck } from '@pnyx/core';
import { templateShow } from '@pnyx/app';
import type { Res, ServiceDeps } from '@pnyx/app';
import type { TemplateDetail } from '../ports';

/** What a template offers: its variables and the slides it creates. */
export async function templateDetail(
  deps: ServiceDeps,
  templatesDir: string,
  name: string,
): Promise<Res<TemplateDetail>> {
  const found = await templateShow(deps, templatesDir, name);
  if (!found.ok) return found;
  const { template, deck, origin } = found.value;
  const parsed = parseDeck(deck);
  return ok({
    name: template.name,
    title: template.title,
    description: template.description ?? '',
    origin,
    variables: template.variables.map((v) => v.key),
    slides: parsed.ok ? parsed.value.deck.slides.map((s) => ({ id: s.id, type: s.type })) : [],
  });
}
