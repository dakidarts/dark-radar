// Dark Radar - Background Script
// Handles URL resolution, statistics tracking, and cross-tab communication

class DarkRadarBackground {
  constructor() {
    this.stats = {
      totalDetections: 0,
      detectionsByType: {},
      detectionsByDomain: {},
      linksAnalyzed: 0,
      maskedLinksFound: 0
    };
    
    this.urlCache = new Map();
    this.init();
  }

  init() {
    // Load saved stats
    this.loadStats().catch(e => console.error('Failed to load stats:', e));

    // Listen for messages from content scripts
    try {
      browser.runtime.onMessage.addListener((msg, sender) => 
        this.handleMessage(msg, sender)
      );
    } catch (e) {
      console.error('Failed to add message listener:', e);
    }

    // Update badge on tab activation
    try {
      browser.tabs.onActivated.addListener((info) => 
        this.updateBadgeForTab(info.tabId)
      );
    } catch (e) {
      console.error('Failed to add tab activation listener:', e);
    }

    // Listen for web requests to intercept redirects
    try {
      browser.webRequest.onBeforeRedirect.addListener(
        (details) => this.trackRedirect(details),
        { urls: ["<all_urls>"] }
      );
    } catch (e) {
      console.error('Failed to add web request listener:', e);
    }

    // Context menu for analyzing links
    try {
      this.createContextMenus();
    } catch (e) {
      console.error('Failed to initialize context menus:', e);
    }
  }

  async handleMessage(msg, sender) {
    try {
      if (!msg || !msg.action) {
        return { error: 'Invalid message format' };
      }

      switch (msg.action) {
        case 'updateStats':
          return await this.updateStats(msg.data, sender.tab);
        case 'resolveUrl':
          return await this.resolveUrl(msg.url);
        case 'getGlobalStats':
          return this.getGlobalStats();
        case 'clearStats':
          return await this.clearStats();
        case 'analyzeLink':
          return await this.analyzeLink(msg.url);
        default:
          return { error: 'Unknown action: ' + msg.action };
      }
    } catch (e) {
      console.error('Message handler error:', e);
      return { error: e.message };
    }
  }

  async updateStats(data, tab) {
    if (!data || typeof data.patternsDetected !== 'number' || !Array.isArray(data.patterns)) {
      return { success: false, error: 'Invalid data' };
    }

    // Update global statistics
    this.stats.totalDetections += data.patternsDetected;

    // Get domain safely
    let domain = null;
    if (tab && tab.url) {
      try {
        domain = new URL(tab.url).hostname;
      } catch (e) {
        console.error('Failed to parse tab URL:', e);
      }
    }
    
    // Count by type and domain in single pass
    data.patterns.forEach(pattern => {
      if (pattern && pattern.type) {
        this.stats.detectionsByType[pattern.type] = 
          (this.stats.detectionsByType[pattern.type] || 0) + 1;
      }
    });

    // Update domain count separately
    if (domain && data.patternsDetected > 0) {
      this.stats.detectionsByDomain[domain] = 
        (this.stats.detectionsByDomain[domain] || 0) + data.patternsDetected;
    }

    // Save stats
    try {
      await this.saveStats();
    } catch (e) {
      console.error('Failed to save stats:', e);
      return { success: false, error: 'Failed to save stats' };
    }

    // Update badge
    if (tab && tab.id) {
      try {
        this.updateBadge(tab.id, data.patternsDetected);
      } catch (e) {
        console.error('Failed to update badge:', e);
      }
    }

    return { success: true };
  }

  updateBadge(tabId, count) {
    try {
      if (count > 0) {
        browser.browserAction.setBadgeText({
          text: count > 99 ? '99+' : count.toString(),
          tabId
        });
        browser.browserAction.setBadgeBackgroundColor({
          color: '#ff3b30',
          tabId
        });
      } else {
        browser.browserAction.setBadgeText({ text: '', tabId });
      }
    } catch (e) {
      console.error('Failed to set badge:', e);
    }
  }

  async updateBadgeForTab(tabId) {
    try {
      const response = await browser.tabs.sendMessage(tabId, {
        action: 'getStats'
      });
      
      if (response && typeof response.patternsDetected === 'number') {
        this.updateBadge(tabId, response.patternsDetected);
      } else {
        browser.browserAction.setBadgeText({ text: '', tabId });
      }
    } catch (e) {
      // Tab might not have content script loaded yet
      browser.browserAction.setBadgeText({ text: '', tabId }).catch(() => {});
    }
  }

  async resolveUrl(url) {
    // Validate URL to prevent SSRF
    try {
      const urlObj = new URL(url);
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return { originalUrl: url, finalUrl: url, error: 'Invalid protocol', success: false };
      }
    } catch (e) {
      return { originalUrl: url, finalUrl: url, error: 'Invalid URL', success: false };
    }

