// Dark Radar - Options Page Script

class DarkRadarOptions {
  constructor() {
    this.init().catch(e => console.error('Failed to initialize options:', e));
  }

  async init() {
    // Load saved settings
    await this.loadSettings();

    // Setup event listeners
    this.setupEventListeners();
  }

  async loadSettings() {
    try {
      const data = await browser.storage.local.get('settings');
      const settings = data.settings || {};

      // Load protection settings
      const enableProtection = document.getElementById('enable-protection');
      const showLabels = document.getElementById('show-labels');
      const showNotifications = document.getElementById('show-notifications');
      const scanInterval = document.getElementById('scan-interval');
      const detectCountdown = document.getElementById('detect-countdown');
      const detectUrgency = document.getElementById('detect-urgency');
      const detectUnsubscribe = document.getElementById('detect-unsubscribe');
      const detectMisleading = document.getElementById('detect-misleading');
      const detectPreselected = document.getElementById('detect-preselected');
      const detectCosts = document.getElementById('detect-costs');
      const enableLinkHover = document.getElementById('enable-link-hover');

      if (enableProtection) enableProtection.checked = settings.enableProtection !== false;
      if (showLabels) showLabels.checked = settings.showLabels !== false;
      if (showNotifications) showNotifications.checked = settings.showNotifications !== false;
      if (scanInterval) scanInterval.value = settings.scanInterval || 5;
      if (detectCountdown) detectCountdown.checked = settings.detectCountdown !== false;
      if (detectUrgency) detectUrgency.checked = settings.detectUrgency !== false;
      if (detectUnsubscribe) detectUnsubscribe.checked = settings.detectUnsubscribe !== false;
      if (detectMisleading) detectMisleading.checked = settings.detectMisleading !== false;
      if (detectPreselected) detectPreselected.checked = settings.detectPreselected !== false;
      if (detectCosts) detectCosts.checked = settings.detectCosts !== false;
      if (enableLinkHover) enableLinkHover.checked = settings.enableLinkHover !== false;
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }

  setupEventListeners() {
    const elements = [
      'enable-protection', 'show-labels', 'show-notifications', 'scan-interval',
      'detect-countdown', 'detect-urgency', 'detect-unsubscribe',
      'detect-misleading', 'detect-preselected', 'detect-costs', 'enable-link-hover'
    ];

    elements.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => this.saveSettings());
    });

    const clearBtn = document.getElementById('clear-data-btn');
    if (clearBtn) clearBtn.addEventListener('click', () => this.clearAllData());
  }

  async saveSettings() {
    try {
      const enableProtection = document.getElementById('enable-protection');
      const showLabels = document.getElementById('show-labels');
      const showNotifications = document.getElementById('show-notifications');
      const scanInterval = document.getElementById('scan-interval');
      const detectCountdown = document.getElementById('detect-countdown');
      const detectUrgency = document.getElementById('detect-urgency');
      const detectUnsubscribe = document.getElementById('detect-unsubscribe');
      const detectMisleading = document.getElementById('detect-misleading');
      const detectPreselected = document.getElementById('detect-preselected');
      const detectCosts = document.getElementById('detect-costs');
      const enableLinkHover = document.getElementById('enable-link-hover');

      const settings = {
        enableProtection: enableProtection?.checked ?? true,
        showLabels: showLabels?.checked ?? true,
        showNotifications: showNotifications?.checked ?? true,
        scanInterval: scanInterval ? parseInt(scanInterval.value) : 5,
        detectCountdown: detectCountdown?.checked ?? true,
        detectUrgency: detectUrgency?.checked ?? true,
        detectUnsubscribe: detectUnsubscribe?.checked ?? true,
        detectMisleading: detectMisleading?.checked ?? true,
        detectPreselected: detectPreselected?.checked ?? true,
        detectCosts: detectCosts?.checked ?? true,
        enableLinkHover: enableLinkHover?.checked ?? true
      };

      await browser.storage.local.set({ settings });
      this.showSaveStatus('Settings saved successfully', 'success');
    } catch (e) {
      console.error('Failed to save settings:', e);
      this.showSaveStatus('Failed to save settings', 'error');
    }
  }

  async clearAllData() {
    if (confirm('Are you sure you want to clear all detection history and statistics? This cannot be undone.')) {
      try {
        await browser.runtime.sendMessage({ action: 'clearStats' });
        this.showSaveStatus('All data cleared successfully', 'success');
      } catch (e) {
        console.error('Failed to clear data:', e);
        this.showSaveStatus('Failed to clear data', 'error');
      }
    }
  }

  showSaveStatus(message, type) {
    const statusEl = document.getElementById('save-status');
    if (!statusEl) return;
    
    statusEl.textContent = message;
    statusEl.className = `save-status ${type}`;

    setTimeout(() => {
      statusEl.textContent = '';
      statusEl.className = 'save-status';
    }, 3000);
  }
}

// Initialize options page
document.addEventListener('DOMContentLoaded', () => {
  new DarkRadarOptions();
});
