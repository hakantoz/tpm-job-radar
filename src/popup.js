// ══════════════════════════════════════════════════════════
// TPM JOB RADAR v2.3 — Popup JS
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
chrome.storage.local.get(['tpmRadarState', 'hmState'], (result) => {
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
  // Load hiring state
  if (result && result.hmState) {
    const h = result.hmState;
    if (h.checkedIds)     hmCheckedIds     = new Set(h.checkedIds);
    if (h.pinnedIds)      hmPinnedIds      = new Set(h.pinnedIds);
    if (h.customCompanies) hmCustomCompanies = h.customCompanies;
    if (h.selectedKw)     hmSelectedKw     = h.selectedKw;
    if (h.selectedHours)  hmSelectedHours  = h.selectedHours;
    if (h.selectedCat)    hmSelectedCat    = h.selectedCat;
  }
  renderAll();
  applyTheme(state.settings.theme, false);
  renderHMCompanies();
  syncHMKwChips();
  syncHMTimeChips();
  syncHMCatChips();
});

function saveState() {
  chrome.storage.local.set({ tpmRadarState: state });
}
function saveHMState() {
  chrome.storage.local.set({ hmState: {
    checkedIds:      Array.from(hmCheckedIds),
    pinnedIds:       Array.from(hmPinnedIds),
    customCompanies: hmCustomCompanies,
    selectedKw:      hmSelectedKw,
    selectedHours:   hmSelectedHours,
    selectedCat:     hmSelectedCat,
  }});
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

function updateUrlBar() {
  const url = buildUrl();
  const display = document.getElementById('urlBarDisplay');
  const btn     = document.getElementById('urlCopyBtn');
  if (!display) return;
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
  const banner = document.getElementById('resumeStatusBanner');
  banner.style.display = 'block';
  banner.style.cssText = 'display:block;padding:10px 12px;border-radius:10px;margin-bottom:10px;font-size:12px;font-weight:600;line-height:1.5;background:rgba(5,150,105,.12);border:1px solid #10b981;color:#6ee7b7;';
  banner.innerHTML = '✅ Profile indexed from ' + source + '<br>' +
    '<span style="font-weight:400;color:#a7f3d0">' + profile.keywords.length + ' keywords · ' +
    profile.seniority + ' level · ' + (profile.years || '?') + '+ yrs experience</span>';
  document.getElementById('resumeDrop').classList.add('loaded');
  document.getElementById('dropIcon').textContent  = '✅';
  document.getElementById('dropTitle').textContent = 'Profile Loaded';
  document.getElementById('dropSub').textContent   = 'Click to replace · ' + profile.keywords.length + ' keywords indexed';
  document.getElementById('resumeStatsSection').style.display = 'block';
  document.getElementById('rs-years').textContent    = profile.years || '?';
  document.getElementById('rs-keywords').textContent = profile.keywords.length;
  document.getElementById('rs-level').textContent    = profile.seniority;
  document.getElementById('rs-custom').textContent   = state.customKeywords.length;
  const cloud = document.getElementById('kwCloud');
  cloud.innerHTML = '';
  profile.keywords.slice(0, 32).forEach(kw => {
    const t = document.createElement('span');
    t.className = 'kw-tag'; t.textContent = kw;
    cloud.appendChild(t);
  });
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

document.getElementById('parsePaste').addEventListener('click', () => {
  const text = document.getElementById('resumePaste').value.trim();
  if (!text) { showToast('Please paste some text first', 'error'); return; }
  state.resumeProfile = parseResumeText(text);
  saveState(); notifyContent();
  showResumeSuccess(state.resumeProfile, 'pasted text');
});

document.getElementById('parseLinkedIn').addEventListener('click', async () => {
  let rawInput = document.getElementById('linkedinUrl').value.trim();
  let url = rawInput;
  if (!url.startsWith('http')) {
    const alias = url.replace(/^\/?(?:in\/)?/, '').split('/')[0].trim();
    if (!alias) { showToast('Enter a LinkedIn alias or full URL', 'error'); return; }
    url = 'https://www.linkedin.com/in/' + alias;
    document.getElementById('linkedinUrl').value = url;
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
    const tab = await chrome.tabs.create({ url, active: false });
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
    const [injected] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.body.innerText.slice(0, 6000)
    });
    chrome.tabs.remove(tab.id);
    const pageText = injected.result || '';
    if (!pageText || pageText.length < 100) throw new Error('Could not read profile — LinkedIn may have blocked access');
    state.resumeProfile = parseResumeText(pageText);
    saveState(); notifyContent();
    showResumeSuccess(state.resumeProfile, 'LinkedIn profile');
    result.style.display = 'block';
    result.innerHTML = '✅ <strong>Successfully parsed LinkedIn profile</strong><br>' +
      'Found ' + state.resumeProfile.keywords.length + ' keywords · Level: ' + state.resumeProfile.seniority;
  } catch (err) {
    showToast('Parse failed: ' + err.message, 'error');
    result.style.display = 'block';
    result.innerHTML = '❌ <strong>Could not parse profile</strong><br>' + err.message;
  } finally {
    btn.disabled = false;
    label.textContent = '🔍 Parse LinkedIn Profile';
  }
});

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

