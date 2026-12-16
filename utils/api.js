import { getToken } from './auth.js';

// 真机请改为本机局域网地址；生产环境请使用 HTTPS 域名。
export const API_BASE_URL = 'http://192.168.3.33:3000';

export function api(path, method = 'GET', data, authenticated = true) {
   return new Promise((resolve, reject) => {
      uni.request({
         url: API_BASE_URL + '/api' + path, method, data,
         timeout: path.startsWith('/ocr/') ? 200000 : 30000,
         header: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: `Bearer ${getToken()}` } : {}) },
         success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
            else reject(Object.assign(new Error(res.data?.message || '请求失败'), { statusCode: res.statusCode }));
         }, fail: reject,
      });
   });
}

export function uploadImage(path) {
   return new Promise((resolve, reject) => {
      uni.uploadFile({
         url: API_BASE_URL + '/api/files', filePath: path, name: 'file',
         header: { Authorization: `Bearer ${getToken()}` },
         success: (res) => {
            let body;
            try { body = JSON.parse(res.data); } catch { reject(new Error('上传响应无效')); return; }
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(body.data.url);
            else reject(new Error(body.message || '上传失败'));
         }, fail: reject,
      });
   });
}

export function deleteImage(url) {
   const id = String(url || '').match(/\/api\/files\/([0-9a-f-]{36})$/i)?.[1];
   return id ? api(`/files/${id}`, 'DELETE') : Promise.resolve();
}
