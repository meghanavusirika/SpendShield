# 🛡️ SpendShield - Smart Budget Tracking Chrome Extension

SpendShield is a powerful Chrome extension that helps you track your spending across multiple shopping sites in real-time, set budget limits, and get smart alerts to prevent overspending.

## ✨ Features

### 🛒 Multi-Site Budget Tracking
- **Supported Sites**: Amazon, eBay, Walmart, Best Buy, Target, Costco, Home Depot, Lowe's
- **Real-time Detection**: Automatically detects cart totals and item prices
- **Cross-Tab Sync**: Tracks totals across all open shopping tabs
- **Smart Categorization**: Auto-categorizes products for better budget management

### 💰 Custom Budget Management
- **Overall Budget**: Set your total spending limit
- **Category Budgets**: Allocate specific amounts to different product categories
- **Real-time Monitoring**: See exactly how much you've spent vs. remaining
- **Visual Progress Bars**: Color-coded indicators (green → orange → red)

### 🔔 Smart Notifications
- **Budget Alerts**: Get notified when approaching or exceeding limits
- **Threshold Warnings**: Customizable alert percentages (default: 80%)
- **Price Drop Alerts**: Track products and get notified of price decreases
- **Badge Updates**: Extension icon shows remaining budget at a glance

### 📊 Comprehensive Analytics
- **Spending History**: Complete record of all purchases and cart items
- **Category Breakdown**: Visual charts showing spending by category
- **Trend Analysis**: Track spending patterns over time
- **Site Comparison**: Compare spending across different shopping sites
- **Export Options**: Download data as CSV or JSON for record keeping

### 🎨 Modern User Interface
- **Clean Popup**: Quick budget overview and cart summary
- **Full Dashboard**: Comprehensive analytics and settings management
- **Dark Mode**: Eye-friendly dark theme option
- **Responsive Design**: Works perfectly on all screen sizes
- **Cross-Device Sync**: Settings sync across all your Chrome installations

## 🚀 Installation

### Method 1: Load as Unpacked Extension (Recommended for Development)

1. **Download the Extension**
   ```bash
   git clone https://github.com/yourusername/SpendShield.git
   cd SpendShield
   ```

2. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Or go to Chrome Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top right

4. **Load Extension**
   - Click "Load unpacked"
   - Select the `SpendShield` folder
   - The extension should now appear in your extensions list

5. **Pin the Extension**
   - Click the puzzle piece icon in Chrome's toolbar
   - Find SpendShield and click the pin icon

### Method 2: Install from Chrome Web Store (Coming Soon)

Once published, you'll be able to install directly from the Chrome Web Store.

## 📖 Usage Guide

### Getting Started

1. **First Launch**
   - Click the SpendShield icon in your toolbar
   - Set your overall budget (default: $1000)
   - Customize category budgets as needed
   - Enable notifications for budget alerts

2. **Shopping with SpendShield**
   - Visit any supported shopping site
   - The extension automatically detects prices and cart totals
   - Your budget is updated in real-time across all tabs
   - Get notifications when approaching budget limits

3. **Managing Your Budget**
   - Click the extension icon for quick overview
   - Use "Open Dashboard" for detailed analytics
   - Export data for personal finance tracking
   - Adjust settings anytime from the dashboard

### Dashboard Features

#### Overview Tab
- **Budget Summary**: Total budget, spent amount, remaining balance
- **Progress Visualization**: Color-coded progress bar
- **Category Breakdown**: Doughnut chart of budget allocation
- **Recent Purchases**: Last 5 items added to cart
- **Price Alerts**: Active price drop notifications

#### History Tab
- **Filtered View**: Choose date ranges (7 days to 1 year)
- **Detailed Table**: Date, item, category, site, price
- **Actions**: Delete individual purchases
- **Export**: Download as CSV for external analysis

#### Analytics Tab
- **Spending Trends**: Line chart of spending over time
- **Category Analysis**: Bar chart of spending by category
- **Site Comparison**: Radar chart of spending by shopping site
- **Budget Performance**: Doughnut chart of budget adherence

#### Settings Tab
- **Budget Configuration**: Overall and category budgets
- **Notification Preferences**: Alerts and thresholds
- **Display Options**: Dark mode and currency
- **Data Management**: Clear data and reset settings

