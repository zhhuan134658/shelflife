<script>
import { checkAndShowReminders } from './utils/remind.js'
import { loadThemeFromSettings } from './utils/theme.js'

export default {
	onLaunch() {
		loadThemeFromSettings()
		checkAndShowReminders()
	},
	onShow() {
		loadThemeFromSettings()
		checkAndShowReminders()
	}
}
</script>

<style>
page {
	background-color: #f0f4f8;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB',
		'Microsoft YaHei', sans-serif;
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
