<template>
	<view class="page" :style="themeVars">
		<view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
			<view class="nav-btn" @tap="goBack">
				<text>←</text>
			</view>
			<text class="nav-title">{{ isEdit ? '编辑物品' : '添加物品' }}</text>
			<view class="nav-placeholder"></view>
		</view>

		<scroll-view class="form-scroll" scroll-y :style="{ height: scrollHeight + 'px' }">
			<view class="photo-section">
				<view class="photo-header">
					<text class="label">物品照片</text>
					<text class="photo-count">{{ form.photos.length }}/{{ maxPhotos }}</text>
				</view>
				<view class="photo-grid">
					<view
						v-for="(url, idx) in form.photos"
						:key="url"
						class="photo-cell"
						@tap="previewAt(idx)"
					>
						<image class="photo-thumb" :src="url" mode="aspectFill" />
						<view class="photo-del" @tap.stop="removePhotoAt(idx)">
							<text>×</text>
						</view>
					</view>
					<view
						v-if="form.photos.length < maxPhotos"
						class="photo-cell photo-add"
						@tap="onAddPhotos"
					>
						<text class="photo-add-icon">+</text>
						<text class="photo-add-text">{{ form.photos.length ? '继续添加' : '拍照/相册' }}</text>
					</view>
				</view>
				<text v-if="!form.photos.length" class="photo-tip">可添加多张，方便识别包装与保质期</text>
				<button v-if="form.photos.length" class="ocr-button" :disabled="ocrBusy" @tap="onRecognizePhoto">
					{{ ocrBusy ? '正在识别…' : '识别第一张照片的名称和日期' }}
				</button>
				<text v-if="form.photos.length" class="photo-tip">识别时照片会发送到 DeepSeek</text>
			</view>

			<view class="form-card">
				<view class="field">
					<text class="label">物品名称</text>
					<input
						class="input"
						v-model="form.name"
						placeholder="例如：纯牛奶、感冒药"
						placeholder-class="placeholder"
					/>
				</view>

				<view class="field">
					<text class="label">分类</text>
					<view class="category-grid">
						<view
							v-for="cat in categories"
							:key="cat.id"
							class="cat-item"
							:class="{ active: form.categoryId === cat.id }"
							:style="form.categoryId === cat.id ? { borderColor: cat.color, background: cat.color + '18' } : {}"
							@tap="form.categoryId = cat.id"
						>
							<text class="cat-icon">{{ cat.icon }}</text>
							<text class="cat-name">{{ cat.name }}</text>
						</view>
					</view>
				</view>

				<view class="field">
					<text class="label">过期日期</text>
					<picker mode="date" :value="form.expiryDate" :start="minDate" @change="onDateChange">
						<view class="picker-row">
							<text :class="form.expiryDate ? 'picker-val' : 'placeholder'">
								{{ form.expiryDate || '请选择过期日期' }}
							</text>
							<text class="picker-arrow">📅</text>
						</view>
					</picker>
				</view>

				<view class="field">
					<view class="label-row">
						<text class="label">提前提醒</text>
						<text class="label-hint">到期前 {{ form.remindDays }} 天提醒</text>
					</view>
					<slider
						:value="form.remindDays"
						min="1"
						max="30"
						:activeColor="theme.primary"
						backgroundColor="#e2e8f0"
						block-size="20"
						@change="onRemindChange"
					/>
					<view class="slider-marks">
						<text>1天</text>
						<text>15天</text>
						<text>30天</text>
					</view>
				</view>

				<view class="field">
					<text class="label">备注（选填）</text>
					<textarea
						class="textarea"
						v-model="form.note"
						placeholder="存放位置、开封日期等"
						placeholder-class="placeholder"
						maxlength="200"
					/>
				</view>
			</view>

			<view v-if="preview" class="preview-card" :style="{ background: `linear-gradient(135deg, ${theme.bgSoft}, ${theme.bgSoft2})`, borderColor: theme.borderLight }">
				<text class="preview-title">预览</text>
				<view class="preview-inner">
					<image v-if="form.photos.length" class="preview-photo" :src="form.photos[0]" mode="aspectFill" />
					<text v-else class="preview-icon">{{ preview.category.icon }}</text>
					<view>
						<text class="preview-name">{{ form.name || '未命名' }}</text>
						<text class="preview-status" :class="preview.status">{{ preview.label }}</text>
					</view>
				</view>
			</view>

			<view class="bottom-space"></view>
		</scroll-view>

		<view class="footer">
			<button v-if="isEdit" class="btn-delete" @tap="onDelete">删除</button>
			<button class="btn-save" :style="{ background: theme.gradientBtn }" @tap="onSave">{{ isEdit ? '保存修改' : '保存' }}</button>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { CATEGORIES, getItemById, upsertItem, deleteItem, getSettings, generateId } from '@/utils/storage.js'