if (!chrome.scripting) {
  document.getElementById('parseLinkedIn').disabled = true;
  document.getElementById('liParseLabel').textContent = '🔍 Parse LinkedIn (paste text instead)';
}


// ══════════════════════════════════════════════════════════
// HIRING MANAGER TAB v2.3
// ══════════════════════════════════════════════════════════

// ── Company database ──────────────────────────────────────
const BUILT_IN_COMPANIES = [
  // ⭐ Pinned by default (user's top picks)
  { id:'amazon',      name:'Amazon',        emoji:'🟠', sector:'big-tech', industry:'E-Commerce/Cloud',   li:'amazon',                  pinDefault:true },
  { id:'google',      name:'Google',        emoji:'🔵', sector:'big-tech', industry:'Software/AI',         li:'google',                  pinDefault:true },
  { id:'oracle',      name:'Oracle',        emoji:'🔴', sector:'enterprise',industry:'Enterprise/Cloud',   li:'oracle',                  pinDefault:true },
  { id:'coreweave',   name:'CoreWeave',     emoji:'🖥', sector:'gpu',      industry:'GPU Cloud / AI Infra',li:'coreweave',               pinDefault:true },
  { id:'liquidstack', name:'LiquidStack',   emoji:'💧', sector:'gpu',      industry:'Data Center Cooling', li:'liquidstack',             pinDefault:true },

  // GPU / AI Infrastructure sector
  { id:'nvidia-gpu',  name:'NVIDIA',        emoji:'💚', sector:'gpu',      industry:'GPU / AI Chips',      li:'nvidia' },
  { id:'lambdalabs',  name:'Lambda Labs',   emoji:'λ',  sector:'gpu',      industry:'GPU Cloud',           li:'lambda-labs' },
  { id:'vast-ai',     name:'Vast.ai',       emoji:'⚡', sector:'gpu',      industry:'GPU Marketplace',     li:'vast-ai' },
  { id:'runpod',      name:'RunPod',        emoji:'🏃', sector:'gpu',      industry:'GPU Cloud',           li:'runpod' },
  { id:'crusoe',      name:'Crusoe Energy', emoji:'🌿', sector:'gpu',      industry:'Sustainable GPU',     li:'crusoe-energy' },
  { id:'nebius',      name:'Nebius',        emoji:'🌌', sector:'gpu',      industry:'AI Cloud / GPU',      li:'nebius-ai' },
  { id:'together-ai', name:'Together AI',   emoji:'🤝', sector:'gpu',      industry:'AI Inference Cloud',  li:'together-ai' },
  { id:'groq',        name:'Groq',          emoji:'⚡', sector:'gpu',      industry:'AI Inference / LPU',  li:'groq-inc' },
  { id:'cerebras',    name:'Cerebras',      emoji:'🧠', sector:'gpu',      industry:'AI Chips',            li:'cerebras-systems' },
  { id:'sambanova',   name:'SambaNova',     emoji:'🔶', sector:'gpu',      industry:'AI Chips / Cloud',    li:'sambanova-systems' },
  { id:'graphcore',   name:'Graphcore',     emoji:'📊', sector:'gpu',      industry:'AI Chips (IPU)',      li:'graphcore' },
  { id:'nscale',      name:'Nscale',        emoji:'📡', sector:'gpu',      industry:'GPU Cloud',           li:'nscale-ai' },
  { id:'volterra',    name:'Volterra',      emoji:'⚡', sector:'gpu',      industry:'GPU Edge Cloud',      li:'volterra' },
  { id:'equinix',     name:'Equinix Metal', emoji:'🏗', sector:'gpu',      industry:'Bare Metal / GPU',    li:'equinix' },
  { id:'datacrunch',  name:'DataCrunch',    emoji:'💾', sector:'gpu',      industry:'GPU Cloud',           li:'datacrunch' },
  { id:'oci-gpu',     name:'Oracle Cloud (GPU)',emoji:'🔴',sector:'gpu',   industry:'GPU / AI Cloud',      li:'oracle' },

  // Big Tech
  { id:'microsoft',   name:'Microsoft',     emoji:'🟦', sector:'big-tech', industry:'Software/Cloud',      li:'microsoft' },
  { id:'apple',       name:'Apple',         emoji:'🍎', sector:'big-tech', industry:'Consumer Tech',        li:'apple' },
  { id:'meta',        name:'Meta',          emoji:'🟣', sector:'big-tech', industry:'Social/AI',            li:'meta' },
  { id:'intel',       name:'Intel',         emoji:'💙', sector:'big-tech', industry:'Semiconductors',       li:'intel-corporation' },
  { id:'nvidia',      name:'NVIDIA',        emoji:'💚', sector:'big-tech', industry:'AI/GPU',               li:'nvidia' },
  { id:'qualcomm',    name:'Qualcomm',      emoji:'🔴', sector:'big-tech', industry:'Semiconductors/AI',    li:'qualcomm' },
  { id:'amd',         name:'AMD',           emoji:'🔴', sector:'big-tech', industry:'Semiconductors',       li:'advanced-micro-devices-amd-' },
  { id:'arm',         name:'Arm Holdings',  emoji:'💪', sector:'big-tech', industry:'Chip Architecture',    li:'arm-holdings' },

  // Cloud / AI
  { id:'anthropic',   name:'Anthropic',     emoji:'🤖', sector:'cloud',    industry:'AI Research',          li:'anthropic' },
  { id:'openai',      name:'OpenAI',        emoji:'🧠', sector:'cloud',    industry:'AI Research',          li:'openai' },
  { id:'aws',         name:'AWS',           emoji:'☁️', sector:'cloud',    industry:'Cloud',                li:'amazon-web-services' },
  { id:'gcloud',      name:'Google Cloud',  emoji:'🌩', sector:'cloud',    industry:'Cloud/AI',             li:'google-cloud' },
  { id:'databricks',  name:'Databricks',    emoji:'🧱', sector:'cloud',    industry:'Data/AI',              li:'databricks' },
  { id:'snowflake',   name:'Snowflake',     emoji:'❄️', sector:'cloud',    industry:'Data Cloud',           li:'snowflake-computing' },
  { id:'palantir',    name:'Palantir',      emoji:'🔮', sector:'cloud',    industry:'Data/AI',              li:'palantir-technologies' },
  { id:'cloudflare',  name:'Cloudflare',    emoji:'🟠', sector:'cloud',    industry:'Network/Security',     li:'cloudflare' },
  { id:'datadog',     name:'Datadog',       emoji:'🐕', sector:'cloud',    industry:'Observability',        li:'datadog' },
  { id:'huggingface', name:'Hugging Face',  emoji:'🤗', sector:'cloud',    industry:'AI/ML Platform',       li:'huggingfaceai' },
  { id:'github',      name:'GitHub',        emoji:'⚫', sector:'cloud',    industry:'Dev Tools/AI',         li:'github' },
  { id:'scaleai',     name:'Scale AI',      emoji:'⚖️', sector:'cloud',    industry:'AI Data',              li:'scaleai' },

  // Enterprise
  { id:'sap',         name:'SAP',           emoji:'🟡', sector:'enterprise',industry:'ERP/Cloud',           li:'sap' },
  { id:'salesforce',  name:'Salesforce',    emoji:'☁️', sector:'enterprise',industry:'CRM/Cloud',           li:'salesforce' },
  { id:'servicenow',  name:'ServiceNow',    emoji:'🟢', sector:'enterprise',industry:'IT Workflows',        li:'servicenow' },
  { id:'workday',     name:'Workday',       emoji:'🔷', sector:'enterprise',industry:'HR/Finance Cloud',    li:'workday' },
  { id:'adobe',       name:'Adobe',         emoji:'🔺', sector:'enterprise',industry:'Creative/Cloud',      li:'adobe' },
  { id:'ibm',         name:'IBM',           emoji:'🔵', sector:'enterprise',industry:'Enterprise/AI',       li:'ibm' },
  { id:'cisco',       name:'Cisco',         emoji:'🌐', sector:'enterprise',industry:'Networking/Security', li:'cisco' },
  { id:'paloalto',    name:'Palo Alto Networks',emoji:'🛡',sector:'enterprise',industry:'Cybersecurity',    li:'palo-alto-networks' },
  { id:'crowdstrike', name:'CrowdStrike',   emoji:'🦅', sector:'enterprise',industry:'Cybersecurity',       li:'crowdstrike' },
  { id:'atlassian',   name:'Atlassian',     emoji:'🔵', sector:'enterprise',industry:'Dev Tools',           li:'atlassian' },
  { id:'okta',        name:'Okta',          emoji:'🔵', sector:'enterprise',industry:'Identity/Security',   li:'okta' },
  { id:'zoom',        name:'Zoom',          emoji:'🔵', sector:'enterprise',industry:'Video Comms',         li:'zoom-video-communications' },
  { id:'hubspot',     name:'HubSpot',       emoji:'🟠', sector:'enterprise',industry:'CRM/Marketing',       li:'hubspot' },

  // Fintech
  { id:'stripe',      name:'Stripe',        emoji:'💜', sector:'fintech',   industry:'Payments',            li:'stripe' },
  { id:'visa',        name:'Visa',          emoji:'💳', sector:'fintech',   industry:'Payments',            li:'visa' },
  { id:'mastercard',  name:'Mastercard',    emoji:'🔴', sector:'fintech',   industry:'Payments',            li:'mastercard' },
  { id:'paypal',      name:'PayPal',        emoji:'🔵', sector:'fintech',   industry:'Fintech',             li:'paypal' },
  { id:'square',      name:'Square / Block',emoji:'◼️', sector:'fintech',   industry:'Fintech',             li:'square' },
  { id:'intuit',      name:'Intuit',        emoji:'💰', sector:'fintech',   industry:'Finance Software',    li:'intuit' },
  { id:'jpmorgan',    name:'JPMorgan Chase',emoji:'🏦', sector:'fintech',   industry:'Banking/Tech',        li:'jpmorgan-chase' },
  { id:'robinhood',   name:'Robinhood',     emoji:'🟢', sector:'fintech',   industry:'Invest/Fintech',      li:'robinhood-markets' },

  // E-Commerce / Delivery
  { id:'shopify',     name:'Shopify',       emoji:'🛍', sector:'ecommerce', industry:'E-Commerce',          li:'shopify' },
  { id:'uber',        name:'Uber',          emoji:'⚫', sector:'ecommerce', industry:'Ride/Delivery',       li:'uber-com' },
  { id:'doordash',    name:'DoorDash',      emoji:'🚗', sector:'ecommerce', industry:'Food Delivery',       li:'doordash' },
  { id:'airbnb',      name:'Airbnb',        emoji:'🏠', sector:'ecommerce', industry:'Travel/Hospitality',  li:'airbnb' },
  { id:'instacart',   name:'Instacart',     emoji:'🥦', sector:'ecommerce', industry:'Grocery Delivery',    li:'instacart' },
  { id:'lyft',        name:'Lyft',          emoji:'🩷', sector:'ecommerce', industry:'Ride-Hailing',        li:'lyft' },

  // Auto / EV / Space
  { id:'tesla',       name:'Tesla',         emoji:'⚡', sector:'auto',      industry:'EV/AI',               li:'tesla-motors' },
  { id:'waymo',       name:'Waymo',         emoji:'🚗', sector:'auto',      industry:'Autonomous Driving',  li:'waymo' },
  { id:'rivian',      name:'Rivian',        emoji:'🟢', sector:'auto',      industry:'EV',                  li:'rivian' },
  { id:'spacex',      name:'SpaceX',        emoji:'🚀', sector:'auto',      industry:'Space/Engineering',   li:'spacex' },
  { id:'boeing',      name:'Boeing',        emoji:'✈️', sector:'auto',      industry:'Aerospace',           li:'boeing' },

  // Health / Bio
  { id:'unitedhealth',name:'UnitedHealth',  emoji:'🏥', sector:'health',    industry:'Health Insurance',    li:'unitedhealth-group' },
  { id:'epic',        name:'Epic Systems',  emoji:'📋', sector:'health',    industry:'Health IT',           li:'epic-systems-corporation' },
  { id:'tempus',      name:'Tempus',        emoji:'🧬', sector:'health',    industry:'AI/Genomics',         li:'tempus-labs' },

  // Media / Social
  { id:'netflix',     name:'Netflix',       emoji:'🔴', sector:'media',     industry:'Streaming',           li:'netflix' },
  { id:'spotify',     name:'Spotify',       emoji:'🟢', sector:'media',     industry:'Music/Audio',         li:'spotify' },
  { id:'tiktok',      name:'TikTok',        emoji:'🎵', sector:'media',     industry:'Social/Media',        li:'tiktok' },
  { id:'snap',        name:'Snap',          emoji:'👻', sector:'media',     industry:'Social/AR',           li:'snap' },
  { id:'reddit',      name:'Reddit',        emoji:'🟠', sector:'media',     industry:'Social/Community',    li:'reddit-com' },
  { id:'discord',     name:'Discord',       emoji:'🟣', sector:'media',     industry:'Community/Gaming',    li:'discord' },
  { id:'linkedin',    name:'LinkedIn',      emoji:'🔵', sector:'media',     industry:'Professional Network',li:'linkedin' },
  { id:'roblox',      name:'Roblox',        emoji:'🎮', sector:'media',     industry:'Gaming/Metaverse',    li:'roblox' },
];

