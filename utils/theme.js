import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getSettings, saveSettings } from './storage.js'

/** 预设主题 */
export const THEMES = [
	{
		id: 'teal',
		name: '青翠',
		primary: '#14b8a6',
		primaryDark: '#0d9488',
		primaryLight: '#2dd4bf',
		primaryDeep: '#0f766e',
		gradient: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 40%, #2dd4bf 100%)',
		gradientBtn: 'linear-gradient(135deg, #0d9488, #14b8a6)',
		bgSoft: '#ecfdf5',
		bgSoft2: '#f0fdfa',
		borderLight: '#99f6e4',
		tagBg: '#d1fae5',
		tagColor: '#047857',
		shadow: 'rgba(13, 148, 136, 0.45)'
	},
	{
		id: 'blue',
		name: '晴空',
		primary: '#3b82f6',
		primaryDark: '#2563eb',
		primaryLight: '#60a5fa',
		primaryDeep: '#1d4ed8',
		gradient: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 40%, #60a5fa 100%)',
		gradientBtn: 'linear-gradient(135deg, #2563eb, #3b82f6)',
		bgSoft: '#eff6ff',
		bgSoft2: '#f0f9ff',
		borderLight: '#93c5fd',
		tagBg: '#dbeafe',
		tagColor: '#1d4ed8',
		shadow: 'rgba(37, 99, 235, 0.45)'
	},
	{
		id: 'purple',
		name: '暮光',
		primary: '#8b5cf6',
		primaryDark: '#7c3aed',
		primaryLight: '#a78bfa',
		primaryDeep: '#6d28d9',
		gradient: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 40%, #a78bfa 100%)',
		gradientBtn: 'linear-gradient(135deg, #7c3aed, #8b5cf6)',
		bgSoft: '#f5f3ff',
		bgSoft2: '#faf5ff',
		borderLight: '#c4b5fd',
		tagBg: '#ede9fe',
		tagColor: '#6d28d9',
		shadow: 'rgba(124, 58, 237, 0.45)'
	},
	{
		id: 'rose',
		name: '绯红',
		primary: '#f43f5e',
		primaryDark: '#e11d48',
		primaryLight: '#fb7185',
		primaryDeep: '#be123c',
		gradient: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 40%, #fb7185 100%)',
		gradientBtn: 'linear-gradient(135deg, #e11d48, #f43f5e)',
		bgSoft: '#fff1f2',
		bgSoft2: '#fff5f6',
		borderLight: '#fda4af',
		tagBg: '#ffe4e6',
		tagColor: '#be123c',
		shadow: 'rgba(225, 29, 72, 0.45)'
	},
	{
		id: 'amber',
		name: '暖阳',
		primary: '#f59e0b',
		primaryDark: '#d97706',
		primaryLight: '#fbbf24',
		primaryDeep: '#b45309',
		gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 40%, #fbbf24 100%)',
		gradientBtn: 'linear-gradient(135deg, #d97706, #f59e0b)',
		bgSoft: '#fffbeb',
		bgSoft2: '#fffef5',
		borderLight: '#fcd34d',
		tagBg: '#fef3c7',
		tagColor: '#b45309',
		shadow: 'rgba(217, 119, 6, 0.45)'
	},
	{
		id: 'indigo',
		name: '深靛',
		primary: '#6366f1',
		primaryDark: '#4f46e5',
		primaryLight: '#818cf8',
		primaryDeep: '#4338ca',
		gradient: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 40%, #818cf8 100%)',
		gradientBtn: 'linear-gradient(135deg, #4f46e5, #6366f1)',
		bgSoft: '#eef2ff',
		bgSoft2: '#f5f7ff',
		borderLight: '#a5b4fc',
		tagBg: '#e0e7ff',
		tagColor: '#4338ca',
		shadow: 'rgba(79, 70, 229, 0.45)'
	}
]

const themeId = ref('teal')

export function getThemeById(id) {
	return THEMES.find((t) => t.id === id) || THEMES[0]
}

export const theme = computed(() => getThemeById(themeId.value))

export const themeVars = computed(() => {
	const t = theme.value
	return {
		'--theme-primary': t.primary,
		'--theme-primary-dark': t.primaryDark,
		'--theme-primary-light': t.primaryLight,
		'--theme-primary-deep': t.primaryDeep,
		'--theme-bg-soft': t.bgSoft,
		'--theme-bg-soft2': t.bgSoft2,
		'--theme-border-light': t.borderLight,
		'--theme-tag-bg': t.tagBg,
		'--theme-tag-color': t.tagColor
	}
})

export async function loadThemeFromSettings() {
	try {
		const s = await getSettings()
		themeId.value = s.themeId || 'teal'
	} catch {
		themeId.value = 'teal'
	}
}

export async function applyTheme(id) {
	themeId.value = id
	try {
		await saveSettings({ themeId: id })
	} catch {
		/* ignore */
	}
}

/** 页面内调用：自动 onShow 刷新主题 */
export function useTheme() {
	onShow(() => {
		loadThemeFromSettings()
	})
	return { theme, themeVars, THEMES, applyTheme, loadTheme: loadThemeFromSettings }
}
