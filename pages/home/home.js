const petService = require('../../services/petService');
const { calcAge } = require('../../utils/date');

Page({
  data: {
    pets: []
  },

  async onShow() {
    const petsRaw = await petService.listPets();
    const pets = petsRaw.map((p) => ({
      ...p,
      ageText: calcAge(p.birthday)
    }));
    this.setData({ pets });
  },

  goAddPet() {
    wx.navigateTo({ url: '/pages/pet-form/pet-form' });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/pet-detail/pet-detail?id=${id}` });
  }
});
