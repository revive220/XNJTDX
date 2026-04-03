const app = getApp()

function getToken() {
  const globalToken = app.globalData && app.globalData.token
  if (globalToken) {
    return globalToken
  }
  const storageToken = wx.getStorageSync('token')
  if (storageToken) {
    app.globalData.token = storageToken
  }
  return storageToken || ''
}

function clearLoginState() {
  app.globalData.isLogin = false
  app.globalData.token = ''
  app.globalData.userInfo = null
  wx.removeStorageSync('token')
  wx.removeStorageSync('userInfo')
}

function handleAuthExpired(statusCode) {
  clearLoginState()
  wx.showToast({
    title: statusCode === 403 ? '登录状态无效，请重新登录' : '登录已过期，请重新登录',
    icon: 'none',
    duration: 2000
  })
  setTimeout(() => {
    wx.reLaunch({
      url: '/pages/login/login'
    })
  }, 1500)
}

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    const header = {
      'Content-Type': 'application/json'
    }

    const token = getToken()
    if (token) {
      header.Authorization = 'Bearer ' + token
    }

    wx.request({
      url: app.globalData.baseUrl + url,
      method: method,
      data: data,
      header: header,
      timeout: 15000,
      success(res) {
        if (res.statusCode === 401 || res.statusCode === 403) {
          handleAuthExpired(res.statusCode)
          reject({ code: res.statusCode, message: '登录状态无效' })
          return
        }

        if (res.statusCode < 200 || res.statusCode >= 300) {
          const errMsg = (res.data && res.data.message) ? res.data.message : '请求失败'
          wx.showToast({ title: errMsg, icon: 'none' })
          reject({ code: res.statusCode, message: errMsg, data: res.data })
          return
        }

        const payload = res.data || {}
        if (payload.code !== undefined && payload.code !== 0 && payload.code !== 200) {
          const errMsg = payload.message || '请求失败'
          wx.showToast({ title: errMsg, icon: 'none' })
          reject({ code: payload.code, message: errMsg, data: payload })
          return
        }

        resolve(payload)
      },
      fail(err) {
        wx.showToast({
          title: '网络连接失败，请检查网络',
          icon: 'none'
        })
        reject({ code: -1, message: '网络连接失败', error: err })
      }
    })
  })
}

function get(url, data) {
  return request(url, 'GET', data)
}

function post(url, data) {
  return request(url, 'POST', data)
}

function put(url, data) {
  return request(url, 'PUT', data)
}

function del(url) {
  return request(url, 'DELETE')
}

module.exports = {
  get: get,
  post: post,
  put: put,
  del: del,
  request: request
}
