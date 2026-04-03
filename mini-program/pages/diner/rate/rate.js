const { get, post } = require('../../../utils/request')

Page({
  data: {
    canteenList: [],
    canteenIndex: -1,
    score: 0,
    scoreOptions: [1, 2, 3, 4, 5],
    content: '',
    submitting: false
  },

  onLoad(options) {
    this.loadCanteens(options && options.canteenName ? decodeURIComponent(options.canteenName) : '')
  },

  loadCanteens(defaultCanteenName) {
    get('/canteen-rating/summary').then(res => {
      const raw = res.data || res || []
      const list = Array.isArray(raw) ? raw : []
      let canteenIndex = 0
      if (defaultCanteenName) {
        const matchedIndex = list.findIndex(item => item.canteenName === defaultCanteenName)
        canteenIndex = matchedIndex >= 0 ? matchedIndex : 0
      }
      const selected = list[canteenIndex] || null
      this.setData({
        canteenList: list,
        canteenIndex: list.length > 0 ? canteenIndex : -1,
        score: selected && selected.myScore ? selected.myScore : 0,
        content: selected && selected.myContent ? selected.myContent : ''
      })
    })
  },

  onCanteenChange(e) {
    const index = parseInt(e.detail.value, 10)
    const selected = this.data.canteenList[index] || null
    this.setData({
      canteenIndex: index,
      score: selected && selected.myScore ? selected.myScore : 0,
      content: selected && selected.myContent ? selected.myContent : ''
    })
  },

  setScore(e) {
    const score = parseInt(e.currentTarget.dataset.score, 10) || 0
    this.setData({ score: score })
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  submitRating() {
    if (this.data.submitting) return
    if (this.data.canteenIndex < 0 || !this.data.canteenList[this.data.canteenIndex]) {
      wx.showToast({ title: '请选择食堂', icon: 'none' })
      return
    }
    if (this.data.score < 1 || this.data.score > 5) {
      wx.showToast({ title: '请选择1到5分', icon: 'none' })
      return
    }

    const canteen = this.data.canteenList[this.data.canteenIndex]
    this.setData({ submitting: true })
    post('/canteen-rating', {
      canteenName: canteen.canteenName,
      score: this.data.score,
      content: (this.data.content || '').trim()
    }).then(() => {
      this.setData({ submitting: false })
      wx.showToast({ title: '评分成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 800)
    }).catch(() => {
      this.setData({ submitting: false })
    })
  }
})
