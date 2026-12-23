// Static content scripts cover new documents. A tab opened before installation
// or an extension update may reach the form without loading a new document.
const portal = 'https://connect.bracu.ac.bd/';
const entry = /^\/app\/exam-controller\/mark-entry\/(?:final|non-numeric)\/[^/]+\/[^/]+\/?$/;
const pending = new Set();

async function ensureImporter(tabId, url) {
  if (!url?.startsWith(portal) || !entry.test(new URL(url).pathname) || pending.has(tabId)) return;
  pending.add(tabId);
  try {
    const [frame] = await chrome.scripting.executeScript({
      target: {tabId},
      func: () => {
        if (!globalThis.connectMarksSync) return false;
        globalThis.connectMarksSync();
        return true;
      }
    });
    if (!frame || frame.result) return;
    // Target the document we checked, even if the tab navigates again.
    await chrome.scripting.executeScript({
      target: {tabId, documentIds: [frame.documentId]},
      files: chrome.runtime.getManifest().content_scripts[0].js
    });
  } catch (error) {
    console.warn('Could not initialize the Connect importer', error.message);
  } finally {
    pending.delete(tabId);
  }
}

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  // Leave loading documents to the manifest until Chrome finishes loading.
  if (change.status === 'complete' || (change.url && tab.status !== 'loading')) {
    ensureImporter(tabId, change.url || tab.url);
  }
});
async function recoverOpenForms() {
  const tabs = await chrome.tabs.query({url: portal + '*'});
  await Promise.all(tabs.map(tab => ensureImporter(tab.id, tab.url)));
}
chrome.runtime.onInstalled.addListener(recoverOpenForms);
chrome.runtime.onStartup.addListener(recoverOpenForms);
