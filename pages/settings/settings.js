const petService = require('../../services/petService');

Page({
  data: {
    pets: []
  },

  async onShow() {
    const pets = await petService.listPets();
    this.setData({ pets });
  },

  editPetInfo(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/pet-form/pet-form?id=${id}` });
  },

  editPetRecords(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/pet-detail/pet-detail?id=${id}` });
  }
});
