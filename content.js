// Dark Radar - Content Script
// Detects dark patterns and analyzes links in real-time

class DarkRadar {
  constructor() {
    this.detectedPatterns = [];
    this.settings = {
      enabled: true,
      showLabels: true,
      showNotifications: true,
      checkInterval: 2000
    };
    this.scanTimeout = null;
    this.init();
  }

  async init() {
    try {
      // Load settings from storage
      const stored = await browser.storage.local.get('settings');
      if (stored.settings) {
        this.settings = { ...this.settings, ...stored.settings };
      }

      if (this.settings.enabled) {
        this.startScanning();
        if (this.settings.enableLinkHover !== false) {
          this.initLinkHoverDetection();
        }
        this.observePageChanges();
      }

      // Listen for messages from popup/sidebar
      browser.runtime.onMessage.addListener((msg) => this.handleMessage(msg));
    } catch (e) {
      console.error('Dark Radar initialization failed:', e);
    }
  }

  startScanning() {
    this.scanPage();
    this.scanTimeout = setInterval(() => this.scanPage(), this.settings.checkInterval);
  }

  scanPage() {
    try {
      this.detectFakeCountdowns();
      this.detectForcedUrgency();
      this.detectHiddenUnsubscribe();
      this.detectSuspiciousButtons();
      this.detectPreselectedOptions();
      this.detectObscuredCosts();
      
      this.sendStatsUpdate();
    } catch (e) {
      console.error('Scan page error:', e);
    }
  }

  detectFakeCountdowns() {
    try {
      const patterns = [
        /\d+:\d+:\d+/,
        /only \d+ (left|remaining)/i,
        /(hurry|limited|expire[sd]?|ending)/i
      ];

      const elements = document.querySelectorAll('*:not([data-dark-radar])');
      
      elements.forEach(el => {
        try {
          const text = el.textContent || '';
          const hasTimer = text.match(/\d{1,2}:\d{2}(:\d{2})?/);
          const hasUrgency = patterns.some(p => p.test(text));
          
          if (hasTimer && hasUrgency && this.isVisibleElement(el)) {
            this.markElement(el, 'fake-countdown', 
              '⏰ Fake Countdown Detected', 
              'This timer may reset to create false urgency');
          }
        } catch (e) {
          // Skip this element if there's an error
        }
      });
    } catch (e) {
      console.error('Fake countdown detection error:', e);
    }
  }

