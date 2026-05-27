const config = require('./config');
const petService = require('./services/petService');

App({
  onLaunch() {
    if (config.cloudbase.useCloud) {
      if (!wx.cloud) {
        console.warn('当前基础库不支持 wx.cloud');
        return;
      }
      wx.cloud.init({
        env: config.cloudbase.envId,
        traceUser: true
      });

      // Auto-migrate existing local data once after cloud initialization.
      setTimeout(async () => {
        try {
          await petService.autoMigrateIfNeeded();
        } catch (_e) {
          // Silent fallback to avoid blocking app startup.
        }
      }, 0);
    }
  }
});
