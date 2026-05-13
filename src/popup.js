// ══════════════════════════════════════════════════════════
// TPM JOB RADAR v2.1 — Popup JS
// ══════════════════════════════════════════════════════════

const state = {
  selectedMinutes:  1440,
  selectedGeoId:    '103644278',
  selectedGeoLabel: 'United States',
  selectedGeoWt:    '',
  selectedDistance: 25,
  selectedWorkType: '',
  selectedKeyword:  'sr. principal technical program manager',
  customKeywords:   [],
  settings: {
    freshnessBadges: true, repeatAlert: true, applicantCount: true,
    salaryHighlight: true, atsScore: true,    hideOld: false,
    alignedOnly: false,    theme: 'night',
  },
  stats:         { searches: 0, jobs: 0, hot: 0 },
  resumeProfile: null,
};

// ── TOAST ─────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const area = document.getElementById('toastArea');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  t.innerHTML = '<span>' + (icons[type]||'') + '</span> ' + msg;
  area.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── LOAD ──────────────────────────────────────────────────
chrome.storage.local.get(['tpmRadarState'], (result) => {
  if (result && result.tpmRadarState) {
    const s = result.tpmRadarState;
    if (s.settings)        Object.assign(state.settings, s.settings);
    if (s.stats)           Object.assign(state.stats, s.stats);
    if (s.selectedMinutes)  state.selectedMinutes  = s.selectedMinutes;
    if (s.selectedGeoId)    state.selectedGeoId    = s.selectedGeoId;
    if (s.selectedGeoLabel) state.selectedGeoLabel = s.selectedGeoLabel;
    if (s.selectedGeoWt !== undefined) state.selectedGeoWt = s.selectedGeoWt;
    if (s.selectedDistance) state.selectedDistance = s.selectedDistance;
    if (s.selectedWorkType !== undefined) state.selectedWorkType = s.selectedWorkType;
    if (s.selectedKeyword)  state.selectedKeyword  = s.selectedKeyword;
    if (s.customKeywords)   state.customKeywords   = s.customKeywords;
    if (s.resumeProfile)    state.resumeProfile    = s.resumeProfile;
  }
  renderAll();
  applyTheme(state.settings.theme, false);
});

function saveState() {
  chrome.storage.local.set({ tpmRadarState: state });
}

// ── THEME ─────────────────────────────────────────────────
function applyTheme(theme, save = true) {
  const isDay = theme === 'day';
  document.body.classList.toggle('day', isDay);
  document.getElementById('theme-btn').textContent = isDay ? '🌙' : '☀️';
  state.settings.theme = theme;
  if (save) { saveState(); notifyContent(); }
}
document.getElementById('theme-btn').addEventListener('click', () => {
  applyTheme(state.settings.theme === 'night' ? 'day' : 'night');
});

// ── TABS ──────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  });
});

// ── TIME BUTTONS ──────────────────────────────────────────
document.querySelectorAll('.time-btn[data-minutes]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.time-btn[data-minutes]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedMinutes = parseInt(btn.dataset.minutes);
    updateUrlPreview(); updateUrlBar(); saveState();
  });
});
document.getElementById('applyCustom').addEventListener('click', () => {
  const val = parseInt(document.getElementById('customValue').value);
  const unit = document.getElementById('customUnit').value;
  if (!val || val < 1) return;
  const mins = unit === 'hours' ? val * 60 : unit === 'days' ? val * 1440 : val;
  document.querySelectorAll('.time-btn[data-minutes]').forEach(b => b.classList.remove('active'));
  state.selectedMinutes = mins;
  updateUrlPreview(); updateUrlBar(); saveState();
});

// ── KEYWORD PRESET CHIPS ──────────────────────────────────
document.querySelectorAll('#keywordChips .chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('#keywordChips .chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    state.selectedKeyword = chip.dataset.kw;
    updateUrlPreview(); updateUrlBar(); saveState();
  });
});