import { todayStr, getExpiryStatus, getStatusLabel, daysUntilExpiry } from '@/utils/date.js'
import {
	MAX_PHOTOS,
	pickPhotosWithAction,
	previewPhotos,
	removeCloudFile,
	normalizePhotos
} from '@/utils/photo.js'
import { useTheme } from '@/utils/theme.js'
import { api } from '@/utils/api.js'

const { theme, themeVars } = useTheme()

const statusBarHeight = ref(20)
const scrollHeight = ref(500)
const isEdit = ref(false)
const editId = ref('')
const categories = CATEGORIES
const minDate = todayStr()
const maxPhotos = MAX_PHOTOS
const ocrBusy = ref(false)

const form = ref({
	name: '',
	categoryId: 'food',
	expiryDate: '',
	remindDays: 7,
	note: '',
	photos: []
})

/** 编辑时初始图片，用于保存时清理已删除文件 */
let initialPhotos = []

const preview = computed(() => {
	if (!form.value.expiryDate) return null
	const status = getExpiryStatus(form.value.expiryDate, form.value.remindDays)
	const cat = categories.find((c) => c.id === form.value.categoryId) || categories[0]
	const days = daysUntilExpiry(form.value.expiryDate)
	return {
		status,
		label: getStatusLabel(status) + ` · ${days >= 0 ? '还剩' + days + '天' : '已过期'}`,
		category: cat
	}
})

function onDateChange(e) {
	form.value.expiryDate = e.detail.value
}

function onRemindChange(e) {
	form.value.remindDays = e.detail.value
}

function goBack() {
	uni.navigateBack()
}

async function onAddPhotos() {
	try {
		const paths = await pickPhotosWithAction(form.value.photos.length)
		form.value.photos = [...form.value.photos, ...paths].slice(0, MAX_PHOTOS)
	} catch {
		/* 用户取消或已达上限 */
	}
}

async function onRecognizePhoto() {
	if (ocrBusy.value || !form.value.photos.length) return
	ocrBusy.value = true
	try {
		const result = (await api('/ocr/recognize', 'POST', { photoUrl: form.value.photos[0] })).data
		const candidateDates = !result.expiryDate ? (result.dates || []).slice(0, 6) : []
		const summary = [
			result.name ? `名称：${result.name}` : '未识别到商品名称',
			result.expiryDate ? `到期日：${result.expiryDate}` : candidateDates.length ? `识别到日期：${candidateDates.join('、')}\n请从包装上确认哪个是到期日。` : '未识别到日期，请手动选择到期日。',
			'请核对包装信息后再保存。'
		].join('\n')
		uni.showModal({
			title: '图片识别结果', content: summary,
			showCancel: !!(result.name || result.expiryDate || candidateDates.length),
			confirmText: candidateDates.length ? '选择到期日' : result.name || result.expiryDate ? '填入表单' : '知道了',
			success: ({ confirm }) => {
				if (!confirm) return
				if (result.name) form.value.name = result.name
				if (result.expiryDate) form.value.expiryDate = result.expiryDate
				else if (candidateDates.length) {
					uni.showActionSheet({
						itemList: candidateDates,
						success: ({ tapIndex }) => { form.value.expiryDate = candidateDates[tapIndex] }
					})
				}
			}
		})
	} catch (e) {
		uni.showToast({ title: e?.message || '识别失败', icon: 'none' })
	} finally {
		ocrBusy.value = false
	}
}

function previewAt(index) {
	previewPhotos(form.value.photos, form.value.photos[index])
}

function removePhotoAt(index) {
	const path = form.value.photos[index]
	form.value.photos = form.value.photos.filter((_, i) => i !== index)
}

function cleanupRemovedPhotos() {
	const current = form.value.photos
	initialPhotos.forEach((p) => {
		if (!current.includes(p)) removeCloudFile(p)
	})
}

