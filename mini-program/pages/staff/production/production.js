const { get, post } = require('../../../utils/request')
const util = require('../../../utils/util')

const app = getApp()

function unwrap(payload) {
  if (!payload) return payload
  return payload.data !== undefined ? payload.data : payload
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const num = parseFloat(value)
  return Number.isNaN(num) ? null : num
}

function nowDate() {
  return new Date()
}

function formatDateTimeText(date) {
  return util.formatDateTime(date || nowDate())
}

function formatNum(value) {
  const num = toNumber(value)
  if (num === null) return '0'
  return String(parseFloat(num.toFixed(3)))
}

function normalizeIngredientName(text) {
  if (!text) return ''
  return String(text).trim().toLowerCase().replace(/[\s\-_/()（）]/g, '')
}

function normalizeWeightUnit(unit) {
  if (!unit) return ''
  const text = String(unit).trim().toLowerCase()
  if (!text) return ''
  if (text === 'kg' || text === 'kgs' || text === '公斤' || text === '千克' || text === 'kilogram') return 'kg'
  if (text === 'g' || text === '克' || text === 'gram') return 'g'
  return ''
}

function convertWeight(value, fromUnit, toUnit) {
  const num = toNumber(value)
  if (num === null) return null
  const from = normalizeWeightUnit(fromUnit)
  const to = normalizeWeightUnit(toUnit)
  if (!from || !to) return null
  if (from === to) return num
  if (from === 'kg' && to === 'g') return num * 1000
  if (from === 'g' && to === 'kg') return num / 1000
  return null
}

function getUploadToken() {
  const globalToken = app.globalData && app.globalData.token
  if (globalToken) return globalToken
  const storageToken = wx.getStorageSync('token')
  if (storageToken && app.globalData) app.globalData.token = storageToken
  return storageToken || ''
}

