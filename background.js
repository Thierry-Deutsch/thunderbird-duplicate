// Compose window button: remove duplicate recipients across To / Cc / Bcc.
messenger.composeAction.onClicked.addListener(async (tab) => {
  const details = await messenger.compose.getComposeDetails(tab.id);
  const { fields, removed } = Dedupe.dedupeFields({
    to: details.to, cc: details.cc, bcc: details.bcc,
  });
  if (removed > 0) await messenger.compose.setComposeDetails(tab.id, fields);
  await messenger.composeAction.setBadgeText({ tabId: tab.id, text: removed ? String(removed) : "0" });
  setTimeout(() => messenger.composeAction.setBadgeText({ tabId: tab.id, text: "" }), 3000);
});

// Main window button: open the address book / mailing list manager.
messenger.action.onClicked.addListener(() => {
  messenger.tabs.create({ url: messenger.runtime.getURL("manager.html") });
});
