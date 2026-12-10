// Shields.io-style flat SVG badges for "price per 1M tokens" and context-window
// facts. Pure-JS port of the renderer at
// /workspace/apphelp/apps/tools/tool-aimodels/lib/badge.ts, so the SVGs match
// the ones served by AI Model Tracker. Fully self-contained (no font loading):
// text width is estimated from a per-character Verdana 11px table, averaging
// ~6.5px/char.

const HEIGHT = 20;
const FONT_SIZE = 11;
const PADDING_X = 5; // each side of each segment
const TEXT_BASELINE = 14; // 11px text centered in a 20px band

const COLOR_PRICE = "#007ec6";
const COLOR_CONTEXT = "#007ec6";
const COLOR_FREE = "#4c1";
const COLOR_RETIRED = "#9f9f9f";

// Approximate Verdana 11px glyph advance widths in pixels. Unknown glyphs
// (e.g. CJK, accented letters) fall back to a 6.5px average.
const CHAR_WIDTHS = {
  " ": 3.5, "!": 3.5, '"': 4.5, "#": 6.5, "$": 6.5, "%": 9.5, "&": 7.5, "'": 2.9,
  "(": 4.5, ")": 4.5, "*": 5.5, "+": 6.5, ",": 3.2, "-": 4.5, ".": 3.2, "/": 4.5,
  "0": 6.5, "1": 6.5, "2": 6.5, "3": 6.5, "4": 6.5, "5": 6.5, "6": 6.5, "7": 6.5,
  "8": 6.5, "9": 6.5, ":": 3.2, ";": 3.2, "<": 6.5, "=": 6.5, ">": 6.5, "?": 6.5,
  "@": 10.4, "A": 8.1, "B": 7.6, "C": 8.0, "D": 8.1, "E": 7.2, "F": 6.9, "G": 8.4,
  "H": 8.1, "I": 3.6, "J": 5.7, "K": 7.6, "L": 6.5, "M": 9.6, "N": 8.1, "O": 8.5,
  "P": 7.3, "Q": 8.5, "R": 7.9, "S": 7.3, "T": 7.1, "U": 8.1, "V": 7.7, "W": 10.0,
  "X": 7.7, "Y": 7.3, "Z": 7.3, "[": 4.5, "\\": 4.5, "]": 4.5, "^": 6.5, "_": 6.5,
  "`": 4.5, "a": 6.2, "b": 6.5, "c": 5.8, "d": 6.5, "e": 6.2, "f": 4.2, "g": 6.5,
  "h": 6.5, "i": 3.2, "j": 3.6, "k": 6.0, "l": 3.2, "m": 9.4, "n": 6.5, "o": 6.5,
  "p": 6.5, "q": 6.5, "r": 4.5, "s": 5.6, "t": 4.2, "u": 6.5, "v": 6.0, "w": 8.7,
  "x": 6.0, "y": 6.0, "z": 5.8, "{": 4.5, "|": 3.2, "}": 4.5, "~": 6.5,
  "·": 4.5, "…": 7.0, "–": 6.5, "—": 9.5, "‘": 3.2, "’": 3.2, "“": 5.5, "”": 5.5,
};

const DEFAULT_CHAR_WIDTH = 6.5;

function textWidth(text) {
  let width = 0;
  for (const ch of text) width += CHAR_WIDTHS[ch] ?? DEFAULT_CHAR_WIDTH;
  return width;
}

function segmentWidth(text) {
  return Math.ceil(textWidth(text) + PADDING_X * 2);
}

function escapeXml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Rendered badge dimensions, for `width`/`height` attributes (no CLS). */
export function badgeSize({ label, message }) {
  return { width: segmentWidth(label) + segmentWidth(message), height: HEIGHT };
}

export function badgeSvg({ label, message, color }) {
  const labelW = segmentWidth(label);
  const messageW = segmentWidth(message);
  const width = labelW + messageW;
  const title = `${label}: ${message}`;
  const labelX = labelW / 2;
  const messageX = labelW + messageW / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(title)}" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}">` +
    `<title>${escapeXml(title)}</title>` +
    `<clipPath id="r"><rect width="${width}" height="${HEIGHT}" rx="3"/></clipPath>` +
    `<g clip-path="url(#r)"><rect width="${labelW}" height="${HEIGHT}" fill="#555"/>` +
    `<rect x="${labelW}" width="${messageW}" height="${HEIGHT}" fill="${escapeXml(color)}"/></g>` +
    `<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="${FONT_SIZE}">` +
    `<text x="${labelX}" y="${TEXT_BASELINE}">${escapeXml(label)}</text>` +
    `<text x="${messageX}" y="${TEXT_BASELINE}">${escapeXml(message)}</text>` +
    `</g></svg>`
  );
}

/**
 * USD for the badge message, matching AI Model Tracker's "en" output, e.g.
 * `1.5` → `$1.50`, `8` → `$8`, `0.045` → `$0.045`.
 */
function formatUsd(value) {
  if (value === null || value === undefined) return "—";
  const digits = value === 0 ? 0 : value < 0.01 ? 4 : value < 1 ? 3 : 2;
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: value >= 1 && Number.isInteger(value) ? 0 : Math.min(digits, 2),
    maximumFractionDigits: digits,
  }).format(value);
}

function truncateLabel(name, max = 32) {
  if (name.length <= max) return name;
  return `${name.slice(0, max).trimEnd()}…`;
}

/** Clean badge text for a context window: 1048576 → "1M", 131072 → "131K". */
function formatContextShort(value) {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    const rounded = m >= 10 ? Math.round(m) : Math.round(m * 10) / 10;
    return `${rounded}M`;
  }
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`;
  return String(value);
}

export function badgeParts(model, variant) {
  if (model.retired) {
    return { label: truncateLabel(model.name), message: "delisted", color: COLOR_RETIRED };
  }
  if (variant === "context") {
    const message = model.context == null ? "—" : `${formatContextShort(model.context)} ctx`;
    return { label: truncateLabel(model.name), message, color: COLOR_CONTEXT };
  }
  if (model.input === 0 && model.output === 0) {
    return { label: truncateLabel(model.name), message: "free", color: COLOR_FREE };
  }
  const message = `${formatUsd(model.input)} in · ${formatUsd(model.output)} out /1M`;
  return { label: truncateLabel(model.name), message, color: COLOR_PRICE };
}

export function modelBadge(model, variant) {
  return badgeSvg(badgeParts(model, variant));
}

export function badgeFile(model, variant) {
  return variant === "context" ? `badges/${model.slug}-context.svg` : `badges/${model.slug}.svg`;
}