## ⚙️ Configuration

### Budget Settings
```javascript
// Example budget configuration
{
  "overallBudget": 1000,
  "categoryBudgets": {
    "Electronics": 300,
    "Clothing": 150,
    "Home & Garden": 200,
    "Books": 50,
    "Sports": 100,
    "Other": 200
  }
}
```

### Notification Settings
```javascript
{
  "notifications": {
    "enabled": true,
    "threshold": 80,        // Alert at 80% of budget
    "priceDrops": true      // Enable price drop alerts
  }
}
```

### Supported Shopping Sites
The extension automatically works on these domains:
- `amazon.com` - Amazon shopping
- `ebay.com` - eBay auctions and shopping
- `walmart.com` - Walmart online store
- `bestbuy.com` - Best Buy electronics
- `target.com` - Target retail
- `costco.com` - Costco wholesale
- `homedepot.com` - Home Depot home improvement
- `lowes.com` - Lowe's home improvement

## 🔧 Technical Details

### Architecture
- **Manifest V3**: Modern Chrome extension architecture
- **Service Worker**: Background processing and cross-tab communication
- **Content Scripts**: Price detection and cart monitoring
- **Storage APIs**: Chrome storage for data persistence
- **Chrome Sync**: Settings synchronization across devices

### Data Storage
- **Local Storage**: Cart data, spending history, product tracking
- **Sync Storage**: User preferences, budgets, notification settings
- **IndexedDB**: Large datasets and historical records

### Security Features
- **No External Servers**: All data stays on your device
- **Limited Permissions**: Only necessary Chrome APIs
- **Privacy First**: No tracking or data collection
- **Local Processing**: All calculations done locally

## 🐛 Troubleshooting

### Common Issues

1. **Extension Not Detecting Prices**
   - Ensure you're on a supported shopping site
   - Refresh the page if prices don't appear
   - Check that the extension is enabled
   - Verify site permissions in extension settings

2. **Budget Not Updating**
   - Check if multiple tabs are open
   - Refresh the extension popup
   - Verify storage permissions
   - Check browser console for errors

3. **Notifications Not Working**
   - Ensure notifications are enabled in Chrome
   - Check extension notification settings
   - Verify Chrome notification permissions
   - Restart the browser if needed

4. **Data Not Syncing**
   - Check Chrome sync status
   - Verify you're signed into Chrome
   - Check internet connection
   - Wait a few minutes for sync to complete

### Debug Mode
Enable debug logging by:
1. Right-click the extension icon
2. Select "Inspect popup"
3. Check the console for detailed logs

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork the Repository**
2. **Create a Feature Branch**: `git checkout -b feature/amazing-feature`
3. **Make Your Changes**
4. **Test Thoroughly**: Ensure all features work correctly
5. **Submit a Pull Request**: Describe your changes clearly

### Development Setup
```bash
# Clone the repository
git clone https://github.com/yourusername/SpendShield.git

# Install dependencies (if any)
npm install

# Load in Chrome for development
# Follow the installation instructions above
```

### Code Style
- Use ES6+ JavaScript features
- Follow Chrome extension best practices
- Maintain consistent code formatting
- Add comments for complex logic
- Include error handling

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Chrome Extensions Team**: For the excellent extension platform
- **Chart.js**: For beautiful data visualization
- **Open Source Community**: For inspiration and best practices

## 📞 Support

- **GitHub Issues**: Report bugs and request features
- **Documentation**: Check this README and code comments
- **Community**: Join discussions in GitHub Discussions

## 🔮 Roadmap

### Upcoming Features
- [ ] **Mobile App**: Companion app for iOS/Android
- [ ] **AI Insights**: Smart spending recommendations
- [ ] **Receipt Scanning**: OCR for physical receipts
- [ ] **Budget Templates**: Pre-configured budget categories
- [ ] **Social Features**: Share budgets with family members
- [ ] **Investment Tracking**: Portfolio and investment monitoring

### Version History
- **v1.0.0**: Initial release with core features
- **v1.1.0**: Enhanced analytics and reporting
- **v1.2.0**: Mobile optimization and sync improvements
- **v2.0.0**: AI-powered insights and recommendations

---

**Made with ❤️ for smart shoppers everywhere**

*SpendShield - Your financial guardian in the digital shopping world*
