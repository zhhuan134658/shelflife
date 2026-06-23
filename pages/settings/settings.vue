<template>
   <view class="page" :style="themeVars">
      <!-- 导航栏 -->
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">设置</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="settings-scroll" scroll-y>
         <!-- 头像 & 昵称区域 -->
         <view class="profile-header">
            <view class="avatar-large" @tap="goAccount">
               <image
                  v-if="userInfo.avatar && !avatarError"
                  class="avatar-large-img"
                  :src="userInfo.avatar"
                  mode="aspectFill"
                  @error="avatarError = true"
               />
               <text v-else class="avatar-large-text">{{
                  (userInfo.nickname || userInfo.username || 'U')
                     .charAt(0)
                     .toUpperCase()
               }}</text>
               <view class="avatar-camera-badge">
                  <text>📷</text>
               </view>
            </view>
            <text class="profile-name">{{
               userInfo.nickname || userInfo.username || '用户'
            }}</text>
         </view>

         <!-- 菜单卡片 -->
         <view class="menu-card">
            <view class="menu-item" @tap="goAccount">
               <text class="menu-icon">👤</text>
               <text class="menu-label">账号信息</text>
               <text class="menu-arrow">›</text>
            </view>
            <view class="menu-divider"></view>
            <view class="menu-item" @tap="goRemind">
               <text class="menu-icon">🔔</text>
               <text class="menu-label">提醒设置</text>
               <text class="menu-arrow">›</text>
            </view>
            <view class="menu-divider"></view>
            <view class="menu-item" @tap="goTheme">
               <text class="menu-icon">🎨</text>
               <text class="menu-label">主题色</text>
               <text class="menu-value">{{ theme.name }}</text>
               <text class="menu-arrow">›</text>
            </view>
            <view class="menu-divider"></view>
            <view class="menu-item" @tap="goAbout">
               <text class="menu-icon">ℹ️</text>
               <text class="menu-label">关于</text>
               <text class="menu-arrow">›</text>
            </view>
         </view>

         <!-- 底部操作按钮 -->
         <view class="bottom-actions">
            <button class="btn-logout" @tap="onLogout">退出登录</button>
            <button class="btn-clear" @tap="clearAll">清空全部数据</button>
         </view>
      </scroll-view>
   </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { clearAllItems } from '@/utils/storage.js';
import { useTheme } from '@/utils/theme.js';
import {
   logout,
   getCachedUserInfo,
   fetchUserInfo,
   goToLogin,
} from '@/utils/auth.js';

const { theme, themeVars } = useTheme();

const statusBarHeight = ref(20);
const userInfo = ref({});
const avatarError = ref(false);

function goBack() {
   uni.navigateBack();
}

function goAccount() {
   uni.navigateTo({ url: '/pages/settings/account' });
}

function goRemind() {
   uni.navigateTo({ url: '/pages/settings/remind' });
}

function goTheme() {
   uni.navigateTo({ url: '/pages/settings/theme' });
}

function goAbout() {
   uni.navigateTo({ url: '/pages/settings/about' });
}

function onLogout() {
   uni.showModal({
      title: '退出登录',
      content: '退出后需要重新登录才能查看数据',
      success: (res) => {
         if (res.confirm) {
            logout();
            goToLogin();
         }
      },
   });
}

function clearAll() {
   uni.showModal({
      title: '清空数据',
      content: '将删除所有物品记录，且无法恢复，确定继续吗？',
      confirmColor: '#dc2626',
      success: async (res) => {
         if (res.confirm) {
            try {
               await clearAllItems();
               uni.showToast({ title: '已清空', icon: 'none' });
            } catch {
               /* ignore */
            }
         }
      },
   });
}

onLoad(async () => {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
   userInfo.value = getCachedUserInfo() || {};
   const info = await fetchUserInfo();
   if (info) userInfo.value = info;
});

onShow(async () => {
   userInfo.value = getCachedUserInfo() || {};
   const info = await fetchUserInfo();
   if (info) userInfo.value = info;
});
</script>

<style scoped>
.page {
   height: 100vh;
   display: flex;
   flex-direction: column;
   background: var(--theme-gradient);
   overflow: hidden;
}

.nav {
   flex-shrink: 0;
   display: flex;
   align-items: center;
   justify-content: space-between;
   padding: 16rpx 24rpx 24rpx;
   background: #fff;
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

.settings-scroll {
   flex: 1;
   height: 0;
}

/* ===== 头像区域 ===== */
.profile-header {
   display: flex;
   flex-direction: column;
   align-items: center;
   padding: 48rpx 32rpx 32rpx;
}

.avatar-large {
   width: 160rpx;
   height: 160rpx;
   border-radius: 50%;
   background: linear-gradient(135deg, #0d9488, #14b8a6, #2dd4bf);
   display: flex;
   align-items: center;
   justify-content: center;
   position: relative;
   box-shadow: 0 8rpx 32rpx rgba(13, 148, 136, 0.35);
   margin-bottom: 20rpx;
}

.avatar-large-img {
   width: 160rpx;
   height: 160rpx;
   border-radius: 50%;
}

.avatar-large-text {
   color: #fff;
   font-size: 72rpx;
   font-weight: 700;
}

.avatar-camera-badge {
   position: absolute;
   bottom: 4rpx;
   right: 4rpx;
   width: 48rpx;
   height: 48rpx;
   border-radius: 50%;
   background: #fff;
   border: 3rpx solid #e2e8f0;
   display: flex;
   align-items: center;
   justify-content: center;
   font-size: 24rpx;
   box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.profile-name {
   font-size: 38rpx;
   font-weight: 700;
   color: #1e293b;
   margin-top: 4rpx;
}

/* ===== 菜单卡片 ===== */
.menu-card {
   margin: 0 32rpx;
   background: #fff;
   border-radius: 24rpx;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.05);
   overflow: hidden;
}

.menu-item {
   display: flex;
   align-items: center;
   padding: 32rpx 28rpx;
}

.menu-icon {
   font-size: 36rpx;
   margin-right: 20rpx;
   width: 48rpx;
   text-align: center;
}

.menu-label {
   flex: 1;
   font-size: 30rpx;
   color: #1e293b;
}

.menu-value {
   font-size: 26rpx;
   color: var(--theme-primary);
   margin-right: 8rpx;
}

.menu-arrow {
   font-size: 36rpx;
   color: #cbd5e1;
   font-weight: 300;
}

.menu-divider {
   height: 1rpx;
   background: #f1f5f9;
   margin: 0 28rpx;
}

/* ===== 底部操作按钮 ===== */
.bottom-actions {
   padding: 48rpx 32rpx 80rpx;
}

.btn-logout {
   width: 100%;
   background: #fef2f2;
   color: #dc2626;
   font-size: 30rpx;
   border-radius: 24rpx;
   border: 2rpx solid #fecaca;
   margin-bottom: 20rpx;
   height: 96rpx;
   line-height: 96rpx;
}

.btn-clear {
   width: 100%;
   background: #fff;
   color: #ef4444;
   font-size: 30rpx;
   border-radius: 24rpx;
   border: 2rpx solid #fecaca;
   height: 96rpx;
   line-height: 96rpx;
}
</style>
