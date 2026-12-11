// Address book toolbar button: open the duplicate manager.
messenger.action.onClicked.addListener(() => {
  messenger.tabs.create({ url: messenger.runtime.getURL("manager.html") });
});
