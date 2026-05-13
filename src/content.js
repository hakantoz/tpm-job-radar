// ══════════════════════════════════════════════════════════
// TPM JOB RADAR v2.1 — Content Script
// Fixes: aligned filter flash, custom keywords, match panel
// ══════════════════════════════════════════════════════════
'use strict';

let settings = {
  freshnessBadges: true,
  repeatAlert:     true,
  applicantCount:  true,
  salaryHighlight: true,
  atsScore:        true,
  hideOld:         false,
  alignedOnly:     false,
  theme:           'night',
};

let resumeProfile    = null;
let customKeywords   = [];        // user-added custom keywords
let jobTitleHistory  = {};
let processedCards   = new Set();
let mutationObserver = null;
let totalJobs = 0, hotJobs = 0;

// ── SELECTORS ─────────────────────────────────────────────
const CARD_SELECTORS = [
  'li[data-occludable-job-id]',            // primary - stable data attr
  'li.jobs-search-results__list-item',     // fallback class
  'li.scaffold-layout__list-item',         // another fallback
];
// Note: we do NOT include div.job-card-container or div[data-job-id] here
// because those are CHILDREN of the li - processing both would double-inject
const CARD_FOOTER_SELECTORS = [
  'div.artdeco-entity-lockup__content',    // confirmed present in live DOM
  'div.artdeco-entity-lockup__title',      // title block fallback
  '.job-card-container__footer-wrapper',
  '.job-card-container__metadata-wrapper',
  '.artdeco-entity-lockup__metadata',
];
const TITLE_SELECTORS = [
  'a[data-control-id]',                    // confirmed: title links have data-control-id
  'a.job-card-list__title--link',
  '.artdeco-entity-lockup__title a',
  '.job-card-list__title',
  'a[data-control-name="jobcard_title"]',
  '.artdeco-entity-lockup__title',
];
const COMPANY_SELECTORS = [
  '.artdeco-entity-lockup__subtitle',      // confirmed present
  '.artdeco-entity-lockup__subtitle span',
  '.job-card-container__primary-description',
  '.job-card-container__company-name',
];
const JD_SELECTORS = [
  '.jobs-description__content',
  '.jobs-box__html-content',
  '.jobs-description-content__text',
  '[class*="description__text"]',
];

// ══════════════════════════════════════════════════════════
// BOOT
// ══════════════════════════════════════════════════════════
function boot() {
  loadSettings(() => {
    applyThemeToPage();
    injectStyles();
    injectFloatingPanel();
    injectMatchPanel();
    processAllCards();
    startObserver();
    watchSPANavigation();
    watchJobDetailPane();
  });
}

function loadSettings(cb) {
  try {
    chrome.storage.local.get(['tpmRadarState'], (result) => {
      if (result && result.tpmRadarState) {
        const s = result.tpmRadarState;
        if (s.settings)       settings       = Object.assign({}, settings, s.settings);
        if (s.resumeProfile)  resumeProfile  = s.resumeProfile;
        if (s.customKeywords) customKeywords = s.customKeywords;
      }
      cb();
    });
  } catch(e) { cb(); }
}

// ══════════════════════════════════════════════════════════
// THEME
// ══════════════════════════════════════════════════════════
function applyThemeToPage() {
  let el = document.getElementById('tpm-theme-root');
  if (!el) { el = document.createElement('style'); el.id='tpm-theme-root'; document.head.appendChild(el); }
  el.textContent = settings.theme === 'day' ? `
    :root {--tpm-bg:#f8fafc;--tpm-surface:#fff;--tpm-surf2:#f1f5f9;--tpm-border:#cbd5e1;--tpm-text:#0f172a;--tpm-muted:#64748b;--tpm-accent:#0369a1;--tpm-acc2:#7c3aed;--tpm-acc3:#059669;--tpm-hot:#dc2626;}
  ` : `
    :root {--tpm-bg:#0a0f1e;--tpm-surface:#111827;--tpm-surf2:#1a2235;--tpm-border:#1e3050;--tpm-text:#e2e8f0;--tpm-muted:#64748b;--tpm-accent:#00d4ff;--tpm-acc2:#7c3aed;--tpm-acc3:#10b981;--tpm-hot:#ff4757;}
  `;
}

