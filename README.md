# 🎯 TPM Job Radar — LinkedIn Enhancer

A Chrome extension that supercharges LinkedIn job searches for **Technical Program Management** roles. Get freshness badges, resume match scores, smart sorting, granular time filters, and a dedicated **Hiring Manager Posts** finder for top 100 companies — all in one popup.

![Version](https://img.shields.io/badge/version-2.3-blue)
![Platform](https://img.shields.io/badge/platform-Chrome-green)
![License](https://img.shields.io/badge/license-MIT-orange)

---

## ✨ Features

### ⚡ Granular Time Filters
LinkedIn's default is 24 hours. TPM Job Radar gives you **30 min, 1hr, 3hr, 5hr, 8hr, 24hr, 3 days, 1 week, 30 days** — plus a custom range input. Applying within the first 30 minutes of a posting gives you a 3× higher response rate.

### 👔 Hiring Manager Post Finder (NEW in v2.3)
A dedicated tab to find hiring manager posts and active TPM recruiters across **100+ top companies**:

- **Checkboxes** on every company — check your targets and open all at once with one click
- **GPU/AI Infra sector** — CoreWeave, LiquidStack, NVIDIA, Lambda Labs, Groq, Cerebras, Crusoe Energy, Nebius, Together AI, SambaNova, Vast.ai, RunPod, and more
- **Pre-checked favourites**: Amazon, Google, Oracle, CoreWeave, LiquidStack
- **Post recency filters**: 12 hrs · 16 hrs · 24 hrs · 1 week · 1 month · 3 months
- **Post keyword chips**: "Hiring TPM", "My team hiring", "Referral", "DM me", "GPU Infra PM", "AI Data Center"
- **3 quick-launch buttons per company**: Posts · Jobs · People
- **Pin (⭐)** any company to your personal "My List" for instant access
- **Custom company add**: type any company name → auto-checks, auto-pins, opens posts immediately
- **Sector filters**: All · ⭐ My List · 🖥 GPU/AI Infra · Big Tech · Cloud/AI · Fintech · Enterprise · E-Commerce · Auto/EV · Health · Media
- All selections (checked, pinned, custom companies, keyword, time) **persist across sessions**

### 🔥 Freshness Badges
Every job card gets a color-coded age badge injected directly:

| Badge | Meaning |
|-------|---------|
| 🔥 LIVE | Under 1 hour |
| 🔥 HOT | Under 3 hours |
| ⚡ NEW | Under 8 hours |
| ✓ TODAY | Under 24 hours |
| 📅 RECENT | 1–3 days |
| 🕐 OLDER | 3+ days |
| 📢 PROMOTED | Sponsored — ignores time filter |

### 📊 Resume Match Scores
Upload your resume or paste your LinkedIn profile text. The extension indexes your keywords, seniority level, and years of experience, then computes a **4-dimension match score** on every job:
- **Keywords** — overlap between your profile and the job description
- **Seniority** — level alignment (Mid / Senior / Principal / Director / VP)
- **Domain** — TPM-specific signals (roadmap, stakeholder, delivery, agile…)
- **Tech Stack** — cloud/infra keyword overlap (AWS, Azure, GCP, LLM…)

### ⇅ Smart Sorting
- **Default** — LinkedIn's original order
- **🕐 Newest First** — most recently posted at the top
- **⭐ Best Match First** — highest resume match % at the top

### ⭐ Aligned With Me
Toggle to hide all jobs scoring below 60% alignment — cuts through the noise instantly.

### 🔁 Repeat Posting Detection
Jobs appearing multiple times in your search are flagged `🔁 REPOST ×N` — often signals hard-to-fill roles or flexible requirements.

### 💰 Salary Highlight
Jobs with listed salary ranges get a `💰` badge with the range shown directly on the card.

### 👁 Applicant Count
- `🎯 LOW` — under 25 applicants (apply immediately)
- `📊 MED` — under 100 applicants
- `⚠️ HIGH` — 100+ applicants

### ✏️ Custom Keywords
Add your own search and matching keywords beyond the TPM defaults — persists across sessions.

### ☀️ / 🌙 Day / Night Mode
One-click theme toggle. Night mode is the default dark navy; Day mode is a clean white UI.

### 📍 Location Intelligence
10 pre-configured tech hub locations with geo IDs, distance radius (10/25/50/100 mi), and work type (any/on-site/remote/hybrid).

---

## 🔧 Installation

This extension is not on the Chrome Web Store — install it in Developer Mode:

1. Download or clone this repo
2. Go to `chrome://extensions` in Chrome
3. Enable **Developer Mode** (toggle, top right)
4. Click **Load unpacked**
5. Select the folder containing `manifest.json`
6. Navigate to `linkedin.com/jobs` — the extension activates automatically

---

## 📁 File Structure

```
tpm-job-radar/
├── manifest.json          Chrome extension manifest (v3)
├── popup.html             Extension popup UI
├── README.md
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── src/
    ├── content.js         Main content script — injects into LinkedIn
    ├── popup.js           Popup logic — settings, resume parsing, search, hiring tab
    ├── background.js      Service worker — message relay
    └── overlay.css        Styles for floating panel
```

---

## 🚀 Usage

### First-time setup
1. Open the extension popup (click the TPM icon in your toolbar)
2. Go to the **Resume** tab and upload your resume or paste your LinkedIn profile text
3. Click **Parse & Index Profile**
4. Go back to **Search**, select your time filter and keywords, click **Apply Search**

### Finding hiring manager posts
1. Open popup → **👔 Hiring** tab
2. Select your post keyword (e.g. "Hiring TPM") and time window (e.g. 12 hrs)
3. Check the companies you want to target — or use **⭐ My List** for your pinned picks
4. Click **⚡ Open Checked Companies' Posts** to open all at once
5. Or click **Posts · Jobs · People** on any individual company row

### Daily workflow
1. Open popup → **Search** tab
2. Hit **30 min** or **1 hr** for freshest results
3. Click **⚡ Apply Search on LinkedIn**
4. Toggle **⭐ Match** sort to see best-fit jobs first
5. Click any job → see the **TPM Radar Match** panel in the right pane

---

## 🎯 TPM Search Tips

- **Apply within 30 minutes** of posting — response rates are significantly higher
- **Reposted jobs** often have more flexible requirements or urgent hiring timelines
- **Under 25 applicants** is a strong signal — prioritize these
- Use the **12 hr / 16 hr** filters in the Hiring tab to catch the freshest hiring manager posts before they get buried
- Run **multiple keyword sweeps** — the same role can be titled Sr. TPM, Principal TPM, Staff TPM, or Engineering Program Manager depending on the company

---

## 🔑 TPM Keywords Included

`sr. principal technical program manager` · `principal TPM` · `senior TPM` · `staff TPM` · `director of TPM` · `VP TPM` · `AI TPM` · `agentic AI program manager` · `ML platform program manager`

---

## 🏢 GPU / AI Infra Companies Tracked

CoreWeave · LiquidStack · NVIDIA · Lambda Labs · Groq · Cerebras · Crusoe Energy · Nebius · Together AI · SambaNova · Graphcore · RunPod · Vast.ai · Nscale · Equinix Metal · DataCrunch · Oracle Cloud GPU

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🤝 Contributing

Pull requests welcome. If LinkedIn updates their DOM and badges stop working, the key selectors to check are in `src/content.js` under `CARD_SELECTORS` and the `enrichCard` function.

## Changelog

| Version | Changes |
|---------|---------|
| v2.3 | Hiring Manager tab: checkboxes, GPU/AI sector (NVIDIA + 16 companies), 12h/16h filters, custom company add, pin to My List, persistent state |
| v2.2 | Hiring Manager tab initial release, 100 company database, Posts/Jobs/People buttons |
| v2.1 | Resume match scoring, LinkedIn profile parser, repeat posting detection |
| v2.0 | Complete UI rewrite, day/night mode, location presets, stats panel |
