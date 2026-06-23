<template>
   <view class="page" :style="themeVars">
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">主题色</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="scroll" scroll-y>
         <view class="card">
            <text class="card-title">预设主题</text>
            <view class="theme-grid">
               <view
                  v-for="t in THEMES"
                  :key="t.id"
                  class="theme-item"
                  :class="{ active: themeId === t.id }"
                  @tap="onThemeSelect(t.id)"
               >
                  <view
                     class="theme-dot"
                     :style="{ background: t.gradient }"
                  ></view>
                  <text class="theme-name">{{ t.name }}</text>
                  <text v-if="themeId === t.id" class="theme-check">✓</text>
               </view>
               <view
                  class="theme-item"
                  :class="{ active: themeId === 'custom' }"
                  @tap="openCustomPicker"
               >
                  <view
                     class="theme-dot custom-dot"
                     :style="{ background: customPreviewGradient }"
                  >
                     <text class="custom-dot-icon">🎨</text>
                  </view>
                  <text class="theme-name">自定义</text>
                  <text v-if="themeId === 'custom'" class="theme-check">✓</text>
               </view>
            </view>
         </view>

         <!-- 自定义颜色选择器 -->
         <view v-if="showCustomPicker" class="card picker-card">
            <text class="card-title">自选颜色</text>
            <view class="hue-preview-wrap">
               <view
                  class="hue-preview"
                  :style="{ background: customPreviewGradient }"
               ></view>
               <text class="hue-preview-label">预览效果</text>
            </view>
            <view class="hue-slider-wrap">
               <view class="hue-slider-track">
                  <view
                     class="hue-slider-thumb"
                     :style="{ left: huePercent + '%' }"
                  ></view>
               </view>
               <slider
                  class="hue-slider"
                  :value="hueSliderVal"
                  min="0"
                  max="360"
                  step="1"
                  activeColor="transparent"
                  backgroundColor="transparent"
                  block-size="0"
                  @change="onHueChange"
                  @changing="onHueChanging"
               />
            </view>
            <view class="hue-actions">
               <view class="action-btn cancel" @tap="showCustomPicker = false">
                  <text>取消</text>
               </view>
               <view
                  class="action-btn confirm"
                  :style="{ background: theme.gradientBtn }"
                  @tap="onConfirmCustomColor"
               >
                  <text>应用</text>
               </view>
            </view>
         </view>
      </scroll-view>
   </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import {
   useTheme,
   applyTheme,
   applyCustomTheme,
   customHue,
   buildCustomTheme,
} from '@/utils/theme.js';

const { theme, themeVars, THEMES } = useTheme();

const statusBarHeight = ref(20);
const themeId = ref('teal');
const showCustomPicker = ref(false);
const hueSliderVal = ref(customHue.value || 180);

const customPreviewGradient = computed(() => {
   const t = buildCustomTheme(hueSliderVal.value);
   return t.gradient;
});

const huePercent = computed(() => {
   return (hueSliderVal.value / 360) * 100;
});

function goBack() {
   uni.navigateBack();
}

async function onThemeSelect(id) {
   themeId.value = id;
   await applyTheme(id);
   uni.showToast({ title: '主题已切换', icon: 'none' });
}

function openCustomPicker() {
   hueSliderVal.value = customHue.value || 180;
   showCustomPicker.value = true;
}

function onHueChanging(e) {
   hueSliderVal.value = e.detail.value;
}

function onHueChange(e) {
   hueSliderVal.value = e.detail.value;
}

async function onConfirmCustomColor() {
   showCustomPicker.value = false;
   themeId.value = 'custom';
   await applyCustomTheme(hueSliderVal.value);
   uni.showToast({ title: '自定义颜色已应用', icon: 'success' });
}

onLoad(() => {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
   themeId.value = theme.value.id;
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
   padding: 28rpx 24rpx 20rpx;
}

.card-title {
   display: block;
   font-size: 28rpx;
   color: #64748b;
   margin-bottom: 20rpx;
   padding-left: 8rpx;
}

.picker-card {
   margin-top: 24rpx;
}

/* 主题网格 */
.theme-grid {
   display: flex;
   flex-wrap: wrap;
   gap: 16rpx;
   justify-content: center;
}

.theme-item {
   position: relative;
   width: calc(33.33% - 12rpx);
   display: flex;
   flex-direction: column;
   align-items: center;
   padding: 18rpx 8rpx 14rpx;
   border-radius: 16rpx;
   border: 3rpx solid transparent;
   background: #f8fafc;
}

.theme-item.active {
   border-color: var(--theme-primary);
   background: var(--theme-bg-soft);
}

.theme-dot {
   width: 60rpx;
   height: 60rpx;
   border-radius: 50%;
   box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
}

.custom-dot {
   background: conic-gradient(
      red,
      yellow,
      lime,
      cyan,
      blue,
      magenta,
      red
   ) !important;
   display: flex;
   align-items: center;
   justify-content: center;
}

.custom-dot-icon {
   font-size: 30rpx;
}

.theme-name {
   font-size: 22rpx;
   color: #475569;
   margin-top: 8rpx;
}

.theme-item.active .theme-name {
   color: var(--theme-primary-deep);
   font-weight: 600;
}

.theme-check {
   position: absolute;
   top: 6rpx;
   right: 10rpx;
   font-size: 22rpx;
   color: var(--theme-primary);
   font-weight: 700;
}

/* 色相选择器 */
.hue-preview-wrap {
   display: flex;
   flex-direction: column;
   align-items: center;
   margin-bottom: 28rpx;
}

.hue-preview {
   width: 120rpx;
   height: 120rpx;
   border-radius: 50%;
   box-shadow: 0 8rpx 28rpx rgba(0, 0, 0, 0.15);
   border: 6rpx solid #fff;
}

.hue-preview-label {
   font-size: 24rpx;
   color: #94a3b8;
   margin-top: 12rpx;
}

.hue-slider-wrap {
   position: relative;
   height: 64rpx;
   margin-bottom: 28rpx;
}

.hue-slider-track {
   position: absolute;
   top: 50%;
   left: 0;
   right: 0;
   height: 24rpx;
   transform: translateY(-50%);
   border-radius: 12rpx;
   background: linear-gradient(
      to right,
      #ff0000,
      #ffff00,
      #00ff00,
      #00ffff,
      #0000ff,
      #ff00ff,
      #ff0000
   );
}

.hue-slider-thumb {
   position: absolute;
   top: 50%;
   width: 44rpx;
   height: 44rpx;
   border-radius: 50%;
   background: #fff;
   border: 4rpx solid #e2e8f0;
   box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.15);
   transform: translate(-50%, -50%);
   z-index: 2;
   pointer-events: none;
}

.hue-slider {
   position: absolute;
   top: 0;
   left: 0;
   right: 0;
   bottom: 0;
   z-index: 3;
   opacity: 0;
}

.hue-actions {
   display: flex;
   gap: 20rpx;
}

.action-btn {
   flex: 1;
   height: 80rpx;
   display: flex;
   align-items: center;
   justify-content: center;
   border-radius: 20rpx;
   font-size: 28rpx;
   font-weight: 500;
}

.action-btn.cancel {
   background: #f1f5f9;
   color: #64748b;
}

.action-btn.confirm {
   color: #fff;
}
</style>
