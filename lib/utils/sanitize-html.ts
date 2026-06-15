import sanitizeHtml from "sanitize-html";

const plainTextSanitizeConfig = {
  allowedTags: [],
  allowedAttributes: {},
};

// C0/C1 control characters, and zero-width / bidi-override characters used for
// homograph / RTL-spoofing attacks in stored names. Built via RegExp() with
// escaped strings so no literal control bytes live in this source file.
const controlCharsRegex = new RegExp("[\\u0000-\\u001F\\u007F-\\u009F]", "g");
const invisibleControlRegex = new RegExp(
  "[\\u200B-\\u200D\\uFEFF\\u202A-\\u202E\\u2066-\\u2069]",
  "g",
);

// Strip all HTML, normalize, and remove control/invisible characters so a
// stored value (e.g. a document name) cannot carry markup or spoofing chars.
// Adapted from upstream papermark/papermark commits cc0dd5ea + 39d90d87 (the
// upstream `decodeHTML` step via the `entities` package is omitted to avoid
// adding a dependency under `npm ci`; names render through React's
// auto-escaping, so the residual entity-decode risk is negligible).
export function sanitizePlainText(content: string) {
  const sanitized = sanitizeHtml(content, plainTextSanitizeConfig).normalize(
    "NFC",
  );

  return sanitized
    .replace(controlCharsRegex, " ")
    .replace(invisibleControlRegex, "")
    .trim();
}

export function validateContent(html: string, length: number = 1000) {
  if (html.length > length) {
    throw new Error(`Content cannot be longer than ${length} characters`);
  }
  const sanitized = sanitizePlainText(html);

  if (sanitized.length === 0 || sanitized === "") {
    throw new Error("Content cannot be empty");
  }

  return sanitized;
}