// ══════════════════════════════════════════════════════════
// GLOBAL STYLES (injected once)
// ══════════════════════════════════════════════════════════
function injectStyles() {
  if (document.getElementById('tpm-global-styles')) return;
  const s = document.createElement('style');
  s.id = 'tpm-global-styles';
  s.textContent = `
    /* Aligned filter: use visibility so layout doesn't shift/flash */
    .tpm-hidden-aligned {
      visibility: hidden !important;
      pointer-events: none !important;
      max-height: 0 !important;
      overflow: hidden !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      opacity: 0 !important;
    }

    /* Match panel */
    #tpm-match-panel {
      background: var(--tpm-bg,#0a0f1e);
      border: 1px solid var(--tpm-border,#1e3050);
      border-radius: 12px;
      padding: 14px;
      margin: 12px 4px;
      font-family: ui-sans-serif,system-ui,sans-serif;
      font-size: 13px;
      color: var(--tpm-text,#e2e8f0);
    }
    #tpm-match-panel .mp-hdr {
      display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;
    }
    #tpm-match-panel .mp-title {
      font-family:ui-monospace,monospace;font-size:11px;font-weight:800;
      letter-spacing:1px;color:var(--tpm-accent,#00d4ff);text-transform:uppercase;
    }
    #tpm-match-panel .mp-badge {
      font-family:ui-monospace,monospace;font-size:10px;font-weight:700;
      padding:2px 8px;border-radius:8px;border:1px solid currentColor;transition:all .3s;
    }
    .mp-score-row { display:flex;align-items:center;gap:10px;margin-bottom:8px; }
    .mp-s-label   { font-size:11px;font-weight:600;color:var(--tpm-muted,#64748b);width:88px;flex-shrink:0; }
    .mp-bar-wrap  { flex:1;height:7px;background:var(--tpm-surf2,#1a2235);border-radius:8px;overflow:hidden; }
    .mp-bar       { height:100%;border-radius:8px;transition:width .7s cubic-bezier(.4,0,.2,1); }
    .mp-pct       { font-family:ui-monospace,monospace;font-size:12px;font-weight:700;width:34px;text-align:right;flex-shrink:0; }
    .mp-sec       { font-size:10px;font-weight:700;letter-spacing:1px;color:var(--tpm-muted,#64748b);text-transform:uppercase;margin:10px 0 5px; }
    .mp-chips     { display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px; }
    .mp-chip      { padding:2px 7px;border-radius:7px;font-size:11px;font-weight:600; }
    .mp-chip.hit  { background:rgba(16,185,129,.12);color:#10b981;border:1px solid rgba(16,185,129,.3); }
    .mp-chip.miss { background:rgba(239,68,68,.08);color:#ef4444;border:1px solid rgba(239,68,68,.2); }
    .mp-note      { font-size:11px;color:var(--tpm-muted,#64748b);line-height:1.5;padding:8px 10px;background:var(--tpm-surf2,#1a2235);border-radius:8px;margin-top:8px; }

    /* Floating panel */
    #tpm-floating-panel{position:fixed;bottom:20px;right:20px;z-index:2147483647;font-family:ui-sans-serif,system-ui,sans-serif;user-select:none;}
    #tpm-toggle-btn{width:54px;height:54px;background:var(--tpm-bg,#0a0f1e);border:1.5px solid rgba(0,212,255,.35);border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 20px rgba(0,0,0,.55);transition:transform .15s,box-shadow .15s;gap:1px;}
    #tpm-toggle-btn:hover{transform:translateY(-2px);box-shadow:0 6px 24px rgba(0,0,0,.65),0 0 0 1.5px rgba(0,212,255,.45);}
    #tpm-toggle-btn .tl{font-family:ui-monospace,monospace;font-size:12px;font-weight:900;color:var(--tpm-accent,#00d4ff);line-height:1;}
    #tpm-toggle-btn .ts{font-size:8px;color:var(--tpm-muted,#4a6080);letter-spacing:.5px;line-height:1;}
    #tpm-panel-body{position:absolute;bottom:62px;right:0;width:240px;background:var(--tpm-bg,#0a0f1e);border:1px solid var(--tpm-border,#1e3050);border-radius:12px;padding:12px;box-shadow:0 8px 40px rgba(0,0,0,.7);animation:tpmFU .15s ease;}
    @keyframes tpmFU{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
    .tpm-ph{font-size:9px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--tpm-muted,#3d5a80);margin-bottom:6px;}
    .tpm-btn-row{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:2px;}
    .tpm-qb{padding:4px 9px;border-radius:6px;background:var(--tpm-surface,#111827);border:1px solid var(--tpm-border,#1e3050);color:var(--tpm-text,#cbd5e1);font-size:11px;font-weight:600;cursor:pointer;transition:border-color .15s,color .15s;}
    .tpm-qb:hover,.tpm-qb.tpm-on{border-color:var(--tpm-accent,#00d4ff);color:var(--tpm-accent,#00d4ff);background:rgba(0,212,255,.08);}
    #tpm-job-count{margin-top:8px;padding:5px 8px;background:var(--tpm-surface,#111827);border:1px solid var(--tpm-border,#1e3050);border-radius:6px;font-family:ui-monospace,monospace;font-size:11px;font-weight:700;color:var(--tpm-accent,#00d4ff);text-align:center;}
    .tpm-divider{height:1px;background:var(--tpm-border,#1e3050);margin:8px 0;}
  `;
  document.head.appendChild(s);
}

