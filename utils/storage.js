import { daysUntilExpiry, getExpiryStatus } from './date.js';
import { normalizePhotos, removeSavedImages } from './photo.js';
import { hasValidToken, goToLogin } from './auth.js';

/** 清理旧版本地数据键（仅执行一次） */
const LEGACY_KEYS = [
   'freshguard_items',
   'freshguard_settings',
   'freshguard_cloud_migrated',
   'freshguard_reminded_today',
   'freshguard_device_id',
];

export const CATEGORIES = [
   { id: 'food', name: '食品', icon: '🥗', color: '#2DD4BF' },
   { id: 'dairy', name: '乳品', icon: '🥛', color: '#38BDF8' },
   { id: 'medicine', name: '药品', icon: '💊', color: '#F472B6' },
   { id: 'cosmetic', name: '化妆品', icon: '💄', color: '#A78BFA' },
   { id: 'other', name: '其他', icon: '📦', color: '#FB923C' },
];

const DEFAULT_SETTINGS = {
   defaultRemindDays: 7,
   enableNotify: true,
   themeId: 'teal',
};

let _freshguard = null;
let _legacyCleared = false;
/** 今日已提醒（仅当前运行周期，不写本地） */
let _remindedDate = '';
let _remindedIds = [];

function getFreshguard() {
   if (!_freshguard) {
      _freshguard = uniCloud.importObject('freshguard', { customUI: true });
   }
   return _freshguard;
}

function handleCloudError(e, fallbackMsg = '操作失败') {
   console.error('[freshguard]', e);
   const raw = e?.errMsg || e?.message || e?.errCode || fallbackMsg;
   const rawStr = String(raw);
   let msg = rawStr;
   if (rawStr.includes('mongo_cell_decision_not_found')) {
      msg = '请先上传 DB Schema 并部署 freshguard 云对象';
   } else if (
      rawStr.includes('USER_NOT_LOGGED_IN') ||
      rawStr.includes('token') ||
      rawStr.includes('uni-id-token-expired') ||
      rawStr.includes('uni-id-check-token-failed')
   ) {
      uni.showToast({
         title: '登录已过期，请重新登录',
         icon: 'none',
         duration: 2000,
      });
      setTimeout(() => goToLogin(), 1500);
      throw e;
   }
   uni.showToast({ title: msg.slice(0, 24), icon: 'none', duration: 3000 });
   throw e;
}

function clearLegacyLocalStorage() {
   if (_legacyCleared) return;
   _legacyCleared = true;
   for (const key of LEGACY_KEYS) {
      try {
         uni.removeStorageSync(key);
      } catch {
         /* ignore */
      }
   }
}

function checkAuth() {
   clearLegacyLocalStorage();
   if (!hasValidToken()) {
      goToLogin();
      throw new Error('未登录');
   }
}

export async function getSettings() {
   checkAuth();
   try {
      const res = await getFreshguard().getSettings();
      return { ...DEFAULT_SETTINGS, ...(res.data || {}) };
   } catch (e) {
      handleCloudError(e, '加载设置失败');
   }
}

export async function saveSettings(settings) {
   checkAuth();
   try {
      const res = await getFreshguard().saveSettings(settings);
      return { ...DEFAULT_SETTINGS, ...(res.data || settings) };
   } catch (e) {
      handleCloudError(e, '保存设置失败');
   }
}

export async function getItems() {
   checkAuth();
   try {
      const res = await getFreshguard().list();
      return res.data || [];
   } catch (e) {
      handleCloudError(e, '加载物品失败');
   }
}

export async function getItemById(id) {
   checkAuth();
   try {
      const res = await getFreshguard().getById(id);
      return res.data || null;
   } catch (e) {
      handleCloudError(e, '加载失败');
   }
}

export async function upsertItem(item) {
   checkAuth();
   try {
      const res = await getFreshguard().upsert(item);
      return res.data || item;
   } catch (e) {
      handleCloudError(e, '保存失败');
   }
}

export async function deleteItem(id) {
   checkAuth();
   try {
      await getFreshguard().remove(id);
   } catch (e) {
      handleCloudError(e, '删除失败');
   }
}

export async function clearAllItems() {
   checkAuth();
   try {
      await getFreshguard().clearAll();
   } catch (e) {
      handleCloudError(e, '清空失败');
   }
}

export function generateId() {
   return `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function enrichItem(item, settings = DEFAULT_SETTINGS) {
   const remindDays = item.remindDays ?? settings.defaultRemindDays;
   const days = daysUntilExpiry(item.expiryDate);
   const status = getExpiryStatus(item.expiryDate, remindDays);
   const cat =
      CATEGORIES.find((c) => c.id === item.categoryId) || CATEGORIES[4];
   const photos = normalizePhotos(item);
   return {
      ...item,
      photos,
      coverPhoto: photos[0] || '',
      remindDays,
      daysLeft: days,
      status,
      category: cat,
   };
}

export async function getEnrichedItems() {
   const [items, settings] = await Promise.all([getItems(), getSettings()]);
   return items
      .map((item) => enrichItem(item, settings))
      .sort((a, b) => a.daysLeft - b.daysLeft);
}

export async function getStats() {
   const items = await getEnrichedItems();
   return {
      total: items.length,
      warning: items.filter((i) => i.status === 'warning').length,
      expired: items.filter((i) => i.status === 'expired').length,
      safe: items.filter((i) => i.status === 'safe').length,
   };
}

export async function getItemsNeedRemind() {
   const settings = await getSettings();
   if (!settings.enableNotify) return [];

   const today = new Date().toDateString();
   const reminded = _remindedDate === today ? _remindedIds : [];

   const items = await getEnrichedItems();
   return items.filter(
      (item) =>
         (item.status === 'warning' || item.status === 'expired') &&
         !reminded.includes(item.id),
   );
}

export function markReminded(itemIds) {
   const today = new Date().toDateString();
   if (_remindedDate !== today) {
      _remindedDate = today;
      _remindedIds = [];
   }
   _remindedIds = [...new Set([..._remindedIds, ...itemIds])];
}

/** 列表页 onShow 时从云端重新拉取 */
export async function reloadItems() {
   return getItems();
}
