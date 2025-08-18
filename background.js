// Background service worker for SpendShield
class SpendShieldBackground {
  constructor() {
    this.port = null;
    this.isInitialized = false;
    this.init();
    
    // Keep service worker alive
    this.keepAlive();
    
    // Handle service worker wake-up
    this.handleWakeUp();
  }

  handleWakeUp() {
    // Listen for service worker wake-up events
    self.addEventListener('activate', (event) => {
      console.log('SpendShield: Service worker activated');
      this.init();
    });
    
    self.addEventListener('install', (event) => {
      console.log('SpendShield: Service worker installed');
      // Skip waiting to activate immediately
      self.skipWaiting();
    });
  }

  keepAlive() {
    // Send a message every 25 seconds to keep the service worker alive
    setInterval(() => {
      console.log('SpendShield: Keeping service worker alive...');
      // Also try to update badge to keep it active
      this.updateBadge().catch(() => {
        // Ignore errors
      });
    }, 25000);
  }

  async init() {
    try {
      console.log('SpendShield: Initializing background service worker...');
      await this.initializeDefaultSettings();
      
      // Set up message listener
      chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
      
      // Set up connection listener
      chrome.runtime.onConnect.addListener(this.handleConnect.bind(this));
      
      // Set up tab update listener
      chrome.tabs.onUpdated.addListener(this.handleTabUpdate.bind(this));
      
      // Set up storage change listener
      chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));
      
      // Mark as initialized
      this.isInitialized = true;
      
      // Set up periodic tasks
      setInterval(() => this.updateBadge(), 60000);
      await this.updateBadge();
      
      console.log('SpendShield background service worker initialized successfully');
      
