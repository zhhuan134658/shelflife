/** 拍照 / 相册选择与云存储上传（支持多张） */
import { getCachedUserInfo } from './auth.js';

export const MAX_PHOTOS = 9;

export function isCloudFile(filePath) {
   if (!filePath) return false;
   const s = String(filePath);
   return (
      s.startsWith('cloud://') ||
      s.startsWith('https://') ||
      s.startsWith('http://')
   );
}

/**
 * 上传临时图片到 uniCloud 云存储
 * @returns {Promise<string>} fileID
 */
export async function uploadPhotoToCloud(tempPath) {
   if (!tempPath) return '';
   const userInfo = getCachedUserInfo();
   const userPath = userInfo?.uid || 'guest';
   const extMatch = String(tempPath).match(/\.(\w+)(?:\?|$)/);
   const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
   const safeExt = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)
      ? ext
      : 'jpg';
   const cloudPath = `freshguard/${userPath}/${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${safeExt}`;
   const res = await uniCloud.uploadFile({
      filePath: tempPath,
      cloudPath,
   });
   return res.fileID || '';
}

/** 单张：临时路径上传云端；已是 cloud/https 则原样返回 */
export async function persistImage(tempPath) {
   if (!tempPath) return '';
   if (isCloudFile(tempPath)) return tempPath;
   try {
      return await uploadPhotoToCloud(tempPath);
   } catch (e) {
      console.error('uploadPhotoToCloud', e);
      uni.showToast({ title: '图片上传失败', icon: 'none' });
      return '';
   }
}

/** 批量上传 */
export async function persistImages(tempPaths) {
   const results = await Promise.all(
      (tempPaths || []).map((p) => persistImage(p)),
   );
   return results.filter(Boolean);
}

/** 删除云文件或旧版本地文件 */
export async function removeCloudFile(filePath) {
   if (!filePath) return;
   if (isCloudFile(filePath)) {
      try {
         await uniCloud.deleteFile({ fileList: [filePath] });
      } catch {
         /* ignore */
      }
      return;
   }
   removeSavedImage(filePath);
}

export function removeSavedImages(filePaths) {
   (filePaths || []).forEach((p) => {
      if (isCloudFile(p)) {
         uniCloud.deleteFile({ fileList: [p] }).catch(() => {});
      } else {
         removeSavedImage(p);
      }
   });
}

/** 删除已保存的本地图片（迁移前遗留） */
export function removeSavedImage(filePath) {
   if (!filePath || isCloudFile(filePath)) return;
   uni.getSavedFileInfo({
      filePath,
      success: () => {
         uni.removeSavedFile({ filePath });
      },
      fail: () => {},
   });
}

/**
 * 选择多张图片并上传云存储
 */
export function choosePhotos(sourceType, count = 1) {
   const pickCount = Math.min(Math.max(1, count), MAX_PHOTOS);
   return new Promise((resolve, reject) => {
      uni.chooseImage({
         count: sourceType === 'camera' ? 1 : pickCount,
         sizeType: ['compressed'],
         sourceType: [sourceType],
         success: async (res) => {
            const temps = res.tempFilePaths || [];
            if (!temps.length) {
               reject(new Error('no image'));
               return;
            }
            try {
               const saved = await persistImages(temps);
               if (!saved.length) {
                  reject(new Error('upload failed'));
                  return;
               }
               resolve(saved);
            } catch (e) {
               reject(e);
            }
         },
         fail: (err) => {
            if (err.errMsg && err.errMsg.includes('cancel')) {
               reject(new Error('cancel'));
            } else {
               reject(err);
            }
         },
      });
   });
}

export function pickPhotosWithAction(currentCount = 0) {
   const remain = MAX_PHOTOS - currentCount;
   if (remain <= 0) {
      uni.showToast({ title: `最多添加 ${MAX_PHOTOS} 张`, icon: 'none' });
      return Promise.reject(new Error('limit'));
   }
   return new Promise((resolve, reject) => {
      uni.showActionSheet({
         itemList: ['拍照', '从相册选择'],
         success: async (res) => {
            const source = res.tapIndex === 0 ? 'camera' : 'album';
            try {
               const paths = await choosePhotos(source, remain);
               resolve(paths);
            } catch (e) {
               if (e?.message === 'cancel' || e?.message === 'limit') reject(e);
               else {
                  uni.showToast({ title: '获取图片失败', icon: 'none' });
                  reject(e);
               }
            }
         },
         fail: () => reject(new Error('cancel')),
      });
   });
}

export function previewPhotos(urls, current) {
   const list = (urls || []).filter(Boolean);
   if (!list.length) return;
   uni.previewImage({
      urls: list,
      current: current || list[0],
   });
}

export function normalizePhotos(item) {
   if (!item) return [];
   if (Array.isArray(item.photos) && item.photos.length) {
      return item.photos.filter(Boolean);
   }
   if (item.photo) return [item.photo];
   return [];
}
