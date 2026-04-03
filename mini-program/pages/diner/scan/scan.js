const { get } = require('../../../utils/request')
const util = require('../../../utils/util')

Page({
  data: {
    inputCode: '',
    loading: false,
    traceData: null,
    errorMsg: '',
    typeLabels: {
      'RAW_BATCH_NO': '原料批次',
      'FINISHED_BATCH_NO': '成品批次',
      'SAMPLE_NO': '留样编号'
    }
  },

  onScanCode() {
    wx.scanCode({
      scanType: ['qrCode'],
      success: (res) => {
        let code = res.result
        code = this.parseScanResult(code)
        this.setData({ inputCode: code })
        this.doTraceBySampleNo(code)
      },
      fail: (err) => {
        if (err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '扫码失败', icon: 'none' })
        }
      }
    })
  },

  parseScanResult(code) {
    if (!code) return ''
    if (code.startsWith('SAMPLE:')) {
      return code.substring(7)
    }
    if (code.startsWith('sampleNo=')) {
      const match = code.match(/sampleNo=([^&]+)/)
      if (match) {
        return match[1]
      }
    }
    return code
  },

  onInputChange(e) {
    this.setData({ inputCode: e.detail.value })
  },

  onSubmit() {
    const code = this.data.inputCode.trim()
    if (!code) {
      wx.showToast({ title: '请输入留样编号或成品批次号', icon: 'none' })
      return
    }
    if (code.startsWith('LY')) {
      this.doTraceBySampleNo(code)
    } else {
      this.doTraceByFinishedBatchNo(code)
    }
  },

  doTraceBySampleNo(sampleNo) {
    this.setData({ loading: true, traceData: null, errorMsg: '' })
    get('/trace/query', { type: 'SAMPLE_NO', keyword: sampleNo }).then(res => {
      const data = res.data || res || {}
      if (data.code && data.code !== 200 && data.code !== 0) {
        this.setData({
          loading: false,
          errorMsg: data.message || '未找到相关追溯信息'
        })
        return
      }
      this.formatTraceData(data)
      this.setData({ loading: false, traceData: data })
    }).catch(() => {
      this.setData({
        loading: false,
        errorMsg: '查询失败，请稍后重试'
      })
    })
  },

  doTraceByFinishedBatchNo(batchNo) {
    this.setData({ loading: true, traceData: null, errorMsg: '' })
    get('/trace/query', { type: 'FINISHED_BATCH_NO', keyword: batchNo }).then(res => {
      const data = res.data || res || {}
      if (data.code && data.code !== 200 && data.code !== 0) {
        this.setData({
          loading: false,
          errorMsg: data.message || '未找到相关追溯信息'
        })
        return
      }
      this.formatTraceData(data)
      this.setData({ loading: false, traceData: data })
    }).catch(() => {
      this.setData({
        loading: false,
        errorMsg: '查询失败，请稍后重试'
      })
    })
  },

  formatTraceData(data) {
    if (data.rawBatches) {
      data.rawBatches.forEach(item => {
        item.productionDateStr = util.formatDate(item.productionDate)
        item.expiryDateStr = util.formatDate(item.expiryDate)
        if (item.qualificationFiles) {
          item.qualificationFilesList = item.qualificationFiles.split(',').filter(f => f)
        } else {
          item.qualificationFilesList = []
        }
      })
    }
    if (data.productions) {
      data.productions.forEach(item => {
        item.productionTimeStr = util.formatDateTime(item.productionTime)
      })
    }
    if (data.samples) {
      data.samples.forEach(item => {
        item.sampleDateStr = util.formatDateTime(item.sampleDate)
        item.statusText = util.getStatusText(item.status)
        item.statusClass = util.getStatusClass(item.status)
      })
    }
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url
    const urls = e.currentTarget.dataset.urls || [url]
    const fullUrls = urls.map(u => util.normalizeAssetUrl(u))
    wx.previewImage({
      current: util.normalizeAssetUrl(url),
      urls: fullUrls
    })
  },

  onReset() {
    this.setData({
      inputCode: '',
      traceData: null,
      errorMsg: ''
    })
  }
})
