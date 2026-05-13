// TPM Job Radar — Background Service Worker

// Relay messages between popup and content scripts
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'STATS_UPDATE') {
    // Forward stats to popup if open
    chrome.runtime.sendMessage(msg).catch(() => {});
  }
  return true;
});

// On extension install/update
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({
      tpmRadarState: {
        selectedMinutes: 1440,
        selectedGeoId: '103644278',
        selectedGeoLabel: 'United States',
        selectedDistance: 25,
        selectedWorkType: '',
        selectedKeyword: 'sr. principal technical program manager',
        settings: {
          freshnessBadges: true,
          repeatAlert: true,
          applicantCount: true,
          salaryHighlight: true,
          referralPath: false,
          atsScore: true,
          hideOld: false,
        },
        stats: { searches: 0, jobs: 0, hot: 0 }
      }
    });
  }
});
