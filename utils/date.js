/** 日期与保质期状态工具 */

export function parseDate(str) {
	if (!str) return null
	const d = new Date(str.replace(/-/g, '/'))
	return isNaN(d.getTime()) ? null : d
}

export function formatDate(date) {
	const d = date instanceof Date ? date : parseDate(date)
	if (!d) return ''
	const y = d.getFullYear()
	const m = String(d.getMonth() + 1).padStart(2, '0')
	const day = String(d.getDate()).padStart(2, '0')
	return `${y}-${m}-${day}`
}

export function todayStr() {
	return formatDate(new Date())
}

/** 距离过期还有多少天（过期为负数） */
export function daysUntilExpiry(expiryDate) {
	const exp = parseDate(expiryDate)
	if (!exp) return 0
	const today = new Date()
	today.setHours(0, 0, 0, 0)
	exp.setHours(0, 0, 0, 0)
	return Math.ceil((exp - today) / (24 * 60 * 60 * 1000))
}

/**
 * @returns {'safe'|'warning'|'expired'}
 */
export function getExpiryStatus(expiryDate, remindDays = 7) {
	const days = daysUntilExpiry(expiryDate)
	if (days < 0) return 'expired'
	if (days <= remindDays) return 'warning'
	return 'safe'
}

export function getStatusLabel(status) {
	const map = { safe: '新鲜', warning: '即将过期', expired: '已过期' }
	return map[status] || '未知'
}

export function getDaysText(days) {
	if (days < 0) return `已过期 ${Math.abs(days)} 天`
	if (days === 0) return '今天过期'
	if (days === 1) return '明天过期'
	return `还剩 ${days} 天`
}

/** 进度条百分比：从购买/创建到过期 */
export function getProgressPercent(expiryDate, createdAt) {
	const exp = parseDate(expiryDate)
	const start = createdAt ? new Date(createdAt) : new Date()
	if (!exp) return 0
	start.setHours(0, 0, 0, 0)
	exp.setHours(0, 0, 0, 0)
	const total = exp - start
	if (total <= 0) return 100
	const elapsed = Date.now() - start.getTime()
	return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))
}
