<template>
   <view class="page" :style="themeVars">
      <view class="header" :style="{ paddingTop: statusBarHeight + 'px' }">
         <view class="header-bg" :style="{ background: theme.gradient }"></view>
         <view class="header-inner">
            <view class="brand">
               <text class="brand-icon">🌿</text>
               <view>
                  <text class="brand-title">鲜活区间</text>
                  <!-- <text class="brand-sub">保质期管家</text> -->
               </view>
            </view>
            <view class="header-actions">
               <view class="icon-btn" @tap="goSettings">
                  <text>⚙️</text>
               </view>
            </view>
         </view>

         <view class="stats-row">
            <view
               class="stat-card"
               @tap="setFilter('all')"
               :class="{ active: filter === 'all' }"
            >
               <text class="stat-num">{{ stats.total }}</text>
               <text class="stat-label">全部</text>
            </view>
            <view
               class="stat-card warn"
               @tap="setFilter('warning')"
               :class="{ active: filter === 'warning' }"
            >
               <text class="stat-num">{{ stats.warning }}</text>
               <text class="stat-label">即将过期</text>
            </view>
            <view
               class="stat-card danger"
               @tap="setFilter('expired')"
               :class="{ active: filter === 'expired' }"
            >
               <text class="stat-num">{{ stats.expired }}</text>
               <text class="stat-label">已过期</text>
            </view>
         </view>
      </view>

      <view
         v-if="alertItems.length"
         class="alert-banner"
         @tap="setFilter('warning')"
      >
         <text class="alert-icon">🔔</text>
         <text class="alert-text"
            >有 {{ alertItems.length }} 件物品需要关注，点击查看</text
         >
      </view>

      <scroll-view
         class="list-scroll"
         scroll-y
         :style="{ height: scrollHeight + 'px' }"
      >
         <view v-if="!filteredList.length" class="empty">
            <text class="empty-icon">📋</text>
            <text class="empty-title">还没有记录</text>
            <text class="empty-desc">点击右下角按钮，添加第一件物品吧</text>
         </view>

         <view
            v-for="item in filteredList"
            :key="item.id"
            class="item-card"
            @tap="goEdit(item.id)"
            @longpress="onLongPress(item)"
         >
            <view class="item-left" @tap.stop="onPhotoPreview(item)">
               <view v-if="item.photos.length" class="item-photo-wrap">
                  <image
                     class="item-photo"
                     :src="item.coverPhoto"
                     mode="aspectFill"
                  />
                  <view v-if="item.photos.length > 1" class="photo-badge">{{
                     item.photos.length
                  }}</view>
               </view>
               <view
                  v-else
                  class="item-icon-wrap"
                  :style="{ background: item.category.color + '22' }"
               >
                  <text class="item-icon">{{ item.category.icon }}</text>
               </view>
            </view>
            <view class="item-body">
               <view class="item-top">
                  <text class="item-name">{{ item.name }}</text>
                  <view class="status-tag" :class="item.status">
                     {{ statusLabel(item.status) }}
                  </view>
               </view>
               <text class="item-meta"
                  >{{ item.category.name }} · 至 {{ item.expiryDate }}</text
               >
               <view class="progress-wrap">
                  <view class="progress-bar">
                     <view
                        class="progress-fill"
                        :class="item.status"
                        :style="progressStyle(item)"
                     ></view>
                  </view>
                  <text class="days-text" :class="item.status">{{
                     daysText(item.daysLeft)
                  }}</text>
               </view>
            </view>
            <text class="chevron">›</text>
         </view>
         <view class="list-bottom"></view>
      </scroll-view>

      <view
         class="fab"
         :style="{
            background: theme.gradientBtn,
            boxShadow: `0 12rpx 32rpx ${theme.shadow}`,
         }"
         @tap="goAdd"
      >
         <text class="fab-icon">+</text>
      </view>
   </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow, onLoad } from '@dcloudio/uni-app';
import { getEnrichedItems, getStats, deleteItem } from '@/utils/storage.js';
import {
   getStatusLabel,
   getDaysText,
   getProgressPercent,
} from '@/utils/date.js';
import { previewPhotos } from '@/utils/photo.js';
import { useTheme } from '@/utils/theme.js';

const { theme, themeVars } = useTheme();

const statusBarHeight = ref(20);
const scrollHeight = ref(500);
const filter = ref('all');
const list = ref([]);
const stats = ref({ total: 0, warning: 0, expired: 0, safe: 0 });