// ── Hiring tab state ──────────────────────────────────────
let hmCheckedIds      = new Set(['amazon','google','oracle','coreweave','liquidstack']); // default checked = user's picks
let hmPinnedIds       = new Set(['amazon','google','oracle','coreweave','liquidstack']);
let hmCustomCompanies = []; // { id, name, emoji, industry }
let hmSelectedKw      = 'we are hiring TPM';
let hmSelectedHours   = 12;
let hmSelectedCat     = 'all';
let hmFilterText      = '';

// ── URL builders ──────────────────────────────────────────
function hmDatePosted(hours) {
  if (hours <= 24)  return 'past-day';
  if (hours <= 168) return 'past-week';
  if (hours <= 720) return 'past-month';
  return 'past-quarter';
}

function buildPostsUrl(co) {
  const kw  = encodeURIComponent(hmSelectedKw + ' ' + co.name);
  const dp  = hmDatePosted(hmSelectedHours);
  const sec = hmSelectedHours * 3600;
  // f_TPR gives precise sub-day filtering (e.g. past 12h or 16h); datePosted is the UI filter
  return `https://www.linkedin.com/search/results/content/?keywords=${kw}&datePosted=${dp}&f_TPR=r${sec}&sortBy=date_posted&origin=FACETED_SEARCH`;
}