// ── CUSTOM KEYWORD TAGS ───────────────────────────────────
function renderCustomKwTags() {
  const container = document.getElementById('customKwTags');
  container.innerHTML = '';
  state.customKeywords.forEach((kw, i) => {
    const tag = document.createElement('div');
    tag.className = 'kw-tag-item';
    tag.innerHTML = kw + '<span class="rm" data-i="' + i + '">✕</span>';
    tag.querySelector('.rm').addEventListener('click', (e) => {
      state.customKeywords.splice(parseInt(e.target.dataset.i), 1);
      saveState(); notifyContent();
      renderCustomKwTags();
      showToast('Keyword removed', 'info');
    });
    container.appendChild(tag);
  });
}

document.getElementById('addCustomKw').addEventListener('click', addCustomKeyword);
document.getElementById('customKwInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addCustomKeyword();
});

function addCustomKeyword() {
  const input = document.getElementById('customKwInput');
  const val = input.value.trim().toLowerCase();
  if (!val) return;
  if (state.customKeywords.includes(val)) {
    showToast('Keyword already added', 'info'); return;
  }
  state.customKeywords.push(val);
  input.value = '';
  saveState(); notifyContent();
  renderCustomKwTags();
  showToast('✓ Keyword "' + val + '" added to search & matching', 'success');
}

// ── LOCATION BUTTONS ──────────────────────────────────────
document.querySelectorAll('.loc-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.loc-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedGeoId    = btn.dataset.geoid;
    state.selectedGeoLabel = btn.dataset.label;
    state.selectedGeoWt    = btn.dataset.wt || '';
    saveState();
  });
});

// ── DISTANCE ──────────────────────────────────────────────
document.querySelectorAll('.time-btn[data-distance]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.time-btn[data-distance]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedDistance = parseInt(btn.dataset.distance);
    saveState();
  });
});

// ── WORK TYPE ─────────────────────────────────────────────
document.querySelectorAll('[data-wt]:not(.loc-btn)').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('[data-wt]:not(.loc-btn)').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    state.selectedWorkType = chip.dataset.wt;
    saveState();
  });
});

// ── TOGGLES ───────────────────────────────────────────────
document.querySelectorAll('.toggle[data-setting]').forEach(toggle => {
  toggle.addEventListener('click', () => {
    const key = toggle.dataset.setting;
    state.settings[key] = !state.settings[key];
    document.querySelectorAll('[data-setting="' + key + '"]').forEach(el => {
      el.classList.toggle('on', state.settings[key]);
    });
    saveState(); notifyContent();
  });
});

// ── NOTIFY CONTENT SCRIPT ─────────────────────────────────
function notifyContent() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, {
        type: 'SETTINGS_UPDATE',
        settings: state.settings,
        resumeProfile: state.resumeProfile,
        customKeywords: state.customKeywords,
      }).catch(() => {});
    }
  });
}

// ── URL PREVIEW & BUILD ───────────────────────────────────
function updateUrlPreview() {
  const secs = state.selectedMinutes * 60;
  document.getElementById('urlPreview').innerHTML =
    '<span>f_TPR=r' + secs + '</span> · keywords=<span id="previewKw">' +
    state.selectedKeyword.replace(/ /g, '+') + '</span>';
}

// ── URL BAR (top of search panel) ────────────────────────
function updateUrlBar() {
  const url = buildUrl();
  const display = document.getElementById('urlBarDisplay');
  const btn     = document.getElementById('urlCopyBtn');
  if (!display) return;
  // Show shortened version
  try {
    const u = new URL(url);
    const kw = u.searchParams.get('keywords') || '';
    const tpr = u.searchParams.get('f_TPR') || '';
    const geo = u.searchParams.get('geoId') || '';
    display.textContent = 'jobs/search/?kw=' + kw.slice(0,22) + (kw.length>22?'…':'') + '&TPR=' + tpr + '&geo=' + geo;
    display.title = url;
  } catch(e) { display.textContent = url.slice(0, 60) + '…'; }

  if (btn && !btn._listenerSet) {
    btn._listenerSet = true;
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(url).then(() => {
        btn.textContent = '✓';
        btn.classList.add('copied');
        const confirm = document.getElementById('urlConfirm');
        if (confirm) confirm.textContent = '✅ URL copied to clipboard — paste it in your browser';
        setTimeout(() => {
          btn.textContent = '⎘';
          btn.classList.remove('copied');
          if (confirm) confirm.textContent = '';
        }, 3000);
      });
    });
    // Also copy on click of the display text
    display.addEventListener('click', () => btn.click());
  }
}
function buildUrl() {
  const kw  = encodeURIComponent(state.selectedKeyword);
  const sec = state.selectedMinutes * 60;
  let url = 'https://www.linkedin.com/jobs/search/?keywords=' + kw +
            '&f_TPR=r' + sec +
            '&geoId=' + state.selectedGeoId +
            '&distance=' + state.selectedDistance +
            '&origin=JOB_SEARCH_PAGE_SEARCH_BUTTON';
  const wt = state.selectedGeoWt || state.selectedWorkType;
  if (wt) url += '&f_WT=' + wt;
  return url;
}
function openSearch() {
  state.stats.searches++;
  saveState(); updateStats();
  const url = buildUrl();
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    if (tabs[0] && tabs[0].url && tabs[0].url.includes('linkedin.com')) {
      chrome.tabs.update(tabs[0].id, { url });
    } else {
      chrome.tabs.create({ url });
    }
  });
}
document.getElementById('applySearch').addEventListener('click',   openSearch);
document.getElementById('applyLocation').addEventListener('click', openSearch);

