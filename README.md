# 萌宠信息墙（微信小程序）

## 你现在拿到的内容
- 小程序框架代码（V0 可运行）
- 方案文档与 PRD
- 可编辑 UI 原型页面
- 云函数触发器骨架

## 目录
- `pages/`：页面
- `services/`：业务层
- `utils/`：工具层
- `docs/`：方案文档、PRD、原型同步说明
- `prototype/ui-prototype.html`：可直接改的原型图
- `cloudfunctions/reminderTrigger`：提醒触发器骨架

## 本地调试
1. 打开微信开发者工具
2. 导入 `pet-wall-miniapp` 目录
3. 使用测试号 appid 或你自己的 appid
4. 编译运行

## 下一步建议
1. 用你自己的真实字段替换页面占位文案
2. 补齐 `requestSubscribeMessage` 的模板 ID
3. 把本地存储切到云数据库
4. 完成云函数提醒逻辑并绑定定时触发
