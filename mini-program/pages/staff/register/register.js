const { get } = require('../../../utils/request')

Page({
  data: {
    currentStep: 1,
    totalSteps: 3,
    windowList: [],
    windowIndex: -1,
    mealTimeList: [],
    mealTimeIndex: -1,
    dishList: [],
    dishIndex: -1,
    productionList: [],
    productionIndex: -1,
    defaultRule: null,
    weight: '',
    temperature: '',
    photo: '',
    remark: '',
    latitude: '',
    longitude: '',
    locationStatus: '',
    locationText: '',
    locationDistance: '',
    submitting: false,
    submitSuccess: false,
    qrCode: ''
  },

  onLoad: function () {
    this.loadWindows()
    this.loadMealTimes()
    this.loadDefaultRule()
  },

  loadWindows: function () {
    get('/window/list').then(res => {
      const list = res.data || res || []
      this.setData({ windowList: list })
    })
  },

  loadMealTimes: function () {
    get('/mealtime/list').then(res => {
      const list = res.data || res || []
      this.setData({ mealTimeList: list })
    })
  },

  loadDefaultRule: function () {
    get('/rule/default').then(res => {
      const rule = res.data || res || null
      this.setData({ defaultRule: rule })
    }).catch(() => {})
  },

  loadDishes: function (windowId) {
    get('/dish/all', { windowId }).then(res => {
      const list = res.data || res || []
      this.setData({
        dishList: Array.isArray(list) ? list : [],
        dishIndex: -1,
        productionList: [],
        productionIndex: -1
      })
    })
  },

  loadProductions: function (windowId, dishId, mealTimeId) {
    get('/production/all', { windowId, dishId, mealTimeId }).then(res => {
      const list = res.data || res || []
      this.setData({
        productionList: Array.isArray(list) ? list : [],
        productionIndex: -1
      })
    }).catch(() => {
      this.setData({
        productionList: [],
        productionIndex: -1
      })
    })
  },

  tryLoadProductionsBySelections: function () {
    const windowItem = this.getSelectedWindow()
    const mealTimeItem = this.getSelectedMealTime()
    const dishItem = this.getSelectedDish()

    if (!windowItem || !mealTimeItem || !dishItem) {
      this.setData({
        productionList: [],
        productionIndex: -1
      })
      return
    }

    this.loadProductions(windowItem.id, dishItem.id, mealTimeItem.id)
  },

  onWindowChange: function (e) {
    const index = parseInt(e.detail.value, 10)
    this.setData({
      windowIndex: index,
      dishList: [],
      dishIndex: -1,
      productionList: [],
      productionIndex: -1,
      locationStatus: '',
      locationText: '',
      locationDistance: ''
    })
    if (index >= 0) {
      this.loadDishes(this.data.windowList[index].id)
    }
  },

  onMealTimeChange: function (e) {
    this.setData({ mealTimeIndex: parseInt(e.detail.value, 10) })
    this.tryLoadProductionsBySelections()
  },

  onDishChange: function (e) {
    const dishIndex = parseInt(e.detail.value, 10)
    this.setData({
      dishIndex: dishIndex,
      productionList: [],
      productionIndex: -1
    })
    this.tryLoadProductionsBySelections()
  },

  onProductionChange: function (e) {
    this.setData({ productionIndex: parseInt(e.detail.value, 10) })
  },

  onWeightInput: function (e) {
    this.setData({ weight: e.detail.value })
  },

  onTemperatureInput: function (e) {
    this.setData({ temperature: e.detail.value })
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value })
  },

  choosePhoto: function () {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: res => {
        this.setData({ photo: res.tempFilePaths[0] })
      }
    })
  },

  removePhoto: function () {
    this.setData({ photo: '' })
  },

  calculateDistance: function (lat1, lon1, lat2, lon2) {
    const toRad = deg => deg * Math.PI / 180
    const dLat = toRad(lat2 - lat1)
    const dLon = toRad(lon2 - lon1)
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return 6371000 * c
  },

  getFenceRadius: function () {
    const rule = this.data.defaultRule || {}
    return parseInt(rule.fenceRadius, 10) || 200
  },

  getLocation: function () {
    const selectedWindow = this.getSelectedWindow()
    const fenceRadius = this.getFenceRadius()

    return new Promise(resolve => {
      wx.getLocation({
        type: 'gcj02',
        success: res => {
          const userLat = res.latitude
          const userLon = res.longitude
          this.setData({
            latitude: userLat,
            longitude: userLon
          })

          if (!selectedWindow || !selectedWindow.latitude || !selectedWindow.longitude) {
            this.setData({
              locationStatus: 'pass',
              locationText: '定位成功，当前窗口未配置围栏坐标。',
              locationDistance: ''
            })
            resolve(true)
            return
          }

          const windowLat = parseFloat(selectedWindow.latitude)
          const windowLon = parseFloat(selectedWindow.longitude)
          const distance = this.calculateDistance(userLat, userLon, windowLat, windowLon)
          const rounded = Math.round(distance)

          if (distance <= fenceRadius) {
            this.setData({
              locationStatus: 'pass',
              locationText: '定位校验通过，可以提交留样。',
              locationDistance: '距离窗口约 ' + rounded + ' 米'
            })
            resolve(true)
            return
          }

          this.setData({
            locationStatus: 'warn',
            locationText: '当前位置超出留样围栏范围，系统会记录为定位异常，但仍允许提交。',
            locationDistance: '距离窗口约 ' + rounded + ' 米，规则要求 ' + fenceRadius + ' 米内'
          })
          wx.showModal({
            title: '定位超出围栏',
            content: '当前位置距离窗口约 ' + rounded + ' 米，已经超出规则要求的 ' + fenceRadius + ' 米范围，本次记录会被标记为定位异常。',
            showCancel: false
          })
          resolve(true)
        },
        fail: () => {
          this.setData({
            locationStatus: 'fail',
            locationText: '定位失败，请开启定位权限后重试。',
            locationDistance: ''
          })
          wx.showToast({ title: '定位失败，请检查权限', icon: 'none' })
          resolve(false)
        }
      })
    })
  },

  nextStep: function () {
    const step = this.data.currentStep
    if (step === 1) {
      if (this.data.windowIndex < 0) {
        wx.showToast({ title: '请选择窗口', icon: 'none' })
        return
      }
      if (this.data.mealTimeIndex < 0) {
        wx.showToast({ title: '请选择餐次', icon: 'none' })
        return
      }
      if (this.data.dishIndex < 0) {
        wx.showToast({ title: '请选择菜品', icon: 'none' })
        return
      }
      if (this.data.productionList.length === 0 || this.data.productionIndex < 0) {
        wx.showToast({ title: '请选择制作记录', icon: 'none' })
        return
      }
      this.setData({ currentStep: 2 })
      return
    }

    if (step === 2) {
      if (!this.validateBaseFields()) {
        return
      }
      if (!this.validateRuleFields(true)) {
        return
      }
      this.getLocation().then(valid => {
        if (valid) {
          this.setData({ currentStep: 3 })
        }
      })
    }
  },

  validateBaseFields: function () {
    if (!this.data.weight) {
      wx.showToast({ title: '请输入留样重量', icon: 'none' })
      return false
    }
    if (!this.data.temperature) {
      wx.showToast({ title: '请输入留样温度', icon: 'none' })
      return false
    }
    if (!this.data.photo) {
      wx.showToast({ title: '请上传留样照片', icon: 'none' })
      return false
    }
    return true
  },

  validateRuleFields: function (showPrompt) {
    const rule = this.data.defaultRule
    const weight = parseFloat(this.data.weight)
    const temperature = parseFloat(this.data.temperature)

    if (isNaN(weight) || weight <= 0) {
      if (showPrompt) wx.showToast({ title: '留样重量格式不正确', icon: 'none' })
      return false
    }
    if (isNaN(temperature)) {
      if (showPrompt) wx.showToast({ title: '留样温度格式不正确', icon: 'none' })
      return false
    }
    if (!rule) {
      return true
    }

    if (rule.minWeight && weight < parseFloat(rule.minWeight)) {
      if (showPrompt) {
        wx.showModal({
          title: '留样规则不满足',
          content: '当前重量为 ' + weight + 'g，低于规则要求的 ' + rule.minWeight + 'g。',
          showCancel: false
        })
      }
      return false
    }

    if (rule.temperatureMin !== null && rule.temperatureMin !== undefined && temperature < parseFloat(rule.temperatureMin)) {
      if (showPrompt) {
        wx.showModal({
          title: '留样规则不满足',
          content: '当前温度为 ' + temperature + '℃，低于规则下限 ' + rule.temperatureMin + '℃。',
          showCancel: false
        })
      }
      return false
    }

    if (rule.temperatureMax !== null && rule.temperatureMax !== undefined && temperature > parseFloat(rule.temperatureMax)) {
      if (showPrompt) {
        wx.showModal({
          title: '留样规则不满足',
          content: '当前温度为 ' + temperature + '℃，高于规则上限 ' + rule.temperatureMax + '℃。',
          showCancel: false
        })
      }
      return false
    }

    return true
  },

  prevStep: function () {
    if (this.data.currentStep > 1) {
      this.setData({ currentStep: this.data.currentStep - 1 })
    }
  },

  getSelectedWindow: function () {
    return this.data.windowIndex >= 0 ? this.data.windowList[this.data.windowIndex] : null
  },

  getSelectedMealTime: function () {
    return this.data.mealTimeIndex >= 0 ? this.data.mealTimeList[this.data.mealTimeIndex] : null
  },

  getSelectedDish: function () {
    return this.data.dishIndex >= 0 ? this.data.dishList[this.data.dishIndex] : null
  },

  getSelectedProduction: function () {
    return this.data.productionIndex >= 0 ? this.data.productionList[this.data.productionIndex] : null
  },

  submitSample: function () {
    if (this.data.submitting) return
    if (!this.validateBaseFields() || !this.validateRuleFields(true)) {
      return
    }
    if (this.data.locationStatus !== 'pass' && this.data.locationStatus !== 'warn') {
      wx.showToast({ title: '请先完成定位校验', icon: 'none' })
      return
    }

    const windowItem = this.getSelectedWindow()
    const mealTimeItem = this.getSelectedMealTime()
    const dishItem = this.getSelectedDish()
    const productionItem = this.getSelectedProduction()
    const rule = this.data.defaultRule
    const app = getApp()

    if (!windowItem || !mealTimeItem || !dishItem || !productionItem) {
      wx.showToast({ title: '请补全基础信息', icon: 'none' })
      return
    }

    const formData = {
      windowId: String(windowItem.id),
      windowName: windowItem.name || windowItem.windowName || '',
      mealTimeId: String(mealTimeItem.id),
      mealTimeName: mealTimeItem.name || mealTimeItem.mealTimeName || '',
      dishId: String(dishItem.id),
      dishName: dishItem.name || dishItem.dishName || '',
      weight: this.data.weight,
      temperature: this.data.temperature
    }

    if (productionItem && productionItem.id !== null && productionItem.id !== undefined) {
      formData.productionRecordId = String(productionItem.id)
    }
    if (productionItem && productionItem.finishedBatchNo) {
      formData.finishedBatchNo = productionItem.finishedBatchNo
    }
    if (rule && rule.id !== null && rule.id !== undefined) {
      formData.ruleId = String(rule.id)
    }
    if (this.data.remark) {
      formData.remark = this.data.remark
    }
    if (this.data.latitude !== '' && this.data.latitude !== null && this.data.latitude !== undefined) {
      formData.latitude = String(this.data.latitude)
    }
    if (this.data.longitude !== '' && this.data.longitude !== null && this.data.longitude !== undefined) {
      formData.longitude = String(this.data.longitude)
    }

    this.setData({ submitting: true })

    wx.uploadFile({
      url: app.globalData.baseUrl + '/sample/create',
      filePath: this.data.photo,
      name: 'photo',
      header: {
        Authorization: 'Bearer ' + app.globalData.token
      },
      formData: formData,
      success: res => {
        let data = {}
        let parsed = false
        try {
          data = typeof res.data === 'string' ? JSON.parse(res.data) : (res.data || {})
          parsed = true
        } catch (e) {
          data = {}
        }

        const hasBizCode = data && Object.prototype.hasOwnProperty.call(data, 'code')
        const codeNum = hasBizCode ? Number(data.code) : NaN
        const isBusinessSuccess = codeNum === 0 || codeNum === 200
        const isHttpSuccessWithoutBizCode = parsed && !hasBizCode && res.statusCode >= 200 && res.statusCode < 300

        if (isBusinessSuccess || isHttpSuccessWithoutBizCode) {
          const result = data.data || data
          this.setData({
            submitSuccess: true,
            qrCode: result.qrCode || ''
          })
          wx.showToast({ title: '登记成功', icon: 'success' })
        } else {
          const errMsg = data.message || (typeof res.data === 'string' ? res.data : '') || '提交失败'
          wx.showToast({ title: errMsg, icon: 'none' })
        }
      },
      fail: () => {
        wx.showToast({ title: '网络错误，请重试', icon: 'none' })
      },
      complete: () => {
        this.setData({ submitting: false })
      }
    })
  },

  resetForm: function () {
    this.setData({
      currentStep: 1,
      windowIndex: -1,
      mealTimeIndex: -1,
      dishList: [],
      dishIndex: -1,
      productionList: [],
      productionIndex: -1,
      weight: '',
      temperature: '',
      photo: '',
      remark: '',
      latitude: '',
      longitude: '',
      locationStatus: '',
      locationText: '',
      locationDistance: '',
      submitting: false,
      submitSuccess: false,
      qrCode: ''
    })
  },

  previewPhoto: function () {
    if (this.data.photo) {
      wx.previewImage({ urls: [this.data.photo] })
    }
  }
})