  detectForcedUrgency() {
    try {
      const urgencyKeywords = [
        'last chance', 'act now', 'don\'t miss', 'limited time',
        'exclusive offer', 'today only', 'expires soon', 'final hours',
        'selling fast', 'almost gone', 'only.*left', 'claim now'
      ];

      const regex = new RegExp(urgencyKeywords.join('|'), 'gi');
      
      if (!document.body) return;
      
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null,
        false
      );

      const urgencyElements = new Set();
      let node;

      while (node = walker.nextNode()) {
        try {
          if (regex.test(node.textContent)) {
            const parent = node.parentElement;
            if (parent && !parent.hasAttribute('data-dark-radar')) {
              urgencyElements.add(parent);
            }
          }
        } catch (e) {
          // Skip this node if there's an error
        }
      }

      urgencyElements.forEach(el => {
        try {
          if (this.isVisibleElement(el)) {
            this.markElement(el, 'forced-urgency',
              '⚡ Forced Urgency',
              'Pressure tactics to rush your decision');
          }
        } catch (e) {
          // Skip this element if there's an error
        }
      });
    } catch (e) {
      console.error('Forced urgency detection error:', e);
    }
  }

  detectHiddenUnsubscribe() {
    try {
      const links = document.querySelectorAll('a[href*="unsubscribe"], a[href*="opt-out"]');
      
      links.forEach(link => {
        try {
          const styles = window.getComputedStyle(link);
          const fontSize = parseFloat(styles.fontSize);
          const opacity = parseFloat(styles.opacity);
          const color = styles.color;
          
          // Check if link is intentionally hard to see
          const isHidden = (
            fontSize < 10 ||
            opacity < 0.3 ||
            this.isSimilarColor(color, styles.backgroundColor) ||
            styles.display === 'none' ||
            styles.visibility === 'hidden'
          );

          if (isHidden && !link.hasAttribute('data-dark-radar')) {
            this.markElement(link, 'hidden-unsubscribe',
              '👁️ Hidden Unsubscribe',
              'Unsubscribe link is intentionally obscured');
          }
        } catch (e) {
          // Skip this link if there's an error
        }
      });
    } catch (e) {
      console.error('Hidden unsubscribe detection error:', e);
    }
  }

  detectSuspiciousButtons() {
    try {
      const buttons = document.querySelectorAll('button, input[type="submit"], a.btn, [role="button"]');
      
      buttons.forEach(btn => {
        try {
          const text = (btn.textContent || btn.value || '').toLowerCase();
          const href = btn.getAttribute('href') || '';
          
          // Detect misleading button text
          const misleading = (
            (text.includes('no') || text.includes('skip')) && 
            (href.includes('yes') || href.includes('accept'))
          ) || (
            text.includes('continue') && 
            !text.includes('without')
          );

          if (misleading && !btn.hasAttribute('data-dark-radar')) {
            this.markElement(btn, 'misleading-button',
              '🎯 Misleading Button',
              'Button action doesn\'t match its label');
          }
        } catch (e) {
          // Skip this button if there's an error
        }
      });
    } catch (e) {
      console.error('Suspicious button detection error:', e);
    }
  }

  detectPreselectedOptions() {
    try {
      const checkboxes = document.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked');
      
      checkboxes.forEach(input => {
        try {
          const label = this.getAssociatedLabel(input);
          const text = label ? label.textContent.toLowerCase() : '';
          
          // Check if preselected option is for marketing/upsell
          const isSuspicious = (
            text.includes('newsletter') ||
            text.includes('marketing') ||
            text.includes('promotional') ||
            text.includes('partner') ||
            text.includes('third party') ||
            text.includes('upgrade') ||
            text.includes('premium')
          );

          if (isSuspicious && !input.hasAttribute('data-dark-radar')) {
            const container = input.closest('label') || input.parentElement;
            if (container) {
              this.markElement(container, 'preselected-option',
                '✅ Pre-selected Option',
                'Option pre-checked to benefit the service');
            }
          }
        } catch (e) {
          // Skip this input if there's an error
        }
      });
    } catch (e) {
      console.error('Preselected options detection error:', e);
    }
  }

  detectObscuredCosts() {
    try {
      const pricePattern = /\$\d+(\.\d{2})?|€\d+(\.\d{2})?|£\d+(\.\d{2})?/;
      const elements = document.querySelectorAll('*');
      
      elements.forEach(el => {
        try {
          const text = el.textContent || '';
          const hasPrice = pricePattern.test(text);
          
          if (hasPrice && !el.hasAttribute('data-dark-radar') && el.parentElement) {
            // Check for hidden additional costs
            const siblings = Array.from(el.parentElement.children || []);
            const hasHiddenCosts = siblings.some(s => {
              try {
                const sText = s.textContent.toLowerCase();
                const sStyles = window.getComputedStyle(s);
                return (
                  (sText.includes('plus') || sText.includes('additional') || sText.includes('shipping')) &&
                  (parseFloat(sStyles.fontSize) < 12 || parseFloat(sStyles.opacity) < 0.7)
                );
              } catch (e) {
                return false;
              }
            });

            if (hasHiddenCosts && el.parentElement) {
              this.markElement(el.parentElement, 'obscured-cost',
                '💰 Hidden Costs',
                'Additional fees may apply');
            }
          }
        } catch (e) {
          // Skip this element if there's an error
        }
      });
    } catch (e) {
      console.error('Obscured costs detection error:', e);
    }
  }

  markElement(element, patternType, label, description) {
    try {
      if (!element || element.hasAttribute('data-dark-radar')) return;
      
      element.setAttribute('data-dark-radar', patternType);
      element.classList.add('dark-radar-detected');
      
      // Create label badge
      if (this.settings.showLabels) {
        const badge = document.createElement('div');
        badge.className = `dark-radar-badge dark-radar-${patternType}`;
        
        const icon = document.createElement('span');
        icon.className = 'badge-icon';
        icon.textContent = this.getPatternIcon(patternType);
        
        const text = document.createElement('span');
        text.className = 'badge-text';
        text.textContent = label;
        
        badge.appendChild(icon);
        badge.appendChild(text);
        badge.title = description;
        
        const currentPosition = window.getComputedStyle(element).position;
        if (currentPosition === 'static') {
          element.style.position = 'relative';
        }
        element.appendChild(badge);
      }

      // Track detection
      this.detectedPatterns.push({
        type: patternType,
        label,
        description,
        url: window.location.href,
        timestamp: Date.now()
      });
    } catch (e) {
      console.error('Mark element error:', e);
    }
  }

  getPatternIcon(type) {
    const icons = {
      'fake-countdown': '⏰',
      'forced-urgency': '⚡',
      'hidden-unsubscribe': '👁️',
      'misleading-button': '🎯',
      'preselected-option': '✅',
      'obscured-cost': '💰',
      'suspicious-link': '🔗'
    };
    return icons[type] || '⚠️';
  }

  // Link Analysis System
  initLinkHoverDetection() {
    let hoverTimeout;
    let currentTooltip = null;

    document.addEventListener('mouseover', async (e) => {
      try {
        const link = e.target.closest('a[href]');
        if (!link) return;

        clearTimeout(hoverTimeout);
        
        hoverTimeout = setTimeout(async () => {
          try {
            const analysis = await this.analyzeLinkUrl(link.href);
            
            if (analysis && (analysis.isSuspicious || analysis.isMasked)) {
              currentTooltip = this.showLinkTooltip(link, analysis);
            }
          } catch (e) {
            console.error('Link analysis error:', e);
          }
        }, 300);
      } catch (e) {
        console.error('Mouseover handler error:', e);
      }
    });

    document.addEventListener('mouseout', (e) => {
      try {
        clearTimeout(hoverTimeout);
        if (currentTooltip && !currentTooltip.contains(e.relatedTarget)) {
          currentTooltip.remove();
          currentTooltip = null;
        }
      } catch (e) {
        console.error('Mouseout handler error:', e);
      }
    });
  }

  async analyzeLinkUrl(url) {
    try {
      const urlObj = new URL(url);
      
      // Check for URL shorteners
      const shorteners = [
        'bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly',
        'buff.ly', 'adf.ly', 'rebrand.ly', 'short.link'
      ];
      const isMasked = shorteners.some(s => urlObj.hostname.includes(s));

      // Extract tracking parameters
      const trackingParams = [];
      const trackingKeys = ['utm_', 'fbclid', 'gclid', 'ref', 'source', 'campaign'];
      urlObj.searchParams.forEach((value, key) => {
        if (trackingKeys.some(tk => key.startsWith(tk))) {
          trackingParams.push({ key, value });
        }
      });

      // Check for affiliate tags
      const affiliateTags = [];
      const affiliateKeys = ['affiliate', 'aff', 'tag', 'associate', 'partner'];
      urlObj.searchParams.forEach((value, key) => {
        if (affiliateKeys.some(ak => key.toLowerCase().includes(ak))) {
          affiliateTags.push({ key, value });
        }
      });

      // Detect suspicious patterns
      const suspiciousPatterns = [
        /bit\.ly|tinyurl|goo\.gl/i,
        /@/,
        /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
        /xss|script|eval|onload/i
      ];
      const isSuspicious = suspiciousPatterns.some(p => p.test(url));

      // Try to resolve redirects
      let finalDestination = null;
      if (isMasked) {
        try {
          const response = await browser.runtime.sendMessage({
            action: 'resolveUrl',
            url: url
          });
          if (response && response.finalUrl) {
            finalDestination = response.finalUrl;
          }
        } catch (e) {
          console.error('Failed to resolve URL:', e);
        }
      }

      return {
        original: url,
        finalDestination,
        isMasked,
        isSuspicious,
        trackingParams,
        affiliateTags,
        hostname: urlObj.hostname,
        protocol: urlObj.protocol
      };
    } catch (e) {
      console.error('Analyze link URL error:', e);
      return { original: url, error: true };
    }
  }

  showLinkTooltip(linkElement, analysis) {
    try {
      // Calculate risk score
      let riskScore = 0;
      if (analysis.isMasked) riskScore += 30;
      if (analysis.isSuspicious) riskScore += 40;
      if (analysis.trackingParams && analysis.trackingParams.length > 0) riskScore += 15;
      if (analysis.affiliateTags && analysis.affiliateTags.length > 0) riskScore += 15;
      
      const riskLevel = riskScore >= 60 ? 'High' : riskScore >= 30 ? 'Medium' : 'Low';
      const riskColor = riskScore >= 60 ? '#ff3b30' : riskScore >= 30 ? '#ff9500' : '#34c759';

      const tooltip = document.createElement('div');
      tooltip.className = 'dark-radar-tooltip';
      
      const header = document.createElement('div');
      header.className = 'tooltip-header';
      
      const icon = document.createElement('span');
      icon.className = 'tooltip-icon';
      icon.textContent = '🔗';
      
      const title = document.createElement('span');
      title.className = 'tooltip-title';
      title.textContent = 'Link Analysis';
      
      header.appendChild(icon);
      header.appendChild(title);
      
      const content = document.createElement('div');
      content.className = 'tooltip-content';
      
      if (analysis.isMasked) {
        const warning = document.createElement('div');
        warning.className = 'tooltip-warning';
        const strong = document.createElement('strong');
        strong.textContent = '⚠️ Masked Link Detected';
        warning.appendChild(strong);
        content.appendChild(warning);
      }
      
      if (analysis.isSuspicious) {
        const danger = document.createElement('div');
        danger.className = 'tooltip-danger';
        const strong = document.createElement('strong');
        strong.textContent = '🚨 Suspicious Link';
        danger.appendChild(strong);
        content.appendChild(danger);
      }
      
      const riskSection = document.createElement('div');
      riskSection.className = 'tooltip-section';
      const riskLabel = document.createElement('div');
      riskLabel.className = 'tooltip-label';
      riskLabel.textContent = 'Risk Score:';
      const riskValue = document.createElement('div');
      riskValue.className = 'tooltip-value';
      riskValue.style.color = riskColor;
      riskValue.style.fontWeight = '600';
      riskValue.textContent = `${riskScore}/100 (${riskLevel})`;
      riskSection.appendChild(riskLabel);
      riskSection.appendChild(riskValue);
      content.appendChild(riskSection);
      
      if (analysis.finalDestination) {
        const destSection = document.createElement('div');
        destSection.className = 'tooltip-section';
        const destLabel = document.createElement('div');
        destLabel.className = 'tooltip-label';
        destLabel.textContent = 'Final Destination:';
        const destValue = document.createElement('div');
        destValue.className = 'tooltip-value';
        destValue.textContent = this.truncateUrl(analysis.finalDestination);
        destSection.appendChild(destLabel);
        destSection.appendChild(destValue);
        content.appendChild(destSection);
      }
      
      if (analysis.trackingParams && analysis.trackingParams.length > 0) {
        const trackSection = document.createElement('div');
        trackSection.className = 'tooltip-section';
        const trackLabel = document.createElement('div');
        trackLabel.className = 'tooltip-label';
        trackLabel.textContent = 'Tracking Params:';
        const trackValue = document.createElement('div');
        trackValue.className = 'tooltip-value';
        trackValue.textContent = `${analysis.trackingParams.length} parameter(s) detected`;
        trackSection.appendChild(trackLabel);
        trackSection.appendChild(trackValue);
        content.appendChild(trackSection);
      }
      
      if (analysis.affiliateTags && analysis.affiliateTags.length > 0) {
        const affSection = document.createElement('div');
        affSection.className = 'tooltip-section';
        const affLabel = document.createElement('div');
        affLabel.className = 'tooltip-label';
        affLabel.textContent = 'Affiliate Tags:';
        const affValue = document.createElement('div');
        affValue.className = 'tooltip-value';
        affValue.textContent = `${analysis.affiliateTags.length} tag(s) detected`;
        affSection.appendChild(affLabel);
        affSection.appendChild(affValue);
        content.appendChild(affSection);
      }
      
      if (analysis.isMasked) {
        const redirSection = document.createElement('div');
        redirSection.className = 'tooltip-section';
        const redirLabel = document.createElement('div');
        redirLabel.className = 'tooltip-label';
        redirLabel.textContent = 'Redirect Chains:';
        const redirValue = document.createElement('div');
        redirValue.className = 'tooltip-value';
        redirValue.textContent = 'Shortened URL - may redirect multiple times';
        redirSection.appendChild(redirLabel);
        redirSection.appendChild(redirValue);
        content.appendChild(redirSection);
      }
      
      tooltip.appendChild(header);
      tooltip.appendChild(content);

      // Position tooltip
      const rect = linkElement.getBoundingClientRect();
      tooltip.style.position = 'fixed';
      tooltip.style.left = `${rect.left}px`;
      tooltip.style.top = `${rect.bottom + 10}px`;
      tooltip.style.zIndex = '999999';

      document.body.appendChild(tooltip);
      return tooltip;
    } catch (e) {
      console.error('Show link tooltip error:', e);
      return null;
    }
  }

  truncateUrl(url, maxLength = 50) {
    if (!url) return '';
    return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
  }

  // Utility methods
  isVisibleElement(el) {
    try {
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const styles = window.getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && 
             styles.display !== 'none' && 
             styles.visibility !== 'hidden';
    } catch (e) {
      return false;
    }
  }

  isSimilarColor(color1, color2) {
    // Simple color similarity check
    return color1 === color2;
  }

  getAssociatedLabel(input) {
    try {
      if (!input) return null;
      const id = input.id;
      if (id) {
        return document.querySelector(`label[for="${id}"]`);
      }
      return input.closest('label');
    } catch (e) {
      return null;
    }
  }

  observePageChanges() {
    try {
      if (!document.body) return;
      
      const observer = new MutationObserver(() => {
        // Debounce the scan
        clearTimeout(this.scanTimeout);
        this.scanTimeout = setTimeout(() => this.scanPage(), 500);
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    } catch (e) {
      console.error('Observer setup error:', e);
    }
  }

  sendStatsUpdate() {
    try {
      browser.runtime.sendMessage({
        action: 'updateStats',
        data: {
          patternsDetected: this.detectedPatterns.length,
          patterns: this.detectedPatterns
        }
      }).catch(e => {
        // Ignore errors if background script isn't ready
        console.debug('Failed to send stats update:', e);
      });
    } catch (e) {
      console.error('Send stats update error:', e);
    }
  }

  handleMessage(msg) {
    try {
      if (!msg || !msg.action) return Promise.resolve({ error: 'Invalid message' });

      if (msg.action === 'getStats') {
        return Promise.resolve({
          patternsDetected: this.detectedPatterns.length,
          patterns: this.detectedPatterns
        });
      } else if (msg.action === 'toggleScanning') {
        this.settings.enabled = msg.enabled;
        browser.storage.local.set({ settings: this.settings }).catch(e => {
          console.error('Failed to save settings:', e);
        });
        return Promise.resolve({ success: true });
      } else if (msg.action === 'scanPage') {
        this.detectedPatterns = [];
        this.scanPage();
        return Promise.resolve({ success: true });
      }
      
      return Promise.resolve({ error: 'Unknown action' });
    } catch (e) {
      console.error('Handle message error:', e);
      return Promise.resolve({ error: e.message });
    }
  }
}

// Initialize Dark Radar
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const darkRadar = new DarkRadar();
  });
} else {
  const darkRadar = new DarkRadar();
}