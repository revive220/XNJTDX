const { get } = require('../../utils/request')
const util = require('../../utils/util')

const app = getApp()

Page({
  data: {
    userInfo: null,
    role: '',
    todayDate: '',
    mealTime: '',
    greeting: '',
    staffMenus: [
      { id: 'register', name: '留样登记', icon: 'register', color: '#07c160', url: '/pages/staff/register/register' },
      { id: 'query', name: '留样查询', icon: 'query', color: '#1677ff', url: '/pages/staff/query/query' },
      { id: 'history', name: '历史记录', icon: 'history', color: '#ff9900', url: '/pages/staff/history/history' },
      { id: 'production', name: '制作登记', icon: 'production', color: '#00bcd4', url: '/pages/staff/production/production' },
      { id: 'timeout', name: '超时处理', icon: 'timeout', color: '#8b5cf6', url: '/pages/staff/timeout/timeout' },
      { id: 'destroy', name: '留样销毁', icon: 'destroy', color: '#e64340', url: '/pages/staff/destroy/destroy' }
    ],
    dinerMenus: [
      { id: 'scan', name: '扫码追溯', icon: 'scan', color: '#07c160', url: '/pages/diner/scan/scan' },
      { id: 'feedback', name: '投诉反馈', icon: 'feedback', color: '#ff9900', url: '/pages/diner/feedback/feedback' },
      { id: 'track', name: '进度跟踪', icon: 'track', color: '#1677ff', url: '/pages/diner/track/track' }
    ],
    recentRecords: [],
    loadingRecords: false,
    expiringCount: 0,
    overdueCount: 0,
    showExpiringBanner: false
  },

  onShow() {
    this.checkLogin()
  },

  checkLogin() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    if (!token || !userInfo) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    app.globalData.token = token
    app.globalData.userInfo = userInfo
    app.globalData.isLogin = true

    const now = new Date()
    const hour = now.getHours()
    let greeting = '你好'
    if (hour >= 5 && hour < 9) {
      greeting = '早上好'
    } else if (hour < 12) {
      greeting = '上午好'
    } else if (hour < 14) {
      greeting = '中午好'
    } else if (hour < 18) {
      greeting = '下午好'
    } else if (hour < 22) {
      greeting = '晚上好'
    } else {
      greeting = '夜深了'
    }

    this.setData({
      userInfo: userInfo,
      role: userInfo.role || 'STAFF',
      todayDate: util.formatDate(now),
      mealTime: util.getCurrentMealTime(),
      greeting: greeting
    })

    this.loadRecentRecords()
    if ((userInfo.role || 'STAFF') === 'STAFF') {
      this.loadTimeoutReminder()
    }
  },

  loadRecentRecords() {
    this.setData({ loadingRecords: true })
    get('/sample/recent', { limit: 5 }).then(res => {
      const records = res.data || res || []
      const list = Array.isArray(records) ? records : []
      list.forEach(item => {
        item.statusText = util.getStatusText(item.status)
        item.statusClass = util.getStatusClass(item.status)
        if (item.createTime) {
          item.createTimeStr = util.formatDateTime(item.createTime)
        }
        if (item.sampleDate) {
          item.sampleTimeStr = util.formatDateTime(item.sampleDate)
        }
      })
      this.setData({
        recentRecords: list,
        loadingRecords: false
      })
    }).catch(() => {
      this.setData({ loadingRecords: false })
    })
  },

  loadTimeoutReminder() {
    get('/sample/timeout/overview').then(res => {
      const data = res.data || res || {}
      const expiringCount = data.expiringCount || 0
      const overdueCount = data.overdueCount || 0
      this.setData({
        expiringCount: expiringCount,
        overdueCount: overdueCount,
        showExpiringBanner: expiringCount > 0 || overdueCount > 0
      })
    }).catch(() => {
      this.setData({
        expiringCount: 0,
        overdueCount: 0,
        showExpiringBanner: false
      })
    })
  },

  onMenuTap(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.navigateTo({ url: url })
    }
  },

  onRecordTap(e) {
    const id = e.currentTarget.dataset.id
    if (id) {
      wx.navigateTo({
        url: '/pages/staff/query/query?id=' + id
      })
    }
  },

  dismissExpiringBanner() {
    this.setData({ showExpiringBanner: false })
  },

  tapExpiringBanner() {
    wx.navigateTo({
      url: '/pages/staff/timeout/timeout'
    })
  },

  onPullDownRefresh() {
    this.checkLogin()
    wx.stopPullDownRefresh()
  },

  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          app.globalData.token = ''
          app.globalData.userInfo = null
          app.globalData.isLogin = false
          wx.redirectTo({ url: '/pages/login/login' })
        }
      }
    })
  }
})
