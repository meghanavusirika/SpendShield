// Content script for SpendShield - detects prices and cart totals
console.log('SpendShield: Content script loading... VERSION 2.0');

// Force reload if this is an old version
if (typeof window.spendShieldVersion === 'undefined') {
  window.spendShieldVersion = '2.0';
  console.log('SpendShield: Setting version to 2.0');
} else if (window.spendShieldVersion !== '2.0') {
  console.log('SpendShield: Old version detected, forcing reload...');
  window.location.reload();
  return;
}

class SpendShieldContent {
  constructor() {
    console.log('SpendShield: Constructor called - VERSION 2.0');
    this.site = this.detectSite();
    this.observer = null;
    this.priceWatcher = null;
    this.currentCartData = {};
    console.log('SpendShield: Site detected as:', this.site);
    this.init();
  }

  detectSite() {
    const hostname = window.location.hostname.toLowerCase();
    if (hostname.includes('amazon')) return 'amazon.com'; // This will work for amazon.ca, amazon.co.uk, etc.
    if (hostname.includes('ebay')) return 'ebay.com';
    if (hostname.includes('walmart')) return 'walmart.com';
    if (hostname.includes('bestbuy')) return 'bestbuy.com';
    if (hostname.includes('target')) return 'target.com';
    if (hostname.includes('costco')) return 'costco.com';
    if (hostname.includes('homedepot')) return 'homedepot.com';
    if (hostname.includes('lowes')) return 'lowes.com';
    return 'unknown';
  }