// ══════════════════════════════════════════════════════════
// CARD PROCESSING
// key fix: score ALL cards first, THEN apply filter
// ══════════════════════════════════════════════════════════
function processAllCards() {
  const seenNodes = new Set();
  let newCount = 0;
  CARD_SELECTORS.forEach(sel => {
    try {
      document.querySelectorAll(sel).forEach(card => {
        if (seenNodes.has(card)) return;
        seenNodes.add(card);
        const id = getCardId(card);
        if (!id || processedCards.has(id)) return;
        processedCards.add(id);
        // Score BEFORE any filtering
        const score = computeAlignmentScore(card);
        card.dataset.tpmAlignScore = score;
        enrichCard(card, score);
        newCount++;
      });
    } catch(e) {}
  });
  // Apply filter AFTER all cards have been scored
  applyAlignedFilter();
  if (newCount > 0) console.log('[TPM Radar] Enriched', newCount, 'new cards. Total:', totalJobs);
}

function getCardId(card) {
  if (card.dataset.occludableJobId) return 'jid_' + card.dataset.occludableJobId;
  if (card.dataset.jobId)           return 'jid_' + card.dataset.jobId;
  const t = queryFirst(card, TITLE_SELECTORS);
  const c = queryFirst(card, COMPANY_SELECTORS);
  const ts = t ? t.textContent.trim() : '';
  const cs = c ? c.textContent.trim() : '';
  return (ts && cs) ? ts+'||'+cs : (ts||null);
}

function queryFirst(root, sels) {
  for (let i=0;i<sels.length;i++) {
    try { const el=root.querySelector(sels[i]); if(el) return el; } catch(e){}
  }
  return null;
}

function enrichCard(card, score) {
  let container = card.querySelector('.tpm-badge-row');
  if (!container) {
    container = document.createElement('div');
    container.className = 'tpm-badge-row';
    container.style.cssText = [
      'display:flex',
      'flex-wrap:wrap',
      'gap:4px',
      'align-items:center',
      'padding:3px 8px 4px',
      'margin:2px 0 0',
      'border-top:1px solid rgba(0,0,0,0.08)',
    ].join(';');

    // Use exact same injection chain confirmed working via debug dot
    const target =
      card.querySelector('div.artdeco-entity-lockup__content') ||
      card.querySelector('div.artdeco-entity-lockup__title') ||
      card.querySelector('div[data-job-id]') ||
      card.querySelector('div.job-card-container') ||
      card;
    target.appendChild(container);
  }

  const timeData = parseTime(card);
  if (settings.freshnessBadges) injectFreshnessBadge(container, timeData, card);
  if (settings.salaryHighlight) injectSalaryBadge(container, card);
  if (settings.applicantCount)  injectApplicantBadge(container, card);
  if (settings.atsScore)        injectATSBadge(container, card);
  if (settings.repeatAlert)     detectRepeat(container, card);
  if (settings.hideOld)         applyHideOld(card, timeData);
  if (score >= 60)              injectAlignBadge(container, score);

  totalJobs++;
  if (timeData.minutes < 60) hotJobs++;
  updateFloatingCount();
}

