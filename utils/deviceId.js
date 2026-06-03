/** 无登录场景下用设备 ID 隔离云端数据 */
const DEVICE_KEY = 'freshguard_device_id'

export function getDeviceId() {
	let id = ''
	try {
		id = uni.getStorageSync(DEVICE_KEY) || ''
	} catch {
		id = ''
	}
	if (!id) {
		id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
		try {
			uni.setStorageSync(DEVICE_KEY, id)
		} catch {
			/* ignore */
		}
	}
	return id
}
