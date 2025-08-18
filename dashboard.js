// Dashboard JavaScript for SpendShield
class SpendShieldDashboard {
  constructor() {
    this.charts = {};
    this.currentTab = 'overview';
    this.init();
  }

  async init() {
    // Set up event listeners
    this.setupEventListeners();
    
    // Load initial data
    await this.loadDashboardData();
    
    // Load settings
    await this.loadSettings();
    
    // Initialize charts
    this.initializeCharts();
    
    // Set up auto-refresh
    this.setupAutoRefresh();
  }

  setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchTab(btn.dataset.tab);
      });
    });

    // Dark mode toggle
    document.getElementById('darkModeBtn').addEventListener('click', () => {
      this.toggleDarkMode();
    });

    // Export button
    document.getElementById('exportBtn').addEventListener('click', () => {
      this.exportData();
    });

    // Settings
    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      this.saveSettings();
    });

    document.getElementById('clearDataBtn').addEventListener('click', () => {
      this.clearAllData();
    });

    document.getElementById('resetSettingsBtn').addEventListener('click', () => {
      this.resetSettings();
    });

    // Category budget management
    document.getElementById('addCategoryBtn').addEventListener('click', () => {
      this.addCategoryBudget();
    });

    // Date range change
    document.getElementById('dateRangeSelect').addEventListener('change', () => {
      this.loadHistoryData();
    });

    // Export history
    document.getElementById('exportHistoryBtn').addEventListener('click', () => {
      this.exportHistoryToCSV();
    });
  }

  switchTab(tabName) {
    // Update active tab button
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    this.currentTab = tabName;

    // Load tab-specific data
    if (tabName === 'history') {
      this.loadHistoryData();
    } else if (tabName === 'analytics') {
      this.updateAnalyticsCharts();
    }
  }

  async loadDashboardData() {
    try {
      // Load budget info
      const budgetInfo = await chrome.runtime.sendMessage({ type: 'GET_BUDGET_INFO' });
      this.updateOverview(budgetInfo);

      // Load spending history
      const history = await chrome.runtime.sendMessage({ type: 'GET_SPENDING_HISTORY' });
      this.updateRecentPurchases(history);
      this.updatePriceAlerts();

      // Load cart data
      const cartData = await chrome.storage.local.get('cartData');
      this.updateCartSummary(cartData.cartData || {});

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }

  updateOverview(budgetInfo) {
    // Update budget stats
    document.getElementById('totalBudget').textContent = `$${budgetInfo.overallBudget.toFixed(2)}`;
    document.getElementById('totalSpent').textContent = `$${budgetInfo.currentTotal.toFixed(2)}`;
    document.getElementById('totalRemaining').textContent = `$${budgetInfo.remaining.toFixed(2)}`;

    // Update progress bar
    const percentage = (budgetInfo.currentTotal / budgetInfo.overallBudget) * 100;
    const progressFill = document.getElementById('overviewProgress');
    const progressText = document.getElementById('progressText');
    
    progressFill.style.width = `${Math.min(percentage, 100)}%`;
    progressText.textContent = `${percentage.toFixed(1)}%`;

    // Update progress bar color
    progressFill.classList.remove('warning', 'danger');
    if (percentage >= 100) {
      progressFill.classList.add('danger');
    } else if (percentage >= 80) {
      progressFill.classList.add('warning');
    }

    // Update category chart
    this.updateCategoryChart(budgetInfo.categoryBudgets);
  }

  updateCategoryChart(categoryBudgets) {
    if (this.charts.categoryChart) {
      this.charts.categoryChart.destroy();
    }

    const ctx = document.getElementById('categoryChart').getContext('2d');
    const labels = Object.keys(categoryBudgets);
    const data = Object.values(categoryBudgets);

    this.charts.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'
          ],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        }
      }
    });
  }

  updateRecentPurchases(history) {
    const container = document.getElementById('recentPurchases');
    container.innerHTML = '';

    if (history.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 1rem;">No recent purchases</p>';
      return;
    }

    // Show last 5 purchases
    const recent = history.slice(-5).reverse();
    
    recent.forEach(purchase => {
      const item = document.createElement('div');
      item.className = 'purchase-item';
      
      const date = new Date(purchase.timestamp).toLocaleDateString();
      
      item.innerHTML = `
        <div class="item-info">
          <div class="item-name">${purchase.name}</div>
          <div class="item-details">${date} • ${purchase.site}</div>
        </div>
        <div class="item-price">$${purchase.price.toFixed(2)}</div>
      `;

      container.appendChild(item);
    });
  }

  updatePriceAlerts() {
    const container = document.getElementById('priceAlerts');
    container.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 1rem;">No price alerts</p>';
    
    // TODO: Implement price alerts from storage
  }

  updateCartSummary(cartData) {
    // This would show current cart items across all sites
    // Implementation depends on how you want to display this
  }

  async loadHistoryData() {
    try {
      const history = await chrome.runtime.sendMessage({ type: 'GET_SPENDING_HISTORY' });
      const dateRange = parseInt(document.getElementById('dateRangeSelect').value);
      
      const filteredHistory = this.filterHistoryByDate(history, dateRange);
      this.displayHistoryTable(filteredHistory);
      
    } catch (error) {
      console.error('Error loading history data:', error);
    }
  }

  filterHistoryByDate(history, days) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return history.filter(item => {
      return new Date(item.timestamp) >= cutoffDate;
    });
  }

  displayHistoryTable(history) {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';

    if (history.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #6b7280;">No purchases found for selected date range</td></tr>';
      return;
    }

    history.forEach(purchase => {
      const row = document.createElement('tr');
      const date = new Date(purchase.timestamp).toLocaleDateString();
      
      row.innerHTML = `
        <td>${date}</td>
        <td>${purchase.name}</td>
        <td>${purchase.category || 'Unknown'}</td>
        <td>${purchase.site}</td>
        <td>$${purchase.price.toFixed(2)}</td>
        <td>
          <button class="btn secondary" onclick="dashboard.deletePurchase('${purchase.timestamp}')">Delete</button>
        </td>
      `;

      tbody.appendChild(row);
    });
  }

  async deletePurchase(timestamp) {
    if (confirm('Are you sure you want to delete this purchase?')) {
      try {
        // Remove from history
        const history = await chrome.runtime.sendMessage({ type: 'GET_SPENDING_HISTORY' });
        const filteredHistory = history.filter(item => item.timestamp !== parseInt(timestamp));
        
        await chrome.storage.local.set({ spendingHistory: filteredHistory });
        
        // Reload data
        await this.loadDashboardData();
        this.loadHistoryData();
        
      } catch (error) {
        console.error('Error deleting purchase:', error);
      }
    }
  }

  initializeCharts() {
    // Initialize all charts
    this.initializeTrendsChart();
    this.initializeCategoryAnalysisChart();
    this.initializeSiteComparisonChart();
    this.initializeBudgetPerformanceChart();
  }

  initializeTrendsChart() {
    const ctx = document.getElementById('trendsChart').getContext('2d');
    
    this.charts.trendsChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [{
          label: 'Monthly Spending',
          data: [0, 0, 0, 0, 0, 0],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          },
          x: {
            ticks: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        }
      }
    });
  }

  initializeCategoryAnalysisChart() {
    const ctx = document.getElementById('categoryAnalysisChart').getContext('2d');
    
    this.charts.categoryAnalysisChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Electronics', 'Clothing', 'Home & Garden', 'Books', 'Sports', 'Other'],
        datasets: [{
          label: 'Spending by Category',
          data: [0, 0, 0, 0, 0, 0],
          backgroundColor: [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          },
          x: {
            ticks: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        }
      }
    });
  }

  initializeSiteComparisonChart() {
    const ctx = document.getElementById('siteComparisonChart').getContext('2d');
    
    this.charts.siteComparisonChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['Amazon', 'eBay', 'Walmart', 'Best Buy', 'Target'],
        datasets: [{
          label: 'Spending by Site',
          data: [0, 0, 0, 0, 0],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          pointBackgroundColor: '#3b82f6'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        },
        scales: {
          r: {
            beginAtZero: true,
            ticks: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        }
      }
    });
  }

  initializeBudgetPerformanceChart() {
    const ctx = document.getElementById('budgetPerformanceChart').getContext('2d');
    
    this.charts.budgetPerformanceChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Under Budget', 'Near Limit', 'Over Budget'],
        datasets: [{
          data: [70, 20, 10],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: document.body.classList.contains('dark-mode') ? '#f1f5f9' : '#1e293b'
            }
          }
        }
      }
    });
  }

  updateAnalyticsCharts() {
    // Update charts with real data
    // This would analyze spending history and update chart data
  }

  async loadSettings() {
    try {
      const settings = await chrome.storage.sync.get([
        'overallBudget', 'categoryBudgets', 'notifications', 'darkMode'
      ]);

      // Populate settings form
      if (settings.overallBudget) {
        document.getElementById('overallBudgetInput').value = settings.overallBudget;
      }

      if (settings.categoryBudgets) {
        this.populateCategoryBudgets(settings.categoryBudgets);
      }

      if (settings.notifications) {
        document.getElementById('notificationsEnabled').checked = settings.notifications.enabled !== false;
        if (settings.notifications.threshold) {
          document.getElementById('notificationThreshold').value = settings.notifications.threshold;
        }
        document.getElementById('priceDropAlerts').checked = settings.notifications.priceDrops !== false;
      }

      if (settings.darkMode) {
        document.getElementById('darkModeToggle').checked = settings.darkMode;
        this.applyDarkMode(settings.darkMode);
      }

    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  populateCategoryBudgets(categoryBudgets) {
    const container = document.getElementById('categoryBudgetInputs');
    container.innerHTML = '';

    for (const [category, budget] of Object.entries(categoryBudgets)) {
      this.addCategoryBudgetInput(category, budget);
    }
  }

  addCategoryBudgetInput(category = '', budget = 0) {
    const container = document.getElementById('categoryBudgetInputs');
    
    const div = document.createElement('div');
    div.className = 'category-budget-input';
    div.innerHTML = `
      <input type="text" placeholder="Category name" value="${category}">
      <input type="number" placeholder="Budget" value="${budget}" min="0" step="0.01">
      <button onclick="this.parentElement.remove()">Remove</button>
    `;

    container.appendChild(div);
  }

  async saveSettings() {
    try {
      // Collect category budgets
      const categoryInputs = document.querySelectorAll('.category-budget-input');
      const categoryBudgets = {};
      
      categoryInputs.forEach(input => {
        const category = input.querySelector('input[type="text"]').value.trim();
        const budget = parseFloat(input.querySelector('input[type="number"]').value);
        
        if (category && budget > 0) {
          categoryBudgets[category] = budget;
        }
      });

      const settings = {
        overallBudget: parseFloat(document.getElementById('overallBudgetInput').value),
        categoryBudgets: categoryBudgets,
        notifications: {
          enabled: document.getElementById('notificationsEnabled').checked,
          threshold: parseInt(document.getElementById('notificationThreshold').value),
          priceDrops: document.getElementById('priceDropAlerts').checked
        },
        darkMode: document.getElementById('darkModeToggle').checked
      };

      await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        settings: settings
      });

      // Apply dark mode
      this.applyDarkMode(settings.darkMode);

      // Reload dashboard data
      await this.loadDashboardData();

      alert('Settings saved successfully!');

    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error saving settings. Please try again.');
    }
  }

  applyDarkMode(enabled) {
    if (enabled) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }

  toggleDarkMode() {
    const isDark = document.body.classList.contains('dark-mode');
    this.applyDarkMode(!isDark);
    
    // Update button text
    const btn = document.getElementById('darkModeBtn');
    btn.textContent = isDark ? '🌙' : '☀️';
  }

  async clearAllData() {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      try {
        await chrome.storage.local.clear();
        await chrome.storage.sync.clear();
        
        alert('All data has been cleared.');
        location.reload();
        
      } catch (error) {
        console.error('Error clearing data:', error);
        alert('Error clearing data. Please try again.');
      }
    }
  }

  async resetSettings() {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      try {
        // Reset to default settings
        const defaultSettings = {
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
        };

        await chrome.runtime.sendMessage({
          type: 'UPDATE_SETTINGS',
          settings: defaultSettings
        });

        // Reload settings
        await this.loadSettings();
        
        alert('Settings have been reset to defaults.');

      } catch (error) {
        console.error('Error resetting settings:', error);
        alert('Error resetting settings. Please try again.');
      }
    }
  }

  exportData() {
    // Export all data to JSON
    chrome.storage.local.get(null, (data) => {
      const dataStr = JSON.stringify(data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dataBlob);
      link.download = 'spendshield-data.json';
      link.click();
    });
  }

  exportHistoryToCSV() {
    chrome.runtime.sendMessage({ type: 'GET_SPENDING_HISTORY' }, (history) => {
      if (!history || history.length === 0) {
        alert('No history data to export.');
        return;
      }

      const csvContent = this.convertToCSV(history);
      const blob = new Blob([csvContent], { type: 'text/csv' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'spendshield-history.csv';
      link.click();
    });
  }

  convertToCSV(data) {
    const headers = ['Date', 'Item', 'Category', 'Site', 'Price'];
    const csvRows = [headers.join(',')];

    data.forEach(item => {
      const date = new Date(item.timestamp).toLocaleDateString();
      const row = [
        date,
        `"${item.name}"`,
        item.category || 'Unknown',
        item.site,
        item.price
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  }

  setupAutoRefresh() {
    // Refresh data every 5 minutes
    setInterval(async () => {
      if (this.currentTab === 'overview') {
        await this.loadDashboardData();
      }
    }, 300000);
  }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.dashboard = new SpendShieldDashboard();
});