function buildJobsUrl(co) {
  const kw  = encodeURIComponent('technical program manager');
  const sec = hmSelectedHours * 3600;
  const liId = co.li || encodeURIComponent(co.name.toLowerCase().replace(/\s+/g,'-'));
  return `https://www.linkedin.com/jobs/search/?keywords=${kw}&f_C=${encodeURIComponent(liId)}&f_TPR=r${sec}&origin=JOB_SEARCH_PAGE_SEARCH_BUTTON`;
}

function buildPeopleUrl(co) {
  const kw = encodeURIComponent('technical program manager ' + co.name);
  return `https://www.linkedin.com/search/results/people/?keywords=${kw}&origin=FACETED_SEARCH`;
}

// ── Merge built-in + custom list ─────────────────────────
function getAllCompanies() {
  const customs = hmCustomCompanies.map(c => ({ ...c, sector:'custom' }));
  return [...BUILT_IN_COMPANIES, ...customs];
}

function getFilteredCompanies() {
  return getAllCompanies().filter(c => {
    if (hmSelectedCat === 'pinned') return hmPinnedIds.has(c.id);
    if (hmSelectedCat === 'custom') return c.sector === 'custom';
    const catOk  = hmSelectedCat === 'all' || c.sector === hmSelectedCat;
    const textOk = !hmFilterText || c.name.toLowerCase().includes(hmFilterText);
    return catOk && textOk;
  }).sort((a,b) => {
    // Pinned first, then checked, then alpha
    const ap = hmPinnedIds.has(a.id) ? 0 : 1;
    const bp = hmPinnedIds.has(b.id) ? 0 : 1;
    if (ap !== bp) return ap - bp;
    const ac = hmCheckedIds.has(a.id) ? 0 : 1;
    const bc = hmCheckedIds.has(b.id) ? 0 : 1;
    if (ac !== bc) return ac - bc;
    return a.name.localeCompare(b.name);
  });
}

