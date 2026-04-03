const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

Page({
  data: {
    activeTab: 'RATING',
    tabs: [
      { key: 'RATING', name: '食堂评分' }
    ],
    searchKey: '',
    articleTabs: [
      { key: 'NEWS', name: '新闻' },
      { key: 'KNOWLEDGE', name: '知识' },
      { key: 'NOTICE', name: '公告' }
    ],
    activeArticleTab: 'NEWS',
    articleList: [],
    loading: false,
    showDetail: false,
    currentArticle: null,
    canteenRatings: [],
    loadingRatings: true,
    publicityData: {},
    loadingPublicity: false
  },

  onLoad() {
    this.loadCanteenRatings()
    this.loadArticles()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.loadCanteenRatings()
  },

  onTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeTab: key })
    if (key !== 'RATING' && key !== 'ARTICLE') {
      this.loadPublicityData(key)
    }
  },

  onArticleTabChange(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ activeArticleTab: key })
    this.loadArticles()
  },

  onSearchInput(e) {
    this.setData({ searchKey: e.detail.value })
  },

  onSearch() {
    this.loadArticles()
  },

  loadCanteenRatings() {
    this.setData({ loadingRatings: true })
    get('/canteen-rating/summary').then(res => {
      const raw = res.data || res || []
      const list = Array.isArray(raw) ? raw : []
      const ratings = list.map(item => {
        const avgScore = Number(item.avgScore || 0)
        const starCount = Math.max(0, Math.min(5, Math.round(avgScore)))
        var stars = ''
        for (var i = 0; i < 5; i++) {
          stars += i < starCount ? '\u2605' : '\u2606'
        }
        return {
          canteenName: item.canteenName || '未知食堂',
          avgScore: avgScore,
          scoreText: avgScore > 0 ? avgScore.toFixed(1) : '暂无',
          stars: stars,
          ratingCount: item.ratingCount || 0,
          myScore: item.myScore || 0,
          myContent: item.myContent || '',
          myUpdatedTime: item.myUpdatedTime ? util.formatDateTime(item.myUpdatedTime) : ''
        }
      })
      this.setData({
        canteenRatings: ratings,
        loadingRatings: false
      })
    }).catch(() => {
      this.setData({
        canteenRatings: [],
        loadingRatings: false
      })
    })
  },

  goRate(e) {
    const canteenName = e && e.currentTarget ? (e.currentTarget.dataset.canteen || '') : ''
    const target = canteenName
      ? ('/pages/diner/rate/rate?canteenName=' + encodeURIComponent(canteenName))
      : '/pages/diner/rate/rate'
    wx.navigateTo({ url: target })
  },

  loadPublicityData(type) {
    const key = type || this.data.activeTab
    if (this.data.publicityData[key]) {
      return
    }
    this.setData({ loadingPublicity: true })
    get('/safety-publicity/list', { type: key, pageSize: 50 }).then(res => {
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
        publicityData: { ...this.data.publicityData, [key]: formatted },
        loadingPublicity: false
      })
    }).catch(() => {
      this.setData({ loadingPublicity: false })
    })
  },

  loadArticles() {
    this.setData({ loading: true })
    const params = { type: this.data.activeArticleTab }
    if (this.data.searchKey.trim()) {
      params.keyword = this.data.searchKey.trim()
    }
    get('/article/list', params).then(res => {
      const raw = res.data || res || {}
      const list = Array.isArray(raw) ? raw : (raw.records || [])
      const formatted = list.map(item => {
        return {
          ...item,
          coverImage: util.normalizeAssetUrl(item.coverImage),
          dateText: util.formatDate(item.createTime || item.publishTime),
          excerpt: item.content ? item.content.replace(/<[^>]+>/g, '').substring(0, 80) + '...' : ''
        }
      })
      this.setData({
        articleList: formatted,
        loading: false
      })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  viewArticle(e) {
    const id = e.currentTarget.dataset.id
    const article = this.data.articleList.find(a => a.id === id)
    if (article) {
      this.setData({
        showDetail: true,
        currentArticle: article
      })
    }
  },

  closeDetail() {
    this.setData({
      showDetail: false,
      currentArticle: null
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

  goPublicity() {
    wx.navigateTo({ url: '/pages/diner/publicity/publicity' })
  },

  onPullDownRefresh() {
    this.loadCanteenRatings()
    this.loadArticles()
    this.setData({ publicityData: {} })
    wx.stopPullDownRefresh()
  }
})
