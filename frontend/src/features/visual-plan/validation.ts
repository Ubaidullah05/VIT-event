const TEXT_ELEMENTS = [
  'text',
  'tspan',
  'textpath',
  'tref',
  'title',
  'desc',
  'foreignobject',
  'font',
  'font-face',
];

const TEXT_ATTRIBUTES = ['aria-label', 'aria-description', 'title', 'alt'];

export interface ValidationResult {
  ok: boolean;
  violations: string[];
}

/**
 * Structural validation of generated patient artwork. Runs before any export
 * and before printing. OCR is deliberately not used as a substitute: the
 * source structure itself must be text-free.
 */
export function validateTextFreeSvg(source: string): ValidationResult {
  const violations: string[] = [];

  if (!source || source.trim().length === 0) {
    return { ok: false, violations: ['The SVG source is empty.'] };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(source, 'image/svg+xml');

  if (doc.querySelector('parsererror')) {
    return { ok: false, violations: ['The SVG source could not be parsed.'] };
  }

  if (!doc.documentElement || doc.documentElement.localName !== 'svg') {
    violations.push('The root element is not an <svg>.');
  }

  const elements = doc.getElementsByTagName('*');
  for (let index = 0; index < elements.length; index += 1) {
    const element = elements[index];
    const localName = (element.localName || element.tagName).toLowerCase();

    if (TEXT_ELEMENTS.includes(localName)) {
      violations.push(`Contains a <${localName}> element.`);
    }

    for (const attribute of TEXT_ATTRIBUTES) {
      const value = element.getAttribute(attribute);
      if (value && value.trim().length > 0) {
        violations.push(
          `Contains a textual "${attribute}" attribute on <${localName}>.`,
        );
      }
    }
  }

  const lowered = source.toLowerCase();
  for (const tag of ['<text', '<tspan', '<textpath', '<title', '<desc', '<foreignobject']) {
    if (lowered.includes(tag)) {
      violations.push(`Source contains "${tag}".`);
    }
  }

  const unique = Array.from(new Set(violations));
  return { ok: unique.length === 0, violations: unique };
}