// ── Render company list ───────────────────────────────────
function renderHMCompanies() {
  const list    = document.getElementById('hmCompanyList');
  const btn     = document.getElementById('hmOpenChecked');
  const countEl = document.getElementById('hmCheckedCount');
  const companies = getFilteredCompanies();
  list.innerHTML = '';

  if (!companies.length) {
    list.innerHTML = '<div class="hm-empty">No companies match — try a different filter or add one above.</div>';
  } else {
    companies.forEach(co => {
      const isChecked = hmCheckedIds.has(co.id);
      const isPinned  = hmPinnedIds.has(co.id);
      const isCustom  = co.sector === 'custom';

      const row = document.createElement('div');
      row.className = 'hm-row' + (isChecked?' checked':'') + (isPinned?' pinned':'');
      row.innerHTML = `
        <div class="hm-cb${isChecked?' on':''}" data-id="${co.id}"></div>
        <div class="co-emoji">${co.emoji || '🏢'}</div>
        <div class="co-info">
          <div class="co-name">${co.name}</div>
          <div class="co-meta">${co.industry}${isPinned?' · ⭐':''}</div>
        </div>
        <div class="co-pin" data-id="${co.id}" title="${isPinned?'Unpin':'Pin to My List'}">${isPinned?'⭐':'☆'}</div>
        <div class="co-actions">
          <button class="co-btn posts" title="Find hiring manager posts">Posts</button>
          <button class="co-btn jobs"  title="TPM job listings">Jobs</button>
          <button class="co-btn people" title="Find hiring contacts">People</button>
          ${isCustom ? `<button class="co-btn del" title="Remove">✕</button>` : ''}
        </div>
      `;

      // Checkbox toggle
      row.querySelector('.hm-cb').addEventListener('click', (e) => {
        e.stopPropagation();
        const id = e.currentTarget.dataset.id;
        if (hmCheckedIds.has(id)) hmCheckedIds.delete(id);
        else hmCheckedIds.add(id);
        saveHMState();
        renderHMCompanies();
      });

      // Pin toggle
      row.querySelector('.co-pin').addEventListener('click', (e) => {
        e.stopPropagation();
        const id = e.currentTarget.dataset.id;
        if (hmPinnedIds.has(id)) hmPinnedIds.delete(id);
        else hmPinnedIds.add(id);
        saveHMState();
        renderHMCompanies();
        showToast(hmPinnedIds.has(id) ? '⭐ Pinned to My List' : 'Unpinned', 'info');
      });

      // Action buttons
      row.querySelector('.co-btn.posts').addEventListener('click', (e) => {
        e.stopPropagation();
        chrome.tabs.create({ url: buildPostsUrl(co) });
      });
      row.querySelector('.co-btn.jobs').addEventListener('click', (e) => {
        e.stopPropagation();
        chrome.tabs.create({ url: buildJobsUrl(co) });
      });
      row.querySelector('.co-btn.people').addEventListener('click', (e) => {
        e.stopPropagation();
        chrome.tabs.create({ url: buildPeopleUrl(co) });
      });

      // Delete custom
      if (isCustom) {
        row.querySelector('.co-btn.del').addEventListener('click', (e) => {
          e.stopPropagation();
          hmCustomCompanies = hmCustomCompanies.filter(c => c.id !== co.id);
          hmCheckedIds.delete(co.id);
          hmPinnedIds.delete(co.id);
          saveHMState();
          renderHMCompanies();
          showToast('Company removed', 'info');
        });
      }

      // Row click = open posts
      row.addEventListener('click', () => chrome.tabs.create({ url: buildPostsUrl(co) }));

      list.appendChild(row);
    });
  }

  // Update open-checked button
  const checkedCount = hmCheckedIds.size;
  countEl.textContent = checkedCount ? '(' + checkedCount + ')' : '';
  btn.disabled = checkedCount === 0;
}