const filteredList = computed(() => {
   if (filter.value === 'all') return list.value;
   return list.value.filter((i) => i.status === filter.value);
});

const alertItems = computed(() =>
   list.value.filter((i) => i.status === 'warning' || i.status === 'expired'),
);

async function loadData() {
   try {
      list.value = await getEnrichedItems();
      stats.value = await getStats();
   } catch {
      /* toast 已在 storage 中处理 */
   }
}

function calcLayout() {
   const sys = uni.getSystemInfoSync();
   statusBarHeight.value = sys.statusBarHeight || 20;
   const headerH = 280;
   const alertH = alertItems.value.length ? 56 : 0;
   scrollHeight.value = sys.windowHeight - headerH - alertH;
}

function setFilter(f) {
   filter.value = f;
}

function statusLabel(s) {
   return getStatusLabel(s);
}

function daysText(d) {
   return getDaysText(d);
}

function progressWidth(item) {
   return getProgressPercent(item.expiryDate, item.createdAt);
}

function progressStyle(item) {
   const style = { width: progressWidth(item) + '%' };
   if (item.status === 'safe') {
      style.background = theme.value.gradientBtn;
   }
   return style;
}

function onPhotoPreview(item) {
   if (item.photos?.length) previewPhotos(item.photos, item.coverPhoto);
}

function goAdd() {
   uni.navigateTo({ url: '/pages/add/add' });
}

function goEdit(id) {
   uni.navigateTo({ url: `/pages/add/add?id=${id}` });
}

function goSettings() {
   uni.navigateTo({ url: '/pages/settings/settings' });
}

function onLongPress(item) {
   uni.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
         if (res.tapIndex === 0) goEdit(item.id);
         else if (res.tapIndex === 1) confirmDelete(item);
      },
   });
}

function confirmDelete(item) {
   uni.showModal({
      title: '删除确认',
      content: `确定删除「${item.name}」吗？`,
      success: async (res) => {
         if (res.confirm) {
            try {
               await deleteItem(item.id);
               await loadData();
               calcLayout();
               uni.showToast({ title: '已删除', icon: 'none' });
            } catch {
               /* ignore */
            }
         }
      },
   });
}

onLoad(() => {
   calcLayout();
});

onShow(async () => {
   await loadData();
   calcLayout();
});
</script>

<style scoped>
.page {
   min-height: 100vh;
   background: #f0f4f8;
}

.header {
   position: relative;
   padding-bottom: 24rpx;
   overflow: hidden;
}

.header-bg {
   position: absolute;
   inset: 0;
   border-radius: 0 0 48rpx 48rpx;
}

.header-inner {
   position: relative;
   display: flex;
   justify-content: space-between;
   align-items: center;
   padding: 24rpx 32rpx 16rpx;
}

.brand {
   display: flex;
   align-items: center;
   gap: 16rpx;
}

.brand-icon {
   font-size: 56rpx;
}

.brand-title {
   display: block;
   font-size: 40rpx;
   font-weight: 700;
   color: #fff;
   letter-spacing: 2rpx;
}

.brand-sub {
   display: block;
   font-size: 22rpx;
   color: rgba(255, 255, 255, 0.85);
   margin-top: 4rpx;
}

.icon-btn {
   width: 72rpx;
   height: 72rpx;
   background: rgba(255, 255, 255, 0.2);
   border-radius: 50%;
   display: flex;
   align-items: center;
   justify-content: center;
   font-size: 36rpx;
}

.stats-row {
   position: relative;
   display: flex;
   gap: 20rpx;
   padding: 0 32rpx;
   margin-top: 8rpx;
}

.stat-card {
   flex: 1;
   background: rgba(255, 255, 255, 0.95);
   border-radius: 24rpx;
   padding: 24rpx 16rpx;
   text-align: center;
   box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.06);
   border: 3rpx solid transparent;
   transition: all 0.2s;
}

.stat-card.active {
   border-color: var(--theme-primary-dark);
   transform: scale(1.02);
}

.stat-card.warn .stat-num {
   color: #ea580c;
}

.stat-card.danger .stat-num {
   color: #dc2626;
}

.stat-num {
   display: block;
   font-size: 44rpx;
   font-weight: 700;
   color: var(--theme-primary-deep);
}

.stat-label {
   font-size: 22rpx;
   color: #64748b;
   margin-top: 4rpx;
}

