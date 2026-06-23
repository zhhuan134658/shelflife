/** 用户认证管理（uni-id token） */

const TOKEN_KEY = 'uni_id_token';
const TOKEN_EXPIRED_KEY = 'uni_id_token_expired';
const USER_INFO_KEY = 'freshguard_user_info';

let _freshguard = null;

function getFreshguard() {
   if (!_freshguard) {
      _freshguard = uniCloud.importObject('freshguard', { customUI: true });
   }
   return _freshguard;
}

/** 获取本地存储的 token */
export function getToken() {
   try {
      return uni.getStorageSync(TOKEN_KEY) || '';
   } catch {
      return '';
   }
}

/** 保存 token */
export function setToken(token, tokenExpired) {
   try {
      uni.setStorageSync(TOKEN_KEY, token);
      if (tokenExpired) {
         uni.setStorageSync(TOKEN_EXPIRED_KEY, tokenExpired);
      }
   } catch {
      /* ignore */
   }
}

/** 清除 token */
export function clearToken() {
   try {
      uni.removeStorageSync(TOKEN_KEY);
      uni.removeStorageSync(TOKEN_EXPIRED_KEY);
      uni.removeStorageSync(USER_INFO_KEY);
   } catch {
      /* ignore */
   }
}

/** token 是否有效（存在且未过期） */
export function hasValidToken() {
   const token = getToken();
   if (!token) return false;
   try {
      const expired = uni.getStorageSync(TOKEN_EXPIRED_KEY) || 0;
      // 提前 1 天视为过期，避免边界问题
      return Date.now() < expired - 86400000;
   } catch {
      return !!token;
   }
}

/** 是否已登录 */
export function isLoggedIn() {
   return hasValidToken();
}

/** 缓存用户信息 */
export function cacheUserInfo(info) {
   try {
      uni.setStorageSync(USER_INFO_KEY, info);
   } catch {
      /* ignore */
   }
}

/** 获取缓存的用户信息 */
export function getCachedUserInfo() {
   try {
      return uni.getStorageSync(USER_INFO_KEY) || null;
   } catch {
      return null;
   }
}

/**
 * 登录
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{token, tokenExpired, uid}>}
 */
export async function login(username, password) {
   const fg = getFreshguard();
   const res = await fg.login({ username, password });
   const { token, tokenExpired, uid } = res.data;
   setToken(token, tokenExpired);
   // 登录成功后拉取用户信息并缓存
   try {
      const infoRes = await fg.getUserInfo();
      cacheUserInfo(infoRes.data);
   } catch {
      cacheUserInfo({ uid, username });
   }
   return res.data;
}

/**
 * 注册
 * @param {string} username
 * @param {string} password
 * @param {string} [nickname]
 * @returns {Promise<{token, tokenExpired, uid}>}
 */
export async function register(username, password, nickname) {
   const fg = getFreshguard();
   const res = await fg.register({ username, password, nickname });
   const { token, tokenExpired, uid } = res.data;
   setToken(token, tokenExpired);
   cacheUserInfo({ uid, username, nickname: nickname || username });
   return res.data;
}

/** 退出登录 */
export function logout() {
   clearToken();
}

/** 获取用户信息（优先缓存，否则从云端拉取） */
export async function fetchUserInfo() {
   const cached = getCachedUserInfo();
   if (cached) return cached;
   try {
      const fg = getFreshguard();
      const res = await fg.getUserInfo();
      cacheUserInfo(res.data);
      return res.data;
   } catch {
      return null;
   }
}

/**
 * 更新用户资料（昵称/头像）
 * @param {{ nickname?: string, avatar?: string }} profile
 * @returns {Promise<object>} 更新后的用户信息
 */
export async function updateProfile(profile) {
   const fg = getFreshguard();
   const res = await fg.updateProfile(profile);
   cacheUserInfo(res.data);
   return res.data;
}

/**
 * 上传头像到云存储
 * @param {string} tempPath 临时图片路径
 * @returns {Promise<string>} 云存储 fileID
 */
export async function uploadAvatar(tempPath) {
   if (!tempPath) return '';
   const userInfo = getCachedUserInfo();
   const userPath = userInfo?.uid || 'guest';
   const extMatch = String(tempPath).match(/\.(\w+)(?:\?|$)/);
   const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
   const safeExt = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)
      ? ext
      : 'jpg';
   const cloudPath = `freshguard/${userPath}/avatar_${Date.now()}.${safeExt}`;
   const res = await uniCloud.uploadFile({
      filePath: tempPath,
      cloudPath,
   });
   return res.fileID || '';
}

/** 跳转到登录页 */
export function goToLogin() {
   uni.reLaunch({ url: '/pages/login/login' });
}

/** 检查登录态，未登录则跳转登录页 */
export function requireLogin() {
   if (!hasValidToken()) {
      goToLogin();
      return false;
   }
   return true;
}
