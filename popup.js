// Popup JavaScript for SpendShield
class SpendShieldPopup {
  constructor() {
    this.init();
  }

  async init() {
    // Load initial data
    await this.loadBudgetInfo();
    await this.loadCartData();
    await this.loadSettings();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Set up auto-refresh
    this.setupAutoRefresh();
    
    // Check background service worker health and update connection status
    await this.updateConnectionStatus();
    
    // Set up connection monitoring
    this.setupConnectionMonitoring();
  }

  async updateConnectionStatus() {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    try {
      // Set to checking state
      statusDot.className = 'status-dot checking';
      statusText.textContent = 'Checking...';
      
      // Try to ping background service worker
      const pingResponse = await chrome.runtime.sendMessage({ type: 'PING' });
      
      if (pingResponse && pingResponse.pong) {
        // Connected
        statusDot.className = 'status-dot connected';
        statusText.textContent = 'Connected';
        console.log('Background service worker is connected');
      } else {
        // Disconnected
        statusDot.className = 'status-dot disconnected';
        statusText.textContent = 'Disconnected';
        console.log('Background service worker is not responding');
      }
    } catch (error) {
      // Error - disconnected
      statusDot.className = 'status-dot disconnected';
      statusText.textContent = 'Disconnected';
      console.log('Background service worker connection failed:', error.message);
    }
  }

  setupConnectionMonitoring() {
    // Check connection status every 10 seconds
    setInterval(() => {
      this.updateConnectionStatus();
    }, 10000);
  }

  async loadBudgetInfo() {
    console.log('Starting to load budget info...');
    
    // First try: Check if background is accessible
    try {
      console.log('Checking background service worker connection...');
      const pingResponse = await chrome.runtime.sendMessage({ type: 'PING' });
      
      if (pingResponse && pingResponse.pong) {
        console.log('Background service worker is responsive, getting budget info...');
        const budgetInfo = await chrome.runtime.sendMessage({ type: 'GET_BUDGET_INFO' });
        
        if (budgetInfo && budgetInfo.error) {
          throw new Error(budgetInfo.error);
        }
        
        if (budgetInfo && budgetInfo.overallBudget) {
          console.log('Using budget info from background:', budgetInfo);
          this.updateBudgetDisplay(budgetInfo);
          return;
        }
      }
    } catch (error) {
      console.log('Background service worker not accessible:', error.message);
    }
    
    // Fallback: Load from storage directly
    try {
      console.log('Using fallback method - loading from storage...');
      await this.loadBudgetInfoFromStorage();
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
      this.showNotification('Error', 'Failed to load budget information', 'error');
      
      // Show default budget info
      console.log('Using default budget info');
      this.updateBudgetDisplay({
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
      });
    }
  }

  async loadBudgetInfoFromStorage() {
    try {
      // Load budget settings from sync storage
      const settings = await chrome.storage.sync.get([
        'overallBudget',
        'categoryBudgets'
      ]);
      
      // Load cart data from local storage
      const cartData = await chrome.storage.local.get('cartData');
      
      const overallBudget = settings.overallBudget || 1000;
      const categoryBudgets = settings.categoryBudgets || {
        'Electronics': 300,
        'Clothing': 150,
        'Home & Garden': 200,
        'Books': 50,
        'Sports': 100,
        'Other': 200
      };
      
      // Calculate current total from cart data
      const currentTotal = cartData.cartData ? 
        Object.values(cartData.cartData).reduce((sum, site) => sum + (site.total || 0), 0) : 0;
      
      const budgetInfo = {
        overallBudget: overallBudget,
        categoryBudgets: categoryBudgets,
        currentTotal: currentTotal,
        remaining: overallBudget - currentTotal
      };
      
      this.updateBudgetDisplay(budgetInfo);
      
    } catch (error) {
      console.error('Error loading budget info from storage:', error);
      throw error;
    }
  }

  async loadCartData() {
    try {
      const cartData = await chrome.storage.local.get('cartData');
      this.updateCartDisplay(cartData.cartData || {});
    } catch (error) {
      console.error('Error loading cart data:', error);
    }
  }