// ══════════════════════════════════════════════════════════
// TIME PARSING
// ══════════════════════════════════════════════════════════
function parseTime(card) {
  const timeEl = card.querySelector('time[datetime]');
  if (timeEl) {
    const dt = new Date(timeEl.getAttribute('datetime'));
    if (!isNaN(dt.getTime())) {
      const mins = Math.floor((Date.now()-dt.getTime())/60000);
      return { minutes: mins, label: fmtMins(mins) };
    }
  }
  return parseTimeText(card.innerText || card.textContent || '');
}
function parseTimeText(text) {
  const t = text.toLowerCase();
  if (/just now|moments? ago/.test(t)) return {minutes:1,    label:'< 1m ago'};
  if (/yesterday/.test(t))             return {minutes:1440, label:'1d ago'};
  const p=[{re:/(\d+)\s*second/,f:1/60},{re:/(\d+)\s*minute/,f:1},{re:/(\d+)\s*hour/,f:60},
           {re:/(\d+)\s*day/,f:1440},{re:/(\d+)\s*week/,f:10080},{re:/(\d+)\s*month/,f:43200}];
  for(let i=0;i<p.length;i++){const m=t.match(p[i].re);if(m){const mins=Math.ceil(parseInt(m[1])*p[i].f);return{minutes:mins,label:fmtMins(mins)};}}
  if (/older/.test(t)) return {minutes:99999,label:'Older'};
  return {minutes:99999,label:'?'};
}
function fmtMins(m) {
  if(m<1)     return '<1m ago';
  if(m<60)    return m+'m ago';
  if(m<1440)  return Math.floor(m/60)+'h ago';
  if(m<10080) return Math.floor(m/1440)+'d ago';
  if(m<43200) return Math.floor(m/10080)+'w ago';
  return Math.floor(m/43200)+'mo ago';
}

// ══════════════════════════════════════════════════════════
// BADGE FACTORIES
// ══════════════════════════════════════════════════════════
function freshnessStyle(m){
  if(m<60)   return{color:'#ff4757',bg:'rgba(255,71,87,.13)',  icon:'🔥',word:'LIVE'};
  if(m<180)  return{color:'#ff7043',bg:'rgba(255,112,67,.12)', icon:'🔥',word:'HOT'};
  if(m<480)  return{color:'#ffa000',bg:'rgba(255,160,0,.11)',  icon:'⚡',word:'NEW'};
  if(m<1440) return{color:'#43a047',bg:'rgba(67,160,71,.11)',  icon:'✓', word:'TODAY'};
  if(m<4320) return{color:'#1e88e5',bg:'rgba(30,136,229,.11)', icon:'📅',word:'RECENT'};
  return      {color:'#78909c',bg:'rgba(120,144,156,.09)',      icon:'🕐',word:'OLDER'};
}
function injectFreshnessBadge(c,t,card){
  if(c.querySelector('.tpm-b-fresh')) return;
  const s=freshnessStyle(t.minutes);
  c.prepend(makeBadge(s.color,s.bg,s.icon+' '+s.word+' · '+t.label,'tpm-b-fresh'));
  if(t.minutes<480)(card.closest('li')||card).style.borderLeft='3px solid '+s.color;
}
function injectSalaryBadge(c,card){
  if(c.querySelector('.tpm-b-salary')) return;
  const m=(card.innerText||'').match(/\$[\d,]+\.?\d*\s*(?:\/\s*(?:hr|hour|yr|year|mo|month))?(?:\s*[-\u2013]\s*\$[\d,]+\.?\d*\s*(?:\/\s*(?:hr|hour|yr|year|mo|month))?)?/i);
  if(!m) return;
  c.appendChild(makeBadge('#a78bfa','rgba(124,58,237,.1)','💰 '+m[0].replace(/\s+/g,' ').trim(),'tpm-b-salary'));
}
function injectApplicantBadge(c,card){
  if(c.querySelector('.tpm-b-apps')) return;
  const m=(card.innerText||'').match(/([\d,]+)\s+(?:applicant|people clicked apply)/i);
  if(!m) return;
  const n=parseInt(m[1].replace(/,/g,''));
  const[col,lbl]=n<25?['#10b981','🎯 LOW · '+n]:n<100?['#60a5fa','📊 MED · '+n]:['#ef4444','⚠️ HIGH · '+n];
  c.appendChild(makeBadge(col,col+'18',lbl+' applied','tpm-b-apps'));
}

