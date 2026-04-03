App({
  onLaunch() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = wx.getStorageSync('userInfo');
      this.globalData.isLogin = true;
    }
  },
  globalData: {
    isLogin: false,
    token: '',
    userInfo: null,
    baseUrl: 'http://localhost:8080/api'
  }
})