// ══════════════════════════════════════════════════════════
// RESUME PARSING
// ══════════════════════════════════════════════════════════
const TPM_KW_BASE = [
  'technical program manager','tpm','cross-functional','roadmap','stakeholder',
  'delivery','agile','scrum','risk management','ml','ai','cloud','aws','azure',
  'gcp','distributed systems','leadership','principal','senior','staff','llm',
  'agentic','platform','infrastructure','devops','ci/cd','oncall','program management',
];

function parseResumeText(text) {
  const lower = text.toLowerCase();
  const allKw = new Set();
  TPM_KW_BASE.forEach(k => { if (lower.includes(k)) allKw.add(k); });

  text.split(/\n/).forEach(line => {
    const l = line.trim().toLowerCase();
    if (!l || l.length > 120) return;
    if (/^[-•*·▪]/.test(l) || /skills?|tools?|tech|platform|language/i.test(l)) {
      l.split(/[\s,;|•\/]+/).forEach(w => {
        if (w.length >= 3 && /^[a-z]/.test(w)) allKw.add(w);
      });
    }
  });

  const yrMatch   = text.match(/(\d+)\+?\s*years?/i);
  const years     = yrMatch ? parseInt(yrMatch[1]) : 0;
  const seniority =
    /vice president|vp\b/i.test(text)          ? 'VP'        :
    /\bdirector\b/i.test(text)                 ? 'Director'  :
    /sr\.?\s*principal|staff/i.test(text)      ? 'Principal' :
    /\bsenior\b|sr\./i.test(text)              ? 'Senior'    : 'Mid';

  return { keywords: Array.from(allKw), years, seniority };
}

function showResumeSuccess(profile, source) {
  // Status banner
  const banner = document.getElementById('resumeStatusBanner');
  banner.style.display = 'block';
  banner.style.cssText = 'display:block;padding:10px 12px;border-radius:10px;margin-bottom:10px;font-size:12px;font-weight:600;line-height:1.5;background:rgba(5,150,105,.12);border:1px solid #10b981;color:#6ee7b7;';
  banner.innerHTML = '✅ Profile indexed from ' + source + '<br>' +
    '<span style="font-weight:400;color:#a7f3d0">' + profile.keywords.length + ' keywords · ' +
    profile.seniority + ' level · ' + (profile.years || '?') + '+ yrs experience</span>';

  // Drop zone
  document.getElementById('resumeDrop').classList.add('loaded');
  document.getElementById('dropIcon').textContent  = '✅';
  document.getElementById('dropTitle').textContent = 'Profile Loaded';
  document.getElementById('dropSub').textContent   = 'Click to replace · ' + profile.keywords.length + ' keywords indexed';

  // Stats
  document.getElementById('resumeStatsSection').style.display = 'block';
  document.getElementById('rs-years').textContent    = profile.years || '?';
  document.getElementById('rs-keywords').textContent = profile.keywords.length;
  document.getElementById('rs-level').textContent    = profile.seniority;
  document.getElementById('rs-custom').textContent   = state.customKeywords.length;

  // Keyword cloud
  const cloud = document.getElementById('kwCloud');
  cloud.innerHTML = '';
  profile.keywords.slice(0, 32).forEach(kw => {
    const t = document.createElement('span');
    t.className = 'kw-tag'; t.textContent = kw;
    cloud.appendChild(t);
  });

  // Toast
  showToast('Profile indexed — ' + profile.keywords.length + ' keywords · ' + profile.seniority, 'success');
}