const TPM_KW_BASE=['technical program manager','tpm','cross-functional','roadmap','stakeholder',
  'delivery','agile','scrum','risk management','ml','ai','cloud','aws','azure','gcp',
  'distributed systems','leadership','principal','senior','staff','llm','agentic',
  'platform','infrastructure','devops','ci/cd','oncall'];

function getActiveKeywords() {
  const base = resumeProfile ? resumeProfile.keywords : TPM_KW_BASE;
  return customKeywords.length ? base.concat(customKeywords) : base;
}

function injectATSBadge(c,card){
  if(c.querySelector('.tpm-b-ats')) return;
  const text=(card.innerText||'').toLowerCase();
  const kws=getActiveKeywords();
  const hits=kws.filter(k=>text.includes(k.toLowerCase())).length;
  const pct=Math.min(100,Math.round((hits/Math.min(kws.length,12))*100));
  if(pct<30) return;
  const col=pct>=70?'#10b981':pct>=45?'#f59e0b':'#64748b';
  const b=makeBadge(col,col+'18','🎯 '+pct+'% match','tpm-b-ats');
  b.title=hits+' of '+kws.length+' keywords matched';
  c.appendChild(b);
}
function detectRepeat(c,card){
  const tEl=queryFirst(card,TITLE_SELECTORS);
  if(!tEl) return;
  const key=tEl.textContent.trim().toLowerCase()+'||'+((queryFirst(card,COMPANY_SELECTORS)||{}).textContent||'').trim().toLowerCase();
  jobTitleHistory[key]=(jobTitleHistory[key]||0)+1;
  if(jobTitleHistory[key]<2||c.querySelector('.tpm-b-repeat')) return;
  const b=makeBadge('#f59e0b','rgba(245,158,11,.1)','🔁 REPOST ×'+jobTitleHistory[key],'tpm-b-repeat');
  b.title='Appeared multiple times';
  c.appendChild(b);
}
function applyHideOld(card,t){
  if(t.minutes>4320){const r=card.closest('li')||card;r.style.opacity='0.3';r.style.filter='grayscale(80%)';}
}

// ══════════════════════════════════════════════════════════
// ALIGNMENT SCORE
// ══════════════════════════════════════════════════════════
function computeAlignmentScore(card){
  const text=(card.innerText||'').toLowerCase();
  const kws=getActiveKeywords();
  if(!kws.length) return 0;
  const hits=kws.filter(k=>text.includes(k.toLowerCase())).length;
  return Math.min(100,Math.round((hits/Math.min(kws.length,12))*100));
}
function injectAlignBadge(c,score){
  if(c.querySelector('.tpm-b-align')) return;
  const col=score>=80?'#00d4ff':score>=60?'#a78bfa':'#64748b';
  const lbl=score>=80?'⭐ GREAT FIT':'✦ GOOD FIT';
  c.appendChild(makeBadge(col,col+'18',lbl+' '+score+'%','tpm-b-align'));
}

// ══════════════════════════════════════════════════════════
// ALIGNED FILTER — deferred, score-first approach
// Cards are pre-scored in processAllCards BEFORE this runs.
// We use CSS class toggle on the root <li> element.
// ══════════════════════════════════════════════════════════
function applyAlignedFilter(){
  if (!settings.alignedOnly) {
    // Reveal all — remove class from every candidate
    CARD_SELECTORS.forEach(sel=>{
      try{
        document.querySelectorAll(sel).forEach(card=>{
          (card.closest('li')||card).classList.remove('tpm-hidden-aligned');
        });
      }catch(e){}
    });
    return;
  }

  // Only hide cards where score is set AND below threshold.
  // Cards with no score yet (not yet enriched) are left visible
  // so they don't flash-disappear before we've had a chance to score them.
  CARD_SELECTORS.forEach(sel=>{
    try{
      document.querySelectorAll(sel).forEach(card=>{
        const r = card.closest('li') || card;
        const rawScore = card.dataset.tpmAlignScore;
        if (rawScore === undefined || rawScore === '') {
          // Not yet scored — leave visible, will be re-evaluated after enrichCard runs
          r.classList.remove('tpm-hidden-aligned');
          return;
        }
        const score = parseInt(rawScore);
        r.classList.toggle('tpm-hidden-aligned', score < 60);
      });
    }catch(e){}
  });
}

