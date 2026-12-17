import { access } from 'node:fs/promises';

// Relative links break silently when a document moves; external URLs and in-page anchors are out of scope.
const linkPattern = /\]\(([^)#\s]+)(?:#[^)]*)?\)/g;
const hasScheme = href => /^[a-z][a-z0-9+.-]*:/i.test(href);

/**
 * @spec spec/interface/okf.md
 * @param {string} raw Markdown source of the document
 * @param {URL} documentUrl file URL the links are resolved against
 * @param {string} label name used in the error message
 */
export async function assertRelativeLinksResolve(raw, documentUrl, label) {
  for (const [, href] of raw.matchAll(linkPattern)) {
    if (hasScheme(href)) continue;
    try {
      await access(new URL(href, documentUrl));
    } catch (cause) {
      throw new Error(label + ': broken relative link ' + href, { cause });
    }
  }
}
