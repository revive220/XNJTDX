const { post } = require('../../utils/request')

const app = getApp()

Page({
  data: {
    isLogin: true,
    loginForm: {
      username: '',
      password: ''
    },
    registerForm: {
      username: '',
      password: '',
      realName: '',
      phone: '',
      role: ''
    },
    roleOptions: ['员工', '就餐者'],
    roleValues: ['STAFF', 'DINER'],
    selectedRoleIndex: -1,
    loginRoleOptions: ['员工', '就餐者'],
    loginRoleIndex: 0,
    loading: false
  },

  onLoad() {
    const token = wx.getStorageSync('token')
    if (token && app.globalData.isLogin) {
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  onLoginUsernameInput(e) {
    this.setData({ 'loginForm.username': e.detail.value })
  },

  onLoginPasswordInput(e) {
    this.setData({ 'loginForm.password': e.detail.value })
  },

  onLoginRoleChange(e) {
    this.setData({ loginRoleIndex: e.detail.value })
  },

  onRegUsernameInput(e) {
    this.setData({ 'registerForm.username': e.detail.value })
  },

  onRegPasswordInput(e) {
    this.setData({ 'registerForm.password': e.detail.value })
  },

  onRegRealNameInput(e) {
    this.setData({ 'registerForm.realName': e.detail.value })
  },

  onRegPhoneInput(e) {
    this.setData({ 'registerForm.phone': e.detail.value })
  },

  onRegRoleChange(e) {
    this.setData({
      selectedRoleIndex: e.detail.value,
      'registerForm.role': this.data.roleValues[e.detail.value]
    })
  },

  switchToRegister() {
    this.setData({ isLogin: false })
  },

  switchToLogin() {
    this.setData({ isLogin: true })
  },

  handleLogin() {
    const username = (this.data.loginForm.username || '').trim()
    const password = (this.data.loginForm.password || '').trim()
    if (!username) {
      wx.showToast({ title: '请输入用户名', icon: 'none' })
      return
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }

    this.setData({ loading: true })

    post('/auth/login', {
      username: username,
      password: password
    }).then(res => {
      this.setData({ loading: false })

      const payload = res && res.data ? res.data : res
      const token = payload && payload.token
      const userInfo = payload && payload.userInfo ? payload.userInfo : null

      if (!token || !userInfo) {
        wx.showToast({ title: '登录返回数据异常', icon: 'none' })
        return
      }
      if (!userInfo.role) {
        wx.showToast({ title: '账号缺少角色信息', icon: 'none' })
        return
      }

      const selectedRole = this.data.roleValues[this.data.loginRoleIndex]
      if (selectedRole && userInfo.role !== selectedRole) {
        wx.showToast({
          title: '请选择与账号一致的登录角色',
          icon: 'none'
        })
        return
      }

      userInfo.roleName = userInfo.role === 'STAFF'
        ? '员工'
        : (userInfo.role === 'DINER' ? '就餐者' : userInfo.role)

      wx.setStorageSync('token', token)
      wx.setStorageSync('userInfo', userInfo)
      app.globalData.token = token
      app.globalData.userInfo = userInfo
      app.globalData.isLogin = true

      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' })
      }, 800)
    }).catch(err => {
      this.setData({ loading: false })
      wx.showToast({
        title: err.message || '登录失败',
        icon: 'none'
      })
    })
  },

  handleRegister() {
    const form = this.data.registerForm
    const username = (form.username || '').trim()
    const password = (form.password || '').trim()
    const realName = (form.realName || '').trim()
    const phone = (form.phone || '').trim()

    if (!username) {
      wx.showToast({ title: '请输入用户名', icon: 'none' })
      return
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    if (password.length < 6) {
      wx.showToast({ title: '密码至少 6 位', icon: 'none' })
      return
    }
    if (!realName) {
      wx.showToast({ title: '请输入真实姓名', icon: 'none' })
      return
    }
    if (!phone) {
      wx.showToast({ title: '请输入手机号', icon: 'none' })
      return
    }
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: '手机号格式不正确', icon: 'none' })
      return
    }
    if (!form.role) {
      wx.showToast({ title: '请选择角色', icon: 'none' })
      return
    }

    this.setData({ loading: true })

    post('/auth/register', {
      username: username,
      password: password,
      realName: realName,
      phone: phone,
      role: form.role
    }).then(() => {
      this.setData({ loading: false })
      wx.showToast({ title: '注册成功，请登录', icon: 'success' })
      setTimeout(() => {
        this.setData({
          isLogin: true,
          'loginForm.username': username,
          'loginForm.password': '',
          registerForm: {
            username: '',
            password: '',
            realName: '',
            phone: '',
            role: ''
          },
          selectedRoleIndex: -1
        })
      }, 800)
    }).catch(err => {
      this.setData({ loading: false })
      wx.showToast({
        title: err.message || '注册失败',
        icon: 'none'
      })
    })
  }
})
