const switches = document.querySelectorAll('input');
const statusLine = document.getElementById('status');
const messages = {
  original:'Playing original audio', single:'One audio track available',
  unknown:'Couldn’t identify the original track', manual:'Keeping your audio selection',
  switching:'Switching to original audio…', checking:'Checking audio tracks…'
};
async function showStatus() {
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  const result = await chrome.tabs.sendMessage(tab.id,'status').catch(() => null);
  const audio = document.getElementById('audio').checked;
  const enabled = audio || document.getElementById('titles').checked;
  statusLine.parentElement.classList.toggle('live', Boolean(result && enabled));
  statusLine.textContent = !enabled ? 'Both features are off' :
    !result ? 'Open or refresh YouTube to start' :
    audio && messages[result.status] || 'Active on YouTube';
}
chrome.storage.local.get({audio:true, titles:true}).then(values => {
  for (const field of switches) {
    field.checked = values[field.id];
    field.disabled = false;
    field.addEventListener('change',async () => {
      await chrome.storage.local.set({[field.id]:field.checked});
      showStatus();
    });
  }
  showStatus();
  setInterval(showStatus,1500);
});
