// Create the right-click menu item
browser.runtime.onInstalled.addListener(() => {
  browser.menus.create({
    id: "px-locate-message",
    title: "Locate",
    contexts: ["message_list"]
  });
});

// The new locate function — this is the important part
async function locateSelected(selectedData) {
  let messages = [];
  if (selectedData && selectedData.messages) {
    messages = selectedData.messages;
  } else if (Array.isArray(selectedData)) {
    messages = selectedData;
  }

  if (messages.length === 0) {
    console.log("Locate: No message selected");
    return;
  }

  const messageId = messages[0].id;   // we locate the first selected message

  try {
    // Get the real physical folder (this works even from virtual folders)
    const header = await browser.messages.get(messageId);
    if (!header || !header.folder) {
      console.error("Locate: Could not find real folder");
      return;
    }

    const folderId = header.folder.id;

    // Get the active mail tab
    const tabs = await browser.mailTabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0) return;
    const tabId = tabs[0].id;

    // 1. Switch to the real folder
    await browser.mailTabs.update(tabId, { displayedFolderId: folderId });

    // 2. Select the message in the new folder
    await browser.mailTabs.setSelectedMessages(tabId, [messageId]);

    console.log(`Located message in real folder: ${header.folder.name}`);
  } catch (err) {
    console.error("Locate failed:", err);
  }
}


// Right-click menu
browser.menus.onClicked.addListener(async (info) => {
  if (info.menuItemId === "px-locate-message" && info.selectedMessages) {
    await locateSelected(info.selectedMessages);
  }
});

// Toolbar button
browser.action.onClicked.addListener(async (tab) => {
  const selected = await browser.mailTabs.getSelectedMessages(tab.id);
  await locateSelected(selected);
});
