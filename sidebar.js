// Dark Radar - Sidebar Script

class DarkRadarSidebar {
  constructor() {
    this.currentTab = null;
    this.activeTabId = 'current';
    this.init();
  }

  async init() {
    try {
      // Get current tab
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      this.currentTab = tabs[0];

      // Setup tab switching
      this.setupTabs();

      // Load initial data
      await this.loadCurrentPageData();
      await this.loadHistory();
      await this.loadStatistics();

      // Setup event listeners
      this.setupEventListeners();

      // Start auto-refresh
      this.startAutoRefresh();
    } catch (e) {
      console.error('Sidebar initialization error:', e);
    }
  }

  setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        
        // Update active states
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        const tabContent = document.getElementById(`${tabId}-tab`);
        if (tabContent) {
          tabContent.classList.add('active');
        }
        
        this.activeTabId = tabId;

        // Load data for the active tab
        if (tabId === 'current') {
          this.loadCurrentPageData();
        } else if (tabId === 'history') {
          this.loadHistory();
        } else if (tabId === 'stats') {
          this.loadStatistics();
        }
      });
    });
  }

  async loadCurrentPageData() {
    try {
      if (!this.currentTab || !this.currentTab.id) {
        console.error('No current tab available');
        return;
      }

      // Update page info
      const urlEl = document.getElementById('current-url');
      if (urlEl && this.currentTab.url) {
        urlEl.textContent = this.truncateUrl(this.currentTab.url, 40);
      }

      // Get patterns from content script
      const response = await browser.tabs.sendMessage(this.currentTab.id, {
        action: 'getStats'
      });

      if (response && response.patterns) {
        const countEl = document.getElementById('detection-count');
        if (countEl) {
          countEl.textContent = response.patternsDetected || 0;
        }

        // Update status
        const statusEl = document.getElementById('scan-status');
        if (statusEl) {
          if (response.patternsDetected > 0) {
            statusEl.innerHTML = '<span class="status-badge status-warning">Issues Found</span>';
          } else {
            statusEl.innerHTML = '<span class="status-badge status-clean">All Clear</span>';
          }
        }

        // Display patterns
        this.displayPatterns(response.patterns);
      } else {
        this.showEmptyPatterns();
      }

      // Update link stats (placeholder)
      this.updateLinkStats(0, 0, 0);

    } catch (e) {
      console.error('Failed to load current page data:', e);
      this.showEmptyPatterns();
    }
  }

  updateLinkStats(total, masked, tracking) {
    const totalEl = document.getElementById('total-links-count');
    const maskedEl = document.getElementById('masked-links-count');
    const trackingEl = document.getElementById('tracking-links-count');

    if (totalEl) totalEl.textContent = total.toString();
    if (maskedEl) maskedEl.textContent = masked.toString();
    if (trackingEl) trackingEl.textContent = tracking.toString();
  }

  displayPatterns(patterns) {
    const container = document.getElementById('patterns-container');
    const emptyState = document.getElementById('no-patterns-sidebar');

    if (!container || !emptyState) return;

    if (!patterns || patterns.length === 0) {
      container.textContent = '';
      emptyState.classList.add('visible');
      return;
    }

    emptyState.classList.remove('visible');

    // Group by type and display
    const grouped = this.groupPatternsByType(patterns);
    container.textContent = '';
    
    Object.entries(grouped).forEach(([type, items]) => {
      const card = document.createElement('div');
      card.className = 'pattern-detail-card';
      
      const header = document.createElement('div');
      header.className = 'pattern-detail-header';
      
      const icon = document.createElement('div');
      icon.className = 'pattern-detail-icon';
      icon.textContent = this.getPatternIcon(type);
      
      const info = document.createElement('div');
      info.className = 'pattern-detail-info';
      
      const title = document.createElement('div');
      title.className = 'pattern-detail-title';
      title.textContent = this.getPatternLabel(type);
      
      const description = document.createElement('div');
      description.className = 'pattern-detail-description';
      description.textContent = this.getPatternDescription(type);
      
      const meta = document.createElement('div');
      meta.className = 'pattern-detail-meta';
      
      const count = document.createElement('span');
      count.textContent = `${items.length} instance${items.length > 1 ? 's' : ''}`;
      const sep = document.createElement('span');
      sep.textContent = '•';
      const time = document.createElement('span');
      time.textContent = this.formatTime(items[0].timestamp);
      
      meta.appendChild(count);
      meta.appendChild(sep);
      meta.appendChild(time);
      
      info.appendChild(title);
      info.appendChild(description);
      info.appendChild(meta);
      
      header.appendChild(icon);
      header.appendChild(info);
      card.appendChild(header);
      container.appendChild(card);
    });
  }

  showEmptyPatterns() {
    const container = document.getElementById('patterns-container');
    const emptyState = document.getElementById('no-patterns-sidebar');
    
    if (container) container.textContent = '';
    if (emptyState) emptyState.classList.add('visible');
  }

  async loadHistory() {
    try {
      const stats = await browser.runtime.sendMessage({
        action: 'getGlobalStats'
      });

      const historyList = document.getElementById('history-list');
      const noHistory = document.getElementById('no-history');

      if (!historyList || !noHistory) return;

      if (!stats || !stats.detectionsByDomain || Object.keys(stats.detectionsByDomain).length === 0) {
        historyList.textContent = '';
        noHistory.classList.add('visible');
        return;
      }

      noHistory.classList.remove('visible');

      // Convert to sorted array
      const history = Object.entries(stats.detectionsByDomain)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20);

      historyList.textContent = '';
      history.forEach(([domain, count]) => {
        const item = document.createElement('div');
        item.className = 'history-item';
        
        const header = document.createElement('div');
        header.className = 'history-item-header';
        
        const domainEl = document.createElement('div');
        domainEl.className = 'history-item-domain';
        domainEl.textContent = domain;
        
        const timeEl = document.createElement('div');
        timeEl.className = 'history-item-time';
        timeEl.textContent = 'Recently';
        
        const patterns = document.createElement('div');
        patterns.className = 'history-item-patterns';
        patterns.textContent = `${count} dark pattern${count > 1 ? 's' : ''} detected`;
        
        header.appendChild(domainEl);
        header.appendChild(timeEl);
        item.appendChild(header);
        item.appendChild(patterns);
        historyList.appendChild(item);
      });
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  }

  async loadStatistics() {
    try {
      const stats = await browser.runtime.sendMessage({
        action: 'getGlobalStats'
      });

      if (!stats) return;

      // Update global stats
      const globalDetections = document.getElementById('global-detections');
      const globalLinks = document.getElementById('global-links');
      const globalMasked = document.getElementById('global-masked');

      if (globalDetections) globalDetections.textContent = this.formatNumber(stats.totalDetections);
      if (globalLinks) globalLinks.textContent = this.formatNumber(stats.linksAnalyzed);
      if (globalMasked) globalMasked.textContent = this.formatNumber(stats.maskedLinksFound);

      // Top patterns
      const topPatternsList = document.getElementById('top-patterns-list');
      if (topPatternsList) {
        topPatternsList.textContent = '';
        if (stats.topPatterns && stats.topPatterns.length > 0) {
          stats.topPatterns.forEach(item => {
            const topItem = document.createElement('div');
            topItem.className = 'top-item';
            
            const label = document.createElement('div');
            label.className = 'top-item-label';
            label.textContent = `${this.getPatternIcon(item.type)} ${this.getPatternLabel(item.type)}`;
            
            const value = document.createElement('div');
            value.className = 'top-item-value';
            value.textContent = item.count.toString();
            
            topItem.appendChild(label);
            topItem.appendChild(value);
            topPatternsList.appendChild(topItem);
          });
        } else {
          const empty = document.createElement('div');
          empty.className = 'empty-state visible';
          const p = document.createElement('p');
          p.textContent = 'No patterns detected yet';
          empty.appendChild(p);
          topPatternsList.appendChild(empty);
        }
      }

      // Top domains
      const topDomainsList = document.getElementById('top-domains-list');
      if (topDomainsList) {
        topDomainsList.textContent = '';
        if (stats.topDomains && stats.topDomains.length > 0) {
          stats.topDomains.forEach(item => {
            const topItem = document.createElement('div');
            topItem.className = 'top-item';
            
            const label = document.createElement('div');
            label.className = 'top-item-label';
            label.textContent = `🌐 ${item.domain}`;
            
            const value = document.createElement('div');
            value.className = 'top-item-value';
            value.textContent = item.count.toString();
            
            topItem.appendChild(label);
            topItem.appendChild(value);
            topDomainsList.appendChild(topItem);
          });
        } else {
          const empty = document.createElement('div');
          empty.className = 'empty-state visible';
          const p = document.createElement('p');
          p.textContent = 'No domains tracked yet';
          empty.appendChild(p);
          topDomainsList.appendChild(empty);
        }
      }
    } catch (e) {
      console.error('Failed to load statistics:', e);
    }
  }

  setupEventListeners() {
    // Refresh sidebar
    const refreshBtn = document.getElementById('refresh-sidebar');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        try {
          if (this.currentTab && this.currentTab.id) {
            await browser.tabs.sendMessage(this.currentTab.id, { action: 'scanPage' });
            setTimeout(() => {
              this.loadCurrentPageData();
              this.loadHistory();
              this.loadStatistics();
            }, 500);
          }
        } catch (e) {
          console.error('Refresh error:', e);
        }
      });
    }

    // Tab change listener
    browser.tabs.onActivated.addListener(async (activeInfo) => {
      try {
        const tabs = await browser.tabs.query({ active: true, currentWindow: true });
        if (tabs && tabs.length > 0) {
          this.currentTab = tabs[0];
          setTimeout(() => {
            this.loadCurrentPageData();
            this.loadHistory();
            this.loadStatistics();
          }, 300);
        }
      } catch (e) {
        console.error('Tab change error:', e);
      }
    });

    // Clear history
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener('click', async () => {
        if (confirm('Are you sure you want to clear all detection history?')) {
          try {
            await browser.runtime.sendMessage({ action: 'clearStats' });
            await this.loadHistory();
            await this.loadStatistics();
          } catch (e) {
            console.error('Failed to clear history:', e);
          }
        }
      });
    }

    // Reset stats
    const resetStatsBtn = document.getElementById('reset-stats-btn');
    if (resetStatsBtn) {
      resetStatsBtn.addEventListener('click', async () => {
        if (confirm('Are you sure you want to reset all statistics? This cannot be undone.')) {
          try {
            await browser.runtime.sendMessage({ action: 'clearStats' });
            await this.loadStatistics();
          } catch (e) {
            console.error('Failed to reset stats:', e);
          }
        }
      });
    }

    // Export report
    const exportBtn = document.getElementById('export-report-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        this.exportReport();
      });
    }

    // Settings
    const settingsBtn = document.getElementById('settings-sidebar-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        browser.runtime.openOptionsPage().catch(e => console.error('Failed to open options:', e));
      });
    }
  }

  async exportReport() {
    try {
      const stats = await browser.runtime.sendMessage({
        action: 'getGlobalStats'
      });

      if (!stats) {
        alert('No statistics available to export');
        return;
      }

      const report = {
        generated: new Date().toISOString(),
        summary: {
          totalDetections: stats.totalDetections || 0,
          linksAnalyzed: stats.linksAnalyzed || 0,
          maskedLinksFound: stats.maskedLinksFound || 0
        },
        topPatterns: stats.topPatterns || [],
        topDomains: stats.topDomains || [],
        detectionsByType: stats.detectionsByType || {}
      };

      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `dark-radar-report-${Date.now()}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to export report:', e);
      alert('Failed to export report. Please try again.');
    }
  }

  startAutoRefresh() {
    setInterval(() => {
      try {
        if (this.activeTabId === 'current') {
          this.loadCurrentPageData();
        } else if (this.activeTabId === 'history') {
          this.loadHistory();
        } else if (this.activeTabId === 'stats') {
          this.loadStatistics();
        }
      } catch (e) {
        console.error('Auto-refresh error:', e);
      }
    }, 5000);
  }

  // Helper methods
  groupPatternsByType(patterns) {
    return patterns.reduce((acc, pattern) => {
      if (pattern && pattern.type) {
        if (!acc[pattern.type]) {
          acc[pattern.type] = [];
        }
        acc[pattern.type].push(pattern);
      }
      return acc;
    }, {});
  }

  getPatternIcon(type) {
    const icons = {
      'fake-countdown': '⏰',
      'forced-urgency': '⚡',
      'hidden-unsubscribe': '👁️',
      'misleading-button': '🎯',
      'preselected-option': '✅',
      'obscured-cost': '💰'
    };
    return icons[type] || '⚠️';
  }

  getPatternLabel(type) {
    const labels = {
      'fake-countdown': 'Fake Countdown',
      'forced-urgency': 'Forced Urgency',
      'hidden-unsubscribe': 'Hidden Unsubscribe',
      'misleading-button': 'Misleading Button',
      'preselected-option': 'Pre-selected Option',
      'obscured-cost': 'Hidden Costs'
    };
    return labels[type] || 'Dark Pattern';
  }

  getPatternDescription(type) {
    const descriptions = {
      'fake-countdown': 'Artificial time pressure created by resetting timers',
      'forced-urgency': 'Manipulative language designed to rush decisions',
      'hidden-unsubscribe': 'Opt-out options intentionally made difficult to find',
      'misleading-button': 'Button actions that don\'t match their labels',
      'preselected-option': 'Options pre-checked to benefit the service',
      'obscured-cost': 'Additional fees hidden in small print'
    };
    return descriptions[type] || 'Manipulative UI pattern detected';
  }

  formatTime(timestamp) {
    if (!timestamp) return 'Unknown';
    
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  formatNumber(num) {
    if (typeof num !== 'number') return '0';
    
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  truncateUrl(url, maxLength) {
    if (!url) return '';
    
    try {
      const urlObj = new URL(url);
      const display = urlObj.hostname + urlObj.pathname;
      return display.length > maxLength ? 
        display.substring(0, maxLength) + '...' : display;
    } catch {
      return url.length > maxLength ? 
        url.substring(0, maxLength) + '...' : url;
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize sidebar
document.addEventListener('DOMContentLoaded', () => {
  new DarkRadarSidebar();
});