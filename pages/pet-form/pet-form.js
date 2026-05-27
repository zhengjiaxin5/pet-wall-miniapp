const petService = require('../../services/petService');

Page({
  data: {
    isEdit: false,
    petId: '',
    speciesOptions: ['猫', '狗', '兔子', '仓鼠', '其他'],
    genderOptions: ['公', '母', '未知'],
    form: {
      name: '',
      species: '',
      gender: '',
      birthday: '',
      initialWeight: '',
      note: ''
    }
  },

  async onLoad(options) {
    if (!options.id) return;
    const pet = await petService.getPetById(options.id);
    if (!pet) return;
    this.setData({
      isEdit: true,
      petId: options.id,
      form: {
        name: pet.name || '',
        species: pet.species || '',
        gender: pet.gender || '',
        birthday: pet.birthday || '',
        initialWeight: '',
        note: pet.note || ''
      }
    });
    wx.setNavigationBarTitle({ title: '编辑宠物信息' });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onSpeciesChange(e) {
    const value = this.data.speciesOptions[e.detail.value];
    this.setData({ 'form.species': value });
  },

  onGenderChange(e) {
    const value = this.data.genderOptions[e.detail.value];
    this.setData({ 'form.gender': value });
  },

  onBirthdayChange(e) {
    this.setData({ 'form.birthday': e.detail.value });
  },

  async submit() {
    const form = this.data.form;
    if (!form.name || !form.species) {
      wx.showToast({ title: '请填写名字和品类', icon: 'none' });
      return;
    }

    if (this.data.isEdit) {
      await petService.updatePet(this.data.petId, (pet) => ({
        ...pet,
        name: form.name,
        species: form.species,
        gender: form.gender,
        birthday: form.birthday,
        note: form.note
      }));
      wx.showToast({ title: '修改成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 300);
      return;
    }

    await petService.addPet(form);
    wx.showToast({ title: '保存成功', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 300);
  }
});
