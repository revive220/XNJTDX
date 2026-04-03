const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

function decorateSample(item) {
  var sample = util.normalizeSampleRecord(item || {})
  sample.statusText = util.getStatusText(sample.status)
  sample.statusClass = util.getStatusClass(sample.status)
  sample.dateText = util.formatDateTime(sample.sampleDate || sample.sampleTime || sample.createTime)
  sample.dateShort = util.formatDate(sample.sampleDate || sample.sampleTime || sample.createTime)
  return sample
}

Page({
  data: {
    filterDate: '',
    sampleList: [],
    pageNum: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    showDetail: false,
    detailItem: null
  },

  onLoad: function () {
    this.loadList(true)
  },

  onShow: function () {
    this.loadList(true)
  },

  onPullDownRefresh: function () {
    this.loadList(true)
  },

  onReachBottom: function () {
    this.loadList(false)
  },

  loadList: function (reset) {
    if (this.data.loading) return
    if (!reset && !this.data.hasMore) return

    var pageNum = reset ? 1 : this.data.pageNum
    this.setData({ loading: true })

    var params = {
      pageNum: pageNum,
      pageSize: this.data.pageSize
    }
    if (this.data.filterDate) {
      params.startDate = this.data.filterDate
      params.endDate = this.data.filterDate
    }

    get('/sample/my', params).then(res => {
      var result = res.data || res || {}
      var list = result.records || result.list || result || []
      var total = result.total || 0
      list = list.map(decorateSample)
      this.setData({
        sampleList: reset ? list : this.data.sampleList.concat(list),
        pageNum: pageNum + 1,
        hasMore: (reset ? list.length : this.data.sampleList.length + list.length) < total,
        loading: false
      })
      wx.stopPullDownRefresh()
    }).catch(() => {
      this.setData({ loading: false })
      wx.stopPullDownRefresh()
    })
  },

  onDateChange: function (e) {
    this.setData({ filterDate: e.detail.value })
    this.loadList(true)
  },

  clearDate: function () {
    this.setData({ filterDate: '' })
    this.loadList(true)
  },

  onCardTap: function (e) {
    var index = e.currentTarget.dataset.index
    var item = this.data.sampleList[index]
    if (!item || !item.id) return
    wx.showLoading({ title: '加载中...' })
    get('/sample/detail/' + item.id).then(res => {
      wx.hideLoading()
      var detail = res.data || res
      this.setData({
        showDetail: true,
        detailItem: decorateSample(detail)
      })
    }).catch(() => {
      wx.hideLoading()
    })
  },

  closeDetail: function () {
    this.setData({
      showDetail: false,
      detailItem: null
    })
  },

  preventBubble: function () {},

  previewImage: function (e) {
    var url = util.normalizeAssetUrl(e.currentTarget.dataset.url)
    if (url) {
      wx.previewImage({ urls: [url] })
    }
  }
})
