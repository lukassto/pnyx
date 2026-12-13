// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// The metadata every published package must carry. npm provenance and trusted publishing compare
// `repository.url` with the repository that publishes, so it has to be exact.

export const REPO = 'https://github.com/lukassto/pnyx';
export const AUTHOR = 'Lukas Stoll';
export const HOMEPAGE = 'https://lukassto.github.io/pnyx/';
export const FUNDING = 'https://github.com/sponsors/lukassto';

/** What `package.json` of `packages/<dir>` must hold, apart from keywords that differ per package. */
export function expectedMeta(dir) {
  return {
    repository: { type: 'git', url: `git+${REPO}.git`, directory: `packages/${dir}` },
    homepage: HOMEPAGE,
    bugs: { url: `${REPO}/issues` },
    author: AUTHOR,
    funding: FUNDING,
  };
}

/** Lists what is wrong with the metadata of one package, as sentences. Empty means fine. */
export function metaProblems(json, dir) {
  const want = expectedMeta(dir);
  const found = [];
  if (JSON.stringify(json.repository) !== JSON.stringify(want.repository))
    found.push(`repository must be ${JSON.stringify(want.repository)}`);
  if (json.homepage !== want.homepage) found.push(`homepage must be ${want.homepage}`);
  if (JSON.stringify(json.bugs) !== JSON.stringify(want.bugs))
    found.push(`bugs must be ${JSON.stringify(want.bugs)}`);
  if (json.author !== want.author) found.push(`author must be the name "${want.author}" only`);
  if (!Array.isArray(json.keywords) || json.keywords.length < 3)
    found.push('keywords needs at least three entries');
  if (json.funding !== want.funding) found.push(`funding must be ${want.funding}`);
  return found;
}
