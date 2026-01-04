<div align="center">

<img src="./assets/screenshot.jpg" alt="Dark Radar Screenshot" style="border-radius: 16px; max-width: 100%;" />

# 🔍 Dark Radar

**Detect manipulative UI dark patterns and reveal masked links in real-time**

[![Firefox Add-on](https://img.shields.io/badge/Firefox-Download-FF7139?style=for-the-badge&logo=firefox-browser&logoColor=white)](https://addons.mozilla.org/firefox/addon/dark-radar/)
[![Version](https://img.shields.io/badge/version-1.0.0-blue?style=for-the-badge)](https://github.com/dakidarts/dark-radar/releases)
[![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/dakidarts/dark-radar?style=for-the-badge)](https://github.com/dakidarts/dark-radar/stargazers)

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Screenshots](#-screenshots) • [Contributing](#-contributing) • [Support](#-support)

</div>

---

## 🎯 Features

### 🚨 Real-Time Dark Pattern Detection

- **⏰ Fake Countdowns** - Identifies artificial time pressure from resetting timers
- **⚡ Forced Urgency** - Detects manipulative language rushing your decisions
- **👁️ Hidden Unsubscribe** - Finds intentionally obscured opt-out options
- **🎯 Misleading Buttons** - Catches actions that don't match button labels
- **✅ Pre-selected Options** - Highlights pre-checked boxes benefiting services
- **💰 Hidden Costs** - Reveals additional fees buried in fine print

### 🔗 Advanced Link Analysis

- **Risk Scoring** - 0-100 risk rating with color-coded levels (Low/Medium/High)
- **URL Unmasking** - Detects shortened URLs (bit.ly, tinyurl, etc.)
- **Tracking Detection** - Identifies utm_, fbclid, gclid parameters
- **Affiliate Tags** - Reveals monetization schemes in links
- **Redirect Chains** - Warns about multiple redirects
- **Hover Tooltips** - Instant analysis on link hover (toggle on/off)

### 📊 Comprehensive Monitoring

- **Popup Dashboard** - Quick overview of current page detections
- **Sidebar Panel** - Detailed analysis with 3 tabs (Current/History/Stats)
- **Auto-Refresh** - Scans automatically on tab change
- **Detection History** - Track patterns across all visited sites
- **Global Statistics** - View totals, top patterns, and offending domains
- **Export Reports** - Download JSON reports of all detections

### 🔒 Privacy-First Design

- ✅ All scanning happens locally in your browser
- ✅ No data sent to external servers
- ✅ No tracking or analytics
- ✅ No account required
- ✅ Open source and auditable

---

## 📥 Installation

### Firefox Add-ons (Recommended)

1. Visit the [Firefox Add-ons page](https://addons.mozilla.org/firefox/addon/dark-radar/)
2. Click **Add to Firefox**
3. Confirm the installation
4. Start browsing protected!

### Manual Installation (Development)

```bash
# Clone the repository
git clone https://github.com/dakidarts/dark-radar.git
cd dark-radar

# Load in Firefox
# 1. Open Firefox and navigate to about:debugging
# 2. Click "This Firefox"
# 3. Click "Load Temporary Add-on"
# 4. Select manifest.json from the cloned directory
```

---

## 🚀 Usage

### Quick Start

1. **Install** the extension from Firefox Add-ons
2. **Browse** normally - Dark Radar works automatically in the background
3. **Click** the toolbar icon to view current page detections
4. **Open sidebar** with `Ctrl+Shift+D` (Windows/Linux) or `Cmd+Shift+D` (Mac)
5. **Hover** over links to see instant risk analysis

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+D` / `Cmd+Shift+D` | Open/close sidebar |

### Customization

Access settings via toolbar icon → Settings or sidebar → Settings button:

- ⚙️ Enable/disable real-time protection
- 🏷️ Toggle visual badges on detected patterns
- 🔔 Control browser notifications
- ⏱️ Adjust scan interval (1-60 seconds)
- 🎯 Enable/disable individual pattern types
- 🔗 Toggle link hover analysis
- 🗑️ Clear detection history and statistics

---

## 🛠️ Technical Details

### Architecture

```
dark-radar/
├── manifest.json          # Extension manifest (Firefox Manifest V2)
├── background.js          # Global statistics & message handling
├── content.js             # Page scanning & link analysis
├── content.css            # Injected styles for badges
├── popup.html/js/css      # Toolbar popup interface
├── sidebar.html/js/css    # Detailed sidebar panel
├── options.html/js/css    # Settings page
└── icons/                 # Extension icons (16-128px)
```

### Tech Stack

- **JavaScript** - Vanilla ES6+ (no frameworks)
- **CSS3** - Custom properties, animations
- **Firefox WebExtensions API** - browser.* namespace
- **Font Awesome 6.5.1** - Icon library (CDN)

### Security Features

- ✅ No `innerHTML` - Safe DOM manipulation only
- ✅ Content Security Policy enforced
- ✅ Input sanitization on all user data
- ✅ SSRF protection for URL resolution
- ✅ XSS prevention (no eval/dynamic code)
- ✅ Comprehensive error handling

### Performance

- ⚡ Debounced scanning (500ms)
- ⚡ Efficient DOM queries
- ⚡ LRU cache for statistics
- ⚡ Minimal memory footprint (<500KB)

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

### Reporting Issues

Found a bug or have a feature request? [Open an issue](https://github.com/dakidarts/dark-radar/issues/new)

### Pull Requests

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/dark-radar.git
cd dark-radar

# Create a feature branch
git checkout -b feature/your-feature

# Make changes and test in Firefox
# Load temporary add-on from about:debugging

# Submit PR when ready
```

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

---

## 💖 Support

If you find Dark Radar useful, consider supporting the project:

<div align="center">

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-Support-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/dakidarts)

</div>

### Connect With Us

<div align="center">

[![X (Twitter)](https://img.shields.io/badge/X-Follow-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/dakidarts)
[![Instagram](https://img.shields.io/badge/Instagram-Follow-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://instagram.com/dakidarts)
[![YouTube](https://img.shields.io/badge/YouTube-Subscribe-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtube.com/@dakidarts)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/dakidarts)
[![Website](https://img.shields.io/badge/Website-Visit-4285F4?style=for-the-badge&logo=google-chrome&logoColor=white)](https://dakidarts.com)

</div>

---

## 🙏 Acknowledgments

- Thanks to all contributors who help improve Dark Radar
- Inspired by the fight against deceptive design patterns
- Built with ❤️ for a more transparent web

---

<div align="center">

**Made with ❤️ by [@dakidarts](https://github.com/dakidarts)**

⭐ Star this repo if you find it useful!

[Report Bug](https://github.com/dakidarts/dark-radar/issues) • [Request Feature](https://github.com/dakidarts/dark-radar/issues) • [Documentation](https://github.com/dakidarts/dark-radar/wiki)

</div>
