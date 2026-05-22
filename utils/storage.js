import { daysUntilExpiry, getExpiryStatus } from './date.js'
import { removeSavedImages, normalizePhotos } from './photo.js'

const ITEMS_KEY = 'freshguard_items'
const SETTINGS_KEY = 'freshguard_settings'
const REMINDED_KEY = 'freshguard_reminded_today'

export const CATEGORIES = [
	{ id: 'food', name: '食品', icon: '🥗', color: '#2DD4BF' },
	{ id: 'dairy', name: '乳品', icon: '🥛', color: '#38BDF8' },
	{ id: 'medicine', name: '药品', icon: '💊', color: '#F472B6' },
	{ id: 'cosmetic', name: '化妆品', icon: '💄', color: '#A78BFA' },
	{ id: 'other', name: '其他', icon: '📦', color: '#FB923C' }
]

const DEFAULT_SETTINGS = {
	defaultRemindDays: 7,
	enableNotify: true,
	themeId: 'teal'
}

export function getSettings() {
	try {
		const raw = uni.getStorageSync(SETTINGS_KEY)
		return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS }
	} catch {
		return { ...DEFAULT_SETTINGS }
	}
}

export function saveSettings(settings) {
	uni.setStorageSync(SETTINGS_KEY, JSON.stringify({ ...getSettings(), ...settings }))
}

export function getItems() {
	try {
		const raw = uni.getStorageSync(ITEMS_KEY)
		return raw ? JSON.parse(raw) : []
	} catch {
		return []
	}
}

export function saveItems(items) {
	uni.setStorageSync(ITEMS_KEY, JSON.stringify(items))
}

export function getItemById(id) {
	return getItems().find((item) => item.id === id) || null
}

export function upsertItem(item) {
	const items = getItems()
	const idx = items.findIndex((i) => i.id === item.id)
	if (idx >= 0) items[idx] = item
	else items.unshift(item)
	saveItems(items)
	return item
}

export function deleteItem(id) {
	const items = getItems()
	const target = items.find((i) => i.id === id)
	removeSavedImages(normalizePhotos(target))
	saveItems(items.filter((i) => i.id !== id))
}

export function generateId() {
	return `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function enrichItem(item) {
	const settings = getSettings()
	const remindDays = item.remindDays ?? settings.defaultRemindDays
	const days = daysUntilExpiry(item.expiryDate)
	const status = getExpiryStatus(item.expiryDate, remindDays)
	const cat = CATEGORIES.find((c) => c.id === item.categoryId) || CATEGORIES[4]
	const photos = normalizePhotos(item)
	return {
		...item,
		photos,
		coverPhoto: photos[0] || '',
		remindDays,
		daysLeft: days,
		status,
		category: cat
	}
}

export function getEnrichedItems() {
	return getItems().map(enrichItem).sort((a, b) => a.daysLeft - b.daysLeft)
}

export function getStats() {
	const items = getEnrichedItems()
	return {
		total: items.length,
		warning: items.filter((i) => i.status === 'warning').length,
		expired: items.filter((i) => i.status === 'expired').length,
		safe: items.filter((i) => i.status === 'safe').length
	}
}

/** 需要提醒且今日尚未弹窗的物品 */
export function getItemsNeedRemind() {
	const settings = getSettings()
	if (!settings.enableNotify) return []
	const today = new Date().toDateString()
	let reminded = []
	try {
		const raw = uni.getStorageSync(REMINDED_KEY)
		if (raw) {
			const data = JSON.parse(raw)
			if (data.date === today) reminded = data.ids || []
		}
	} catch { /* ignore */ }

	return getEnrichedItems().filter(
		(item) =>
			(item.status === 'warning' || item.status === 'expired') &&
			!reminded.includes(item.id)
	)
}

export function markReminded(itemIds) {
	const today = new Date().toDateString()
	let ids = []
	try {
		const raw = uni.getStorageSync(REMINDED_KEY)
		if (raw) {
			const data = JSON.parse(raw)
			if (data.date === today) ids = data.ids || []
		}
	} catch { /* ignore */ }
	uni.setStorageSync(
		REMINDED_KEY,
		JSON.stringify({ date: today, ids: [...new Set([...ids, ...itemIds])] })
	)
}
