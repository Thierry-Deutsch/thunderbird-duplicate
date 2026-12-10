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

  // Unfold a vCard and return its lines (RFC 6350: continuation lines start with space/tab).
  vcardLines(vcard) {
    return String(vcard || "").replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  },

  // Raw "E-mail" value of a contact: first EMAIL of the vCard (lowest PREF wins), or the
  // legacy properties.PrimaryEmail (Manifest V2 / old Thunderbird).
  rawPrimaryEmail(c) {
    if (c && c.properties && c.properties.PrimaryEmail) return c.properties.PrimaryEmail;
    const emails = [];
    for (const line of Dedupe.vcardLines(c && c.vCard)) {
      const m = line.match(/^(?:[\w-]+\.)?EMAIL((?:;[^:]*)?):(.*)$/i);
      if (!m) continue;
      const pref = (m[1].match(/PREF=(\d+)/i) || [])[1];
      emails.push({ value: m[2], pref: pref ? Number(pref) : 1000, i: emails.length });
    }
    emails.sort((x, y) => x.pref - y.pref || x.i - y.i);
    return emails.length ? emails[0].value : "";
  },

  displayName(c) {
    if (c && c.properties && c.properties.DisplayName) return c.properties.DisplayName;
    for (const line of Dedupe.vcardLines(c && c.vCard)) {
      const m = line.match(/^FN(?:;[^:]*)?:(.*)$/i);
      if (m && m[1]) return m[1];
    }
    return "";
  },

  // Only the "E-mail" field, normalised; names are ignored.
  primaryEmail(c) {
    return Dedupe.cleanEmail(Dedupe.rawPrimaryEmail(c));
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
    return [Dedupe.rawPrimaryEmail(c), p.SecondEmail]
      .map(e => (e || "").trim().toLowerCase()).filter(Boolean);
  },
};
if (typeof module !== "undefined") module.exports = Dedupe;
