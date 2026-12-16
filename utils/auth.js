import { api, uploadImage } from './api.js';

const TOKEN_KEY = 'freshguard_api_token';
const EXPIRES_KEY = 'freshguard_api_token_expired';
const USER_KEY = 'freshguard_user_info';

export function getToken() { return uni.getStorageSync(TOKEN_KEY) || ''; }
export function hasValidToken() { return !!getToken() && Date.now() < Number(uni.getStorageSync(EXPIRES_KEY) || 0) - 60000; }
export const isLoggedIn = hasValidToken;
export function getCachedUserInfo() { return uni.getStorageSync(USER_KEY) || null; }
export function cacheUserInfo(info) { uni.setStorageSync(USER_KEY, info); }
function saveLogin(data) {
   uni.setStorageSync(TOKEN_KEY, data.token);
   uni.setStorageSync(EXPIRES_KEY, data.tokenExpired);
   cacheUserInfo({ uid: data.uid, username: data.username, nickname: data.nickname, avatar: data.avatar, register_date: data.register_date });
   return data;
}
export async function login(username, password) { return saveLogin((await api('/login', 'POST', { username, password }, false)).data); }
export async function register(username, password, nickname) { return saveLogin((await api('/register', 'POST', { username, password, nickname }, false)).data); }
export function logout() {
   api('/logout', 'POST').catch(() => {});
   uni.removeStorageSync(TOKEN_KEY);
   uni.removeStorageSync(EXPIRES_KEY);
   uni.removeStorageSync(USER_KEY);
}
export async function fetchUserInfo() {
   try { const info = (await api('/me')).data; cacheUserInfo(info); return info; }
   catch { return getCachedUserInfo(); }
}
export async function updateProfile(profile) {
   const info = (await api('/me', 'PATCH', profile)).data;
   cacheUserInfo(info);
   return info;
}
export const uploadAvatar = uploadImage;
export function goToLogin() { uni.reLaunch({ url: '/pages/login/login' }); }
export function requireLogin() { if (!hasValidToken()) { goToLogin(); return false; } return true; }