  async init() {
    if (this.site === 'unknown') return;
    console.log(`SpendShield: Initializing on ${this.site} - VERSION 2.0`);
    
    // Notify background script immediately
    this.notifyBackgroundScript();
    
    // Check if this is a cart page and detect immediately
    if (this.isCartPage()) {
      console.log('SpendShield: Cart page detected during init, detecting immediately...');
      this.immediateCartDetection();
    }
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.startMonitoring());
    } else {
      this.startMonitoring();
    }
    
    // Delayed cart detection as backup
    setTimeout(() => {
      console.log('SpendShield: Running delayed cart detection...');
      this.simpleCartDetection();
    }, 2000);
  }

  immediateCartDetection() {
    console.log('SpendShield: Immediate cart detection starting...');
    
    try {
      const cartTotal = this.extractCartTotal();
      const cartItems = this.extractCartItems();
      
      console.log('SpendShield: Immediate detection results - Total:', cartTotal, 'Items:', cartItems.length);
      
      if (cartTotal > 0) {
        console.log('SpendShield: Cart total found immediately, updating data:', cartTotal);
        this.updateCartData(cartTotal, cartItems);
      } else {
        console.log('SpendShield: No cart total found in immediate detection');
      }
    } catch (error) {
      console.error('SpendShield: Error in immediate cart detection:', error);
    }
  }

  simpleCartDetection() {
    console.log('SpendShield: Simple cart detection starting...');
    
    if (this.isCartPage()) {
      console.log('SpendShield: Cart page confirmed, extracting data...');
      
      const cartTotal = this.extractCartTotal();
      const cartItems = this.extractCartItems();
      
      console.log('SpendShield: Simple detection results - Total:', cartTotal, 'Items:', cartItems.length);
      
      if (cartTotal > 0) {
        console.log('SpendShield: Cart total found, updating data:', cartTotal);
        this.updateCartData(cartTotal, cartItems);
      } else {
        console.log('SpendShield: No cart total found in simple detection');
      }
    } else {
      console.log('SpendShield: Not a cart page in simple detection');
    }
  }

  async notifyBackgroundScript() {
    try {
      console.log('SpendShield: Notifying background script that content script is active');
      const response = await chrome.runtime.sendMessage({
        type: 'CONTENT_SCRIPT_ACTIVE',
        site: this.site,
        url: window.location.href,
        timestamp: Date.now()
      });
      console.log('SpendShield: Background script response:', response);
      
      if (response && response.success) {
        console.log('SpendShield: Successfully registered with background script');
      } else {
        console.warn('SpendShield: Background script registration failed');
      }
    } catch (error) {
      console.error('SpendShield: Error notifying background script:', error);
    }
  }

  startMonitoring() {
    console.log(`SpendShield: Starting monitoring on ${this.site}`);
    
    // Start monitoring for changes
    this.startObserver();
    
    // Initial scan
    this.scanPage();
    
    // Set up price watching for product pages
    if (this.isProductPage()) {
      console.log('SpendShield: Product page detected, setting up price watching');
      this.setupPriceWatching();
    }
    
    // Monitor cart changes
    this.monitorCartChanges();
    
    // If this is a cart page, do extra scanning
    if (this.isCartPage()) {
      console.log('SpendShield: Cart page detected, setting up enhanced monitoring...');
      this.setupCartMonitoring();
    }
  }

  setupCartMonitoring() {
    // Scan cart every 5 seconds for the first minute
    let scanCount = 0;
    const cartScanner = setInterval(() => {
      scanCount++;
      console.log(`SpendShield: Cart monitoring scan ${scanCount}...`);
      this.scanPage();
      
      if (scanCount >= 12) { // Stop after 1 minute
        clearInterval(cartScanner);
        console.log('SpendShield: Cart monitoring completed');
      }
    }, 5000);
  }

  startObserver() {
    // Create a mutation observer to watch for dynamic content changes
    this.observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if new nodes contain price-related content
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.querySelector && (
                node.querySelector('[class*="price"]') ||
                node.querySelector('[class*="cart"]') ||
                node.querySelector('[class*="total"]')
              )) {
                shouldScan = true;
              }
            }
          });
        }
      });
      
      if (shouldScan) {
        // Debounce the scan to avoid excessive calls
        clearTimeout(this.scanTimeout);
        this.scanTimeout = setTimeout(() => this.scanPage(), 500);
      }
    });
    
    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  scanPage() {
    console.log(`SpendShield: Scanning page on ${this.site} - VERSION 2.0`);
    
    try {
      if (this.isCartPage()) {
        console.log('SpendShield: Cart page detected, scanning cart...');
        this.scanCart();
      } else if (this.isProductPage()) {
        console.log('SpendShield: Product page detected, scanning product...');
        this.scanProduct();
      } else {
        console.log('SpendShield: Neither cart nor product page, skipping scan');
      }
    } catch (error) {
      console.error('SpendShield: Error during page scan:', error);
    }
  }

  isCartPage() {
    const url = window.location.href.toLowerCase();
    const hostname = window.location.hostname.toLowerCase();
    
    // Amazon-specific cart detection
    if (hostname.includes('amazon')) {
      const amazonCartIndicators = [
        'cart', 'basket', 'checkout', 'shopping-cart',
        'gp/cart', 'gp/buy', 'gp/checkout',
        'gp/order', 'gp/addresses', 'gp/payment',
        'cart/view', 'cart/ref', 'cart/items'
      ];
      
      if (amazonCartIndicators.some(indicator => url.includes(indicator))) {
        console.log('SpendShield: Amazon cart page detected by URL');
        return true;
      }
      
      // Check for cart-specific elements on Amazon
      const cartElements = document.querySelectorAll([
        '[data-testid="cart-item"]',
        '.sc-list-item',
        '.a-list-item',
        '[class*="cart-item"]',
        '.sc-cart-item',
        '.a-cart-item',
        '[data-testid="cart-subtotal"]',
        '.sc-subtotal',
        '.cart-subtotal'
      ].join(','));
      
      if (cartElements.length > 0) {
        console.log('SpendShield: Amazon cart elements found:', cartElements.length);
        return true;
      }
      
      // Check for subtotal text in the page
      const pageText = document.body.textContent.toLowerCase();
      if (pageText.includes('subtotal') && pageText.includes('items')) {
        console.log('SpendShield: Amazon cart page detected by subtotal text');
        return true;
      }
      
      // Additional check for Amazon cart page patterns
      if (url.includes('amazon.ca') && (url.includes('cart') || url.includes('view.html'))) {
        console.log('SpendShield: Amazon.ca cart page detected by URL pattern');
        return true;
      }
    }
    
    // General cart detection
    const cartIndicators = ['cart', 'basket', 'checkout', 'shopping-cart'];
    const isCartPage = cartIndicators.some(indicator => url.includes(indicator));
    
    if (isCartPage) {
      console.log('SpendShield: General cart page detected');
    }
    
    return isCartPage;
  }

  isProductPage() {
    // Check for product-specific elements
    const productSelectors = [
      '[data-testid*="product"]',
      '[class*="product"]',
      '[id*="product"]',
      '.product',
      '#product'
    ];
    
    return productSelectors.some(selector => document.querySelector(selector));
  }

  scanCart() {
    console.log('SpendShield: Starting cart scan...');
    try {
      // Check if document is accessible
      if (!document || !document.body) {
        console.log('SpendShield: Document not accessible, skipping cart scan');
        return;
      }
      
      const cartTotal = this.extractCartTotal();
      const cartItems = this.extractCartItems();
      
      console.log('SpendShield: Cart scan results - Total:', cartTotal, 'Items:', cartItems.length);
      
      if (cartTotal > 0) {
        console.log('SpendShield: Valid cart total found, updating cart data:', cartTotal);
        this.updateCartData(cartTotal, cartItems);
      } else {
        console.log('SpendShield: No valid cart total found during scan');
        // Debug: log what we found
        try {
          console.log('SpendShield: Page text contains "subtotal":', document.body.textContent.includes('subtotal'));
          console.log('SpendShield: Page text contains "items":', document.body.textContent.includes('items'));
        } catch (textError) {
          console.log('SpendShield: Could not check page text:', textError.message);
        }
      }
    } catch (error) {
      console.error('SpendShield: Error during cart scan:', error);
    }
  }

  scanProduct() {
    const price = this.extractProductPrice();
    const productInfo = this.extractProductInfo();
    
    if (price > 0) {
      this.updateProductData(price, productInfo);
    }
  }

  extractCartTotal() {
    try {
      const selectors = this.getCartTotalSelectors();
      console.log(`SpendShield: Checking ${selectors.length} cart total selectors`);
      
      // First try: Use CSS selectors
      for (const selector of selectors) {
        try {
          const element = document.querySelector(selector);
          if (element) {
            const text = element.textContent.trim();
            console.log(`SpendShield: Found cart total element with selector "${selector}": "${text}"`);
            const price = this.extractPriceFromText(text);
            if (price > 0) {
              console.log(`SpendShield: Extracted cart total: $${price}`);
              return price;
            }
          }
        } catch (selectorError) {
          console.log(`SpendShield: Error with selector "${selector}":`, selectorError.message);
          continue;
        }
      }
      
      // Second try: Text-based search for "Subtotal" and price patterns
      console.log('SpendShield: CSS selectors failed, trying text-based search...');
      const subtotalPrice = this.findSubtotalByText();
      if (subtotalPrice > 0) {
        console.log(`SpendShield: Found subtotal by text search: $${subtotalPrice}`);
        return subtotalPrice;
      }
      
      console.log('SpendShield: No valid cart total found with any method');
      return 0;
    } catch (error) {
      console.error('SpendShield: Error extracting cart total:', error);
      return 0;
    }
  }

  findSubtotalByText() {
    try {
      // Search for elements containing "Subtotal" text
      const allElements = document.querySelectorAll('*');
      console.log(`SpendShield: Searching ${allElements.length} elements for subtotal text...`);
      
      for (const element of allElements) {
        try {
          const text = element.textContent.trim();
          
          // Look for patterns like "Subtotal (X items): $XXX.XX"
          if (text.includes('Subtotal') && text.includes('$')) {
            console.log(`SpendShield: Found element with "Subtotal" text: "${text}"`);
            
            // Extract the price part
            const priceMatch = text.match(/\$[\d,]+\.?\d*/);
            if (priceMatch) {
              const price = this.extractPriceFromText(priceMatch[0]);
              if (price > 0) {
                console.log(`SpendShield: Extracted price from subtotal text: $${price}`);
                return price;
              }
            }
          }
          
          // Also look for just price patterns that might be subtotals
          if (text.includes('$') && text.length < 50) { // Short text to avoid long descriptions
            const priceMatch = text.match(/\$[\d,]+\.?\d*/);
            if (priceMatch) {
              const price = this.extractPriceFromText(priceMatch[0]);
              // Only consider it if it's a reasonable cart total (not individual item prices)
              if (price > 50 && price < 10000) {
                console.log(`SpendShield: Found potential subtotal: "${text}" -> $${price}`);
                return price;
              }
            }
          }
        } catch (elementError) {
          // Skip elements that cause errors
          continue;
        }
      }
      
      return 0;
    } catch (error) {
      console.error('SpendShield: Error in text-based search:', error);
      return 0;
    }
  }

  getCartTotalSelectors() {
    const selectors = {
      'amazon.com': [
        // Specific subtotal selectors based on actual Amazon layout
        '[data-testid="cart-subtotal"]',
        '[data-testid="subtotal"]',
        '[data-testid="cart-total"]',
        '[data-testid="total-price"]',
        
        // Text-based selectors for "Subtotal (X items): $XXX.XX"
        'span:contains("Subtotal")',
        'div:contains("Subtotal")',
        'p:contains("Subtotal")',
        
        // Class-based selectors
        '.sc-subtotal',
        '.sc-total',
        '.cart-subtotal',
        '.cart-total',
        '.subtotal',
        '.total',
        
        // Price-specific selectors
        '.sc-price',
        '.a-price-whole',
        '.a-price.a-text-price .a-offscreen',
        '.a-price .a-offscreen',
        
        // Additional selectors
        '[class*="cart-subtotal"]',
        '[class*="subtotal"]',
        '[class*="total"]',
        '[class*="price"]',
        
        // Generic price elements that might contain subtotal
        '.a-price-range .a-offscreen',
        '.a-price-range .a-price-whole'
      ],
      'ebay.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.x-price'
      ],
      'walmart.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price-main'
      ],
      'bestbuy.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price-current'
      ],
      'target.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price'
      ],
      'costco.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price'
      ],
      'homedepot.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price'
      ],
      'lowes.com': [
        '.cart-total',
        '.subtotal',
        '[data-testid="cart-total"]',
        '.price'
      ]
    };
    
    return selectors[this.site] || selectors['amazon.com'];
  }

  extractCartItems() {
    const items = [];
    const itemSelectors = this.getItemSelectors();
    
    for (const selector of itemSelectors) {
      const elements = document.querySelectorAll(selector);
      elements.forEach((element, index) => {
        const name = this.extractItemName(element);
        const price = this.extractItemPrice(element);
        const quantity = this.extractItemQuantity(element);
        
        if (name && price > 0) {
          items.push({
            name: name,
            price: price,
            quantity: quantity || 1,
            index: index
          });
        }
      });
    }
    
    return items;
  }

  getItemSelectors() {
    const selectors = {
      'amazon.com': [
        '[data-testid="cart-item"]',
        '.sc-list-item',
        '.a-list-item',
        '[class*="cart-item"]'
      ],
      'ebay.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'walmart.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'bestbuy.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'target.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'costco.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'homedepot.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ],
      'lowes.com': [
        '.cart-item',
        '.item',
        '[data-testid="cart-item"]'
      ]
    };
    
    return selectors[this.site] || selectors['amazon.com'];
  }

  extractItemName(element) {
    const nameSelectors = [
      '[data-testid*="title"]',
      '[class*="title"]',
      '[class*="name"]',
      'h3', 'h4', 'h5',
      '.title', '.name'
    ];
    
    for (const selector of nameSelectors) {
      const nameElement = element.querySelector(selector);
      if (nameElement) {
        return nameElement.textContent.trim();
      }
    }
    
    return null;
  }

  extractItemPrice(element) {
    const priceSelectors = [
      '[data-testid*="price"]',
      '[class*="price"]',
      '.price',
      '.cost'
    ];
    
    for (const selector of priceSelectors) {
      const priceElement = element.querySelector(selector);
      if (priceElement) {
        return this.extractPriceFromText(priceElement.textContent);
      }
    }
    
    return 0;
  }

  extractItemQuantity(element) {
    const quantitySelectors = [
      '[data-testid*="quantity"]',
      '[class*="quantity"]',
      '.quantity',
      'input[type="number"]'
    ];
    
    for (const selector of quantitySelectors) {
      const quantityElement = element.querySelector(selector);
      if (quantityElement) {
        if (quantityElement.tagName === 'INPUT') {
          return parseInt(quantityElement.value) || 1;
        } else {
          return parseInt(quantityElement.textContent) || 1;
        }
      }
    }
    
    return 1;
  }

  extractProductPrice() {
    const selectors = this.getProductPriceSelectors();
    console.log(`SpendShield: Checking ${selectors.length} price selectors on ${this.site}`);
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        console.log(`SpendShield: Found price element with selector "${selector}": "${text}"`);
        const price = this.extractPriceFromText(text);
        if (price > 0) {
          console.log(`SpendShield: Extracted price: $${price}`);
          return price;
        }
      }
    }
    
    console.log('SpendShield: No valid price found with any selector');
    return 0;
  }

  getProductPriceSelectors() {
    const selectors = {
      'amazon.com': [
        // Modern Amazon price selectors
        '[data-a-color="price"] .a-price-whole',
        '[data-a-color="price"] .a-offscreen',
        '.a-price.a-text-price .a-offscreen',
        '.a-price.a-text-price .a-price-whole',
        '.a-price.a-text-price .a-price-fraction',
        '.a-price .a-offscreen',
        '.a-price .a-price-whole',
        '.a-price .a-price-fraction',
        // Legacy selectors
        '[data-testid="priceblock-dealprice"]',
        '[data-testid="priceblock-ourprice"]',
        '[data-testid="priceblock-saleprice"]',
        '.a-price-whole',
        '.a-offscreen',
        '[class*="price"]',
        // Additional selectors
        '.a-price-range .a-price-whole',
        '.a-price-range .a-offscreen',
        '.a-price-symbol',
        '.a-price-fraction'
      ],
      'ebay.com': [
        '[data-testid="x-price-primary"]',
        '.x-price-primary',
        '.x-price',
        '[class*="price"]'
      ],
      'walmart.com': [
        '[data-testid="price-wrap"]',
        '.price-characteristic',
        '.price-main',
        '[class*="price"]'
      ],
      'bestbuy.com': [
        '[data-testid="customer-price"]',
        '.priceView-customer-price',
        '.price-current',
        '[class*="price"]'
      ],
      'target.com': [
        '[data-testid="price"]',
        '.price',
        '[class*="price"]'
      ],
      'costco.com': [
        '.price',
        '[class*="price"]'
      ],
      'homedepot.com': [
        '.price',
        '[class*="price"]'
      ],
      'lowes.com': [
        '.price',
        '[class*="price"]'
      ]
    };
    
    return selectors[this.site] || selectors['amazon.com'];
  }

  extractProductInfo() {
    const name = this.extractProductName();
    const category = this.categorizeProduct(name);
    
    return {
      name: name,
      category: category,
      url: window.location.href,
      site: this.site
    };
  }

  extractProductName() {
    const nameSelectors = [
      '[data-testid="product-title"]',
      '[data-testid="title"]',
      'h1',
      '[class*="title"]',
      '[class*="product-title"]',
      '.product-title',
      '.title'
    ];
    
    for (const selector of nameSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return element.textContent.trim();
      }
    }
    
    return 'Unknown Product';
  }

  categorizeProduct(name) {
    const categories = {
      'Electronics': ['phone', 'laptop', 'computer', 'tv', 'camera', 'headphone', 'speaker', 'tablet', 'smartphone'],
      'Clothing': ['shirt', 'pants', 'dress', 'shoes', 'jacket', 'coat', 'sweater', 'jeans', 't-shirt'],
      'Home & Garden': ['furniture', 'chair', 'table', 'bed', 'sofa', 'lamp', 'plant', 'garden', 'tool'],
      'Books': ['book', 'novel', 'textbook', 'magazine', 'journal'],
      'Sports': ['sport', 'fitness', 'exercise', 'gym', 'running', 'basketball', 'football', 'tennis'],
      'Other': []
    };
    
    const lowerName = name.toLowerCase();
    
    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerName.includes(keyword))) {
        return category;
      }
    }
    
    return 'Other';
  }

  extractPriceFromText(text) {
    console.log(`SpendShield: Processing price text: "${text}"`);
    
    // Remove common price text and extract numeric value
    const cleanText = text.replace(/[^\d.,]/g, '');
    const price = parseFloat(cleanText.replace(',', ''));
    
    console.log(`SpendShield: Cleaned text: "${cleanText}", parsed price: ${price}`);
    
    // Validate price is reasonable (between $0.01 and $100,000)
    if (isNaN(price) || price < 0.01 || price > 100000) {
      console.log(`SpendShield: Price validation failed: ${price}`);
      return 0;
    }
    
    return price;
  }

  updateCartData(total, items) {
    console.log('SpendShield: Updating cart data - Total:', total, 'Items:', items.length);
    
    // Store locally first
    if (!this.currentCartData) {
      this.currentCartData = {};
    }
    
    this.currentCartData[this.site] = {
      total: total,
      items: items,
      timestamp: Date.now()
    };
    
    console.log('SpendShield: Stored cart data locally:', this.currentCartData[this.site]);
    
    // Also send to background service worker
    try {
      chrome.runtime.sendMessage({ 
        type: 'UPDATE_CART_TOTAL', 
        site: this.site, 
        total: total, 
        items: items 
      });
      console.log('SpendShield: Sent cart data to background service worker');
    } catch (error) {
      console.error('SpendShield: Error sending cart data to background:', error);
    }
  }

  getCurrentCartData() {
    console.log('SpendShield: Getting current cart data for site:', this.site);
    console.log('SpendShield: Current cart data object:', this.currentCartData);
    
    if (this.currentCartData && this.currentCartData[this.site]) {
      const siteData = this.currentCartData[this.site];
      console.log('SpendShield: Found site data:', siteData);
      return siteData;
    }
    
    // If no stored data, try to extract it now
    console.log('SpendShield: No stored data, extracting cart data now...');
    const cartTotal = this.extractCartTotal();
    const cartItems = this.extractCartItems();
    
    if (cartTotal > 0) {
      const newData = {
        total: cartTotal,
        items: cartItems,
        timestamp: Date.now()
      };
      
      // Store it for future use
      if (!this.currentCartData) {
        this.currentCartData = {};
      }
      this.currentCartData[this.site] = newData;
      
      console.log('SpendShield: Extracted and stored new cart data:', newData);
      return newData;
    }
    
    console.log('SpendShield: No cart data available');
    return null;
  }

  updateProductData(price, productInfo) {
    // Store product data for price watching
    const productData = {
      price: price,
      timestamp: Date.now(),
      ...productInfo
    };
    
    chrome.storage.local.set({
      [`product_${this.site}_${Date.now()}`]: productData
    });
  }

  setupPriceWatching() {
    // Check for price changes every 5 minutes
    this.priceWatcher = setInterval(() => {
      this.checkPriceChanges();
    }, 300000);
  }

  async checkPriceChanges() {
    try {
      const currentPrice = this.extractProductPrice();
      if (currentPrice === 0) return;
      
      const productKey = `product_${this.site}_${Date.now()}`;
      const stored = await chrome.storage.local.get(productKey);
      
      if (stored[productKey] && stored[productKey].price > currentPrice) {
        const priceDrop = stored[productKey].price - currentPrice;
        const percentage = ((priceDrop / stored[productKey].price) * 100).toFixed(1);
        
        // Show price drop notification
        chrome.runtime.sendMessage({
          type: 'PRICE_DROP_ALERT',
          product: stored[productKey].name,
          oldPrice: stored[productKey].price,
          newPrice: currentPrice,
          drop: priceDrop,
          percentage: percentage
        });
      }
    } catch (error) {
      console.error('Price watching error:', error);
    }
  }

  monitorCartChanges() {
    // Monitor for cart changes (add/remove items)
    const cartSelectors = [
      '[data-testid*="cart"]',
      '[class*="cart"]',
      '.cart',
      '#cart'
    ];
    
    cartSelectors.forEach(selector => {
      const cartElement = document.querySelector(selector);
      if (cartElement) {
        // Watch for changes in cart element
        this.observer.observe(cartElement, {
          childList: true,
          subtree: true
        });
      }
    });
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    
    if (this.priceWatcher) {
      clearInterval(this.priceWatcher);
    }
  }
}

