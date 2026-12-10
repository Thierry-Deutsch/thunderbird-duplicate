const out = document.getElementById("out");
const applyBtn = document.getElementById("apply");
let plan = { members: [], contacts: [] };

const label = c => {
  const p = c.properties || {};
  return `${p.DisplayName || "(no name)"} <${p.PrimaryEmail || p.SecondEmail || "?"}>`;
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

async function scan() {
  plan = { members: [], contacts: [] };
  out.replaceChildren();
  const books = await messenger.addressBooks.list();
  for (const book of books) {
    const section = el("section");
    section.append(el("h2", "", book.name));
    let found = false;

    if (document.getElementById("optLists").checked) {
      for (const list of await messenger.mailingLists.list(book.id)) {
        const members = await messenger.mailingLists.listMembers(list.id);
        const seen = new Set(); const dups = [];
        for (const m of members) {
          const emails = Dedupe.contactEmails(m);
          const key = emails[0];
          if (key && seen.has(key)) dups.push(m); else if (key) seen.add(key);
        }
        if (dups.length) {
          found = true;
          const g = el("div", "grp"); g.append(el("b", "", `List “${list.name}”: ${dups.length} duplicate member(s)`));
          for (const d of dups) { g.append(el("div", "del", label(d))); plan.members.push({ listId: list.id, contactId: d.id }); }
          section.append(g);
        }
      }
    }

    if (document.getElementById("optContacts").checked) {
      const contacts = (await messenger.contacts.list(book.id)).filter(c => !c.readOnly);
      const groups = Dedupe.duplicateGroups(contacts, c => Dedupe.contactEmails(c)[0]);
      for (const [email, items] of groups) {
        found = true;
        const g = el("div", "grp"); g.append(el("b", "", email));
        items.forEach((c, i) => {
          g.append(el("div", i ? "del" : "keep", (i ? "delete: " : "keep: ") + label(c)));
          if (i) plan.contacts.push(c.id);
        });
        section.append(g);
      }
    }
    if (!found) section.append(el("p", "muted", "No duplicates."));
    out.append(section);
  }
  const n = plan.members.length + plan.contacts.length;
  applyBtn.disabled = n === 0;
  out.prepend(el("p", "", `${n} item(s) to remove.`));
}

async function apply() {
  applyBtn.disabled = true;
  let ok = 0, fail = 0;
  for (const m of plan.members) {
    try { await messenger.mailingLists.removeMember(m.listId, m.contactId); ok++; } catch (e) { fail++; console.error(e); }
  }
  for (const id of plan.contacts) {
    try { await messenger.contacts.delete(id); ok++; } catch (e) { fail++; console.error(e); }
  }
  await scan();
  out.prepend(el("p", "keep", `Done: ${ok} removed, ${fail} failed.`));
}

document.getElementById("scan").addEventListener("click", scan);
applyBtn.addEventListener("click", apply);