function clearResumeUI() {
  document.getElementById('resumeStatusBanner').style.display = 'none';
  document.getElementById('resumeDrop').classList.remove('loaded');
  document.getElementById('dropIcon').textContent  = '📄';
  document.getElementById('dropTitle').textContent = 'Upload Resume';
  document.getElementById('dropSub').textContent   = 'Drag & drop or click · .txt, .pdf, .docx';
  document.getElementById('resumeStatsSection').style.display = 'none';
  document.getElementById('liParseResult').style.display = 'none';
}

// File upload
document.getElementById('resumeDrop').addEventListener('click', () => {
  document.getElementById('resume-file-input').click();
});
document.getElementById('resume-file-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    state.resumeProfile = parseResumeText(ev.target.result);
    saveState(); notifyContent();
    showResumeSuccess(state.resumeProfile, file.name);
  };
  reader.onerror = () => showToast('Could not read file', 'error');
  reader.readAsText(file);
});

// Drag & drop
const drop = document.getElementById('resumeDrop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.style.borderColor = 'var(--accent)'; });
drop.addEventListener('dragleave', ()  => { drop.style.borderColor = ''; });
drop.addEventListener('drop', (e) => {
  e.preventDefault(); drop.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    state.resumeProfile = parseResumeText(ev.target.result);
    saveState(); notifyContent();
    showResumeSuccess(state.resumeProfile, file.name);
  };
  reader.readAsText(file);
});

// Paste + parse
document.getElementById('parsePaste').addEventListener('click', () => {
  const text = document.getElementById('resumePaste').value.trim();
  if (!text) { showToast('Please paste some text first', 'error'); return; }
  state.resumeProfile = parseResumeText(text);
  saveState(); notifyContent();
  showResumeSuccess(state.resumeProfile, 'pasted text');
});

// ── LINKEDIN URL IMPORT ───────────────────────────────────
// Since LinkedIn blocks direct fetch, we open the profile URL
// in a background tab, wait for the content script to read
// the page text, and parse it. As a simpler/working approach
// we fetch via the tab's scripting API.
document.getElementById('parseLinkedIn').addEventListener('click', async () => {
  let rawInput = document.getElementById('linkedinUrl').value.trim();
  // Expand alias: "hstoz" or "/in/hstoz" -> full URL
  let url = rawInput;
  if (!url.startsWith('http')) {
    // Strip leading slashes/in/ if present
    const alias = url.replace(/^\/?(in\/)?/, '').split('/')[0].trim();
    if (!alias) { showToast('Enter a LinkedIn alias or full URL', 'error'); return; }
    url = 'https://www.linkedin.com/in/' + alias;
    document.getElementById('linkedinUrl').value = url; // show expanded
  }
  if (!url.includes('linkedin.com/in/')) {
    showToast('Enter a valid LinkedIn alias (e.g. hstoz) or full URL', 'error');
    return;
  }

  const btn   = document.getElementById('parseLinkedIn');
  const label = document.getElementById('liParseLabel');
  const result = document.getElementById('liParseResult');

  btn.disabled = true;
  label.innerHTML = '<span class="spinner"></span> Opening profile…';

  try {
    // Open the LinkedIn profile in a new tab
    const tab = await chrome.tabs.create({ url, active: false });

    // Wait for tab to finish loading
    await new Promise((resolve, reject) => {
      let attempts = 0;
      const check = setInterval(() => {
        chrome.tabs.get(tab.id, (t) => {
          if (chrome.runtime.lastError) { clearInterval(check); reject(new Error('Tab closed')); return; }
          if (t.status === 'complete') { clearInterval(check); resolve(); }
          if (++attempts > 20) { clearInterval(check); reject(new Error('Timeout')); }
        });
      }, 800);
    });

    label.innerHTML = '<span class="spinner"></span> Reading profile…';

    // Execute script in the tab to extract text
    const [injected] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // Pull key LinkedIn profile sections
        const sections = [
          document.querySelector('.text-body-medium')?.innerText || '',           // headline
          document.querySelector('#about + .display-flex .inline-show-more-text')?.innerText || '',
          document.querySelector('.artdeco-card .pvs-list')?.innerText || '',      // experience
          ...Array.from(document.querySelectorAll('[class*="skill"] span, .pvs-list__item--with-top-padding')).map(e=>e.innerText),
        ];
        return document.body.innerText.slice(0, 6000);
      }
    });

    // Close the tab
    chrome.tabs.remove(tab.id);

    const pageText = injected.result || '';
    if (!pageText || pageText.length < 100) {
      throw new Error('Could not read profile — LinkedIn may have blocked access');
    }

    state.resumeProfile = parseResumeText(pageText);
    saveState(); notifyContent();
    showResumeSuccess(state.resumeProfile, 'LinkedIn profile');

    result.style.display = 'block';
    result.innerHTML = '✅ <strong>Successfully parsed LinkedIn profile</strong><br>' +
      'Found ' + state.resumeProfile.keywords.length + ' keywords · Level: ' + state.resumeProfile.seniority +
      (state.resumeProfile.years ? ' · ' + state.resumeProfile.years + '+ years' : '');

  } catch (err) {
    showToast('Parse failed: ' + err.message, 'error');
    result.style.display = 'block';
    result.innerHTML = '❌ <strong>Could not parse profile</strong><br>' +
      err.message + '<br><span style="color:#94a3b8">Tip: paste your LinkedIn "About" + Skills text manually instead.</span>';
  } finally {
    btn.disabled = false;
    label.textContent = '🔍 Parse LinkedIn Profile';
  }
});

