const db = uniCloud.database()

const DEFAULT_SETTINGS = {
	defaultRemindDays: 7,
	enableNotify: true,
	themeId: 'teal'
}

function itemsColl() {
	return db.collection('freshguard_items')
}

function settingsColl() {
	return db.collection('freshguard_settings')
}

function assertOwner(ownerId) {
	if (!ownerId || typeof ownerId !== 'string') {
		const err = new Error('ownerId required')
		err.errCode = 'INVALID_OWNER'
		throw err
	}
}

function formatItem(doc) {
	if (!doc) return null
	const { _id, owner_id, ...rest } = doc
	return { ...rest, id: rest.id || _id }
}

function cloudFileIds(photos) {
	return (photos || []).filter((p) => p && String(p).startsWith('cloud://'))
}

async function deleteCloudFiles(fileList) {
	const list = cloudFileIds(fileList)
	if (!list.length) return
	try {
		await uniCloud.deleteFile({ fileList: list })
	} catch (e) {
		console.warn('deleteFile failed', e)
	}
}

module.exports = {
	_before() {
		// 统一由云对象访问数据库，客户端 Schema 权限为 false
	},

	async list(ownerId) {
		assertOwner(ownerId)
		const res = await itemsColl().where({ owner_id: ownerId }).limit(500).get()
		const data = (res.data || [])
			.map(formatItem)
			.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
		return { data }
	},

	async getById(ownerId, id) {
		assertOwner(ownerId)
		if (!id) {
			const err = new Error('id required')
			err.errCode = 'INVALID_ID'
			throw err
		}
		const res = await itemsColl()
			.where({ owner_id: ownerId, id })
			.limit(1)
			.get()
		return { data: res.data?.[0] ? formatItem(res.data[0]) : null }
	},

	async upsert(ownerId, item) {
		assertOwner(ownerId)
		if (!item || !item.id) {
			const err = new Error('item.id required')
			err.errCode = 'INVALID_ITEM'
			throw err
		}
		const now = Date.now()
		const payload = {
			owner_id: ownerId,
			id: item.id,
			name: String(item.name || '').trim(),
			categoryId: item.categoryId || 'other',
			expiryDate: item.expiryDate,
			remindDays: item.remindDays ?? 7,
			note: String(item.note || '').trim(),
			photos: Array.isArray(item.photos) ? item.photos.filter(Boolean) : [],
			createdAt: item.createdAt || now,
			updatedAt: now
		}
		const existing = await itemsColl()
			.where({ owner_id: ownerId, id: item.id })
			.limit(1)
			.get()
		if (existing.data?.length) {
			const old = existing.data[0]
			const removed = (old.photos || []).filter((p) => !payload.photos.includes(p))
			await deleteCloudFiles(removed)
			await itemsColl().doc(old._id).update(payload)
		} else {
			await itemsColl().add(payload)
		}
		return { data: formatItem(payload) }
	},

	async remove(ownerId, id) {
		assertOwner(ownerId)
		const res = await itemsColl()
			.where({ owner_id: ownerId, id })
			.limit(1)
			.get()
		const doc = res.data?.[0]
		if (!doc) return { data: false }
		await deleteCloudFiles(doc.photos)
		await itemsColl().doc(doc._id).remove()
		return { data: true }
	},

	async clearAll(ownerId) {
		assertOwner(ownerId)
		const res = await itemsColl().where({ owner_id: ownerId }).limit(500).get()
		const docs = res.data || []
		for (const doc of docs) {
			await deleteCloudFiles(doc.photos)
		}
		if (docs.length) {
			const ids = docs.map((d) => d._id)
			await Promise.all(ids.map((_id) => itemsColl().doc(_id).remove()))
		}
		return { data: true }
	},

	async getSettings(ownerId) {
		assertOwner(ownerId)
		const res = await settingsColl().where({ owner_id: ownerId }).limit(1).get()
		if (!res.data?.length) {
			return { data: { ...DEFAULT_SETTINGS } }
		}
		const { owner_id, _id, updatedAt, ...settings } = res.data[0]
		return { data: { ...DEFAULT_SETTINGS, ...settings } }
	},

	async saveSettings(ownerId, settings) {
		assertOwner(ownerId)
		const merged = { ...DEFAULT_SETTINGS, ...settings }
		const payload = {
			owner_id: ownerId,
			defaultRemindDays: merged.defaultRemindDays,
			enableNotify: merged.enableNotify,
			themeId: merged.themeId,
			updatedAt: Date.now()
		}
		const res = await settingsColl().where({ owner_id: ownerId }).limit(1).get()
		if (res.data?.length) {
			await settingsColl().doc(res.data[0]._id).update(payload)
		} else {
			await settingsColl().add(payload)
		}
		return { data: { ...DEFAULT_SETTINGS, ...payload } }
	}
}