    // Check cache first
    if (this.urlCache.has(url)) {
      return this.urlCache.get(url);
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const finalUrl = response.url || url;
      const result = {
        originalUrl: url,
        finalUrl: finalUrl,
        redirectChain: [url],
        success: true
      };

      // Cache the result
      this.urlCache.set(url, result);
      
      // Limit cache size with LRU eviction
      if (this.urlCache.size > 1000) {
        const firstKey = this.urlCache.keys().next().value;
        this.urlCache.delete(firstKey);
      }

      this.stats.linksAnalyzed++;
      if (finalUrl !== url) {
        this.stats.maskedLinksFound++;
      }

      try {
        await this.saveStats();
      } catch (e) {
        console.error('Failed to save stats after URL resolution:', e);
      }

      return result;
    } catch (e) {
      console.error('Failed to resolve URL:', e);
      return {
        originalUrl: url,
        finalUrl: url,
        error: e.message,
        success: false
      };
    }
  }

  trackRedirect(details) {
    // Track redirect chains for better link analysis
    if (details.redirectUrl) {
      console.log('Redirect detected:', details.url, '->', details.redirectUrl);
    }
  }

  async analyzeLink(url) {
    try {
      const urlObj = new URL(url);
      
      // Comprehensive link analysis
      const analysis = {
        url: url,
        protocol: urlObj.protocol,
        hostname: urlObj.hostname,
        pathname: urlObj.pathname,
        searchParams: Array.from(urlObj.searchParams.entries()),
        hash: urlObj.hash,
        
        // Security checks
        isHttps: urlObj.protocol === 'https:',
        hasIpAddress: /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(urlObj.hostname),
        
        // URL shortener detection
        isShortener: this.isUrlShortener(urlObj.hostname),
        
        // Suspicious pattern detection
        hasSuspiciousPatterns: this.hasSuspiciousPatterns(url),
        
        // Tracking parameter detection
        trackingParams: this.extractTrackingParams(urlObj.searchParams),
        
        // Affiliate detection
        affiliateParams: this.extractAffiliateParams(urlObj.searchParams),
        
        // Resolve if shortened
        resolved: null
      };

      if (analysis.isShortener) {
        analysis.resolved = await this.resolveUrl(url);
      }

      return analysis;
    } catch (e) {
      console.error('Failed to analyze link:', e);
      return { error: e.message };
    }
  }

  isUrlShortener(hostname) {
    const shorteners = [
      'bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly',
      'buff.ly', 'adf.ly', 'rebrand.ly', 'short.link',
      'is.gd', 'v.gd', 'tr.im', 'tiny.cc', 'cutt.ly'
    ];
    
    return shorteners.some(s => hostname === s || hostname.endsWith('.' + s));
  }

  hasSuspiciousPatterns(url) {
    const patterns = [
      /@/,
      /javascript:/i,
      /data:/i,
      /<script/i,
      /onclick/i,
      /onerror/i,
      /eval\(/i,
      /\.tk$|\.ml$|\.ga$|\.cf$|\.gq$/i // Suspicious TLDs
    ];
    
    return patterns.some(p => p.test(url));
  }

  extractTrackingParams(searchParams) {
    const trackingKeys = [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'fbclid', 'gclid', 'msclkid', 'mc_eid', 'mc_cid',
      '_ga', 'ref', 'source', 'campaign'
    ];
    
    const tracking = [];
    searchParams.forEach((value, key) => {
      if (trackingKeys.some(tk => key.toLowerCase().startsWith(tk.toLowerCase()))) {
        tracking.push({ key, value });
      }
    });
    
    return tracking;
  }

  extractAffiliateParams(searchParams) {
    const affiliateKeys = [
      'affiliate', 'aff', 'tag', 'associate', 'partner',
      'ref', 'referral', 'affid', 'aid'
    ];
    
    const affiliate = [];
    searchParams.forEach((value, key) => {
      if (affiliateKeys.some(ak => key.toLowerCase().includes(ak))) {
        affiliate.push({ key, value });
      }
    });
    
    return affiliate;
  }

  getGlobalStats() {
    return {
      ...this.stats,
      topDomains: this.getTopDomains(5),
      topPatterns: this.getTopPatterns(5)
    };
  }

  getTopDomains(limit) {
    return Object.entries(this.stats.detectionsByDomain)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([domain, count]) => ({ domain, count }));
  }

  getTopPatterns(limit) {
    return Object.entries(this.stats.detectionsByType)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([type, count]) => ({ type, count }));
  }

  async clearStats() {
    this.stats = {
      totalDetections: 0,
      detectionsByType: {},
      detectionsByDomain: {},
      linksAnalyzed: 0,
      maskedLinksFound: 0
    };
    
    this.urlCache.clear();
    
    await this.saveStats();
    
    // Clear all badges
    try {
      const tabs = await browser.tabs.query({});
      tabs.forEach(tab => {
        if (tab.id) {
          browser.browserAction.setBadgeText({ text: '', tabId: tab.id }).catch(() => {});
        }
      });
    } catch (e) {
      console.error('Failed to clear badges:', e);
    }
    
    return { success: true };
  }

  async saveStats() {
    await browser.storage.local.set({ 
      stats: this.stats,
      lastUpdated: Date.now()
    });
  }

  async loadStats() {
    try {
      const data = await browser.storage.local.get(['stats']);
      if (data.stats) {
        this.stats = data.stats;
      }
    } catch (e) {
      console.error('Failed to load stats from storage:', e);
    }
  }

  createContextMenus() {
    try {
      browser.contextMenus.create({
        id: 'analyze-link',
        title: 'Analyze Link with Dark Radar',
        contexts: ['link']
      });

      browser.contextMenus.onClicked.addListener((info, tab) => {
        if (info.menuItemId === 'analyze-link' && info.linkUrl && tab && tab.id) {
          this.analyzeLink(info.linkUrl).then(analysis => {
            return browser.tabs.sendMessage(tab.id, {
              action: 'showLinkAnalysis',
              analysis
            });
          }).catch(e => console.error('Failed to send link analysis:', e));
        }
      });
    } catch (e) {
      console.error('Failed to create context menus:', e);
    }
  }
}

// Initialize background script
const darkRadarBg = new DarkRadarBackground();