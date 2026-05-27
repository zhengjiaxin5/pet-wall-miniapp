const petService = require('../../services/petService');
const { toYmd, calcAge } = require('../../utils/date');

function drawWeightChart(weights = []) {
  const query = wx.createSelectorQuery();
  query
    .select('#weightChart')
    .fields({ node: true, size: true })
    .exec((res) => {
      if (!res || !res[0] || !res[0].node) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const width = res[0].width;
      const height = res[0].height;
      const dpr = wx.getWindowInfo().pixelRatio;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#dbe3f1';
      ctx.strokeRect(0, 0, width, height);

      if (!weights.length) {
        ctx.fillStyle = '#6b7280';
        ctx.font = '14px sans-serif';
        ctx.fillText('暂无体重数据', 12, height / 2);
        return;
      }

      const values = weights.map((w) => Number(w.weight)).filter((n) => !Number.isNaN(n));
      if (!values.length) return;
      const min = Math.min(...values) - 0.2;
      const max = Math.max(...values) + 0.2;
      const left = 24;
      const right = width - 12;
      const top = 16;
      const bottom = height - 24;

      ctx.beginPath();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;

      values.forEach((v, i) => {
        const x = left + ((right - left) * i) / Math.max(values.length - 1, 1);
        const y = bottom - ((v - min) / Math.max(max - min, 0.1)) * (bottom - top);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
}

function recordKey(type) {
  if (type === 'vaccine') return 'vaccines';
  if (type === 'deworming') return 'dewormings';
  return 'weights';
}

Page({
  data: {
    pet: null,
    ageText: '',
    recordType: 'vaccine',
    recordTypeOptions: ['疫苗记录', '驱虫记录', '体重记录'],
    recordTypeLabel: '疫苗记录',
    recordForm: {
      date: toYmd(),
      value: ''
    }
  },

  onLoad(options) {
    this.petId = options.id;
  },

  onShow() {
    this.refresh();
  },

  async refresh() {
    const pet = await petService.getPetById(this.petId);
    if (!pet) {
      wx.showToast({ title: '宠物不存在', icon: 'none' });
      return;
    }
    this.setData({ pet, ageText: calcAge(pet.birthday) }, () => {
      drawWeightChart(pet.weights || []);
    });
  },

  onRecordTypeChange(e) {
    const idx = Number(e.detail.value);
    const map = ['vaccine', 'deworming', 'weight'];
    this.setData({
      recordType: map[idx],
      recordTypeLabel: this.data.recordTypeOptions[idx],
      'recordForm.value': ''
    });
  },

  onDateChange(e) {
    this.setData({ 'recordForm.date': e.detail.value });
  },

  onValueInput(e) {
    this.setData({ 'recordForm.value': e.detail.value });
  },

  async addRecord() {
    const { date, value } = this.data.recordForm;
    if (!value) {
      wx.showToast({ title: '请填写记录内容', icon: 'none' });
      return;
    }
    await petService.appendRecord(this.petId, this.data.recordType, { date, value });
    wx.showToast({ title: '记录成功', icon: 'success' });
    this.setData({ 'recordForm.value': '' });
    this.refresh();
  },

  editRecord(e) {
    const type = e.currentTarget.dataset.type;
    const index = Number(e.currentTarget.dataset.index);
    const key = recordKey(type);
    const target = (this.data.pet[key] || [])[index];
    if (!target) return;

    const current = type === 'weight' ? (target.weight || '') : (target.value || '');
    wx.showModal({
      title: '编辑记录',
      editable: true,
      placeholderText: '请输入新内容',
      content: current,
      success: async (res) => {
        if (!res.confirm) return;
        const nextVal = (res.content || '').trim();
        if (!nextVal) return;

        await petService.updatePet(this.petId, (pet) => {
          const arr = [...(pet[key] || [])];
          if (!arr[index]) return pet;
          if (type === 'weight') arr[index] = { ...arr[index], weight: nextVal };
          else arr[index] = { ...arr[index], value: nextVal };
          return { ...pet, [key]: arr };
        });
        wx.showToast({ title: '已更新', icon: 'success' });
        this.refresh();
      }
    });
  },

  deleteRecord(e) {
    const type = e.currentTarget.dataset.type;
    const index = Number(e.currentTarget.dataset.index);
    const key = recordKey(type);

    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复',
      success: async (res) => {
        if (!res.confirm) return;
        await petService.updatePet(this.petId, (pet) => {
          const arr = [...(pet[key] || [])];
          arr.splice(index, 1);
          return { ...pet, [key]: arr };
        });
        wx.showToast({ title: '已删除', icon: 'success' });
        this.refresh();
      }
    });
  }
});
