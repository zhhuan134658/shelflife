<template>
   <view class="page">
      <view class="bg-decor">
         <view class="bg-circle c1"></view>
         <view class="bg-circle c2"></view>
         <view class="bg-circle c3"></view>
      </view>

      <view
         class="container"
         :style="{ paddingTop: statusBarHeight + 40 + 'px' }"
      >
         <view class="logo-area">
            <text class="logo-icon">🌿</text>
            <text class="app-title">鲜活区间</text>
            <text class="app-sub">保质期管家</text>
         </view>

         <view class="form-card">
            <view class="tab-row">
               <view
                  class="tab-item"
                  :class="{ active: mode === 'login' }"
                  @tap="mode = 'login'"
               >
                  <text>登录</text>
               </view>
               <view
                  class="tab-item"
                  :class="{ active: mode === 'register' }"
                  @tap="mode = 'register'"
               >
                  <text>注册</text>
               </view>
            </view>

            <view class="field">
               <text class="label">用户名</text>
               <view class="input-wrap">
                  <text class="input-icon">👤</text>
                  <input
                     class="input"
                     v-model="form.username"
                     placeholder="请输入用户名"
                     placeholder-class="placeholder"
                     :maxlength="20"
                  />
               </view>
            </view>

            <view class="field">
               <text class="label">密码</text>
               <view class="input-wrap">
                  <text class="input-icon">🔒</text>
                  <input
                     class="input"
                     v-model="form.password"
                     placeholder="请输入密码（至少6位）"
                     placeholder-class="placeholder"
                     type="password"
                     :maxlength="32"
                  />
               </view>
            </view>

            <view v-if="mode === 'register'" class="field">
               <text class="label">确认密码</text>
               <view class="input-wrap">
                  <text class="input-icon">🔒</text>
                  <input
                     class="input"
                     v-model="form.confirmPassword"
                     placeholder="再次输入密码"
                     placeholder-class="placeholder"
                     type="password"
                     :maxlength="32"
                  />
               </view>
            </view>

            <view v-if="mode === 'register'" class="field">
               <text class="label"
                  >昵称 <text class="label-hint">（选填）</text></text
               >
               <view class="input-wrap">
                  <text class="input-icon">✏️</text>
                  <input
                     class="input"
                     v-model="form.nickname"
                     placeholder="给自己起个名字"
                     placeholder-class="placeholder"
                     :maxlength="20"
                  />
               </view>
            </view>

            <button
               class="btn-submit"
               :disabled="loading"
               :style="{ background: btnGradient }"
               @tap="onSubmit"
            >
               <text v-if="loading" class="btn-loading">处理中...</text>
               <text v-else>{{ mode === 'login' ? '登 录' : '注 册' }}</text>
            </button>

            <view class="switch-hint">
               <text class="switch-text" @tap="toggleMode">
                  {{
                     mode === 'login'
                        ? '没有账号？点击注册'
                        : '已有账号？点击登录'
                  }}
               </text>
            </view>
         </view>
      </view>
   </view>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { login, register, hasValidToken } from '@/utils/auth.js';
import { useTheme } from '@/utils/theme.js';

const { theme } = useTheme();

const statusBarHeight = ref(20);
const mode = ref('login');
const loading = ref(false);

const form = reactive({
   username: '',
   password: '',
   confirmPassword: '',
   nickname: '',
});

const btnGradient = 'linear-gradient(135deg, #0d9488, #14b8a6)';

function toggleMode() {
   mode.value = mode.value === 'login' ? 'register' : 'login';
   form.password = '';
   form.confirmPassword = '';
}

function validate() {
   if (!form.username.trim()) {
      uni.showToast({ title: '请输入用户名', icon: 'none' });
      return false;
   }
   if (form.username.trim().length < 3) {
      uni.showToast({ title: '用户名至少3个字符', icon: 'none' });
      return false;
   }
   if (!form.password) {
      uni.showToast({ title: '请输入密码', icon: 'none' });
      return false;
   }
   if (form.password.length < 6) {
      uni.showToast({ title: '密码至少6位', icon: 'none' });
      return false;
   }
   if (mode.value === 'register') {
      if (form.password !== form.confirmPassword) {
         uni.showToast({ title: '两次密码不一致', icon: 'none' });
         return false;
      }
   }
   return true;
}