// ══════════════════════════════════════════════════════════
// GENERIC BADGE
// ══════════════════════════════════════════════════════════
function makeBadge(color,bg,text,cls){
  const b=document.createElement('span');
  b.className=cls;b.textContent=text;
  b.style.cssText=['color:'+color,'background:'+bg,'border:1px solid '+color+'55',
    'display:inline-flex','align-items:center','padding:1px 7px','border-radius:10px',
    'font-size:11px','font-weight:700','font-family:ui-monospace,SFMono-Regular,monospace',
    'white-space:nowrap','cursor:default','line-height:1.7','letter-spacing:.2px'].join(';');
  return b;
}

// ══════════════════════════════════════════════════════════
// RIGHT-PANE MATCH PANEL
// ══════════════════════════════════════════════════════════
function injectMatchPanel(){
  if(document.getElementById('tpm-match-panel')) return;
  const panel=document.createElement('div');
  panel.id='tpm-match-panel';
  panel.innerHTML=`
    <div class="mp-hdr">
      <span class="mp-title">📊 TPM Radar Match</span>
      <span class="mp-badge" id="mp-overall-badge" style="color:#64748b;border-color:#64748b">—</span>
    </div>
    <div id="mp-score-rows">
      <div style="color:var(--tpm-muted,#64748b);font-size:11px;text-align:center;padding:8px 0">
        Click a job to see your match score
      </div>
    </div>
  `;
  const tryInsert=()=>{
    const targets=['.jobs-search__job-details--wrapper','.jobs-details',
      '.job-details-jobs-unified-top-card__top-buttons','.jobs-s-apply',
      '.jobs-unified-top-card__content--two-pane'];
    for(const sel of targets){const el=document.querySelector(sel);if(el){el.insertAdjacentElement('afterend',panel);return true;}}
    return false;
  };
  if(!tryInsert()){const t=setInterval(()=>{if(tryInsert())clearInterval(t);},800);setTimeout(()=>clearInterval(t),10000);}
}