Page({
  data: {
    loading: true,
    submitting: false,

    dishList: [],
    windowMap: {},
    mealTimeList: [],
    batchList: [],

    dishIndex: -1,
    mealTimeIndex: -1,
    selectedDish: null,
    selectedWindowName: '-',

    producerId: '',
    producerName: '',
    productionTime: '',
    productionTimeDisplay: '',

    ingredientRows: [],
    ingredientUnitOptions: ['g', 'kg'],

    defaultBom: null,
    defaultBomItems: [],

    finishedBatchNo: '',
    finishedQuantity: '',
    finishedUnit: '\u4efd',

    imageUrls: [],
    imagePreviewUrls: [],
    note: ''
  },

  onLoad() {
    this.initPage()
  },

  async initPage() {
    const userInfo = app.globalData.userInfo || wx.getStorageSync('userInfo') || {}
    const now = nowDate()

    this.setData({
      producerId: userInfo.id || '',
      producerName: userInfo.realName || userInfo.username || '',
      productionTime: formatDateTimeText(now),
      productionTimeDisplay: util.formatDateTime(now)
    })

    let dishList = []
    let windowList = []
    let mealTimeList = []

    try {
      const dishRes = await get('/dish/all')
      dishList = Array.isArray(unwrap(dishRes)) ? unwrap(dishRes) : []
    } catch (e) {
      dishList = []
    }

    try {
      const windowRes = await get('/window/list')
      windowList = Array.isArray(unwrap(windowRes)) ? unwrap(windowRes) : []
    } catch (e) {
      windowList = []
    }

    try {
      const mealRes = await get('/mealtime/list')
      mealTimeList = Array.isArray(unwrap(mealRes)) ? unwrap(mealRes) : []
    } catch (e) {
      mealTimeList = []
    }

    const windowMap = {}
    windowList.forEach(item => {
      windowMap[String(item.id)] = item
    })

    const batchList = await this.loadAvailableBatchList()

    this.setData({
      dishList,
      mealTimeList,
      windowMap,
      batchList,
      loading: false
    })

    this.seedRowsByBomItems([])

    if (!dishList.length) {
      wx.showToast({
        title: '暂无可选菜品，请先在管理端启用菜品',
        icon: 'none'
      })
    }
  },

  async loadAvailableBatchList() {
    let rawBatches = []
    try {
      const batchRes = await get('/batch/available')
      rawBatches = Array.isArray(unwrap(batchRes)) ? unwrap(batchRes) : []
    } catch (e) {
      try {
        const backupRes = await get('/batch/all')
        rawBatches = Array.isArray(unwrap(backupRes)) ? unwrap(backupRes) : []
      } catch (err) {
        rawBatches = []
      }
    }
    return this.normalizeBatchList(rawBatches)
  },

  normalizeBatchList(rawList) {
    const today = nowDate()
    const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
    return (rawList || [])
      .filter(item => {
        if (!item || Number(item.status) !== 1) return false
        const remain = this.getBatchRemaining(item)
        if (remain <= 0) return false
        if (item.expiryDate) {
          const expiry = new Date(String(item.expiryDate).replace(/-/g, '/'))
          if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < dayStart) return false
        }
        return true
      })
      .map(item => ({
        ...item,
        remainNum: this.getBatchRemaining(item),
        pickerLabel: `${item.batchNo} | ${item.name}`
      }))
  },

  getBatchRemaining(batch) {
    const remain = toNumber(batch.remainingQuantity)
    if (remain !== null) return remain
    const total = toNumber(batch.quantity)
    return total !== null ? total : 0
  },

  createIngredientRow(extra = {}) {
    const unitOptions = this.data.ingredientUnitOptions || ['g', 'kg']
    const useUnit = extra.useUnit && unitOptions.indexOf(extra.useUnit) >= 0 ? extra.useUnit : 'g'
    const useUnitIndex = unitOptions.indexOf(useUnit)
    const row = {
      key: `row_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      batchOptions: [],
      batchIndex: -1,
      batchId: '',
      batchNo: '',
      ingredientName: '',
      quantity: '',
      useUnit,
      useUnitIndex: useUnitIndex >= 0 ? useUnitIndex : 0,
      batchUnit: '',
      remainingQuantity: null,
      availabilityText: '',
      insufficient: false,
      warnText: '',
      bomQuantityText: '',
      ...extra
    }
    return this.decorateIngredientRow(row)
  },

  buildRowFromBomItem(item) {
    const normalizedUnit = normalizeWeightUnit(item && item.unit) || 'g'
    const qtyText = toNumber(item && item.quantity) === null
      ? ''
      : `标准用量：${formatNum(item.quantity)} ${item.unit || normalizedUnit}`

    return this.createIngredientRow({
      ingredientName: item && item.ingredientName ? String(item.ingredientName).trim() : '',
      useUnit: normalizedUnit,
      bomQuantityText: qtyText
    })
  },

  seedRowsByBomItems(items) {
    let rows = []
    if (Array.isArray(items) && items.length) {
      rows = items
        .slice()
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        .map(item => this.buildRowFromBomItem(item))
    } else {
      rows = [this.createIngredientRow()]
    }

    rows = rows.map(row => this.autoSelectSingleBatch(row))
    this.refreshIngredientRows(rows)
  },

  getBatchOptionsForIngredient(ingredientName) {
    const allBatches = this.data.batchList || []
    const std = normalizeIngredientName(ingredientName)
    if (!std) return allBatches

    const matched = allBatches.filter(batch => {
      const batchName = normalizeIngredientName(batch.name)
      return batchName === std
        || (batchName.length >= 2 && batchName.indexOf(std) >= 0)
        || (std.length >= 2 && std.indexOf(batchName) >= 0)
    })
    return matched.length ? matched : allBatches
  },

  autoSelectSingleBatch(row) {
    const options = this.getBatchOptionsForIngredient(row.ingredientName)
    if (options.length !== 1) {
      return this.decorateIngredientRow({ ...row, batchOptions: options, batchIndex: -1 })
    }

    const batch = options[0]
    return this.decorateIngredientRow({
      ...row,
      batchOptions: options,
      batchIndex: 0,
      batchId: batch.id,
      batchNo: batch.batchNo,
      ingredientName: row.ingredientName || batch.name || '',
      batchUnit: batch.unit || '',
      remainingQuantity: batch.remainNum
    })
  },

  refreshIngredientRows(inputRows) {
    const rows = (inputRows || this.data.ingredientRows || []).map(row => {
      const options = this.getBatchOptionsForIngredient(row.ingredientName)
      let batchIndex = -1
      if (row.batchId) {
        batchIndex = options.findIndex(item => Number(item.id) === Number(row.batchId))
      } else if (row.batchNo) {
        batchIndex = options.findIndex(item => String(item.batchNo) === String(row.batchNo))
      }

      const next = {
        ...row,
        batchOptions: options,
        batchIndex
      }

      if (batchIndex >= 0) {
        const batch = options[batchIndex]
        next.batchId = batch.id
        next.batchNo = batch.batchNo
        next.batchUnit = batch.unit || ''
        next.remainingQuantity = batch.remainNum
        if (!next.ingredientName) next.ingredientName = batch.name || ''
      }

      return this.decorateIngredientRow(next)
    })

    this.setData({ ingredientRows: rows })
  },

  decorateIngredientRow(row) {
    const next = { ...row }
    const unitOptions = this.data.ingredientUnitOptions || ['g', 'kg']

    if (!next.useUnit || unitOptions.indexOf(next.useUnit) < 0) {
      next.useUnit = unitOptions[0]
    }
    next.useUnitIndex = unitOptions.indexOf(next.useUnit)
    if (next.useUnitIndex < 0) next.useUnitIndex = 0

    const remain = toNumber(next.remainingQuantity)
    const batchUnit = next.batchUnit || ''
    const useUnit = next.useUnit || ''
    const qty = toNumber(next.quantity)

    next.availabilityText = ''
    next.insufficient = false
    next.warnText = ''

    if (remain !== null && batchUnit) {
      const canUseG = convertWeight(remain, batchUnit, 'g')
      const canUseKg = convertWeight(remain, batchUnit, 'kg')
      if (canUseG !== null && canUseKg !== null) {
        next.availabilityText = `剩余：${formatNum(remain)} ${batchUnit}，按g可用：${formatNum(canUseG)} g，按kg可用：${formatNum(canUseKg)} kg`
      } else {
        next.availabilityText = `剩余：${formatNum(remain)} ${batchUnit}`
      }
    }

    if (qty !== null && qty > 0 && remain !== null) {
      const compareUnit = batchUnit || useUnit
      const required = convertWeight(qty, useUnit, compareUnit)
      if (required === null) {
        next.insufficient = true
        next.warnText = '单位不匹配，请改为 g/kg'
      } else if (required > remain + 1e-9) {
        next.insufficient = true
        next.warnText = '库存不足，请调整用量'
      }
    }

    return next
  },

  onDishChange(e) {
    const dishIndex = parseInt(e.detail.value, 10)
    const dish = dishIndex >= 0 ? this.data.dishList[dishIndex] : null

    let selectedWindowName = '-'
    if (dish && dish.windowId !== null && dish.windowId !== undefined) {
      const matched = this.data.windowMap[String(dish.windowId)]
      selectedWindowName = matched ? (matched.name || '-') : '-'
    }

    this.setData({
      dishIndex,
      selectedDish: dish || null,
      selectedWindowName,
      defaultBom: null,
      defaultBomItems: []
    })

    if (dish && dish.id) {
      this.loadDefaultBom(dish.id)
    } else {
      this.seedRowsByBomItems([])
    }
  },

  onMealTimeChange(e) {
    this.setData({ mealTimeIndex: parseInt(e.detail.value, 10) })
    this.refreshFinishedBatchNo()
  },

  refreshProductionTime() {
    const now = nowDate()
    this.setData({
      productionTime: formatDateTimeText(now),
      productionTimeDisplay: util.formatDateTime(now)
    })
    if (this.data.mealTimeIndex >= 0) {
      this.refreshFinishedBatchNo()
    }
  },

  getSelectedDish() {
    return this.data.dishIndex >= 0 ? this.data.dishList[this.data.dishIndex] : null
  },

  getSelectedMealTime() {
    return this.data.mealTimeIndex >= 0 ? this.data.mealTimeList[this.data.mealTimeIndex] : null
  },

  async refreshFinishedBatchNo() {
    const mealTime = this.getSelectedMealTime()
    if (!mealTime || !mealTime.id) return
    try {
      const ts = new Date((this.data.productionTime || '').replace(/-/g, '/')).getTime()
      const res = await get('/production/next-finished-batch-no', {
        mealTimeId: mealTime.id,
        productionTime: Number.isNaN(ts) ? undefined : ts
      })
      const payload = unwrap(res) || {}
      this.setData({ finishedBatchNo: payload.finishedBatchNo || '' })
    } catch (e) {
      wx.showToast({ title: '生成批次号失败', icon: 'none' })
    }
  },

  async loadDefaultBom(dishId) {
    try {
      const listRes = await get('/bom/all', { dishId, status: 1 })
      const bomList = Array.isArray(unwrap(listRes)) ? unwrap(listRes) : []
      if (!bomList.length) {
        this.setData({ defaultBom: null, defaultBomItems: [] })
        this.seedRowsByBomItems([])
        return
      }

      const defaultBom = bomList.find(item => Number(item.isDefault) === 1) || bomList[0]
      const detailRes = await get(`/bom/${defaultBom.id}`)
      const detail = unwrap(detailRes) || defaultBom
      const items = Array.isArray(detail.items) ? detail.items : []

      this.setData({
        defaultBom: detail,
        defaultBomItems: items
      })
      this.seedRowsByBomItems(items)

      if (items.length) {
        wx.showToast({ title: `已按BOM带出${items.length}项原料`, icon: 'none' })
      }
    } catch (e) {
      this.setData({ defaultBom: null, defaultBomItems: [] })
      this.seedRowsByBomItems([])
    }
  },

  addIngredientRow() {
    const rows = (this.data.ingredientRows || []).slice()
    rows.push(this.autoSelectSingleBatch(this.createIngredientRow()))
    this.refreshIngredientRows(rows)
  },

  removeIngredientRow(e) {
    const index = parseInt(e.currentTarget.dataset.index, 10)
    const rows = (this.data.ingredientRows || []).slice()
    if (rows.length <= 1) {
      this.seedRowsByBomItems(this.data.defaultBomItems || [])
      return
    }
    rows.splice(index, 1)
    this.refreshIngredientRows(rows)
  },

  patchIngredientRow(index, row) {
    const rows = (this.data.ingredientRows || []).slice()
    rows[index] = row
    this.refreshIngredientRows(rows)
  },

  onBatchChange(e) {
    const index = parseInt(e.currentTarget.dataset.index, 10)
    const optionIndex = parseInt(e.detail.value, 10)
    const row = this.data.ingredientRows[index]
    if (!row) return

    const options = row.batchOptions || []
    const batch = optionIndex >= 0 ? options[optionIndex] : null

    const next = {
      ...row,
      batchIndex: optionIndex,
      batchId: batch ? batch.id : '',
      batchNo: batch ? batch.batchNo : '',
      ingredientName: batch ? (batch.name || row.ingredientName || '') : row.ingredientName,
      batchUnit: batch ? (batch.unit || '') : '',
      remainingQuantity: batch ? batch.remainNum : null
    }
    this.patchIngredientRow(index, this.decorateIngredientRow(next))
  },

  onIngredientQuantityInput(e) {
    const index = parseInt(e.currentTarget.dataset.index, 10)
    const row = this.data.ingredientRows[index]
    if (!row) return
    const next = this.decorateIngredientRow({ ...row, quantity: e.detail.value })
    this.patchIngredientRow(index, next)
  },

  onIngredientUnitChange(e) {
    const index = parseInt(e.currentTarget.dataset.index, 10)
    const row = this.data.ingredientRows[index]
    if (!row) return
    const useUnitIndex = parseInt(e.detail.value, 10)
    const unit = this.data.ingredientUnitOptions[useUnitIndex] || 'g'
    const next = this.decorateIngredientRow({
      ...row,
      useUnitIndex,
      useUnit: unit
    })
    this.patchIngredientRow(index, next)
  },

  onFinishedQuantityInput(e) {
    this.setData({ finishedQuantity: e.detail.value })
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value })
  },

  chooseImages() {
    const remain = 3 - this.data.imageUrls.length
    if (remain <= 0) {
      wx.showToast({ title: '最多上传3张图片', icon: 'none' })
      return
    }

    wx.chooseImage({
      count: remain,
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: res => {
        const files = res.tempFilePaths || []
        this.setData({
          imageUrls: this.data.imageUrls.concat(files),
          imagePreviewUrls: this.data.imagePreviewUrls.concat(files)
        })
      }
    })
  },

  removeImage(e) {
    const index = parseInt(e.currentTarget.dataset.index, 10)
    const imageUrls = (this.data.imageUrls || []).slice()
    const imagePreviewUrls = (this.data.imagePreviewUrls || []).slice()
    imageUrls.splice(index, 1)
    imagePreviewUrls.splice(index, 1)
    this.setData({ imageUrls, imagePreviewUrls })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url
    wx.previewImage({ current, urls: this.data.imagePreviewUrls || [] })
  },

  collectIngredients() {
    return (this.data.ingredientRows || []).map(row => ({
      batchId: row.batchId ? Number(row.batchId) : null,
      batchNo: row.batchNo || '',
      ingredientName: row.ingredientName || '',
      quantity: toNumber(row.quantity),
      unit: row.useUnit || ''
    }))
  },

  validateRows() {
    const rows = this.data.ingredientRows || []
    if (!rows.length) {
      wx.showToast({ title: '请至少添加一条原料', icon: 'none' })
      return false
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      if (!row || !row.batchId || row.batchIndex < 0) {
        wx.showToast({ title: `原料${i + 1}请选择批次`, icon: 'none' })
        return false
      }

      const qty = toNumber(row.quantity)
      if (qty === null || qty <= 0) {
        wx.showToast({ title: `原料${i + 1}请输入有效数量`, icon: 'none' })
        return false
      }

      if (!row.useUnit) {
        wx.showToast({ title: `原料${i + 1}请选择单位`, icon: 'none' })
        return false
      }

      const compareUnit = row.batchUnit || row.useUnit
      const canConvert = convertWeight(qty, row.useUnit, compareUnit)
      if (canConvert === null) {
        wx.showToast({ title: `原料${i + 1}单位不匹配`, icon: 'none' })
        return false
      }

      if (row.insufficient) {
        wx.showToast({ title: `原料${i + 1}库存不足`, icon: 'none' })
        return false
      }
    }
    return true
  },

  checkBomMissing() {
    const bomItems = this.data.defaultBomItems || []
    if (!bomItems.length) return []

    const provided = new Set()
    ;(this.data.ingredientRows || []).forEach(row => {
      if (row && row.ingredientName) provided.add(normalizeIngredientName(row.ingredientName))
    })

    const missing = []
    bomItems.forEach(item => {
      const std = normalizeIngredientName(item.ingredientName)
      if (!std) return
      let matched = false
      provided.forEach(name => {
        if (name === std
          || (name.length >= 2 && name.indexOf(std) >= 0)
          || (std.length >= 2 && std.indexOf(name) >= 0)) {
          matched = true
        }
      })
      if (!matched) missing.push(item.ingredientName)
    })
    return missing
  },

  async confirmContinueWithoutImage() {
    if ((this.data.imageUrls || []).length > 0) return true
    return new Promise(resolve => {
      wx.showModal({
        title: '未上传制作图片',
        content: '建议上传制作现场图片，是否继续提交？',
        success: res => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })
  },

  validateForm() {
    if (!this.getSelectedDish()) {
      wx.showToast({ title: '请选择菜品', icon: 'none' })
      return false
    }
    if (!this.getSelectedMealTime()) {
      wx.showToast({ title: '请选择餐次', icon: 'none' })
      return false
    }
    if (!this.data.producerName || !String(this.data.producerName).trim()) {
      wx.showToast({ title: '制作人不能为空', icon: 'none' })
      return false
    }
    if (!this.data.finishedBatchNo || !String(this.data.finishedBatchNo).trim()) {
      wx.showToast({ title: '请先生成成品批次号', icon: 'none' })
      return false
    }
    const finishedQty = toNumber(this.data.finishedQuantity)
    if (finishedQty === null || finishedQty <= 0) {
      wx.showToast({ title: '请输入成品数量', icon: 'none' })
      return false
    }
    if (!this.validateRows()) return false

    const missing = this.checkBomMissing()
    if (missing.length > 0) {
      wx.showModal({
        title: '缺少关键原料',
        content: `当前默认BOM缺少：${missing.join('、')}`,
        showCancel: false
      })
      return false
    }
    return true
  },

  async uploadOne(filePath) {
    if (!filePath || String(filePath).startsWith('http')) return filePath
    const token = getUploadToken()

    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${app.globalData.baseUrl}/file/upload`,
        filePath,
        name: 'file',
        header: token ? { Authorization: `Bearer ${token}` } : {},
        success: res => {
          try {
            const payload = JSON.parse(res.data || '{}')
            if (payload.code !== undefined && payload.code !== 0 && payload.code !== 200) {
              reject(new Error(payload.message || '上传失败'))
              return
            }
            resolve(util.normalizeAssetUrl(unwrap(payload)))
          } catch (e) {
            reject(e)
          }
        },
        fail: reject
      })
    })
  },

  async submitForm() {
    if (this.data.submitting || !this.validateForm()) return

    const canContinue = await this.confirmContinueWithoutImage()
    if (!canContinue) return

    const dish = this.getSelectedDish()
    const meal = this.getSelectedMealTime()
    const windowInfo = dish && dish.windowId !== null && dish.windowId !== undefined
      ? this.data.windowMap[String(dish.windowId)]
      : null

    this.setData({ submitting: true })

    try {
      const uploadedUrls = []
      for (let i = 0; i < this.data.imageUrls.length; i++) {
        const url = await this.uploadOne(this.data.imageUrls[i])
        if (url) uploadedUrls.push(url)
      }

      await post('/production', {
        dishId: Number(dish.id),
        dishName: dish.name || '',
        mealTimeId: Number(meal.id),
        mealTimeName: meal.name || '',
        windowId: windowInfo ? Number(windowInfo.id) : (dish.windowId ? Number(dish.windowId) : null),
        windowName: windowInfo ? (windowInfo.name || '') : (this.data.selectedWindowName || ''),
        producerId: this.data.producerId ? Number(this.data.producerId) : null,
        producerName: String(this.data.producerName || '').trim(),
        productionTime: this.data.productionTime,
        finishedBatchNo: String(this.data.finishedBatchNo || '').trim(),
        finishedQuantity: toNumber(this.data.finishedQuantity),
        unit: '\u4efd',
        imageUrls: uploadedUrls.join(','),
        note: String(this.data.note || '').trim(),
        ingredients: this.collectIngredients()
      })

      await new Promise(resolve => {
        wx.showModal({
          title: '提交成功',
          content: '制作记录提交成功，请重新选择菜品和餐次。',
          showCancel: false,
          success: () => resolve(),
          fail: () => resolve()
        })
      })

      await this.resetAfterSubmit()
    } catch (e) {
      wx.showToast({ title: (e && e.message) || '提交失败，请重试', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  },

  async resetAfterSubmit() {
    const now = nowDate()
    const batchList = await this.loadAvailableBatchList()

    this.setData({
      dishIndex: -1,
      mealTimeIndex: -1,
      selectedDish: null,
      selectedWindowName: '-',
      defaultBom: null,
      defaultBomItems: [],
      finishedBatchNo: '',
      finishedQuantity: '',
      note: '',
      imageUrls: [],
      imagePreviewUrls: [],
      batchList,
      productionTime: formatDateTimeText(now),
      productionTimeDisplay: util.formatDateTime(now)
    })

    this.seedRowsByBomItems([])
  }
})
