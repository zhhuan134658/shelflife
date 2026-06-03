<template>
   <view class="page" :style="themeVars">
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">设置</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="settings-scroll" scroll-y>
         <view class="section">
            <text class="section-title">账号</text>
            <view class="card">
               <view class="row">
                  <view>
                     <text class="row-title">{{
                        userInfo.nickname || userInfo.username || '用户'
                     }}</text>
                     <text class="row-desc"
                        >用户名：{{ userInfo.username || '-' }}</text
                     >
                  </view>
                  <view class="avatar-wrap">
                     <text class="avatar-text">{{
                        (userInfo.nickname || userInfo.username || 'U')
                           .charAt(0)
                           .toUpperCase()
                     }}</text>
                  </view>
               </view>
            </view>
         </view>

         <view class="section">
            <text class="section-title">主题色</text>
            <view class="card theme-card">
               <text class="theme-current">当前：{{ theme.name }}</text>
               <view class="theme-grid">
                  <view
                     v-for="t in THEMES"
                     :key="t.id"
                     class="theme-item"
                     :class="{ active: settings.themeId === t.id }"
                     @tap="onThemeSelect(t.id)"
                  >
                     <view
                        class="theme-dot"
                        :style="{ background: t.gradient }"
                     ></view>
                     <text class="theme-name">{{ t.name }}</text>
                     <text v-if="settings.themeId === t.id" class="theme-check"
                        >✓</text
                     >
                  </view>
               </view>
            </view>
         </view>

         <view class="section">
            <text class="section-title">提醒</text>
            <view class="card">
               <view class="row">
                  <view>
                     <text class="row-title">开启提醒</text>
                     <text class="row-desc"
                        >打开应用时提示即将过期/已过期物品</text
                     >
                  </view>
                  <switch
                     :checked="settings.enableNotify"
                     :color="theme.primary"
                     @change="onNotifyChange"
                  />
               </view>
               <view class="divider"></view>
               <view class="row col">
                  <view class="row-head">
                     <text class="row-title">默认提前天数</text>
                     <text class="row-val"
                        >{{ settings.defaultRemindDays }} 天</text
                     >
                  </view>
                  <slider
                     :value="settings.defaultRemindDays"
                     min="1"
                     max="30"
                     :activeColor="theme.primary"
                     @change="onDaysChange"
                  />
               </view>
            </view>
         </view>

         <view class="section">
            <text class="section-title">说明</text>
            <view class="card about">
               <text class="about-line">🌿 鲜活区间 — 帮您记录物品保质期</text>
               <text class="about-line">· 绿色：距离过期较远</text>
               <text class="about-line">· 橙色：进入您设定的提醒天数</text>
               <text class="about-line">· 红色：已经过期</text>
               <text class="about-line muted">数据云端同步，多设备共享</text>
            </view>
         </view>

         <view class="danger-zone">
            <button class="btn-clear" @tap="clearAll">清空全部数据</button>
            <button class="btn-logout" @tap="onLogout">退出登录</button>
         </view>
      </scroll-view>
   </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { getSettings, saveSettings, clearAllItems } from '@/utils/storage.js';
import { useTheme, applyTheme } from '@/utils/theme.js';
import {
   logout,
   getCachedUserInfo,
   fetchUserInfo,
   goToLogin,
} from '@/utils/auth.js';

const { theme, themeVars, THEMES } = useTheme();

const statusBarHeight = ref(20);
const userInfo = ref({});
const settings = reactive({
   defaultRemindDays: 7,
   enableNotify: true,
   themeId: 'teal',
});

async function loadSettings() {
   try {
      const s = await getSettings();
      settings.defaultRemindDays = s.defaultRemindDays;
      settings.enableNotify = s.enableNotify;
      settings.themeId = s.themeId || 'teal';
   } catch {
      /* ignore */
   }
}

async function persist() {
   try {
      await saveSettings({
         defaultRemindDays: settings.defaultRemindDays,
         enableNotify: settings.enableNotify,
         themeId: settings.themeId,
      });
   } catch {
      /* ignore */
   }
}

async function onThemeSelect(id) {
   settings.themeId = id;
   await applyTheme(id);
   uni.showToast({ title: '主题已切换', icon: 'none' });
}

