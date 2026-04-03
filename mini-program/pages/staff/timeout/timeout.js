const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

function decorateRecord(item, mode) {
  const record = item || {}
  record.expireTimeText = util.formatDateTime(record.expireTime)
  record.statusText = util.getStatusText(record.status)
  record.statusClass = util.getStatusClass(record.status)
  if (mode === 'expiring') {
    const minutes = Math.max(0, Number(record.remainingMinutes || 0))
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    record.timeTip = '剩余 ' + hours + ' 小时 ' + mins + ' 分'
  } else {
    const minutes = Math.max(0, Number(record.overdueMinutes || 0))
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    record.timeTip = '已超时 ' + hours + ' 小时 ' + mins + ' 分'
  }
  return record
}

Page({
  data: {
    activeTab: 'overdue',
    expiringCount: 0,
    overdueCount: 0,
    expiringRecords: [],
    overdueRecords: [],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    this.setData({ loading: true })
    get('/sample/timeout/overview').then(res => {
      const data = res.data || res || {}
      const expiringRecords = (data.expiringRecords || []).map(item => decorateRecord(item, 'expiring'))
      const overdueRecords = (data.overdueRecords || []).map(item => decorateRecord(item, 'overdue'))
      this.setData({
        expiringCount: data.expiringCount || 0,
        overdueCount: data.overdueCount || 0,
        expiringRecords: expiringRecords,
        overdueRecords: overdueRecords,
        loading: false
      })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key })
  },

  goDestroy(e) {
    const sampleNo = e.currentTarget.dataset.sampleno
    if (!sampleNo) return
    wx.navigateTo({
      url: '/pages/staff/destroy/destroy?sampleNo=' + encodeURIComponent(sampleNo)
    })
  },

  goDetail(e) {
    const sampleNo = e.currentTarget.dataset.sampleno
    if (!sampleNo) return
    wx.navigateTo({
      url: '/pages/staff/destroy/destroy?sampleNo=' + encodeURIComponent(sampleNo)
    })
  },

  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  }
})