function validate() {
	if (!form.value.name.trim()) {
		uni.showToast({ title: '请输入物品名称', icon: 'none' })
		return false
	}
	if (!form.value.expiryDate) {
		uni.showToast({ title: '请选择过期日期', icon: 'none' })
		return false
	}
	return true
}

async function onSave() {
	if (!validate()) return
	let createdAt = Date.now()
	if (isEdit.value) {
		try {
			const existing = await getItemById(editId.value)
			if (existing?.createdAt) createdAt = existing.createdAt
		} catch {
			/* ignore */
		}
	}
	const item = {
		id: isEdit.value ? editId.value : generateId(),
		name: form.value.name.trim(),
		categoryId: form.value.categoryId,
		expiryDate: form.value.expiryDate,
		remindDays: form.value.remindDays,
		note: form.value.note.trim(),
		photos: [...form.value.photos],
		createdAt,
		updatedAt: Date.now()
	}
	try {
		await upsertItem(item)
		cleanupRemovedPhotos()
		uni.showToast({ title: '保存成功', icon: 'success' })
		setTimeout(() => uni.navigateBack(), 500)
	} catch {
		/* ignore */
	}
}

function onDelete() {
	uni.showModal({
		title: '删除确认',
		content: '确定删除该物品吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					await deleteItem(editId.value)
					uni.showToast({ title: '已删除', icon: 'none' })
					setTimeout(() => uni.navigateBack(), 400)
				} catch {
					/* ignore */
				}
			}
		}
	})
}

function calcScrollHeight() {
	const sys = uni.getSystemInfoSync()
	statusBarHeight.value = sys.statusBarHeight || 20
	const navBarPx = statusBarHeight.value + uni.upx2px(112)
	const safeBottom = sys.safeAreaInsets?.bottom ?? sys.safeArea?.bottom ?? 0
	const footerPx = uni.upx2px(136) + safeBottom
	scrollHeight.value = sys.windowHeight - navBarPx - footerPx
}

onLoad(async (query) => {
	calcScrollHeight()
	try {
		const settings = await getSettings()
		form.value.remindDays = settings.defaultRemindDays

		if (query.id) {
			isEdit.value = true
			editId.value = query.id
			const item = await getItemById(query.id)
			if (item) {
				const photos = normalizePhotos(item)
				form.value = {
					name: item.name,
					categoryId: item.categoryId || 'food',
					expiryDate: item.expiryDate,
					remindDays: item.remindDays ?? settings.defaultRemindDays,
					note: item.note || '',
					photos: [...photos]
				}
				initialPhotos = [...photos]
			}
		}
	} catch {
		/* ignore */
	}
})
</script>

<style scoped>
.page {
	height: 100vh;
	overflow: hidden;
	background: #f0f4f8;
	display: flex;
	flex-direction: column;
}

.nav {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 24rpx 24rpx;
	background: #fff;
	box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
	z-index: 100;
}

.nav-btn {
	width: 72rpx;
	height: 72rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 40rpx;
	color: var(--theme-primary-deep);
}

.nav-title {
	font-size: 34rpx;
	font-weight: 600;
	color: #1e293b;
}

.nav-placeholder {
	width: 72rpx;
}

.form-scroll {
	flex-shrink: 0;
	width: 100%;
}

.photo-section {
	margin: 24rpx 32rpx 0;
	background: #fff;
	border-radius: 28rpx;
	padding: 28rpx;
	box-shadow: 0 4rpx 24rpx rgba(15, 23, 42, 0.06);
}

.photo-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 20rpx;
}

.photo-header .label {
	margin-bottom: 0;
}

.photo-count {
	font-size: 26rpx;
	color: var(--theme-primary);
	font-weight: 600;
}

.photo-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 16rpx;
}

.photo-cell {
	position: relative;
	width: calc(33.33% - 12rpx);
	height: 200rpx;
	border-radius: 20rpx;
	overflow: hidden;
}

.photo-thumb {
	width: 100%;
	height: 100%;
}

