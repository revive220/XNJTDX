const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

Page({
  data: {
    activeTab: 'LICENSE',
    activeTabName: '营业资质',
    tabs: [
      { key: 'LICENSE', name: '营业资质', icon: '📋' },
      { key: 'HEALTH_CERT', name: '健康证', icon: '🏥' },
      { key: 'DISINFECTION', name: '消毒记录', icon: '🧹' },
      { key: 'MORNING_CHECK', name: '晨检记录', icon: '📝' },
      { key: 'INSPECTION', name: '巡检结果', icon: '🔍' },
      { key: 'SPOT_CHECK', name: '抽检结果', icon: '📊' }
    ],
    publicityData: {},
    loading: false,
    selectedWindowId: '',
    selectedWindowIndex: -1,
    windows: []
  },

  onLoad(options) {
    if (options.type) {
      this.setData({ activeTab: options.type })
    }
    this.loadWindows()
    this.loadPublicityData()
  },

  loadWindows() {
    get('/window/list').then(res => {
      this.setData({ windows: res || [] })
    })
  },

  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    const tab = this.data.tabs.find(t => t.key === key)
    this.setData({ 
      activeTab: key,
      activeTabName: tab ? tab.name : ''
    })
    this.loadPublicityData()
  },

  onWindowFilter(e) {
    const index = parseInt(e.detail.value)
    const window = this.data.windows[index]
    this.setData({ 
      selectedWindowIndex: index,
      selectedWindowId: window ? window.id : '',
      publicityData: {}
    })
    this.loadPublicityData()
  },

  loadPublicityData() {
    const type = this.data.activeTab
    const windowId = this.data.selectedWindowId
    
    this.setData({ loading: true })
    
    const params = { type: type, pageSize: 100 }
    if (windowId) {
      params.windowId = windowId
    }
    
    get('/safety-publicity/list', params).then(res => {
      const raw = res.data || res || {}
      const list = Array.isArray(raw) ? raw : (raw.records || [])
      const formatted = list.map(item => {
        const files = item.fileUrls ? item.fileUrls.split(',').filter(f => f) : []
        return {
          ...item,
          fileList: files,
          validDateStr: item.validStartDate && item.validEndDate 
            ? (util.formatDate(item.validStartDate) + ' 至 ' + util.formatDate(item.validEndDate))
            : (item.validEndDate ? '有效期至 ' + util.formatDate(item.validEndDate) : ''),
          createTimeStr: util.formatDate(item.createTime)
        }
      })
      
      this.setData({
        publicityData: { ...this.data.publicityData, [type]: formatted },
        loading: false
      })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url
    const urls = e.currentTarget.dataset.urls || [url]
    wx.previewImage({
      current: url,
      urls: urls
    })
  },

  onPullDownRefresh() {
    this.setData({ publicityData: {} })
    this.loadPublicityData()
    wx.stopPullDownRefresh()
  }
})
