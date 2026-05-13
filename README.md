# 🎯 TPM Job Radar — LinkedIn Enhancer

A Chrome extension that supercharges LinkedIn job searches for **Technical Program Management** roles. Get freshness badges, resume match scores, smart sorting, and granular time filters — all injected directly into LinkedIn's UI.

![Version](https://img.shields.io/badge/version-2.2-blue)
![Platform](https://img.shields.io/badge/platform-Chrome-green)
![License](https://img.shields.io/badge/license-MIT-orange)

---

## ✨ Features

### ⚡ Granular Time Filters
LinkedIn's default is 24 hours. TPM Job Radar gives you **30 min, 1hr, 3hr, 5hr, 8hr, 24hr, 3 days, 1 week, 30 days** — plus a custom range input. Applying within the first 30 minutes of a posting gives you a 3× higher response rate.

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

The right-pane match panel shows matching keywords as green chips and gaps as red chips.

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
    ├── popup.js           Popup logic — settings, resume parsing, search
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

### Daily workflow
1. Open popup → **Search** tab
2. Hit **30 min** or **1 hr** for freshest results
3. Click **⚡ Apply Search on LinkedIn**
4. Toggle **⭐ Match** sort to see best-fit jobs first
5. Click any job → see the **TPM Radar Match** panel in the right pane

### LinkedIn alias import
In the Resume tab, type just your LinkedIn alias (e.g. `hstoz`) — the extension auto-expands it to the full URL.

---

## 🎯 TPM Search Tips

- **Apply within 30 minutes** of posting — response rates are significantly higher
- **Reposted jobs** often have more flexible requirements or urgent hiring timelines
- **Under 25 applicants** is a strong signal — prioritize these
- Run **multiple keyword sweeps** — the same role can be titled Sr. TPM, Principal TPM, Staff TPM, or Engineering Program Manager depending on the company

---

## 🔑 TPM Keywords Included

`sr. principal technical program manager` · `principal TPM` · `senior TPM` · `staff TPM` · `director of TPM` · `VP TPM` · `AI TPM` · `agentic AI program manager` · `ML platform program manager`

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🤝 Contributing

Pull requests welcome. If LinkedIn updates their DOM and badges stop working, the key selectors to check are in `src/content.js` under `CARD_SELECTORS` and the `enrichCard` function.