  async loadSettings() {
    try {
      const settings = await chrome.storage.sync.get(['darkMode']);
      if (settings.darkMode) {
        document.body.classList.add('dark-mode');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  updateBudgetDisplay(budgetInfo) {
    // Update budget amounts
    document.getElementById('overallBudget').textContent = `$${budgetInfo.overallBudget.toFixed(2)}`;
    document.getElementById('currentTotal').textContent = `$${budgetInfo.currentTotal.toFixed(2)}`;
    document.getElementById('remainingBudget').textContent = `$${budgetInfo.remaining.toFixed(2)}`;

    // Update progress bar
    const percentage = (budgetInfo.currentTotal / budgetInfo.overallBudget) * 100;
    const progressFill = document.getElementById('progressFill');
    progressFill.style.width = `${Math.min(percentage, 100)}%`;

    // Update progress bar color based on percentage
    progressFill.classList.remove('warning', 'danger');
    if (percentage >= 100) {
      progressFill.classList.add('danger');
    } else if (percentage >= 80) {
      progressFill.classList.add('warning');
    }

    // Update category budgets
    this.updateCategoryBudgets(budgetInfo.categoryBudgets);
  }

  updateCategoryBudgets(categoryBudgets) {
    const container = document.getElementById('categoryBudgets');
    container.innerHTML = '';

    for (const [category, budget] of Object.entries(categoryBudgets)) {
      const categoryElement = document.createElement('div');
      categoryElement.className = 'category-budget';
      
      // Check if over budget (this would need cart data by category)
      const isOverBudget = false; // TODO: Implement category spending tracking
      
      if (isOverBudget) {
        categoryElement.classList.add('over-budget');
      }

      categoryElement.innerHTML = `
        <span class="category-name">${category}</span>
        <span class="category-amount">$${budget.toFixed(2)}</span>
      `;

      container.appendChild(categoryElement);
    }
  }

  updateCartDisplay(cartData) {
    const container = document.getElementById('cartItems');
    container.innerHTML = '';

    if (Object.keys(cartData).length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #6b7280; font-size: 14px;">No items in cart</p>';
      return;
    }

    // Combine all cart items from different sites
    const allItems = [];
    for (const [site, data] of Object.entries(cartData)) {
      if (data.items && Array.isArray(data.items)) {
        data.items.forEach(item => {
          allItems.push({
            ...item,
            site: site
          });
        });
      }
    }

    // Display items
    allItems.forEach(item => {
      const itemElement = document.createElement('div');
      itemElement.className = 'cart-item';
      
      itemElement.innerHTML = `
        <span class="item-name" title="${item.name}">${item.name}</span>
        <span class="item-price">$${(item.price * item.quantity).toFixed(2)}</span>
      `;

      container.appendChild(itemElement);
    });
  }

  setupEventListeners() {
    // Settings button
    document.getElementById('settingsBtn').addEventListener('click', () => {
      this.openSettings();
    });

    // Open dashboard button
    document.getElementById('openDashboardBtn').addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
    });

    // Add current item button
    document.getElementById('addToCartBtn').addEventListener('click', () => {
      this.addCurrentItem();
    });

    // Detect cart button
    document.getElementById('detectCartBtn').addEventListener('click', () => {
      this.detectCart();
    });

    // Debug button
    document.getElementById('debugCartBtn').addEventListener('click', () => {
      this.debugCart();
    });

    // Refresh content script button
    document.getElementById('refreshContentBtn').addEventListener('click', () => {
      this.refreshContentScript();
    });

    // Test cart button
    document.getElementById('testCartBtn').addEventListener('click', () => {
      this.testCartDetection();
    });

    // Show debug section in development mode
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      document.getElementById('debugSection').style.display = 'block';
    }
  }

