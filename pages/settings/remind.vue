<template>
   <view class="page" :style="themeVars">
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">提醒设置</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="scroll" scroll-y>
         <view class="card">
            <view class="row">
               <view>
                  <text class="row-label">开启提醒</text>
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
                  <text class="row-label">默认提前天数</text>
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
      </scroll-view>
   </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getSettings, saveSettings } from '@/utils/storage.js';
import { useTheme } from '@/utils/theme.js';

const { theme, themeVars } = useTheme();

const statusBarHeight = ref(20);
const settings = reactive({
   defaultRemindDays: 7,
   enableNotify: true,
});

function goBack() {
   uni.navigateBack();
}

function persist() {
   saveSettings({
      defaultRemindDays: settings.defaultRemindDays,
      enableNotify: settings.enableNotify,
   }).catch(() => {});
}

function onNotifyChange(e) {
   settings.enableNotify = e.detail.value;
   persist();
}

function onDaysChange(e) {
   settings.defaultRemindDays = e.detail.value;
   persist();
}

onLoad(async () => {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
   try {
      const s = await getSettings();
      settings.defaultRemindDays = s.defaultRemindDays;
      settings.enableNotify = s.enableNotify;
   } catch {
      /* ignore */
   }
});
</script>

<style scoped>
uni-scroll-view {
   width: initial;
}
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
   background: transparent;
}

.nav-btn {
   width: 72rpx;
   height: 72rpx;
   display: flex;
   align-items: center;
   justify-content: center;
   font-size: 40rpx;
   color: var(--theme-primary-deep);
   background: rgba(255, 255, 255, 0.6);
   border-radius: 50%;
}

.nav-title {
   font-size: 34rpx;
   font-weight: 600;
   color: var(--theme-primary-deep);
}

.nav-placeholder {
   width: 72rpx;
}

.scroll {
   flex: 1;
   height: 0;
   padding: 24rpx 32rpx;
}

.card {
   background: #fff;
   border-radius: 24rpx;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.05);
   overflow: hidden;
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

.row-label {
   font-size: 30rpx;
   font-weight: 500;
   color: #1e293b;
}

.row-desc {
   display: block;
   font-size: 24rpx;
   color: #94a3b8;
   margin-top: 6rpx;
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
</style>