.photo-del {
	position: absolute;
	top: 8rpx;
	right: 8rpx;
	width: 44rpx;
	height: 44rpx;
	background: rgba(0, 0, 0, 0.55);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.photo-del text {
	color: #fff;
	font-size: 32rpx;
	line-height: 1;
	margin-top: -4rpx;
}

.photo-add {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	background: linear-gradient(145deg, var(--theme-bg-soft), var(--theme-bg-soft2));
	border: 2rpx dashed var(--theme-border-light);
}

.photo-add-icon {
	font-size: 56rpx;
	color: var(--theme-primary);
	font-weight: 300;
	line-height: 1;
}

.photo-add-text {
	font-size: 22rpx;
	color: var(--theme-primary-deep);
	margin-top: 8rpx;
}

.photo-tip {
	display: block;
	font-size: 24rpx;
	color: #94a3b8;
	margin-top: 16rpx;
}

.ocr-button {
	margin-top: 20rpx;
	border: 1px solid var(--theme-primary);
	border-radius: 16rpx;
	background: #fff;
	color: var(--theme-primary-deep);
	font-size: 26rpx;
}

.preview-photo {
	width: 80rpx;
	height: 80rpx;
	border-radius: 16rpx;
	flex-shrink: 0;
}

.form-card {
	margin: 24rpx 32rpx;
	background: #fff;
	border-radius: 28rpx;
	padding: 32rpx;
	box-shadow: 0 4rpx 24rpx rgba(15, 23, 42, 0.06);
}

.field {
	margin-bottom: 36rpx;
}

.field:last-child {
	margin-bottom: 0;
}

.label {
	display: block;
	font-size: 28rpx;
	font-weight: 600;
	color: #334155;
	margin-bottom: 16rpx;
}

.label-row {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 16rpx;
}

.label-hint {
	font-size: 24rpx;
	color: var(--theme-primary);
	font-weight: 500;
}

.input {
	height: 88rpx;
	background: #f8fafc;
	border-radius: 16rpx;
	padding: 0 24rpx;
	font-size: 30rpx;
	color: #1e293b;
}

.textarea {
	width: 100%;
	min-height: 160rpx;
	background: #f8fafc;
	border-radius: 16rpx;
	padding: 20rpx 24rpx;
	font-size: 28rpx;
	box-sizing: border-box;
}

.placeholder {
	color: #94a3b8;
}

.category-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 16rpx;
}

.cat-item {
	width: calc(33.33% - 12rpx);
	padding: 20rpx 8rpx;
	border-radius: 20rpx;
	border: 2rpx solid #e2e8f0;
	text-align: center;
	background: #f8fafc;
}

.cat-item.active {
	border-width: 3rpx;
}

.cat-icon {
	display: block;
	font-size: 40rpx;
}

.cat-name {
	font-size: 22rpx;
	color: #64748b;
	margin-top: 6rpx;
}

.picker-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 88rpx;
	background: #f8fafc;
	border-radius: 16rpx;
	padding: 0 24rpx;
}

.picker-val {
	font-size: 30rpx;
	color: #1e293b;
}

.picker-arrow {
	font-size: 36rpx;
}

.slider-marks {
	display: flex;
	justify-content: space-between;
	margin-top: 8rpx;
	font-size: 22rpx;
	color: #94a3b8;
}

.preview-card {
	margin: 0 32rpx 24rpx;
	border-radius: 24rpx;
	padding: 24rpx 28rpx;
	border: 1rpx solid;
}

.preview-title {
	font-size: 24rpx;
	color: var(--theme-tag-color);
	margin-bottom: 12rpx;
	display: block;
}

.preview-inner {
	display: flex;
	align-items: center;
	gap: 16rpx;
}

.preview-icon {
	font-size: 48rpx;
}

.preview-name {
	display: block;
	font-size: 30rpx;
	font-weight: 600;
	color: #1e293b;
}

.preview-status {
	font-size: 24rpx;
	margin-top: 4rpx;
	display: block;
}

.preview-status.safe {
	color: var(--theme-primary-deep);
}

.preview-status.warning {
	color: #ea580c;
}

.preview-status.expired {
	color: #dc2626;
}

.bottom-space {
	height: 200rpx;
}

.footer {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 20rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #fff;
	box-shadow: 0 -4rpx 20rpx rgba(0, 0, 0, 0.06);
	display: flex;
	gap: 20rpx;
}

.btn-save {
	flex: 1;
	height: 96rpx;
	line-height: 96rpx;
	color: #fff;
	font-size: 32rpx;
	font-weight: 600;
	border-radius: 48rpx;
	border: none;
}

.btn-delete {
	width: 200rpx;
	height: 96rpx;
	line-height: 96rpx;
	background: #fff;
	color: #dc2626;
	font-size: 30rpx;
	border-radius: 48rpx;
	border: 2rpx solid #fecaca;
}
</style>