// Initialize content script
const spendShield = new SpendShieldContent();

// Add message listener for popup communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('SpendShield content script received message:', message);
  
  // Handle messages synchronously to avoid channel closing issues
  if (message.type === 'GET_CURRENT_PRODUCT') {
    try {
      console.log('SpendShield: Getting current product info...');
      const productInfo = spendShield.extractProductInfo();
      
      if (productInfo && productInfo.price > 0) {
        console.log('SpendShield: Product info found:', productInfo);
        sendResponse({ product: productInfo });
      } else {
        console.log('SpendShield: No product info found');
        sendResponse({ product: null });
      }
    } catch (error) {
      console.error('SpendShield: Error getting product info:', error);
      sendResponse({ error: error.message });
    }
    return false; // Don't keep channel open
  } else if (message.type === 'DETECT_CART') {
    try {
      console.log('SpendShield: Manual cart detection requested');
      
      // Force a cart scan
      spendShield.scanPage();
      
      // Get current cart data immediately
      const cartData = spendShield.getCurrentCartData();
      console.log('SpendShield: Current cart data after scan:', cartData);
      
      if (cartData && cartData.total > 0) {
        console.log('SpendShield: Cart data found and returning:', cartData);
        sendResponse({ cartData: cartData });
      } else {
        // If no cart data in memory, try to extract it directly
        console.log('SpendShield: No cart data in memory, extracting directly...');
        const cartTotal = spendShield.extractCartTotal();
        const cartItems = spendShield.extractCartItems();
        
        console.log('SpendShield: Direct extraction results - Total:', cartTotal, 'Items:', cartItems.length);
        
        if (cartTotal > 0) {
          const newCartData = {
            total: cartTotal,
            items: cartItems,
            timestamp: Date.now()
          };
          console.log('SpendShield: Extracted cart data directly:', newCartData);
          
          // Store it locally
          if (!spendShield.currentCartData) {
            spendShield.currentCartData = {};
          }
          spendShield.currentCartData[spendShield.site] = newCartData;
          
          console.log('SpendShield: Stored new cart data locally:', spendShield.currentCartData);
          sendResponse({ cartData: newCartData });
        } else {
          console.log('SpendShield: No cart data found even after direct extraction');
          sendResponse({ cartData: null });
        }
      }
      
    } catch (error) {
      console.error('SpendShield: Error detecting cart:', error);
      sendResponse({ error: error.message });
    }
    return false; // Don't keep channel open
  } else if (message.type === 'DEBUG_CART') {
    try {
      console.log('SpendShield: Debug cart requested');
      
      // Count price elements on the page
      const priceElements = document.querySelectorAll('[class*="price"], [data-testid*="price"], .a-price, .sc-price');
      
      // Try to find subtotal
      const subtotalPrice = spendShield.findSubtotalByText();
      
      // Get page info
      const pageInfo = {
        url: window.location.href,
        hostname: window.location.hostname,
        title: document.title,
        priceElements: priceElements.length,
        cartTotal: subtotalPrice,
        isCartPage: spendShield.isCartPage(),
        site: spendShield.site
      };
      
      console.log('SpendShield: Debug info:', pageInfo);
      sendResponse({ debugInfo: pageInfo });
      
    } catch (error) {
      console.error('SpendShield: Error debugging cart:', error);
      sendResponse({ error: error.message });
    }
    return false; // Don't keep channel open
  } else if (message.type === 'TEST_CART') {
    try {
      console.log('SpendShield: Test cart requested');
      
      // Test the cart detection step by step
      const isCartPage = spendShield.isCartPage();
      console.log('SpendShield: Is cart page?', isCartPage);
      
      if (isCartPage) {
        const cartTotal = spendShield.extractCartTotal();
        const cartItems = spendShield.extractCartItems();
        
        console.log('SpendShield: Test results - Total:', cartTotal, 'Items:', cartItems.length);
        
        if (cartTotal > 0) {
          // Update the cart data
          spendShield.updateCartData(cartTotal, cartItems);
          
          sendResponse({ 
            success: true, 
            message: `Cart detected: $${cartTotal.toFixed(2)} with ${cartItems.length} items`,
            cartData: { total: cartTotal, items: cartItems }
          });
        } else {
          sendResponse({ 
            success: false, 
            message: 'Cart page detected but no total found' 
          });
        }
      } else {
        sendResponse({ 
          success: false, 
          message: 'Not detected as cart page' 
        });
      }
      
    } catch (error) {
      console.error('SpendShield: Error testing cart:', error);
      sendResponse({ 
        success: false, 
        message: 'Error: ' + error.message 
      });
    }
    return false; // Don't keep channel open
  } else if (message.type === 'FORCE_RELOAD') {
    console.log('SpendShield: Force reload requested - VERSION 2.0');
    sendResponse({ success: true, message: 'Force reload acknowledged' });
    
    // Force a page reload to get fresh content script
    setTimeout(() => {
      console.log('SpendShield: Reloading page to get fresh content script...');
      window.location.reload();
    }, 500);
    return false; // Don't keep channel open
  }
  
  return false; // Don't keep channel open for unknown messages
});

// Clean up when page unloads
window.addEventListener('beforeunload', () => {
  spendShield.destroy();
});
