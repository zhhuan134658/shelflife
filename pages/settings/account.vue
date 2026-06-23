<template>
   <view class="page" :style="themeVars">
      <view class="nav" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="nav-btn" @tap="goBack">
            <text>←</text>
         </view>
         <text class="nav-title">账号信息</text>
         <view class="nav-placeholder"></view>
      </view>

      <scroll-view class="scroll" scroll-y>
         <!-- 头像 -->
         <view class="profile-header">
            <view class="avatar-large" @tap="onChangeAvatar">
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
            <text class="hint">点击头像更换</text>
         </view>

         <!-- 昵称 -->
         <view class="card">
            <view class="row" @tap="onEditNickname">
               <text class="row-label">昵称</text>
               <view class="row-right">
                  <text class="row-value">{{
                     userInfo.nickname || userInfo.username || '未设置'
                  }}</text>
                  <text class="row-arrow">›</text>
               </view>
            </view>
            <view class="divider"></view>
            <view class="row">
               <text class="row-label">用户名</text>
               <text class="row-value muted">{{
                  userInfo.username || '-'
               }}</text>
            </view>
         </view>
      </scroll-view>

      <!-- 修改昵称弹窗 -->
      <view
         v-if="showNicknameDialog"
         class="dialog-mask"
         @tap="closeNicknameDialog"
      >
         <view class="dialog-card" @tap.stop>
            <text class="dialog-title">修改昵称</text>
            <view class="dialog-input-wrap">
               <input
                  class="dialog-input"
                  v-model="nicknameInput"
                  placeholder="请输入新昵称"
                  placeholder-class="placeholder"
                  :maxlength="20"
                  :focus="showNicknameDialog"
               />
            </view>
            <view class="dialog-actions">
               <view class="dialog-btn cancel" @tap="closeNicknameDialog">
                  <text>取消</text>
               </view>
               <view
                  class="dialog-btn confirm"
                  :style="{ background: theme.gradientBtn }"
                  @tap="onConfirmNickname"
               >
                  <text>确定</text>
               </view>
            </view>
         </view>
      </view>
   </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useTheme } from '@/utils/theme.js';
import {
   getCachedUserInfo,
   fetchUserInfo,
   updateProfile,
   uploadAvatar,
} from '@/utils/auth.js';

const { theme, themeVars } = useTheme();

const statusBarHeight = ref(20);
const userInfo = ref({});
const avatarError = ref(false);
const showNicknameDialog = ref(false);
const nicknameInput = ref('');

function goBack() {
   uni.navigateBack();
}

function onEditNickname() {
   nicknameInput.value = userInfo.value.nickname || '';
   showNicknameDialog.value = true;
}

function closeNicknameDialog() {
   showNicknameDialog.value = false;
}

async function onConfirmNickname() {
   const val = nicknameInput.value.trim();
   if (!val) {
      uni.showToast({ title: '昵称不能为空', icon: 'none' });
      return;
   }
   if (val === (userInfo.value.nickname || '')) {
      showNicknameDialog.value = false;
      return;
   }
   try {
      uni.showLoading({ title: '保存中...' });
      const updated = await updateProfile({ nickname: val });
      userInfo.value = updated;
      showNicknameDialog.value = false;
      uni.hideLoading();
      uni.showToast({ title: '昵称已更新', icon: 'success' });
   } catch (e) {
      uni.hideLoading();
      const msg = e?.errMsg || e?.message || '修改失败';
      uni.showToast({ title: String(msg).slice(0, 30), icon: 'none' });
   }
}

function onChangeAvatar() {
   uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
         const tempPath = res.tempFilePaths[0];
         if (!tempPath) return;
         try {
            uni.showLoading({ title: '上传中...' });
            const oldAvatar = userInfo.value.avatar;
            if (oldAvatar && String(oldAvatar).startsWith('cloud://')) {
               uniCloud.deleteFile({ fileList: [oldAvatar] }).catch(() => {});
            }
            const fileID = await uploadAvatar(tempPath);
            if (!fileID) {
               uni.hideLoading();
               uni.showToast({ title: '头像上传失败', icon: 'none' });
               return;
            }
            const updated = await updateProfile({ avatar: fileID });
            userInfo.value = updated;
            avatarError.value = false;
            uni.hideLoading();
            uni.showToast({ title: '头像已更新', icon: 'success' });
         } catch (e) {
            uni.hideLoading();
            const msg = e?.errMsg || e?.message || '修改失败';
            uni.showToast({ title: String(msg).slice(0, 30), icon: 'none' });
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
}

.profile-header {
   display: flex;
   flex-direction: column;
   align-items: center;
   padding: 40rpx 32rpx 32rpx;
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
   margin-bottom: 16rpx;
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

.hint {
   font-size: 24rpx;
   color: rgba(255, 255, 255, 0.8);
   margin-top: 8rpx;
}

.card {
   margin: 0 32rpx;
   background: #fff;
   border-radius: 24rpx;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.05);
   overflow: hidden;
}

.row {
   display: flex;
   align-items: center;
   justify-content: space-between;
   padding: 32rpx 28rpx;
}

.row-label {
   font-size: 30rpx;
   color: #1e293b;
   font-weight: 500;
}

.row-right {
   display: flex;
   align-items: center;
}

.row-value {
   font-size: 28rpx;
   color: #475569;
}

.row-value.muted {
   color: #94a3b8;
}

.row-arrow {
   font-size: 36rpx;
   color: #cbd5e1;
   margin-left: 8rpx;
}

.divider {
   height: 1rpx;
   background: #f1f5f9;
   margin: 0 28rpx;
}

/* 弹窗 */
.dialog-mask {
   position: fixed;
   top: 0;
   left: 0;
   right: 0;
   bottom: 0;
   background: rgba(0, 0, 0, 0.45);
   display: flex;
   align-items: center;
   justify-content: center;
   z-index: 999;
}

.dialog-card {
   width: 580rpx;
   background: #fff;
   border-radius: 28rpx;
   padding: 40rpx 36rpx 28rpx;
   box-shadow: 0 16rpx 48rpx rgba(0, 0, 0, 0.15);
}

.dialog-title {
   display: block;
   font-size: 34rpx;
   font-weight: 600;
   color: #1e293b;
   text-align: center;
   margin-bottom: 32rpx;
}

.dialog-input-wrap {
   background: #f8fafc;
   border-radius: 16rpx;
   padding: 20rpx 24rpx;
   border: 2rpx solid #e2e8f0;
   margin-bottom: 32rpx;
}

.dialog-input {
   font-size: 30rpx;
   color: #1e293b;
   width: 100%;
}

.dialog-actions {
   display: flex;
   gap: 20rpx;
}

.dialog-btn {
   flex: 1;
   height: 88rpx;
   display: flex;
   align-items: center;
   justify-content: center;
   border-radius: 20rpx;
   font-size: 30rpx;
   font-weight: 500;
}

.dialog-btn.cancel {
   background: #f1f5f9;
   color: #64748b;
}

.dialog-btn.confirm {
   color: #fff;
}
</style>
