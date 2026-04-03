const { get, post } = require('../../../utils/request')
const util = require('../../../utils/util')

const app = getApp()

Page({
  data: {
    typeList: ['投诉', '建议', '表扬'],
    typeIndex: -1,
    windowList: [],
    windowIndex: -1,
    dishList: [],
    dishIndex: -1,
    finishedBatchNo: '',
    content: '',
    images: [],
    location: null,
    submitting: false
  },

  onLoad() {
    this.loadWindows()
  },

  loadWindows() {
    get('/window/list').then(res => {
      const list = res.data || res || []
      this.setData({ windowList: list })
    })
  },

  onTypeChange(e) {
    this.setData({ typeIndex: parseInt(e.detail.value) })
  },

  onBatchNoInput(e) {
    this.setData({ finishedBatchNo: e.detail.value })
  },

  onWindowChange(e) {
    const windowIndex = parseInt(e.detail.value)
    this.setData({
      windowIndex: windowIndex,
      dishList: [],
      dishIndex: -1
    })
    const window = this.data.windowList[windowIndex]
    if (window) {
      this.loadDishes(window.id)
    }
  },

  loadDishes(windowId) {
    get('/dish/all', { windowId: windowId }).then(res => {
      const list = res.data || res || []
      this.setData({ dishList: list })
    })
  },

  onDishChange(e) {
    this.setData({ dishIndex: parseInt(e.detail.value) })
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  chooseImage() {
    const remaining = 3 - this.data.images.length
    if (remaining <= 0) {
      wx.showToast({ title: '最多上传3张图片', icon: 'none' })
      return
    }
    wx.chooseImage({
      count: remaining,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = this.data.images.concat(res.tempFilePaths)
        this.setData({ images: newImages })
      }
    })
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url
    wx.previewImage({
      current: url,
      urls: this.data.images
    })
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images
    images.splice(index, 1)
    this.setData({ images: images })
  },

  getLocation() {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          location: {
            latitude: res.latitude,
            longitude: res.longitude
          }
        })
        wx.showToast({ title: '定位成功', icon: 'success' })
      },
      fail: () => {
        wx.showToast({ title: '定位失败，请检查权限', icon: 'none' })
      }
    })
  },

  validate() {
    if (this.data.typeIndex < 0) {
      wx.showToast({ title: '请选择反馈类型', icon: 'none' })
      return false
    }
    if (this.data.windowIndex < 0) {
      wx.showToast({ title: '请选择窗口', icon: 'none' })
      return false
    }
    if (!this.data.content || this.data.content.trim().length < 10) {
      wx.showToast({ title: '内容至少输入10个字符', icon: 'none' })
      return false
    }
    return true
  },

  uploadImages(callback) {
    if (this.data.images.length === 0) {
      callback([])
      return
    }
    const uploadedUrls = []
    let completed = 0
    const total = this.data.images.length

    this.data.images.forEach((filePath) => {
      wx.uploadFile({
        url: app.globalData.baseUrl + '/file/upload',
        filePath: filePath,
        name: 'file',
        header: {
          'Authorization': 'Bearer ' + app.globalData.token
        },
        success: (res) => {
          const data = JSON.parse(res.data)
          uploadedUrls.push(data.data || data.url || data)
        },
        fail: () => {
          uploadedUrls.push('')
        },
        complete: () => {
          completed++
          if (completed === total) {
            callback(uploadedUrls.filter(u => u))
          }
        }
      })
    })
  },

  submitFeedback() {
    if (!this.validate()) return
    if (this.data.submitting) return

    this.setData({ submitting: true })

    this.uploadImages((imageUrls) => {
      const typeMap = ['COMPLAINT', 'SUGGESTION', 'PRAISE']
      const window = this.data.windowList[this.data.windowIndex]
      const dish = this.data.dishIndex >= 0 ? this.data.dishList[this.data.dishIndex] : null

      const params = {
        type: typeMap[this.data.typeIndex],
        windowId: window.id,
        windowName: window.name,
        content: this.data.content.trim(),
        images: imageUrls.join(',')
      }

      if (dish) {
        params.dishId = dish.id
        params.dishName = dish.name
      }

      if (this.data.finishedBatchNo && this.data.finishedBatchNo.trim()) {
        params.finishedBatchNo = this.data.finishedBatchNo.trim()
      }

      if (this.data.location) {
        params.latitude = this.data.location.latitude
        params.longitude = this.data.location.longitude
      }

      post('/feedback', params).then((res) => {
        this.setData({ submitting: false })
        if (res && res.code && res.code !== 200 && res.code !== 0) {
          wx.showToast({ title: res.message || '提交失败', icon: 'none' })
          return
        }
        wx.showToast({ title: '提交成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }).catch(() => {
        this.setData({ submitting: false })
        wx.showToast({ title: '提交失败，请重试', icon: 'none' })
      })
    })
  }
})