async function onSubmit() {
   if (!validate()) return;
   if (loading.value) return;
   loading.value = true;
   try {
      if (mode.value === 'login') {
         await login(form.username.trim(), form.password);
         uni.showToast({ title: '登录成功', icon: 'success' });
      } else {
         await register(
            form.username.trim(),
            form.password,
            form.nickname.trim(),
         );
         uni.showToast({ title: '注册成功', icon: 'success' });
      }
      setTimeout(() => {
         uni.reLaunch({ url: '/pages/index/index' });
      }, 600);
   } catch (e) {
      const msg = e?.errMsg || e?.message || '操作失败';
      uni.showToast({
         title: String(msg).slice(0, 30),
         icon: 'none',
         duration: 3000,
      });
   } finally {
      loading.value = false;
   }
}

onLoad(() => {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
   // 已登录则直接跳首页
   if (hasValidToken()) {
      uni.reLaunch({ url: '/pages/index/index' });
   }
});
</script>

<style scoped>
.page {
   min-height: 100vh;
   background: #f0f4f8;
   position: relative;
   overflow: hidden;
}

.bg-decor {
   position: absolute;
   top: 0;
   left: 0;
   right: 0;
   height: 600rpx;
   overflow: hidden;
}

.bg-circle {
   position: absolute;
   border-radius: 50%;
}

.bg-circle.c1 {
   width: 500rpx;
   height: 500rpx;
   background: rgba(20, 184, 166, 0.15);
   top: -120rpx;
   right: -80rpx;
}

.bg-circle.c2 {
   width: 300rpx;
   height: 300rpx;
   background: rgba(45, 212, 191, 0.12);
   top: 100rpx;
   left: -60rpx;
}

.bg-circle.c3 {
   width: 200rpx;
   height: 200rpx;
   background: rgba(13, 148, 136, 0.08);
   top: 320rpx;
   right: 60rpx;
}

.container {
   position: relative;
   padding: 0 48rpx;
}

.logo-area {
   display: flex;
   flex-direction: column;
   align-items: center;
   padding: 60rpx 0 48rpx;
}

.logo-icon {
   font-size: 100rpx;
   margin-bottom: 16rpx;
}

.app-title {
   font-size: 52rpx;
   font-weight: 800;
   color: #0f766e;
   letter-spacing: 4rpx;
}

.app-sub {
   font-size: 28rpx;
   color: #64748b;
   margin-top: 8rpx;
}

.form-card {
   background: #fff;
   border-radius: 36rpx;
   padding: 40rpx 36rpx;
   box-shadow: 0 8rpx 40rpx rgba(15, 23, 42, 0.08);
}

.tab-row {
   display: flex;
   background: #f1f5f9;
   border-radius: 20rpx;
   padding: 6rpx;
   margin-bottom: 40rpx;
}

.tab-item {
   flex: 1;
   text-align: center;
   padding: 20rpx 0;
   border-radius: 16rpx;
   font-size: 30rpx;
   color: #64748b;
   transition: all 0.2s;
}

.tab-item.active {
   background: #fff;
   color: #0f766e;
   font-weight: 600;
   box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}

.field {
   margin-bottom: 32rpx;
}

.label {
   display: block;
   font-size: 28rpx;
   font-weight: 600;
   color: #334155;
   margin-bottom: 12rpx;
}

.label-hint {
   font-size: 24rpx;
   color: #94a3b8;
   font-weight: 400;
}

.input-wrap {
   display: flex;
   align-items: center;
   height: 96rpx;
   background: #f8fafc;
   border-radius: 20rpx;
   padding: 0 24rpx;
   border: 2rpx solid #e2e8f0;
}

.input-icon {
   font-size: 36rpx;
   margin-right: 16rpx;
   flex-shrink: 0;
}

.input {
   flex: 1;
   height: 96rpx;
   font-size: 30rpx;
   color: #1e293b;
}

.placeholder {
   color: #94a3b8;
}

.btn-submit {
   width: 100%;
   height: 100rpx;
   line-height: 100rpx;
   color: #fff;
   font-size: 34rpx;
   font-weight: 700;
   border-radius: 50rpx;
   border: none;
   margin-top: 16rpx;
   letter-spacing: 8rpx;
}

.btn-submit[disabled] {
   opacity: 0.7;
}

.btn-loading {
   font-size: 30rpx;
   letter-spacing: 2rpx;
}

.switch-hint {
   text-align: center;
   margin-top: 32rpx;
}

.switch-text {
   font-size: 28rpx;
   color: #0d9488;
}
</style>
