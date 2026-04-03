function normalizeDateInput(date) {
  if (!date) return null
  if (date instanceof Date) return date
  if (typeof date === 'string') {
    var normalized = date.replace(/-/g, '/')
    var parsed = new Date(normalized)
    if (!isNaN(parsed.getTime())) {
      return parsed
    }
  }
  var fallback = new Date(date)
  return isNaN(fallback.getTime()) ? null : fallback
}

function padZero(n) {
  return n < 10 ? '0' + n : '' + n
}

function formatDate(date) {
  var parsed = normalizeDateInput(date)
  if (!parsed) return ''
  return parsed.getFullYear() + '-' + padZero(parsed.getMonth() + 1) + '-' + padZero(parsed.getDate())
}

function formatDateTime(date) {
  var parsed = normalizeDateInput(date)
  if (!parsed) return ''
  return parsed.getFullYear() + '-' + padZero(parsed.getMonth() + 1) + '-' + padZero(parsed.getDate()) + ' ' +
    padZero(parsed.getHours()) + ':' + padZero(parsed.getMinutes()) + ':' + padZero(parsed.getSeconds())
}

function formatTime(date) {
  var parsed = normalizeDateInput(date)
  if (!parsed) return ''
  return padZero(parsed.getHours()) + ':' + padZero(parsed.getMinutes())
}

function getStatusText(status) {
  var statusMap = {
    NORMAL: '正常',
    EXPIRED: '已过期',
    DESTROYED: '已销毁',
    ABNORMAL: '异常',
    PENDING: '待检测',
    QUALIFIED: '合格',
    UNQUALIFIED: '不合格'
  }
  return statusMap[status] || status || '未知'
}

function getStatusClass(status) {
  var classMap = {
    NORMAL: 'status-normal',
    EXPIRED: 'status-expired',
    DESTROYED: 'status-destroyed',
    ABNORMAL: 'status-abnormal',
    PENDING: 'status-pending',
    QUALIFIED: 'status-normal',
    UNQUALIFIED: 'status-abnormal'
  }
  return classMap[status] || 'status-normal'
}

function getCurrentMealTime() {
  var hour = new Date().getHours()
  if (hour >= 6 && hour < 10) return '早餐'
  if (hour >= 10 && hour < 14) return '午餐'
  if (hour >= 14 && hour < 21) return '晚餐'
  return '夜宵'
}

function getApiBaseUrl() {
  try {
    var app = getApp()
    return app && app.globalData ? (app.globalData.baseUrl || '') : ''
  } catch (e) {
    return ''
  }
}

function getAssetBaseUrl() {
  var apiBaseUrl = getApiBaseUrl().replace(/\/+$/, '')
  return apiBaseUrl ? apiBaseUrl.replace(/\/api$/, '') : ''
}

var DATA_URI_CACHE = {}

function hashString(input) {
  var hash = 0
  for (var i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash) + input.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function resolveDataUri(url) {
  if (!/^data:/i.test(url)) return url
  if (DATA_URI_CACHE[url]) return DATA_URI_CACHE[url]
  if (typeof wx === 'undefined' || !wx.getFileSystemManager || !wx.base64ToArrayBuffer || !wx.env || !wx.env.USER_DATA_PATH) {
    return url
  }
  var matched = url.match(/^data:([^;,]+)?;base64,(.+)$/i)
  if (!matched) return url

  var mimeType = matched[1] || 'image/png'
  var base64 = matched[2] || ''
  if (!base64) return url

  var extMap = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg'
  }
  var ext = extMap[mimeType.toLowerCase()] || 'png'
  var dirPath = wx.env.USER_DATA_PATH + '/asset-cache'
  var filePath = dirPath + '/asset_' + hashString(url) + '.' + ext

  try {
    var fs = wx.getFileSystemManager()
    try {
      fs.accessSync(filePath)
      DATA_URI_CACHE[url] = filePath
      return filePath
    } catch (accessErr) {}

    try {
      fs.mkdirSync(dirPath, true)
    } catch (mkdirErr) {}

    fs.writeFileSync(filePath, wx.base64ToArrayBuffer(base64))
    DATA_URI_CACHE[url] = filePath
    return filePath
  } catch (e) {
    return url
  }
}

function normalizeAssetUrl(url) {
  if (!url) return ''
  var value = String(url).trim()
  if (!value) return ''
  if (/^(https?:)?\/\//i.test(value) || /^wxfile:/i.test(value)) {
    return value
  }
  if (/^data:/i.test(value)) {
    return resolveDataUri(value)
  }

  value = value.replace(/\\/g, '/')
  var apiBaseUrl = getApiBaseUrl().replace(/\/+$/, '')
  var assetBaseUrl = getAssetBaseUrl()
  if (!assetBaseUrl) return value

  if (value.indexOf('/api/upload/') === 0) {
    return assetBaseUrl + value
  }
  if (value.indexOf('/upload/') === 0) {
    return apiBaseUrl + value
  }
  if (value.indexOf('/uploads/') === 0) {
    return apiBaseUrl + value.replace(/^\/uploads\//, '/upload/')
  }
  if (value.indexOf('upload/') === 0) {
    return apiBaseUrl + '/' + value
  }
  if (value.indexOf('uploads/') === 0) {
    return apiBaseUrl + '/' + value.replace(/^uploads\//, 'upload/')
  }
  if (value.charAt(0) === '/') {
    return assetBaseUrl + value
  }
  return assetBaseUrl + '/' + value
}

function normalizeAssetList(urls) {
  if (!urls) return []
  if (Array.isArray(urls)) {
    return urls.map(normalizeAssetUrl).filter(function (item) { return !!item })
  }
  return String(urls).split(',').map(function (item) {
    return normalizeAssetUrl(item)
  }).filter(function (item) { return !!item })
}

function normalizeSampleRecord(record) {
  if (!record) return record
  var next = Object.assign({}, record)
  next.imageUrl = normalizeAssetUrl(next.imageUrl)
  next.qrCode = normalizeAssetUrl(next.qrCode)
  return next
}

module.exports = {
  formatDate: formatDate,
  formatDateTime: formatDateTime,
  formatTime: formatTime,
  getStatusText: getStatusText,
  getStatusClass: getStatusClass,
  getCurrentMealTime: getCurrentMealTime,
  normalizeAssetUrl: normalizeAssetUrl,
  normalizeAssetList: normalizeAssetList,
  normalizeSampleRecord: normalizeSampleRecord
}