function onNotifyChange(e) {
   settings.enableNotify = e.detail.value;
   persist();
}

function onDaysChange(e) {
   settings.defaultRemindDays = e.detail.value;
   persist();
}

function goBack() {
   uni.navigateBack();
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
   await loadSettings();
   // 尝试拉取最新用户信息
   const info = await fetchUserInfo();
   if (info) userInfo.value = info;
});

onShow(loadSettings);
</script>

<style scoped>
.page {
   height: 100vh;
   display: flex;
   flex-direction: column;
   background: #f0f4f8;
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

.section {
   padding: 24rpx 32rpx 0;
}

.section-title {
   font-size: 26rpx;
   color: #64748b;
   margin-bottom: 16rpx;
   display: block;
   padding-left: 8rpx;
}

.card {
   background: #fff;
   border-radius: 24rpx;
   padding: 8rpx 0;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.05);
}

.theme-card {
   padding: 28rpx 24rpx 20rpx;
}

.theme-current {
   display: block;
   font-size: 26rpx;
   color: var(--theme-primary);
   font-weight: 600;
   margin-bottom: 20rpx;
}

.theme-grid {
   display: flex;
   flex-wrap: wrap;
   gap: 20rpx;
}

.theme-item {
   position: relative;
   width: calc(33.33% - 14rpx);
   display: flex;
   flex-direction: column;
   align-items: center;
   padding: 20rpx 8rpx 16rpx;
   border-radius: 20rpx;
   border: 3rpx solid transparent;
   background: #f8fafc;
}

.theme-item.active {
   border-color: var(--theme-primary);
   background: var(--theme-bg-soft);
}

.theme-dot {
   width: 72rpx;
   height: 72rpx;
   border-radius: 50%;
   box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.12);
}

.theme-name {
   font-size: 24rpx;
   color: #475569;
   margin-top: 12rpx;
}

.theme-item.active .theme-name {
   color: var(--theme-primary-deep);
   font-weight: 600;
}

.theme-check {
   position: absolute;
   top: 8rpx;
   right: 12rpx;
   font-size: 24rpx;
   color: var(--theme-primary);
   font-weight: 700;
}

.row {
   display: flex;
   align-items: center;
   justify-content: space-between;
   padding: 28rpx 32rpx;
}

.row.col {
   flex-direction: column;
   align-items: stretch;
}

.row-head {
   display: flex;
   justify-content: space-between;
   margin-bottom: 16rpx;
}

.row-title {
   display: block;
   font-size: 30rpx;
   font-weight: 500;
   color: #1e293b;
}

.row-desc {
   display: block;
   font-size: 24rpx;
   color: #94a3b8;
   margin-top: 6rpx;
   max-width: 420rpx;
}

.row-val {
   font-size: 28rpx;
   color: var(--theme-primary);
   font-weight: 600;
}

.divider {
   height: 1rpx;
   background: #f1f5f9;
   margin: 0 32rpx;
}

.about {
   padding: 28rpx 32rpx;
}

.about-line {
   display: block;
   font-size: 28rpx;
   color: #475569;
   line-height: 1.8;
}

.about-line.muted {
   font-size: 24rpx;
   color: #94a3b8;
   margin-top: 16rpx;
}

.danger-zone {
   padding: 48rpx 32rpx 80rpx;
}

.btn-clear {
   background: #fff;
   color: #dc2626;
   font-size: 30rpx;
   border-radius: 24rpx;
   border: 2rpx solid #fecaca;
   margin-bottom: 20rpx;
}

.btn-logout {
   background: #fff;
   color: #64748b;
   font-size: 30rpx;
   border-radius: 24rpx;
   border: 2rpx solid #e2e8f0;
}

.avatar-wrap {
   width: 80rpx;
   height: 80rpx;
   border-radius: 50%;
   background: linear-gradient(135deg, #0d9488, #14b8a6);
   display: flex;
   align-items: center;
   justify-content: center;
   flex-shrink: 0;
}

.avatar-text {
   color: #fff;
   font-size: 36rpx;
   font-weight: 700;
}
</style>