// ── Keyword chips ─────────────────────────────────────────
function syncHMKwChips() {
  document.querySelectorAll('#hmKwChips .hm-kw').forEach(c => {
    c.classList.toggle('active', c.dataset.kw === hmSelectedKw);
  });
}
document.querySelectorAll('#hmKwChips .hm-kw').forEach(chip => {
  chip.addEventListener('click', () => {
    hmSelectedKw = chip.dataset.kw;
    syncHMKwChips();
    saveHMState();
  });
});

// ── Time chips ────────────────────────────────────────────
function syncHMTimeChips() {
  document.querySelectorAll('#hmTimeChips .hm-time').forEach(c => {
    c.classList.toggle('active', parseInt(c.dataset.hours) === hmSelectedHours);
  });
}
document.querySelectorAll('#hmTimeChips .hm-time').forEach(chip => {
  chip.addEventListener('click', () => {
    hmSelectedHours = parseInt(chip.dataset.hours);
    syncHMTimeChips();
    saveHMState();
  });
});

// ── Category chips ────────────────────────────────────────
function syncHMCatChips() {
  document.querySelectorAll('#hmCatChips .hm-cat').forEach(c => {
    c.classList.toggle('active', c.dataset.cat === hmSelectedCat);
  });
}
document.querySelectorAll('#hmCatChips .hm-cat').forEach(chip => {
  chip.addEventListener('click', () => {
    hmSelectedCat = chip.dataset.cat;
    syncHMCatChips();
    renderHMCompanies();
    saveHMState();
  });
});

