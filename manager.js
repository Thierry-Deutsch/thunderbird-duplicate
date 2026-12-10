// Thunderbird exposes these either at top level or under addressBooks, depending on version.
const contactsAPI = messenger.contacts || (messenger.addressBooks && messenger.addressBooks.contacts);
const listsAPI = messenger.mailingLists || (messenger.addressBooks && messenger.addressBooks.mailingLists);
document.getElementById("ver").textContent = "v" + messenger.runtime.getManifest().version;
const out = document.getElementById("out");
const statusEl = document.getElementById("status");
const bar = document.getElementById("bar");
const logEl = document.getElementById("log");
const applyBtn = document.getElementById("apply");
const scanBtn = document.getElementById("scan");
let plan = { members: [], contacts: [] };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const label = c => {
  return `${Dedupe.displayName(c) || "(no name)"} <${Dedupe.rawPrimaryEmail(c) || "?"}>`;
};
const status = (msg) => { statusEl.textContent = msg; };
const log = (msg) => { logEl.textContent += msg + "\n"; logEl.scrollTop = logEl.scrollHeight; };
const progress = (done, total) => { bar.style.display = total ? "" : "none"; bar.max = Math.max(total, 1); bar.value = done; };

async function scan() {
  scanBtn.disabled = applyBtn.disabled = true;
  plan = { members: [], contacts: [] };
  out.replaceChildren(); logEl.textContent = "";
  try {
    if (!contactsAPI || !listsAPI) {
      const found = Object.keys(messenger.addressBooks || {}).join(", ");
      throw new Error(`contacts/mailingLists API not available (messenger.addressBooks has: ${found || "nothing"}). Thunderbird version: ${navigator.userAgent}`);
    }
    status("Reading address books…");
    const books = await messenger.addressBooks.list();
    log(`${books.length} address book(s) found`);
    const wantLists = document.getElementById("optLists").checked;
    const wantContacts = document.getElementById("optContacts").checked;
    if (!wantLists && !wantContacts) { status("Nothing to scan: tick at least one option."); return; }

    const bookData = [];
    for (const book of books) {
      const lists = wantLists ? await listsAPI.list(book.id) : [];
      const contacts = wantContacts ? await contactsAPI.list(book.id) : [];
      const withEmail = contacts.filter(c => Dedupe.primaryEmail(c)).length;
      log(`“${book.name}”: ${contacts.length} contact(s) (${withEmail} with an E-mail), ${lists.length} mailing list(s)`);
      const ro = contacts.filter(c => c.readOnly).length;
      if (ro) log(`  note: ${ro} contact(s) flagged read-only (still compared, deletion may fail)`);
      log(`  sample (raw): ` + JSON.stringify(contacts.slice(0, 2).map(c => ({ keys: Object.keys(c), email: Dedupe.rawPrimaryEmail(c) }))));
      bookData.push({ book, lists, contacts });
    }
    const total = bookData.reduce((n, u) => n + u.lists.length, 0) + (wantContacts ? 1 : 0);
    let done = 0; progress(0, total);

    for (const { book, lists } of bookData) {
      const section = el("section"); section.append(el("h2", "", `Lists – ${book.name}`));
      let found = false;
      for (const list of lists) {
        status(`Scanning list “${list.name}” (${book.name})… ${done + 1}/${total}`);
        const members = await listsAPI.listMembers(list.id);
        const seen = new Set(); const dups = [];
        for (const m of members) {
          const key = Dedupe.primaryEmail(m);
          if (!key) continue;
          if (seen.has(key)) dups.push(m); else seen.add(key);
        }
        log(`  list “${list.name}”: ${members.length} member(s), ${dups.length} duplicate(s)`);
        if (dups.length) {
          found = true;
          const g = el("div", "grp"); g.append(el("b", "", `List “${list.name}”: ${dups.length} duplicate member(s)`));
          for (const d of dups) { g.append(el("div", "del", label(d))); plan.members.push({ listId: list.id, contactId: d.id }); }
          section.append(g);
        }
        progress(++done, total);
      }
      if (lists.length) { if (!found) section.append(el("p", "muted", "No duplicate members.")); out.append(section); }
    }

    if (wantContacts) {
      status("Comparing contacts…");
      const crossBooks = document.getElementById("optCross").checked;
      const scopes = crossBooks
        ? [{ name: "All address books", items: bookData.flatMap(u => u.contacts.map(c => ({ c, bookName: u.book.name }))) }]
        : bookData.map(u => ({ name: u.book.name, items: u.contacts.map(c => ({ c, bookName: u.book.name })) }));
      for (const scope of scopes) {
        const groups = Dedupe.duplicateGroups(scope.items, x => Dedupe.primaryEmail(x.c));
        log(`Contacts – ${scope.name}: ${scope.items.length} compared, ${groups.length} duplicated E-mail(s)`);
        const section = el("section"); section.append(el("h2", "", `Contacts – ${scope.name}`));
        for (const [email, items] of groups) {
          const g = el("div", "grp"); g.append(el("b", "", email));
          items.forEach((x, i) => {
            g.append(el("div", i ? "del" : "keep", `${i ? "delete" : "keep"}: ${label(x.c)}  [${x.bookName}]`));
            if (i) plan.contacts.push(x.c.id);
          });
          section.append(g);
        }
        if (!groups.length) section.append(el("p", "muted", "No duplicates."));
        out.append(section);
      }
      progress(++done, total);
    }
    const n = plan.members.length + plan.contacts.length;
    status(n ? `Scan finished: ${n} item(s) to remove. Review below, then click “Apply”.` : "Scan finished: no duplicates found.");
    applyBtn.disabled = n === 0;
  } catch (e) {
    console.error(e);
    status(`Error: ${e.message || e}`);
    log(String(e.stack || e));
  } finally {
    scanBtn.disabled = false;
    progress(0, 0);
  }
}

async function apply() {
  scanBtn.disabled = applyBtn.disabled = true;
  const total = plan.members.length + plan.contacts.length;
  let ok = 0, fail = 0;
  const step = async (fn, what) => {
    status(`Removing… ${ok + fail + 1}/${total}`); progress(ok + fail, total);
    try { await fn(); ok++; } catch (e) { fail++; log(`Failed (${what}): ${e.message || e}`); }
  };
  for (const m of plan.members) await step(() => listsAPI.removeMember(m.listId, m.contactId), "list member");
  for (const id of plan.contacts) await step(() => contactsAPI.delete(id), "contact");
  await scan();
  status(`Done: ${ok} removed, ${fail} failed. ${statusEl.textContent}`);
}

scanBtn.addEventListener("click", scan);
applyBtn.addEventListener("click", apply);
window.addEventListener("error", e => { status(`Error: ${e.message}`); log(String(e.message)); });
window.addEventListener("unhandledrejection", e => { status(`Error: ${e.reason && e.reason.message || e.reason}`); log(String(e.reason)); });