.alert-banner {
   margin: 16rpx 32rpx 0;
   background: linear-gradient(90deg, #fff7ed, #ffedd5);
   border-radius: 20rpx;
   padding: 20rpx 24rpx;
   display: flex;
   align-items: center;
   gap: 12rpx;
   border: 1rpx solid #fed7aa;
}

.alert-icon {
   font-size: 32rpx;
}

.alert-text {
   font-size: 26rpx;
   color: #c2410c;
   flex: 1;
}

.list-scroll {
   margin-top: 16rpx;
}

.empty {
   padding: 120rpx 48rpx;
   text-align: center;
}

.empty-icon {
   font-size: 120rpx;
   display: block;
   margin-bottom: 24rpx;
   opacity: 0.6;
}

.empty-title {
   display: block;
   font-size: 34rpx;
   font-weight: 600;
   color: #334155;
}

.empty-desc {
   display: block;
   font-size: 26rpx;
   color: #94a3b8;
   margin-top: 12rpx;
}

.item-card {
   margin: 0 32rpx 20rpx;
   background: #fff;
   border-radius: 28rpx;
   padding: 28rpx;
   display: flex;
   align-items: center;
   box-shadow: 0 4rpx 20rpx rgba(15, 23, 42, 0.06);
}

.item-photo-wrap {
   position: relative;
   width: 96rpx;
   height: 96rpx;
   border-radius: 24rpx;
   overflow: hidden;
   flex-shrink: 0;
}

.photo-badge {
   position: absolute;
   right: 0;
   bottom: 0;
   min-width: 36rpx;
   height: 36rpx;
   padding: 0 8rpx;
   background: var(--theme-primary-dark);
   opacity: 0.92;
   border-radius: 18rpx 0 0 0;
   font-size: 20rpx;
   color: #fff;
   font-weight: 600;
   display: flex;
   align-items: center;
   justify-content: center;
}

.item-photo {
   width: 100%;
   height: 100%;
}

.item-icon-wrap {
   width: 96rpx;
   height: 96rpx;
   border-radius: 24rpx;
   display: flex;
   align-items: center;
   justify-content: center;
   flex-shrink: 0;
}

.item-icon {
   font-size: 48rpx;
}

.item-body {
   flex: 1;
   margin-left: 20rpx;
   min-width: 0;
}

.item-top {
   display: flex;
   align-items: center;
   justify-content: space-between;
   gap: 12rpx;
}

.item-name {
   font-size: 32rpx;
   font-weight: 600;
   color: #1e293b;
   overflow: hidden;
   text-overflow: ellipsis;
   white-space: nowrap;
   flex: 1;
}

.status-tag {
   font-size: 20rpx;
   padding: 6rpx 14rpx;
   border-radius: 20rpx;
   flex-shrink: 0;
}

.status-tag.safe {
   background: var(--theme-tag-bg);
   color: var(--theme-tag-color);
}

.status-tag.warning {
   background: #ffedd5;
   color: #c2410c;
}

.status-tag.expired {
   background: #fee2e2;
   color: #b91c1c;
}

.item-meta {
   font-size: 24rpx;
   color: #94a3b8;
   margin-top: 8rpx;
   display: block;
}

.progress-wrap {
   display: flex;
   align-items: center;
   gap: 16rpx;
   margin-top: 16rpx;
}

.progress-bar {
   flex: 1;
   height: 12rpx;
   background: #e2e8f0;
   border-radius: 6rpx;
   overflow: hidden;
}

.progress-fill {
   height: 100%;
   border-radius: 6rpx;
   transition: width 0.3s;
}

.progress-fill.safe {
   /* 背景由 progressStyle 动态设置 */
}

.progress-fill.warning {
   background: linear-gradient(90deg, #fb923c, #f97316);
}

.progress-fill.expired {
   background: linear-gradient(90deg, #f87171, #ef4444);
}

.days-text {
   font-size: 22rpx;
   font-weight: 600;
   flex-shrink: 0;
}

.days-text.safe {
   color: var(--theme-primary-deep);
}

.days-text.warning {
   color: #ea580c;
}

.days-text.expired {
   color: #dc2626;
}

.chevron {
   font-size: 40rpx;
   color: #cbd5e1;
   margin-left: 8rpx;
}

.list-bottom {
   height: 160rpx;
}

.fab {
   position: fixed;
   right: 40rpx;
   bottom: calc(48rpx + env(safe-area-inset-bottom));
   width: 112rpx;
   height: 112rpx;
   border-radius: 50%;
   display: flex;
   align-items: center;
   justify-content: center;
   z-index: 100;
}

.fab-icon {
   font-size: 56rpx;
   color: #fff;
   font-weight: 300;
   line-height: 1;
}
</style>
