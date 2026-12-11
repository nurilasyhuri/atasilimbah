/**
 * SEO helper functions enforcing owner invariants (measured by rendered HTML length):
 * - Title: 55-70 chars, separator " - ", includes brand
 * - Description: 120-155 chars, ends with "."
 */

function htmlLength(str: string): number {
  let len = 0;
  for (const ch of str) {
    if (ch === '&') len += 5; // &amp; or &#38;
    else if (ch === '"') len += 6; // &quot;
    else if (ch === '<' || ch === '>') len += 4; // &lt; / &gt;
    else len += 1;
  }
  return len;
}

function cleanTrailingFragment(str: string): string {
  let s = str.trim();
  // Remove an unclosed parenthetical fragment at the end
  const lastOpen = s.lastIndexOf('(');
  const lastClose = s.lastIndexOf(')');
  if (lastOpen > lastClose) {
    s = s.slice(0, lastOpen).trim();
  }
  // Remove dangling trailing punctuation or connector words
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s.replace(/[\s,;:–—-]+$/g, '').replace(/\s+&$/g, '').trim();
    s = s.replace(/\s+(dan|di|ke|dari|untuk|dengan|serta|atau|yang)$/i, '').trim();
  }
  return s;
}

function trimToHtmlLength(str: string, maxHtmlLen: number, minHtmlLen = 20): string {
  if (htmlLength(str) <= maxHtmlLen) return str;

  // Find longest prefix whose htmlLength <= maxHtmlLen
  let acc = 0;
  let cutIdx = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const chLen = ch === '&' ? 5 : ch === '"' ? 6 : ch === '<' || ch === '>' ? 4 : 1;
    if (acc + chLen > maxHtmlLen) break;
    acc += chLen;
    cutIdx = i + 1;
  }

  let sliced = str.slice(0, cutIdx);
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace > 0 && htmlLength(sliced.slice(0, lastSpace)) >= minHtmlLen) {
    sliced = sliced.slice(0, lastSpace);
  }
  const cleaned = cleanTrailingFragment(sliced);
  return htmlLength(cleaned) >= minHtmlLen ? cleaned : sliced.trim();
}

export function formatTitle(title: string, defaultPadding = 'Teruji'): string {
  const brand = 'AtasiLimbah';
  const brandSuffix = ` - ${brand}`;
  let cleanTitle = title.replace(/[|—]/g, '-').replace(/\s+/g, ' ').trim();

  // Strip existing brand suffix (case-insensitive)
  const brandRegex = /\s*-\s*atasilimbah$/i;
  if (brandRegex.test(cleanTitle)) {
    if (htmlLength(cleanTitle) >= 55 && htmlLength(cleanTitle) <= 70) {
      return cleanTitle;
    }
    cleanTitle = cleanTitle.replace(brandRegex, '').trim();
  }

  const maxBaseHtml = 70 - htmlLength(brandSuffix);
  let base = cleanTitle;

  if (htmlLength(base) > maxBaseHtml) {
    base = base.replace(/\s+&\s+/g, ' dan ');
  }
  if (htmlLength(base) > maxBaseHtml) {
    base = trimToHtmlLength(base, maxBaseHtml, 25);
  }

  let candidate = `${base}${brandSuffix}`;

  const paddings = [
    defaultPadding,
    'Standar Teknis',
    'Industri',
    'Spesifikasi Teknis',
    'Pengolahan Limbah',
    'Spesifikasi Pengolahan',
  ];

  if (htmlLength(candidate) < 55) {
    for (const pad of paddings) {
      const padded = `${base} ${pad}`.trim();
      const next = `${padded}${brandSuffix}`;
      if (htmlLength(next) >= 55 && htmlLength(next) <= 70) {
        candidate = next;
        break;
      }
    }
  }

  // Final safety clamp if still short or over
  if (htmlLength(candidate) < 55) {
    const padded = `${base} Solusi Pengolahan Limbah Industri`;
    candidate = `${trimToHtmlLength(padded, maxBaseHtml, 41)}${brandSuffix}`;
  }
  if (htmlLength(candidate) > 70) {
    candidate = `${trimToHtmlLength(base, maxBaseHtml, 41)}${brandSuffix}`;
  }

  return candidate;
}

export function formatDescription(
  desc: string,
  defaultSuffix = 'Konsultasi kapasitas, spesifikasi teknis, dan penawaran resmi pabrik.'
): string {
  let clean = desc.replace(/\s+/g, ' ').trim();
  if (!clean.endsWith('.')) {
    clean += '.';
  }

  if (htmlLength(clean) > 155) {
    // Prefer replacing " & " with " dan " first to save HTML entity characters
    clean = clean.replace(/\s+&\s+/g, ' dan ');
  }

  if (htmlLength(clean) < 120) {
    const withoutDot = clean.replace(/\.+$/, '').trim();
    clean = `${withoutDot}. ${defaultSuffix}`;
  }

  if (htmlLength(clean) > 155) {
    // Try fitting at a sentence boundary first
    const body = trimToHtmlLength(clean, 154, 80);
    const lastPeriod = body.lastIndexOf('.');
    if (lastPeriod >= 0 && htmlLength(body.slice(0, lastPeriod + 1)) >= 120) {
      clean = body.slice(0, lastPeriod + 1).trim();
    } else {
      const cleanedBody = cleanTrailingFragment(body.replace(/\.+$/, ''));
      if (htmlLength(cleanedBody) + 1 >= 120 && htmlLength(cleanedBody) + 1 <= 155) {
        clean = `${cleanedBody}.`;
      } else if (htmlLength(cleanedBody) + 1 < 120) {
        const shortSuffixes = [
          defaultSuffix,
          'Konsultasi kapasitas dan penawaran resmi pabrik.',
          'Konsultasi spesifikasi teknis dan penawaran pabrik.',
          'Konsultasi spesifikasi teknis pabrik.',
          'Konsultasi teknis pabrik.',
        ];
        let matched = '';
        for (const sfx of shortSuffixes) {
          const candidate = `${cleanedBody}. ${sfx}`;
          if (htmlLength(candidate) >= 120 && htmlLength(candidate) <= 155) {
            matched = candidate;
            break;
          }
        }
        if (matched) {
          clean = matched;
        } else {
          const extra = `${cleanedBody}. ${defaultSuffix}`;
          const fitted = cleanTrailingFragment(trimToHtmlLength(extra, 154, 119).replace(/\.+$/, ''));
          clean = `${fitted}.`;
        }
      } else {
        clean = `${trimToHtmlLength(cleanedBody, 154, 119)}.`;
      }
    }
  }

  return clean;
}
