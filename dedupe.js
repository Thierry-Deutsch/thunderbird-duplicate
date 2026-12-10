// Pure helpers (no browser API) so they can be unit-tested with Node.
const Dedupe = {
  // "Jane Doe <Jane@X.org>" -> "jane@x.org"
  normalize(entry) {
    if (typeof entry !== "string") return null;
    const m = entry.match(/<([^<>]+)>\s*$/);
    const addr = (m ? m[1] : entry).trim().toLowerCase();
    return addr || null;
  },

  // Dedupe an ordered list of fields {to:[], cc:[], bcc:[]}; first occurrence wins
  // (To > Cc > Bcc). Non-string entries (contact / mailing-list objects) are kept.
  dedupeFields(fields, order = ["to", "cc", "bcc"]) {
    const seen = new Set();
    const result = {};
    let removed = 0;
    for (const f of order) {
      result[f] = [];
      for (const entry of fields[f] || []) {
        const key = Dedupe.normalize(entry);
        if (key === null) { result[f].push(entry); continue; }
        if (seen.has(key)) { removed++; continue; }
        seen.add(key);
        result[f].push(entry);
      }
    }
    return { fields: result, removed };
  },

  // Group items by key(item); return only groups with >1 item.
  duplicateGroups(items, keyFn) {
    const map = new Map();
    for (const it of items) {
      const k = keyFn(it);
      if (!k) continue;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(it);
    }
    return [...map.entries()].filter(([, v]) => v.length > 1);
  },

  // Only the "E-mail" (PrimaryEmail) field, trimmed and lower-cased; names are ignored.
  primaryEmail(c) {
    return Dedupe.cleanEmail((c.properties || {}).PrimaryEmail);
  },

  // Tolerant normalisation: Unicode NFKC, zero-width/nbsp chars, "mailto:", <> wrappers, case.
  cleanEmail(raw) {
    return String(raw || "")
      .normalize("NFKC")
      .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "")
      .trim().replace(/^mailto:/i, "").replace(/^<|>$/g, "").trim()
      .toLowerCase();
  },

  contactEmails(c) {
    const p = c.properties || {};
    return [p.PrimaryEmail, p.SecondEmail]
      .map(e => (e || "").trim().toLowerCase()).filter(Boolean);
  },
};
if (typeof module !== "undefined") module.exports = Dedupe;
