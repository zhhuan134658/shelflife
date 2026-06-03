<script>
import { checkAndShowReminders } from './utils/remind.js';
import { loadThemeFromSettings } from './utils/theme.js';
import { hasValidToken, goToLogin } from './utils/auth.js';

export default {
   onLaunch() {
      if (!hasValidToken()) {
         goToLogin();
         return;
      }
      loadThemeFromSettings();
   },
   onShow() {
      if (!hasValidToken()) return;
      loadThemeFromSettings();
      // 仅 onShow 检查提醒（冷启动也会触发，避免与 onLaunch 重复弹窗）
      checkAndShowReminders();
   },
};
</script>

<style>
page {
   background-color: #f0f4f8;
   font-family:
      -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
      'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
   color: #1e293b;
   box-sizing: border-box;
}

view,
text,
input,
textarea,
button {
   box-sizing: border-box;
}

button::after {
   border: none;
}
</style>
