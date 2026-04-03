const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

function decorateSample(item) {
  var sample = util.normalizeSampleRecord(item || {})
  sample.statusText = util.getStatusText(sample.status)
  sample.statusClass = util.getStatusClass(sample.status)
  sample.dateText = util.formatDateTime(sample.sampleDate || sample.sampleTime || sample.createTime)
  return sample
}

Page({
  data: {
    keyword: '',
    filterDate: '',
    windowList: [],
    windowIndex: -1,
    statusList: [
      { value: '', label: '全部状态' },
      { value: 'NORMAL', label: '正常' },
      { value: 'EXPIRED', label: '已过期' },
      { value: 'DESTROYED', label: '已销毁' },
      { value: 'ABNORMAL', label: '异常' }
    ],
    statusIndex: 0,
    sampleList: [],
    pageNum: 1,
    pageSize: 10,
    hasMore: true,
    loading: false,
    showDetail: false,
    detailItem: null,
    showFilter: false
  },

  onLoad: function () {
    this.loadWindows()
    this.loadList(true)
  },

  loadWindows: function () {
    get('/window/list').then(res => {
      var list = res.data || res || []
      list.unshift({ id: '', name: '全部窗口' })
      this.setData({ windowList: list })
    })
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
    if (this.data.windowIndex > 0) {
      params.windowId = this.data.windowList[this.data.windowIndex].id
    }
    if (this.data.statusIndex > 0) {
      params.status = this.data.statusList[this.data.statusIndex].value
    }
    if (this.data.keyword && /^LY/i.test(this.data.keyword.trim())) {
      params.sampleNo = this.data.keyword.trim()
    }

    get('/sample/list', params).then(res => {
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
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  onSearchInput: function (e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch: function () {
    var keyword = (this.data.keyword || '').trim()
    if (/^LY/i.test(keyword)) {
      this.querySampleByNo(keyword)
      return
    }
    this.loadList(true)
  },

  onDateChange: function (e) {
    this.setData({ filterDate: e.detail.value })
    this.loadList(true)
  },

  onWindowChange: function (e) {
    this.setData({ windowIndex: parseInt(e.detail.value, 10) })
    this.loadList(true)
  },

  onStatusChange: function (e) {
    this.setData({ statusIndex: parseInt(e.detail.value, 10) })
    this.loadList(true)
  },

  clearDate: function () {
    this.setData({ filterDate: '' })
    this.loadList(true)
  },

  toggleFilter: function () {
    this.setData({ showFilter: !this.data.showFilter })
  },

  scanCode: function () {
    var that = this
    wx.scanCode({
      scanType: ['qrCode'],
      success: function (res) {
        var content = res.result || ''
        var sampleNo = content
        if (content.indexOf('SAMPLE:') > -1) {
          sampleNo = content.split('SAMPLE:')[1]
        } else if (content.indexOf('sampleNo=') > -1) {
          sampleNo = content.split('sampleNo=')[1].split('&')[0]
        }
        if (!sampleNo) {
          wx.showToast({ title: '无法识别二维码', icon: 'none' })
          return
        }
        that.querySampleByNo(sampleNo)
      },
      fail: function () {
        wx.showToast({ title: '扫码取消', icon: 'none' })
      }
    })
  },

  querySampleByNo: function (sampleNo) {
    wx.showLoading({ title: '查询中...' })
    get('/sample/queryByNo', { sampleNo: sampleNo }).then(res => {
      wx.hideLoading()
      var item = res.data || res
      if (item && item.id) {
        this.setData({
          showDetail: true,
          detailItem: decorateSample(item)
        })
      } else {
        wx.showToast({ title: '未找到留样记录', icon: 'none' })
      }
    }).catch(() => {
      wx.hideLoading()
    })
  },

  onItemTap: function (e) {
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

  onReachBottom: function () {
    this.loadList(false)
  },

  previewImage: function (e) {
    var url = util.normalizeAssetUrl(e.currentTarget.dataset.url)
    if (url) {
      wx.previewImage({ urls: [url] })
    }
  }
})
