import { getItemsNeedRemind, markReminded } from './storage.js'
import { getDaysText } from './date.js'

let _checking = false

/** 应用回到前台时检查并弹出提醒（冷启动由 App onShow 触发一次） */
export async function checkAndShowReminders() {
	if (_checking) return
	_checking = true
	try {
		const items = await getItemsNeedRemind()
		if (!items.length) return

		// 弹窗前先标记，避免 onLaunch/onShow 并发时重复提示
		markReminded(items.map((i) => i.id))

		const warning = items.filter((i) => i.status === 'warning')
		const expired = items.filter((i) => i.status === 'expired')

		let content = ''
		if (expired.length) {
			content += `已过期 ${expired.length} 件：${expired.slice(0, 3).map((i) => i.name).join('、')}`
			if (expired.length > 3) content += '…'
		}
		if (warning.length) {
			if (content) content += '\n'
			content += `即将过期 ${warning.length} 件：${warning.slice(0, 3).map((i) => `${i.name}(${getDaysText(i.daysLeft)})`).join('、')}`
			if (warning.length > 3) content += '…'
		}

		uni.showModal({
			title: '保质期提醒',
			content: content || '有物品需要您的关注',
			confirmText: '知道了',
			showCancel: false
		})
	} catch {
		/* ignore */
	} finally {
		_checking = false
	}
}
