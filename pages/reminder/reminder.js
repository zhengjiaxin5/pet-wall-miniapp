const { KEYS, get, set } = require('../../utils/storage');

Page({
  data: {
    form: {
      vaccineIntervalDays: 365,
      dewormingIntervalDays: 30,
      weightIntervalDays: 7
    }
  },

  onShow() {
    const saved = get(KEYS.REMINDERS, null);
    if (saved) this.setData({ form: saved });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: Number(e.detail.value || 0) });
  },

  requestSub() {
    wx.showToast({ title: '自动推送开发中', icon: 'none' });
  },

  save() {
    set(KEYS.REMINDERS, this.data.form);
    wx.showToast({ title: '已保存', icon: 'success' });
  }
});