function runMatch(jdText){
  const panel=document.getElementById('tpm-match-panel');
  if(!panel) return;
  const jd=jdText.toLowerCase();
  const kws=getActiveKeywords();
  const kwHits  =kws.filter(k=>jd.includes(k.toLowerCase()));
  const kwMisses=kws.filter(k=>!jd.includes(k.toLowerCase())).slice(0,8);
  const kwScore =Math.min(100,Math.round((kwHits.length/Math.min(kws.length,15))*100));

  const jdSenior=/vice president|vp /i.test(jdText)?'VP':/director/i.test(jdText)?'Director':
    /sr\.?\s*principal|staff/i.test(jdText)?'Principal':/senior|sr\./i.test(jdText)?'Senior':'Mid';
  const myLevel=resumeProfile?resumeProfile.seniority:'Senior';
  const lvlMap=['Mid','Senior','Principal','Director','VP'];
  const myIdx=lvlMap.indexOf(myLevel), jdIdx=lvlMap.indexOf(jdSenior);
  const levelScore=myIdx<0||jdIdx<0?70:myIdx===jdIdx?100:Math.max(0,100-Math.abs(myIdx-jdIdx)*25);

  const techKw=['aws','azure','gcp','kubernetes','terraform','ci/cd','python','java',
    'llm','ml','ai','distributed','microservices','kafka','spark'];
  const techHits=techKw.filter(k=>jd.includes(k));
  const techScore=Math.min(100,Math.round((techHits.length/6)*100));

  const domKw=['program management','technical program','roadmap','cross-functional','stakeholder',
    'delivery','milestones','risk','scrum','agile','executive','strategy','oncall'];
  const domHits=domKw.filter(k=>jd.includes(k));
  const domScore=Math.min(100,Math.round((domHits.length/8)*100));

  const overall=Math.round(kwScore*.4+levelScore*.25+domScore*.25+techScore*.1);
  const[oColor,oLabel]=overall>=80?['#10b981','⭐ GREAT FIT']:overall>=65?['#00d4ff','✦ GOOD FIT']:
    overall>=45?['#f59e0b','◈ PARTIAL']:['#ef4444','✗ LOW MATCH'];

  const badge=document.getElementById('mp-overall-badge');
  if(badge){badge.textContent=oLabel+' '+overall+'%';badge.style.color=oColor;badge.style.borderColor=oColor;badge.style.background=oColor+'15';}

  const rows=document.getElementById('mp-score-rows');
  if(!rows) return;
  rows.innerHTML=`
    ${scoreRow('Keywords', kwScore,   '#00d4ff')}
    ${scoreRow('Seniority',levelScore,'#a78bfa')}
    ${scoreRow('Domain',   domScore,  '#10b981')}
    ${scoreRow('Tech Stack',techScore,'#f59e0b')}
    <div class="mp-sec">✅ Matching</div>
    <div class="mp-chips">
      ${kwHits.slice(0,12).map(k=>`<span class="mp-chip hit">${k}</span>`).join('')}
      ${!kwHits.length?'<span style="color:#64748b;font-size:11px">Upload resume to see keyword matches</span>':''}
    </div>
    <div class="mp-sec">⚠️ Gaps</div>
    <div class="mp-chips">${kwMisses.map(k=>`<span class="mp-chip miss">${k}</span>`).join('')}</div>
    <div class="mp-note">
      ${resumeProfile
        ?resumeProfile.seniority+' · '+resumeProfile.years+'+ yrs · '+resumeProfile.keywords.length+' skills · '+(customKeywords.length?customKeywords.length+' custom keywords':'')
        :'📄 Open popup → Resume tab to upload your resume for personalized scores'}
    </div>
  `;
}
function scoreRow(label,pct,color){
  return`<div class="mp-score-row"><span class="mp-s-label">${label}</span><div class="mp-bar-wrap"><div class="mp-bar" style="width:${pct}%;background:${color};box-shadow:0 0 5px ${color}50"></div></div><span class="mp-pct" style="color:${color}">${pct}%</span></div>`;
}

function watchJobDetailPane(){
  let lastText='';
  setInterval(()=>{
    for(const sel of JD_SELECTORS){
      try{const el=document.querySelector(sel);
        if(el&&el.textContent.trim().length>100&&el.textContent.trim()!==lastText){
          lastText=el.textContent.trim();runMatch(lastText);return;
        }
      }catch(e){}
    }
  },1200);
}