// ── Search filter ─────────────────────────────────────────
document.getElementById('hmSearch').addEventListener('input', (e) => {
  hmFilterText = e.target.value.trim().toLowerCase();
  renderHMCompanies();
});
document.getElementById('hmClearSearch').addEventListener('click', () => {
  document.getElementById('hmSearch').value = '';
  hmFilterText = '';
  renderHMCompanies();
});

// ── Add custom company ────────────────────────────────────
document.getElementById('hmAddCustom').addEventListener('click', addCustomCompany);
document.getElementById('hmCustomName').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addCustomCompany();
});

function addCustomCompany() {
  const input = document.getElementById('hmCustomName');
  const name  = input.value.trim();
  if (!name) return;
  const id = 'custom-' + name.toLowerCase().replace(/[^a-z0-9]/g,'-') + '-' + Date.now();
  const already = hmCustomCompanies.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (already || BUILT_IN_COMPANIES.find(c => c.name.toLowerCase() === name.toLowerCase())) {
    showToast('Company already in list', 'info'); return;
  }
  const co = { id, name, emoji:'🏢', industry:'Custom', li: name.toLowerCase().replace(/\s+/g,'-') };
  hmCustomCompanies.push(co);
  hmCheckedIds.add(id); // auto-check new custom companies
  hmPinnedIds.add(id);  // auto-pin them to My List too
  input.value = '';
  saveHMState();
  // Switch to custom view so they see their company
  hmSelectedCat = 'custom';
  syncHMCatChips();
  renderHMCompanies();
  showToast('✓ ' + name + ' added & checked', 'success');
}

// ── Select all / none ─────────────────────────────────────
document.getElementById('hmSelectAll').addEventListener('click', () => {
  getFilteredCompanies().forEach(c => hmCheckedIds.add(c.id));
  saveHMState();
  renderHMCompanies();
});
document.getElementById('hmSelectNone').addEventListener('click', () => {
  getFilteredCompanies().forEach(c => hmCheckedIds.delete(c.id));
  saveHMState();
  renderHMCompanies();
});

// ── Open checked ──────────────────────────────────────────
document.getElementById('hmOpenChecked').addEventListener('click', () => {
  const toOpen = getAllCompanies().filter(c => hmCheckedIds.has(c.id));
  if (!toOpen.length) return;
  toOpen.forEach(co => chrome.tabs.create({ url: buildPostsUrl(co), active: false }));
  showToast('Opened ' + toOpen.length + ' hiring searches', 'success');
});
