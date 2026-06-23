<template>
   <view class="page" :style="themeVars">
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">关于</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="scroll" scroll-y>
         <view class="card">
            <text class="about-line">🌿 鲜活区间 — 帮您记录物品保质期</text>
            <text class="about-line">· 绿色：距离过期较远</text>
            <text class="about-line">· 橙色：进入提醒天数范围</text>
            <text class="about-line">· 红色：已经过期</text>
            <text class="about-line muted">数据云端同步，多设备共享</text>
         </view>
      </scroll-view>
   </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useTheme } from '@/utils/theme.js';

const { themeVars } = useTheme();

const statusBarHeight = ref(20);

function goBack() {
   uni.navigateBack();
}

onLoad(() => {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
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
   margin: 0 1rem;
   background: #fff;
   border-radius: 24rpx;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.05);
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
</style>