      // Notify that we're ready
      this.notifyReady();
      
    } catch (error) {
      console.error('Error initializing SpendShield background service worker:', error);
      this.isInitialized = true; // Still mark as initialized to handle basic messages
    }
  }

  handleConnect(port) {
    console.log('SpendShield: Port connected from:', port.sender?.tab?.url || 'unknown');
    this.port = port;
    
    port.onMessage.addListener((message) => {
      console.log('SpendShield: Port message received:', message);
      // Handle port messages if needed
    });
    
    port.onDisconnect.addListener(() => {
      console.log('SpendShield: Port disconnected');
      this.port = null;
    });
  }

  notifyReady() {
    // Send a message to all tabs to notify that background is ready
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        try {
          chrome.tabs.sendMessage(tab.id, { type: 'BACKGROUND_READY' }).catch(() => {
            // Ignore errors for tabs that don't have content scripts
          });
        } catch (error) {
          // Ignore errors
        }
      });
    });
  }

  async initializeDefaultSettings() {
    try {
      const settings = await chrome.storage.sync.get([
        'overallBudget',
        'categoryBudgets',
        'notifications',
        'darkMode'
      ]);

      if (!settings.overallBudget) {
        await chrome.storage.sync.set({
          overallBudget: 1000,
          categoryBudgets: {
            'Electronics': 300,
            'Clothing': 150,
            'Home & Garden': 200,
            'Books': 50,
            'Sports': 100,
            'Other': 200
          },
          notifications: {
            enabled: true,
            threshold: 80,
            priceDrops: true
          },
          darkMode: false
        });
        console.log('Default settings initialized');
      }
    } catch (error) {
      console.error('Error initializing default settings:', error);
      // Continue anyway - we'll use fallback values
    }
  }

  async handleMessage(message, sender, sendResponse) {
    console.log('Background: Received message:', message.type, 'from:', sender.tab?.url || 'unknown');
    
    try {
      // Ensure we're initialized
      if (!this.isInitialized) {
        console.log('Background: Not yet initialized, waiting...');
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      let response;
      
      switch (message.type) {
        case 'GET_BUDGET_INFO':
          console.log('Background: Getting budget info...');
          response = await this.getBudgetInfo();
          console.log('Background: Budget info response:', response);
          sendResponse(response);
          break;
          
        case 'UPDATE_CART_TOTAL':
          console.log('Background: Updating cart total...');
          await this.updateCartTotal(message.site, message.total, message.items);
          response = { success: true };
          sendResponse(response);
          break;
          
        case 'CONTENT_SCRIPT_ACTIVE':
          console.log('Background: Content script active on:', message.site, message.url);
          await chrome.storage.local.set({
            [`active_site_${message.site}`]: {
              url: message.url,
              timestamp: message.timestamp,
              active: true
            }
          });
          response = { success: true };
          sendResponse(response);
          break;
          
        case 'HEALTH_CHECK':
          console.log('Background: Health check requested');
          response = {
            status: 'healthy',
            initialized: this.isInitialized,
            timestamp: Date.now(),
            version: '1.0.0'
          };
          sendResponse(response);
          break;
          
        case 'PING':
          console.log('Background: Ping received');
          response = { pong: true, timestamp: Date.now() };
          sendResponse(response);
          break;
          
        default:
          console.log('Background: Unknown message type:', message.type);
          response = { error: 'Unknown message type' };
          sendResponse(response);
      }
      
      console.log('Background: Sent response:', response);
      
    } catch (error) {
      console.error('Background error handling message:', error);
      const errorResponse = { 
        error: error.message,
        type: 'error',
        timestamp: Date.now()
      };
      sendResponse(errorResponse);
    }
    
    return true; // Keep message channel open for async response
  }

  async handleTabUpdate(tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete' && tab.url) {
      // Check if this is a supported shopping site
      const supportedSites = [
        'amazon.com', 'ebay.com', 'walmart.com', 'bestbuy.com',
        'target.com', 'costco.com', 'homedepot.com', 'lowes.com'
      ];
      
      const isSupportedSite = supportedSites.some(site => tab.url.includes(site));
      
      if (isSupportedSite) {
        // Inject content script if not already injected
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
          });
        } catch (error) {
          // Script might already be injected
        }
      }
    }
  }

  async handleStorageChange(changes, namespace) {
    if (namespace === 'sync') {
      // Update badge when settings change
      if (changes.overallBudget || changes.categoryBudgets) {
        await this.updateBadge();
      }
    }
  }

  async getBudgetInfo() {
    try {
      const settings = await chrome.storage.sync.get([
        'overallBudget',
        'categoryBudgets'
      ]);
      
      const cartData = await chrome.storage.local.get('cartData');
      const currentTotal = cartData.cartData ? Object.values(cartData.cartData).reduce((sum, site) => sum + (site.total || 0), 0) : 0;
      
      const overallBudget = settings.overallBudget || 1000;
      const categoryBudgets = settings.categoryBudgets || {
        'Electronics': 300,
        'Clothing': 150,
        'Home & Garden': 200,
        'Books': 50,
        'Sports': 100,
        'Other': 200
      };
      
      return {
        overallBudget: overallBudget,
        categoryBudgets: categoryBudgets,
        currentTotal: currentTotal,
        remaining: overallBudget - currentTotal
      };
    } catch (error) {
      console.error('Error getting budget info:', error);
      // Return default values if there's an error
      return {
        overallBudget: 1000,
        categoryBudgets: {
          'Electronics': 300,
          'Clothing': 150,
          'Home & Garden': 200,
          'Books': 50,
          'Sports': 100,
          'Other': 200
        },
        currentTotal: 0,
        remaining: 1000
      };
    }
  }

  async updateCartTotal(site, total, items) {
    const cartData = await chrome.storage.local.get('cartData');
    const currentCartData = cartData.cartData || {};
    
    currentCartData[site] = {
      total: total,
      items: items,
      timestamp: Date.now()
    };
    
    await chrome.storage.local.set({ cartData: currentCartData });
    
    // Check budget thresholds and show notifications
    await this.checkBudgetThresholds();
    
    // Update badge
    await this.updateBadge();
  }

  async checkBudgetThresholds() {
    const settings = await chrome.storage.sync.get(['notifications', 'overallBudget']);
    const cartData = await chrome.storage.local.get('cartData');
    
    if (!settings.notifications?.enabled) return;
    
    const currentTotal = cartData.cartData ? Object.values(cartData.cartData).reduce((sum, site) => sum + (site.total || 0), 0) : 0;
    const threshold = settings.notifications.threshold || 80;
    const budget = settings.overallBudget || 1000;
    
    const percentage = (currentTotal / budget) * 100;
    
    if (percentage >= 100) {
      this.showNotification('Budget Exceeded!', `You've exceeded your budget of $${budget}. Current total: $${currentTotal.toFixed(2)}`);
    } else if (percentage >= threshold) {
      this.showNotification('Budget Warning', `You're at ${percentage.toFixed(1)}% of your budget. Current total: $${currentTotal.toFixed(2)}`);
    }
  }

  async showNotification(title, message) {
    if (chrome.notifications) {
      await chrome.notifications.create({
        type: 'basic',
        title: title,
        message: message
      });
    }
  }

  async updateBadge() {
    try {
      const budgetInfo = await this.getBudgetInfo();
      const remaining = budgetInfo.remaining;
      
      let badgeText = '';
      let badgeColor = '#4CAF50'; // Green
      
      if (remaining <= 0) {
        badgeText = '!';
        badgeColor = '#F44336'; // Red
      } else if (remaining < budgetInfo.overallBudget * 0.2) {
        badgeText = Math.round(remaining).toString();
        badgeColor = '#FF9800'; // Orange
      } else {
        badgeText = Math.round(remaining).toString();
        badgeColor = '#4CAF50'; // Green
      }
      
      await chrome.action.setBadgeText({ text: badgeText });
      await chrome.action.setBadgeBackgroundColor({ color: badgeColor });
    } catch (error) {
      console.error('Error updating badge:', error);
    }
  }

  async getSpendingHistory() {
    const history = await chrome.storage.local.get('spendingHistory');
    return history.spendingHistory || [];
  }

  async savePurchase(purchase) {
    const history = await chrome.storage.local.get('spendingHistory');
    const currentHistory = history.spendingHistory || [];
    
    currentHistory.push({
      ...purchase,
      timestamp: Date.now()
    });
    
    // Keep only last 100 purchases
    if (currentHistory.length > 100) {
      currentHistory.splice(0, currentHistory.length - 100);
    }
    
    await chrome.storage.local.set({ spendingHistory: currentHistory });
    
    // Clear cart data for this site
    const cartData = await chrome.storage.local.get('cartData');
    if (cartData.cartData && cartData.cartData[purchase.site]) {
      delete cartData.cartData[purchase.site];
      await chrome.storage.local.set({ cartData: cartData.cartData });
    }
    
    // Update badge
    await this.updateBadge();
  }

  async openDashboard() {
    const dashboardUrl = chrome.runtime.getURL('dashboard.html');
    await chrome.tabs.create({ url: dashboardUrl });
  }
}

// Initialize the background service
new SpendShieldBackground();
