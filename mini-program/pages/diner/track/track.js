const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

Page({
  data: {
    feedbackList: [],
    loading: true,
    expandedId: -1,
    sampleDetail: null,
    loadingSample: false
  },

  onLoad() {
    this.loadFeedbackList()
  },

  onShow() {
    this.loadFeedbackList()
  },

  onPullDownRefresh() {
    this.loadFeedbackList(() => {
      wx.stopPullDownRefresh()
    })
  },

  loadFeedbackList(callback) {
    this.setData({ loading: true })
    get('/feedback/my').then(res => {
      const raw = res.data || res || {}
      const list = Array.isArray(raw) ? raw : (raw.records || [])
      const formatted = list.map(item => {
        return {
          ...item,
          typeText: this.getTypeText(item.type),
          typeClass: this.getTypeClass(item.type),
          statusText: this.getStatusText(item.status),
          statusClass: this.getStatusClass(item.status),
          createTimeText: util.formatDateTime(item.createTime),
          imageList: util.normalizeAssetList(item.images),
          timeline: this.buildTimeline(item)
        }
      })
      this.setData({
        feedbackList: formatted,
        loading: false
      })
      if (callback) callback()
    }).catch(() => {
      this.setData({ loading: false })
      if (callback) callback()
    })
  },

  getTypeText(type) {
    const map = {
      COMPLAINT: '投诉',
      SUGGESTION: '建议',
      PRAISE: '表扬'
    }
    return map[type] || type || '未知'
  },

  getTypeClass(type) {
    const map = {
      COMPLAINT: 'type-complaint',
      SUGGESTION: 'type-suggestion',
      PRAISE: 'type-praise'
    }
    return map[type] || 'type-suggestion'
  },

  getStatusText(status) {
    const map = {
      PENDING: '待处理',
      PROCESSING: '处理中',
      RESOLVED: '已处理',
      REJECTED: '已驳回'
    }
    return map[status] || status || '未知'
  },

  getStatusClass(status) {
    const map = {
      PENDING: 'status-pending',
      PROCESSING: 'status-processing',
      RESOLVED: 'status-resolved',
      REJECTED: 'status-rejected'
    }
    return map[status] || 'status-pending'
  },

  buildTimeline(item) {
    const timeline = []
    if (item.createTime) {
      timeline.push({
        time: util.formatDateTime(item.createTime),
        text: '提交反馈',
        done: true
      })
    }
    if (item.processTime) {
      timeline.push({
        time: util.formatDateTime(item.processTime),
        text: '开始处理',
        done: true
      })
    }
    if (item.resolveTime) {
      timeline.push({
        time: util.formatDateTime(item.resolveTime),
        text: item.status === 'REJECTED' ? '已驳回' : '处理完成',
        done: true
      })
    }
    if (item.status === 'PENDING') {
      timeline.push({ time: '', text: '等待处理', done: false })
    } else if (item.status === 'PROCESSING') {
      timeline.push({ time: '', text: '等待处理结果', done: false })
    }
    return timeline
  },

  toggleExpand(e) {
    const id = e.currentTarget.dataset.id
    if (this.data.expandedId === id) {
      this.setData({
        expandedId: -1,
        sampleDetail: null
      })
      return
    }

    this.setData({
      expandedId: id,
      sampleDetail: null
    })
    var item = this.data.feedbackList.find(f => f.id === id)
    if (item && item.sampleId) {
      this.loadSampleDetail(item.sampleId)
    }
  },

  loadSampleDetail(sampleId) {
    this.setData({ loadingSample: true })
    get('/sample/detail/' + sampleId).then(res => {
      var sample = util.normalizeSampleRecord(res.data || res || null)
      if (sample) {
        sample.sampleTimeText = util.formatDateTime(sample.sampleDate || sample.sampleTime || sample.createTime)
        sample.statusText = this.getSampleStatusText(sample.status)
      }
      this.setData({
        sampleDetail: sample,
        loadingSample: false
      })
    }).catch(() => {
      this.setData({
        sampleDetail: null,
        loadingSample: false
      })
    })
  },

  getSampleStatusText(status) {
    var map = {
      NORMAL: '正常保存',
      EXPIRED: '已过期',
      DESTROYED: '已销毁',
      ABNORMAL: '异常'
    }
    return map[status] || status || '未知'
  },

  previewImage(e) {
    const current = util.normalizeAssetUrl(e.currentTarget.dataset.url)
    const urls = util.normalizeAssetList(e.currentTarget.dataset.urls || [])
    if (!current) return
    wx.previewImage({
      current: current,
      urls: urls.length > 0 ? urls : [current]
    })
  }
})
