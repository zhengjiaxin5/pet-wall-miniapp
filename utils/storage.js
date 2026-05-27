const KEYS = {
  PETS: 'pets_v1',
  REMINDERS: 'reminders_v1',
  SETTINGS: 'settings_v1'
};

function get(key, fallback) {
  try {
    const data = wx.getStorageSync(key);
    return data === '' || data == null ? fallback : data;
  } catch (_e) {
    return fallback;
  }
}

function set(key, value) {
  wx.setStorageSync(key, value);
}

module.exports = { KEYS, get, set };
