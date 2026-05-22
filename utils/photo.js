/** 拍照 / 相册选择与图片持久化（支持多张） */

export const MAX_PHOTOS = 9

/**
 * 将临时图片保存为持久路径
 * @returns {Promise<string>}
 */
export function persistImage(tempPath) {
	return new Promise((resolve) => {
		if (!tempPath) {
			resolve('')
			return
		}
		uni.saveFile({
			tempFilePath: tempPath,
			success: (res) => resolve(res.savedFilePath),
			fail: () => resolve(tempPath)
		})
	})
}

/** 批量持久化 */
export async function persistImages(tempPaths) {
	const results = await Promise.all(tempPaths.map((p) => persistImage(p)))
	return results.filter(Boolean)
}

/** 删除已保存的本地图片（失败时静默） */
export function removeSavedImage(filePath) {
	if (!filePath) return
	uni.getSavedFileInfo({
		filePath,
		success: () => {
			uni.removeSavedFile({ filePath })
		},
		fail: () => {}
	})
}

export function removeSavedImages(filePaths) {
	;(filePaths || []).forEach(removeSavedImage)
}

/**
 * 选择多张图片
 * @param {'camera'|'album'} sourceType
 * @param {number} count 最多选择张数
 * @returns {Promise<string[]>}
 */
export function choosePhotos(sourceType, count = 1) {
	const pickCount = Math.min(Math.max(1, count), MAX_PHOTOS)
	return new Promise((resolve, reject) => {
		uni.chooseImage({
			count: sourceType === 'camera' ? 1 : pickCount,
			sizeType: ['compressed'],
			sourceType: [sourceType],
			success: async (res) => {
				const temps = res.tempFilePaths || []
				if (!temps.length) {
					reject(new Error('no image'))
					return
				}
				try {
					const saved = await persistImages(temps)
					resolve(saved)
				} catch (e) {
					reject(e)
				}
			},
			fail: (err) => {
				if (err.errMsg && err.errMsg.includes('cancel')) {
					reject(new Error('cancel'))
				} else {
					reject(err)
				}
			}
		})
	})
}

/**
 * 弹出：拍照 / 相册，追加图片
 * @param {number} currentCount 已有张数
 * @returns {Promise<string[]>}
 */
export function pickPhotosWithAction(currentCount = 0) {
	const remain = MAX_PHOTOS - currentCount
	if (remain <= 0) {
		uni.showToast({ title: `最多添加 ${MAX_PHOTOS} 张`, icon: 'none' })
		return Promise.reject(new Error('limit'))
	}
	return new Promise((resolve, reject) => {
		uni.showActionSheet({
			itemList: ['拍照', '从相册选择'],
			success: async (res) => {
				const source = res.tapIndex === 0 ? 'camera' : 'album'
				try {
					const paths = await choosePhotos(source, remain)
					resolve(paths)
				} catch (e) {
					if (e?.message === 'cancel' || e?.message === 'limit') reject(e)
					else {
						uni.showToast({ title: '获取图片失败', icon: 'none' })
						reject(e)
					}
				}
			},
			fail: () => reject(new Error('cancel'))
		})
	})
}

/** 全屏预览（支持多图） */
export function previewPhotos(urls, current) {
	const list = (urls || []).filter(Boolean)
	if (!list.length) return
	uni.previewImage({
		urls: list,
		current: current || list[0]
	})
}

/** 兼容旧版单图字段 */
export function normalizePhotos(item) {
	if (!item) return []
	if (Array.isArray(item.photos) && item.photos.length) {
		return item.photos.filter(Boolean)
	}
	if (item.photo) return [item.photo]
	return []
}