// Clear resume
document.getElementById('clearResume').addEventListener('click', () => {
  state.resumeProfile = null;
  saveState(); notifyContent();
  clearResumeUI();
  document.getElementById('resumePaste').value = '';
  showToast('Profile cleared', 'info');
});

// ── STATS ─────────────────────────────────────────────────
function updateStats() {
  document.getElementById('stat-searches').textContent = state.stats.searches;
  document.getElementById('stat-jobs').textContent     = state.stats.jobs;
  document.getElementById('stat-hot').textContent      = state.stats.hot;
}
document.getElementById('resetStats').addEventListener('click', () => {
  state.stats = { searches: 0, jobs: 0, hot: 0 };
  saveState(); updateStats();
  showToast('Stats reset', 'info');
});
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'STATS_UPDATE') {
    if (msg.jobs !== undefined) state.stats.jobs = msg.jobs;
    if (msg.hot  !== undefined) state.stats.hot  = msg.hot;
    saveState(); updateStats();
  }
});

// ── RENDER ALL ────────────────────────────────────────────
function renderAll() {
  document.querySelectorAll('.time-btn[data-minutes]').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.minutes) === state.selectedMinutes);
  });
  document.querySelectorAll('#keywordChips .chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.kw === state.selectedKeyword);
  });
  document.querySelectorAll('.loc-btn').forEach(btn => {
    btn.classList.toggle('active',
      btn.dataset.geoid === state.selectedGeoId && btn.dataset.label === state.selectedGeoLabel);
  });
  document.querySelectorAll('.time-btn[data-distance]').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.distance) === state.selectedDistance);
  });
  document.querySelectorAll('[data-wt]:not(.loc-btn)').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.wt === state.selectedWorkType);
  });
  Object.keys(state.settings).forEach(key => {
    document.querySelectorAll('[data-setting="' + key + '"]').forEach(el => {
      el.classList.toggle('on', !!state.settings[key]);
    });
  });
  renderCustomKwTags();
  if (state.resumeProfile) showResumeSuccess(state.resumeProfile, 'saved profile');
  updateUrlPreview(); updateUrlBar();
  updateStats();
}

// ── SCRIPTING PERMISSION CHECK ────────────────────────────
// The LinkedIn URL parser needs 'scripting' permission.
// Gracefully disable the button if not available.
if (!chrome.scripting) {
  document.getElementById('parseLinkedIn').disabled = true;
  document.getElementById('liParseLabel').textContent = '🔍 Parse LinkedIn (paste text instead)';
}