  async openSettings() {
    try {
      const settings = await chrome.storage.sync.get(['overallBudget', 'categoryBudgets', 'notifications', 'darkMode']);
      
      // Create settings modal
      const modal = document.createElement('div');
      modal.className = 'settings-modal';
      modal.innerHTML = `
        <div class="modal-content">
          <h2>Settings</h2>
          <div class="setting-group">
            <label>Overall Budget:</label>
            <input type="number" id="overallBudgetInput" value="${settings.overallBudget || 1000}" min="1" step="0.01">
          </div>
          <div class="setting-group">
            <label>Dark Mode:</label>
            <input type="checkbox" id="darkModeInput" ${settings.darkMode ? 'checked' : ''}>
          </div>
          <div class="setting-group">
            <label>Notifications:</label>
            <input type="checkbox" id="notificationsInput" ${settings.notifications?.enabled !== false ? 'checked' : ''}>
          </div>
          <div class="modal-actions">
            <button id="saveSettingsBtn">Save</button>
            <button id="cancelSettingsBtn">Cancel</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      // Add modal styles
      const style = document.createElement('style');
      style.textContent = `
        .settings-modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
        }
        .modal-content {
          background: white;
          padding: 20px;
          border-radius: 10px;
          min-width: 300px;
        }
        .setting-group {
          margin: 15px 0;
        }
        .setting-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: 500;
        }
        .setting-group input {
          width: 100%;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        .modal-actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          margin-top: 20px;
        }
        .modal-actions button {
          padding: 8px 16px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        #saveSettingsBtn {
          background: #2563eb;
          color: white;
        }
        #cancelSettingsBtn {
          background: #6b7280;
          color: white;
        }
      `;
      document.head.appendChild(style);

      // Event listeners for modal
      document.getElementById('saveSettingsBtn').addEventListener('click', async () => {
        const newSettings = {
          overallBudget: parseFloat(document.getElementById('overallBudgetInput').value),
          darkMode: document.getElementById('darkModeInput').checked,
          notifications: {
            enabled: document.getElementById('notificationsInput').checked
          }
        };

        await chrome.runtime.sendMessage({
          type: 'UPDATE_SETTINGS',
          settings: newSettings
        });

        // Update UI
        if (newSettings.darkMode) {
          document.body.classList.add('dark-mode');
        } else {
          document.body.classList.remove('dark-mode');
        }

        // Reload budget info
        await this.loadBudgetInfo();

        // Remove modal
        document.body.removeChild(modal);
        document.head.removeChild(style);

        this.showNotification('Success', 'Settings saved successfully', 'success');
      });

      document.getElementById('cancelSettingsBtn').addEventListener('click', () => {
        document.body.removeChild(modal);
        document.head.removeChild(style);
      });

    } catch (error) {
      console.error('Error opening settings:', error);
      this.showNotification('Error', 'Failed to open settings', 'error');
    }
  }

  async addCurrentItem() {
    try {
      // Get current tab to check if it's a product page
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Current tab:', tab.url);
      
      // Check if it's a supported shopping site
      const site = this.getSiteFromUrl(tab.url);
      console.log('Detected site:', site);
      
      if (site === 'unknown') {
        console.log('Not a supported shopping site:', tab.url);
        this.showNotification('Info', 'This feature works on supported shopping sites', 'warning');
        return;
      }
      
      console.log('Supported site detected:', site);
      
      // Check if content script is active
      const activeSiteKey = `active_site_${site}`;
      const activeSite = await chrome.storage.local.get(activeSiteKey);
      console.log('Active site data:', activeSite);
      
      if (activeSite[activeSiteKey] && activeSite[activeSiteKey].active) {
        console.log('Content script is active on this site');
        
        try {
          // Send message to content script to get current product info
          const response = await this.sendMessageToContentScript(tab.id, { type: 'GET_CURRENT_PRODUCT' });
          
          if (response && response.product) {
            console.log('Product info received:', response.product);
            // Add to cart data
            const cartData = await chrome.storage.local.get('cartData');
            const currentCartData = cartData.cartData || {};
            
            if (!currentCartData[site]) {
              currentCartData[site] = { total: 0, items: [] };
            }
            
            currentCartData[site].items.push(response.product);
            currentCartData[site].total += response.product.price * response.product.quantity;
            
            await chrome.storage.local.set({ cartData: currentCartData });
            
            // Update display
            this.updateCartDisplay(currentCartData);
            await this.loadBudgetInfo();
            
            this.showNotification('Success', 'Item added to cart', 'success');
          } else {
            console.log('No product info received from content script');
            this.showNotification('Info', 'No product found on this page', 'warning');
          }
        } catch (messageError) {
          console.error('Error sending message to content script:', messageError);
          this.showNotification('Error', 'Failed to communicate with page content', 'error');
        }
      } else {
        console.log('Content script not active on this site');
        this.showNotification('Info', 'Extension not active on this page. Please refresh the page.', 'warning');
      }
    } catch (error) {
      console.error('Error adding current item:', error);
      this.showNotification('Error', 'Failed to add item to cart: ' + error.message, 'error');
    }
  }

  async detectCart() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Attempting to detect cart on:', tab.url);

      // Check if it's a supported shopping site
      const site = this.getSiteFromUrl(tab.url);
      console.log('Detected site:', site);

      if (site === 'unknown') {
        console.log('Not a supported shopping site:', tab.url);
        this.showNotification('Info', 'This feature works on supported shopping sites', 'warning');
        return;
      }

      console.log('Supported site detected for cart detection:', site);
      
      // Check if content script is active
      const activeSiteKey = `active_site_${site}`;
      const activeSite = await chrome.storage.local.get(activeSiteKey);
      console.log('Active site data:', activeSite);

      if (activeSite[activeSiteKey] && activeSite[activeSiteKey].active) {
        console.log('Content script is active on this site, sending DETECT_CART message');
        
        try {
          const response = await this.sendMessageToContentScript(tab.id, { type: 'DETECT_CART' });
          console.log('Cart detection response:', response);

          if (response && response.cartData) {
            console.log('Cart data received from content script:', response.cartData);
            
            // Update storage with cart data
            const cartData = { cartData: { [site]: response.cartData } };
            await chrome.storage.local.set(cartData);
            
            // Update display
            this.updateCartDisplay(cartData.cartData);
            await this.loadBudgetInfo();
            
            this.showNotification('Success', `Cart detected: $${response.cartData.total.toFixed(2)}`, 'success');
          } else {
            console.log('No cart data received from content script');
            this.showNotification('Info', 'No cart data found on this page', 'warning');
          }
        } catch (messageError) {
          console.error('Error sending message to content script:', messageError);
          this.showNotification('Error', 'Failed to communicate with page content', 'error');
        }
      } else {
        console.log('Content script not active on this site for cart detection');
        this.showNotification('Info', 'Extension not active on this page. Please refresh the page.', 'warning');
      }
    } catch (error) {
      console.error('Error detecting cart:', error);
      this.showNotification('Error', 'Failed to detect cart data: ' + error.message, 'error');
    }
  }

  async debugCart() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Debugging cart on:', tab.url);
      
      if (tab.url.includes('amazon')) {
        console.log('Amazon site detected, sending debug request...');
        
        // First, try to force content script reload
        try {
          await chrome.tabs.sendMessage(tab.id, { type: 'FORCE_RELOAD' });
          console.log('Force reload message sent');
        } catch (error) {
          console.log('Force reload failed, content script may not be active');
        }
        
        // Wait a moment for reload
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Send debug message to content script
        const response = await this.sendMessageToContentScript(tab.id, { type: 'DEBUG_CART' });
        console.log('Debug response:', response);
        
        if (response && response.debugInfo) {
          this.showNotification('Debug Info', `Found ${response.debugInfo.priceElements} price elements, Cart total: $${response.debugInfo.cartTotal}`, 'success');
        } else {
          this.showNotification('Debug Info', 'No debug info received from content script', 'warning');
        }
      } else {
        this.showNotification('Info', 'Debug cart only works on Amazon sites', 'warning');
      }
    } catch (error) {
      console.error('Error debugging cart:', error);
      this.showNotification('Error', 'Failed to debug cart: ' + error.message, 'error');
    }
  }

  async refreshContentScript() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Refreshing content script on:', tab.url);
      
      if (tab.url.includes('amazon')) {
        // Reload the page to refresh the content script
        await chrome.tabs.reload(tab.id);
        this.showNotification('Info', 'Page reloaded to refresh content script', 'info');
      } else {
        this.showNotification('Info', 'Refresh content script only works on Amazon sites', 'warning');
      }
    } catch (error) {
      console.error('Error refreshing content script:', error);
      this.showNotification('Error', 'Failed to refresh content script: ' + error.message, 'error');
    }
  }

  async testCartDetection() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Testing cart detection on:', tab.url);
      
      if (tab.url.includes('amazon')) {
        // Send a simple test message to the content script
        const response = await this.sendMessageToContentScript(tab.id, { type: 'TEST_CART' });
        console.log('Test cart response:', response);
        
        if (response && response.success) {
          this.showNotification('Success', 'Cart test successful: ' + response.message, 'success');
        } else {
          this.showNotification('Warning', 'Cart test failed: ' + (response?.message || 'Unknown error'), 'warning');
        }
      } else {
        this.showNotification('Info', 'Test cart only works on Amazon sites', 'warning');
      }
    } catch (error) {
      console.error('Error testing cart:', error);
      this.showNotification('Error', 'Failed to test cart: ' + error.message, 'error');
    }
  }

  getSiteFromUrl(url) {
    if (url.includes('amazon.ca') || url.includes('amazon.co.uk') || url.includes('amazon.com')) return 'amazon.com'; // This covers amazon.ca, amazon.co.uk, etc.
    if (url.includes('ebay')) return 'ebay.com';
    if (url.includes('walmart')) return 'walmart.com';
    if (url.includes('bestbuy')) return 'bestbuy.com';
    if (url.includes('target')) return 'target.com';
    if (url.includes('costco')) return 'costco.com';
    if (url.includes('homedepot')) return 'homedepot.com';
    if (url.includes('lowes')) return 'lowes.com';
    return 'unknown';
  }

  setupAutoRefresh() {
    // Refresh data every 30 seconds
    setInterval(async () => {
      await this.loadBudgetInfo();
      await this.loadCartData();
    }, 30000);
  }

  showNotification(title, message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
      <div class="notification-title">${title}</div>
      <div class="notification-message">${message}</div>
    `;

    const container = document.getElementById('notifications');
    container.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  async showDebugInfo() {
    try {
      const debugInfo = document.getElementById('debugInfo');
      debugInfo.innerHTML = '<p>Loading debug information...</p>';
      
      // Check background service worker health
      let healthStatus = 'Unknown';
      try {
        const health = await chrome.runtime.sendMessage({ type: 'HEALTH_CHECK' });
        healthStatus = health ? JSON.stringify(health, null, 2) : 'No response';
      } catch (error) {
        healthStatus = `Error: ${error.message}`;
      }
      
      // Check storage status
      let storageStatus = 'Unknown';
      try {
        const settings = await chrome.storage.sync.get(null);
        const localData = await chrome.storage.local.get(null);
        storageStatus = `Sync: ${Object.keys(settings).length} items, Local: ${Object.keys(localData).length} items`;
      } catch (error) {
        storageStatus = `Error: ${error.message}`;
      }
      
      // Check extension info
      const extensionInfo = chrome.runtime.getManifest();
      
      debugInfo.innerHTML = `
        <div style="text-align: left; font-size: 12px;">
          <p><strong>Extension Version:</strong> ${extensionInfo.version}</p>
          <p><strong>Background Service Worker:</strong></p>
          <pre style="background: #f5f5f5; padding: 8px; border-radius: 4px; overflow-x: auto;">${healthStatus}</pre>
          <p><strong>Storage Status:</strong> ${storageStatus}</p>
          <p><strong>Current URL:</strong> ${window.location.href}</p>
          <p><strong>Chrome Runtime:</strong> ${typeof chrome !== 'undefined' ? 'Available' : 'Not Available'}</p>
        </div>
      `;
      
    } catch (error) {
      console.error('Error showing debug info:', error);
      document.getElementById('debugInfo').innerHTML = `<p>Error: ${error.message}</p>`;
    }
  }

  async sendMessageToContentScript(tabId, message, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`Attempt ${attempt} to send message to content script:`, message.type);
        const response = await chrome.tabs.sendMessage(tabId, message);
        console.log('Content script response:', response);
        return response;
      } catch (error) {
        console.error(`Attempt ${attempt} failed:`, error.message);
        
        if (attempt === retries) {
          throw error;
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new SpendShieldPopup();
});