// ══════════════════════════════════════════════════════════
// FLOATING PANEL
// ══════════════════════════════════════════════════════════
function injectFloatingPanel(){
  if(document.getElementById('tpm-floating-panel')) return;
  const panel=document.createElement('div');
  panel.id='tpm-floating-panel';
  panel.innerHTML=`
    <div id="tpm-toggle-btn"><span class="tl">TPM</span><span class="ts">RADAR</span></div>
    <div id="tpm-panel-body" style="display:none">
      <div class="tpm-ph">⚡ Time Filter</div>
      <div class="tpm-btn-row">
        <button class="tpm-qb" data-tmin="30">🔥 30m</button>
        <button class="tpm-qb" data-tmin="60">1h</button>
        <button class="tpm-qb" data-tmin="180">3h</button>
        <button class="tpm-qb" data-tmin="480">8h</button>
        <button class="tpm-qb" data-tmin="1440">24h</button>
      </div>
      <div class="tpm-ph" style="margin-top:8px">📍 Location</div>
      <div class="tpm-btn-row">
        <button class="tpm-qb" data-tgeo="90000070">🌉 Bay</button>
        <button class="tpm-qb" data-tgeo="102095887">☁️ SEA</button>
        <button class="tpm-qb" data-tgeo="103644278" data-twt="2">🌐 Remote</button>
        <button class="tpm-qb" data-tgeo="103644278">🇺🇸 US</button>
      </div>
      <div class="tpm-divider"></div>
      <div class="tpm-btn-row">
        <button class="tpm-qb" id="tpm-aligned-btn" style="flex:1">⭐ Aligned Only</button>
      </div>
      <div id="tpm-job-count">— scanning —</div>
    </div>`;
  document.body.appendChild(panel);

  document.getElementById('tpm-toggle-btn').addEventListener('click',()=>{
    const b=document.getElementById('tpm-panel-body');
    b.style.display=b.style.display==='none'?'block':'none';
  });
  panel.querySelectorAll('[data-tmin]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const url=new URL(location.href);
      url.searchParams.set('f_TPR','r'+(parseInt(btn.dataset.tmin)*60));
      location.href=url.toString();
    });
  });
  panel.querySelectorAll('[data-tgeo]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const url=new URL(location.href);
      url.searchParams.set('geoId',btn.dataset.tgeo);
      if(btn.dataset.twt) url.searchParams.set('f_WT',btn.dataset.twt);
      else url.searchParams.delete('f_WT');
      location.href=url.toString();
    });
  });
  const alignBtn=document.getElementById('tpm-aligned-btn');
  if(settings.alignedOnly) alignBtn.classList.add('tpm-on');
  alignBtn.addEventListener('click',()=>{
    settings.alignedOnly=!settings.alignedOnly;
    alignBtn.classList.toggle('tpm-on',settings.alignedOnly);
    alignBtn.textContent=settings.alignedOnly?'⭐ Aligned: ON':'⭐ Aligned Only';
    applyAlignedFilter();
    chrome.storage.local.get(['tpmRadarState'],(r)=>{
      const st=(r&&r.tpmRadarState)||{};
      st.settings=settings;
      chrome.storage.local.set({tpmRadarState:st});
    });
  });
}
function updateFloatingCount(){
  const el=document.getElementById('tpm-job-count');
  if(el) el.textContent=totalJobs+' jobs · '+hotJobs+' 🔥 hot';
}

// ══════════════════════════════════════════════════════════
// OBSERVER + SPA NAV
// ══════════════════════════════════════════════════════════
function startObserver(){
  if(mutationObserver) mutationObserver.disconnect();
  let timer=null;
  mutationObserver=new MutationObserver(()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{
      processAllCards();
      if(!document.getElementById('tpm-match-panel')) injectMatchPanel();
    },300);
  });
  mutationObserver.observe(document.body,{childList:true,subtree:true});
}
function watchSPANavigation(){
  let lastUrl=location.href;
  function onNav(){
    if(location.href===lastUrl) return;
    lastUrl=location.href;
    processedCards.clear();totalJobs=0;hotJobs=0;jobTitleHistory={};
    setTimeout(processAllCards,800);setTimeout(processAllCards,1800);setTimeout(processAllCards,3500);
    setTimeout(()=>{if(!document.getElementById('tpm-match-panel'))injectMatchPanel();},1200);
  }
  const _push=history.pushState.bind(history),_repl=history.replaceState.bind(history);
  history.pushState=function(){_push.apply(history,arguments);onNav();};
  history.replaceState=function(){_repl.apply(history,arguments);onNav();};
  window.addEventListener('popstate',onNav);
  setInterval(onNav,2000);
}

// ══════════════════════════════════════════════════════════
// MESSAGES FROM POPUP
// ══════════════════════════════════════════════════════════
chrome.runtime.onMessage.addListener((msg)=>{
  if(msg.type==='SETTINGS_UPDATE'){
    const themeChanged=msg.settings.theme!==settings.theme;
    settings=Object.assign({},settings,msg.settings);
    if(msg.resumeProfile!==undefined) resumeProfile=msg.resumeProfile;
    if(msg.customKeywords!==undefined) customKeywords=msg.customKeywords;
    if(themeChanged) applyThemeToPage();
    processedCards.clear();totalJobs=0;hotJobs=0;
    setTimeout(processAllCards,100);
  }
});

// ══════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════
function start(){
  boot();
  setTimeout(processAllCards,600);
  setTimeout(processAllCards,1500);
  setTimeout(processAllCards,3000);
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',start);}
else{start();}
