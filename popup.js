// Dark Radar - Popup Script (Hardened Firefox Version)

class DarkRadarPopup {
  constructor() {
    this.currentTab = null;
    this.refreshInterval = null;
    this.init();
  }

  async init() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tabs || !tabs.length) return;

      this.currentTab = tabs[0];

      await this.loadCurrentPageStats();
      await this.loadGlobalStats();
      this.setupEventListeners();
      this.startAutoRefresh();

      window.addEventListener('unload', () => this.destroy());
    } catch (e) {
      console.error('Popup init failed:', e);
    }
  }

  /* ---------------- SAFE MESSAGE WRAPPER ---------------- */

  async safeSendMessage(tabId, message) {
    try {
      return await browser.tabs.sendMessage(tabId, message);
    } catch {
      return null;
    }
  }

  /* ---------------- CURRENT PAGE ---------------- */

  async loadCurrentPageStats() {
    if (!this.currentTab?.id) return;

    const response = await this.safeSendMessage(this.currentTab.id, {
      action: 'getStats'
    });

    if (!response || !Array.isArray(response.patterns)) {
      this.showEmptyState();
      return;
    }

    this.displayCurrentPagePatterns(response.patterns);

    document.getElementById('current-patterns').textContent =
      response.patternsDetected || 0;

    const statusEl = document.getElementById('page-status');
    if (statusEl) {
      statusEl.textContent = '';
      const badge = document.createElement('span');
      badge.className = response.patternsDetected > 0 ? 'status-dot status-warning' : 'status-dot status-clean';
      const text = document.createTextNode(response.patternsDetected > 0 ? ' Issues Found' : ' All Clear');
      statusEl.appendChild(badge);
      statusEl.appendChild(text);
    }
  }

  displayCurrentPagePatterns(patterns) {
    const listEl = document.getElementById('current-page-list');
    const emptyEl = document.getElementById('no-patterns');
    if (!listEl || !emptyEl) return;

    if (!patterns.length) {
      listEl.style.display = 'none';
      emptyEl.classList.add('visible');
      return;
    }

    emptyEl.classList.remove('visible');
    listEl.style.display = 'flex';
    listEl.textContent = '';

    const grouped = this.groupPatternsByType(patterns);

    Object.entries(grouped).forEach(([type, items]) => {
      const div = document.createElement('div');
      div.className = 'pattern-item';

      const header = document.createElement('div');
      header.className = 'pattern-header';

      const icon = document.createElement('span');
      icon.className = 'pattern-icon';
      icon.textContent = this.getPatternIcon(type);

      const title = document.createElement('span');
      title.className = 'pattern-title';
      title.textContent = this.getPatternLabel(type);

      const desc = document.createElement('div');
      desc.className = 'pattern-description';
      desc.textContent = `${items.length} instance${items.length > 1 ? 's' : ''} detected`;

      header.append(icon, title);
      div.append(header, desc);
      listEl.appendChild(div);
    });
  }

  groupPatternsByType(patterns) {
    return patterns.reduce((acc, p) => {
      (acc[p.type] ||= []).push(p);
      return acc;
    }, {});
  }

  getPatternIcon(type) {
    return {
      'fake-countdown': '⏰',
      'forced-urgency': '⚡',
      'hidden-unsubscribe': '👁️',
      'misleading-button': '🎯',
      'preselected-option': '✅',
      'obscured-cost': '💰'
    }[type] || '⚠️';
  }

  getPatternLabel(type) {
    return {
      'fake-countdown': 'Fake Countdown',
      'forced-urgency': 'Forced Urgency',
      'hidden-unsubscribe': 'Hidden Unsubscribe',
      'misleading-button': 'Misleading Button',
      'preselected-option': 'Pre-selected Option',
      'obscured-cost': 'Hidden Costs'
    }[type] || 'Dark Pattern';
  }

  /* ---------------- GLOBAL STATS ---------------- */

  async loadGlobalStats() {
    try {
      const stats = await browser.runtime.sendMessage({ action: 'getGlobalStats' });
      if (!stats) return;

      document.getElementById('total-detections').textContent =
        this.formatNumber(stats.totalDetections || 0);

      document.getElementById('total-links').textContent =
        this.formatNumber(stats.linksAnalyzed || 0);

      document.getElementById('masked-links').textContent =
        this.formatNumber(stats.maskedLinksFound || 0);
    } catch {
      console.warn('Global stats unavailable');
    }
  }

  formatNumber(num) {
    if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
    return String(num);
  }

  showEmptyState() {
    document.getElementById('current-page-list')?.style.setProperty('display', 'none');
    document.getElementById('no-patterns')?.classList.add('visible');
  }

  /* ---------------- EVENTS ---------------- */

  setupEventListeners() {
    const toggle = document.getElementById('protection-toggle');
    if (toggle) {
      toggle.addEventListener('change', async e => {
        const enabled = e.target.checked;
        const data = await browser.storage.local.get('settings');
        const settings = { enabled, ...(data.settings || {}) };

        await browser.storage.local.set({ settings });

        if (this.currentTab?.id) {
          await this.safeSendMessage(this.currentTab.id, {
            action: 'toggleScanning',
            enabled
          });
        }

        if (enabled) this.loadCurrentPageStats();
      });

      browser.storage.local.get('settings').then(d => {
        toggle.checked = d?.settings?.enabled ?? true;
      });
    }

    document.getElementById('refresh-scan-btn')?.addEventListener('click', async e => {
      e.currentTarget.style.pointerEvents = 'none';
      await browser.tabs.reload(this.currentTab.id, { bypassCache: true });
      setTimeout(() => (e.currentTarget.style.pointerEvents = 'auto'), 1000);
    });

    document.getElementById('open-sidebar-btn')?.addEventListener('click', () => {
      browser.sidebarAction?.open?.();
    });

    document.getElementById('settings-btn')?.addEventListener('click', () => {
      browser.runtime.openOptionsPage();
    });

    document.getElementById('learn-more')?.addEventListener('click', e => {
      e.preventDefault();
      browser.tabs.create({ url: 'https://github.com/dakidarts/dark-radar' });
    });

    document.getElementById('report-issue')?.addEventListener('click', e => {
      e.preventDefault();
      browser.tabs.create({ url: 'https://github.com/dakidarts/dark-radar/issues' });
    });
  }

  /* ---------------- LIFECYCLE ---------------- */

  startAutoRefresh() {
    this.refreshInterval = setInterval(() => {
      this.loadCurrentPageStats();
      this.loadGlobalStats();
    }, 5000);
  }

  destroy() {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }
}

/* ---------------- INIT ---------------- */

document.addEventListener('DOMContentLoaded', () => {
  window.darkRadarPopup = new DarkRadarPopup();
});
