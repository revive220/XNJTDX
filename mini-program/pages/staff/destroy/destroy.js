const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

Page({
  data: {
    searchNo: '',
    sample: null,
    found: false,
    notFound: false,
    canDestroy: false,
    destroyPhoto: '',
    remark: '',
    submitting: false,
    destroySuccess: false
  },

  onLoad: function (options) {
    if (options && options.sampleNo) {
      const sampleNo = decodeURIComponent(options.sampleNo)
      this.setData({ searchNo: sampleNo })
      this.querySample(sampleNo)
    } else if (options && options.id) {
      this.querySampleById(options.id)
    }
  },

  onSearchInput: function (e) {
    this.setData({ searchNo: e.detail.value })
  },

  scanCode: function () {
    wx.scanCode({
      scanType: ['qrCode'],
      success: res => {
        const content = res.result || ''
        let sampleNo = content
        if (content.indexOf('SAMPLE:') > -1) {
          sampleNo = content.split('SAMPLE:')[1]
        } else if (content.indexOf('sampleNo=') > -1) {
          sampleNo = content.split('sampleNo=')[1].split('&')[0]
        }
        if (!sampleNo) {
          wx.showToast({ title: '无法识别二维码', icon: 'none' })
          return
        }
        this.setData({ searchNo: sampleNo })
        this.querySample(sampleNo)
      },
      fail: function () {
        wx.showToast({ title: '扫码取消', icon: 'none' })
      }
    })
  },

  onSearch: function () {
    const no = (this.data.searchNo || '').trim()
    if (!no) {
      wx.showToast({ title: '请输入留样编号', icon: 'none' })
      return
    }
    this.querySample(no)
  },

  querySampleById: function (id) {
    wx.showLoading({ title: '加载中...' })
    get('/sample/detail/' + id).then(res => {
      wx.hideLoading()
      const item = res.data || res
      this.applySample(item)
    }).catch(() => {
      wx.hideLoading()
      this.setData({
        found: false,
        notFound: true
      })
    })
  },

  querySample: function (sampleNo) {
    wx.showLoading({ title: '查询中...' })
    this.setData({
      sample: null,
      found: false,
      notFound: false,
      canDestroy: false,
      destroyPhoto: '',
      remark: '',
      destroySuccess: false
    })
    get('/sample/queryByNo', { sampleNo: sampleNo }).then(res => {
      wx.hideLoading()
      const item = res.data || res
      this.applySample(item)
    }).catch(() => {
      wx.hideLoading()
      this.setData({
        found: false,
        notFound: true
      })
    })
  },

  applySample: function (raw) {
    const item = util.normalizeSampleRecord(raw || {})
    if (item && item.id) {
      item.photo = item.imageUrl
      item.statusText = util.getStatusText(item.status)
      item.statusClass = util.getStatusClass(item.status)
      item.dateText = util.formatDateTime(item.sampleDate || item.sampleTime || item.createTime)
      const canDestroy = item.status === 'NORMAL' || item.status === 'EXPIRED' || item.status === 'ABNORMAL'
      this.setData({
        sample: item,
        found: true,
        notFound: false,
        canDestroy: canDestroy
      })
    } else {
      this.setData({
        found: false,
        notFound: true
      })
    }
  },

  chooseDestroyPhoto: function () {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: res => {
        this.setData({
          destroyPhoto: res.tempFilePaths[0]
        })
      }
    })
  },

  removeDestroyPhoto: function () {
    this.setData({ destroyPhoto: '' })
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value })
  },

  confirmDestroy: function () {
    if (this.data.submitting) return
    if (!this.data.destroyPhoto) {
      wx.showToast({ title: '请拍照记录销毁', icon: 'none' })
      return
    }
    wx.showModal({
      title: '确认销毁',
      content: '确定要销毁此留样吗？此操作不可撤销。',
      confirmColor: '#ee0a24',
      success: res => {
        if (res.confirm) {
          this.submitDestroy()
        }
      }
    })
  },

  submitDestroy: function () {
    this.setData({ submitting: true })
    const app = getApp()
    wx.uploadFile({
      url: app.globalData.baseUrl + '/sample/destroy',
      filePath: this.data.destroyPhoto,
      name: 'destroyImage',
      header: {
        Authorization: 'Bearer ' + app.globalData.token
      },
      formData: {
        sampleId: String(this.data.sample.id),
        remark: this.data.remark
      },
      success: res => {
        const data = JSON.parse(res.data)
        if (data.code === 200 || data.code === 0 || res.statusCode === 200) {
          this.setData({
            destroySuccess: true,
            submitting: false
          })
          wx.showToast({ title: '销毁成功', icon: 'success' })
        } else {
          wx.showToast({ title: data.message || '操作失败', icon: 'none' })
          this.setData({ submitting: false })
        }
      },
      fail: () => {
        wx.showToast({ title: '网络错误，请重试', icon: 'none' })
        this.setData({ submitting: false })
      }
    })
  },

  resetPage: function () {
    this.setData({
      searchNo: '',
      sample: null,
      found: false,
      notFound: false,
      canDestroy: false,
      destroyPhoto: '',
      remark: '',
      submitting: false,
      destroySuccess: false
    })
  },

  previewImage: function (e) {
    const url = util.normalizeAssetUrl(e.currentTarget.dataset.url)
    if (url) {
      wx.previewImage({ urls: [url] })
    }
  }
})
