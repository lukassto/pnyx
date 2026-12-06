// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Local ESLint rules of this repository. They need no dependency beyond eslint and typescript.
import noBannerComments from './no-banner-comments.mjs';
import noCommentedCode from './no-commented-code.mjs';
import noHardcodedLiterals from './no-hardcoded-literals.mjs';
import noHistoryComments from './no-history-comments.mjs';
import requireExportDoc from './require-export-doc.mjs';

export default {
  meta: { name: 'pnyx' },
  rules: {
    'no-banner-comments': noBannerComments,
    'no-commented-code': noCommentedCode,
    'no-hardcoded-literals': noHardcodedLiterals,
    'no-history-comments': noHistoryComments,
    'require-export-doc': requireExportDoc,
  },
};
