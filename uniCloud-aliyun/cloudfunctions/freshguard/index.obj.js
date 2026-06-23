const db = uniCloud.database();
const uniIdCommon = require('uni-id-common');
const crypto = require('crypto');

const DEFAULT_SETTINGS = {
   defaultRemindDays: 7,
   enableNotify: true,
   themeId: 'teal',
};

// 从 uni-id 配置获取密码加密密钥
const PASSWORD_SECRET = 'freshguard-pwd-secret-2024';

function itemsColl() {
   return db.collection('freshguard_items');
}

function settingsColl() {
   return db.collection('freshguard_settings');
}

function usersColl() {
   return db.collection('uni-id-users');
}

function formatItem(doc) {
   if (!doc) return null;
   const { _id, user_id, ...rest } = doc;
   return { ...rest, id: rest.id || _id };
}

function cloudFileIds(photos) {
   return (photos || []).filter((p) => p && String(p).startsWith('cloud://'));
}

async function deleteCloudFiles(fileList) {
   const list = cloudFileIds(fileList);
   if (!list.length) return;
   try {
      await uniCloud.deleteFile({ fileList: list });
   } catch (e) {
      console.warn('deleteFile failed', e);
   }
}

// 密码加密
function hashPassword(password, secret = PASSWORD_SECRET) {
   return crypto.createHmac('sha256', secret).update(password).digest('hex');
}

// 生成唯一 uid
function generateUid() {
   return `user_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

module.exports = {
   _before: async function () {
      const methodName = this.getMethodName();
      // 登录/注册不需要校验 token
      const publicMethods = ['login', 'register'];
      if (publicMethods.includes(methodName)) {
         return;
      }
      // 其他方法必须校验登录态
      const token = this.getUniIdToken();
      if (!token) {
         const err = new Error('请先登录');
         err.errCode = 'USER_NOT_LOGGED_IN';
         throw err;
      }
      const uniId = uniIdCommon.createInstance({
         clientInfo: this.getClientInfo(),
      });
      const payload = await uniId.checkToken(token);
      if (payload.errCode) {
         const err = new Error(payload.errMsg || '登录已过期，请重新登录');
         err.errCode = payload.errCode;
         throw err;
      }
      this.uid = payload.uid;
   },

   /** 账号密码登录 */
   async login({ username, password }) {
      if (!username || !password) {
         const err = new Error('用户名和密码不能为空');
         err.errCode = 'PARAM_REQUIRED';
         throw err;
      }
      const uname = username.trim().toLowerCase();
      const hashedPwd = hashPassword(password);

      // 查找用户
      const userRes = await usersColl()
         .where({ username: uname })
         .limit(1)
         .get();
      const user = userRes.data?.[0];

      if (!user) {
         const err = new Error('用户名不存在');
         err.errCode = 'USER_NOT_EXISTS';
         throw err;
      }
      if (user.password !== hashedPwd) {
         const err = new Error('密码错误');
         err.errCode = 'PASSWORD_ERROR';
         throw err;
      }
      if (user.status === 1) {
         const err = new Error('账号已被封禁');
         err.errCode = 'ACCOUNT_BANNED';
         throw err;
      }

      // 生成 token
      const uniId = uniIdCommon.createInstance({
         clientInfo: this.getClientInfo(),
      });
      const tokenRes = await uniId.createToken({
         uid: user._id,
         role: user.role || [],
         permission: user.permission || [],
      });

      // 更新最后登录信息
      await usersColl().doc(user._id).update({
         last_login_date: Date.now(),
         last_login_ip: this.getClientInfo().clientIP,
      });

      return {
         data: {
            token: tokenRes.token,
            tokenExpired: tokenRes.tokenExpired,
            uid: user._id,
            nickname: user.nickname || user.username,
            username: user.username,
         },
      };
   },

   /** 注册新用户 */
   async register({ username, password, nickname }) {
      if (!username || !password) {
         const err = new Error('用户名和密码不能为空');
         err.errCode = 'PARAM_REQUIRED';
         throw err;
      }
      if (username.trim().length < 3) {
         const err = new Error('用户名至少3个字符');
         err.errCode = 'USERNAME_TOO_SHORT';
         throw err;
      }
      if (password.length < 6) {
         const err = new Error('密码至少6位');
         err.errCode = 'PASSWORD_TOO_SHORT';
         throw err;
      }

      const uname = username.trim().toLowerCase();
      const hashedPwd = hashPassword(password);
      const now = Date.now();

      // 检查用户名是否已存在
      const existRes = await usersColl()
         .where({ username: uname })
         .limit(1)
         .get();
      if (existRes.data?.length) {
         const err = new Error('用户名已存在');
         err.errCode = 'ACCOUNT_EXISTS';
         throw err;
      }

      // 创建用户记录
      const uid = generateUid();
      const userData = {
         _id: uid,
         username: uname,
         password: hashedPwd,
         nickname: (nickname || username).trim(),
         role: [],
         permission: [],
         register_date: now,
         last_login_date: now,
         last_login_ip: this.getClientInfo().clientIP,
         status: 0, // 正常状态
      };
      await usersColl().add(userData);

      // 生成 token
      const uniId = uniIdCommon.createInstance({
         clientInfo: this.getClientInfo(),
      });
      const tokenRes = await uniId.createToken({
         uid: uid,
         role: [],
         permission: [],
      });

      return {
         data: {
            token: tokenRes.token,
            tokenExpired: tokenRes.tokenExpired,
            uid: uid,
            nickname: userData.nickname,
            username: uname,
         },
      };
   },

   /** 获取当前用户信息 */
   async getUserInfo() {
      const res = await usersColl()
         .doc(this.uid)
         .field({
            username: true,
            nickname: true,
            avatar: true,
            register_date: true,
         })
         .get();
      const user = res.data?.[0];
      if (!user) {
         const err = new Error('用户不存在');
         err.errCode = 'USER_NOT_FOUND';
         throw err;
      }
      return { data: { uid: this.uid, ...user } };
   },

   /** 更新用户资料（昵称/头像） */
   async updateProfile({ nickname, avatar }) {
      const updateData = {};
      if (nickname !== undefined) {
         const trimmed = String(nickname).trim();
         if (!trimmed) {
            const err = new Error('昵称不能为空');
            err.errCode = 'NICKNAME_EMPTY';
            throw err;
         }
         if (trimmed.length > 20) {
            const err = new Error('昵称不能超过20个字符');
            err.errCode = 'NICKNAME_TOO_LONG';
            throw err;
         }
         updateData.nickname = trimmed;
      }
      if (avatar !== undefined) {
         updateData.avatar = String(avatar).trim();
      }
      if (!Object.keys(updateData).length) {
         const err = new Error('无更新内容');
         err.errCode = 'NO_UPDATE';
         throw err;
      }
      await usersColl().doc(this.uid).update(updateData);
      // 返回最新用户信息
      const res = await usersColl()
         .doc(this.uid)
         .field({
            username: true,
            nickname: true,
            avatar: true,
            register_date: true,
         })
         .get();
      return { data: { uid: this.uid, ...res.data[0] } };
   },

   async list() {
      const uid = this.uid;
      const res = await itemsColl().where({ user_id: uid }).limit(500).get();
      const data = (res.data || [])
         .map(formatItem)
         .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return { data };
   },

   async getById(id) {
      const uid = this.uid;
      if (!id) {
         const err = new Error('id required');
         err.errCode = 'INVALID_ID';
         throw err;
      }
      const res = await itemsColl().where({ user_id: uid, id }).limit(1).get();
      return { data: res.data?.[0] ? formatItem(res.data[0]) : null };
   },

   async upsert(item) {
      const uid = this.uid;
      if (!item || !item.id) {
         const err = new Error('item.id required');
         err.errCode = 'INVALID_ITEM';
         throw err;
      }
      const now = Date.now();
      const payload = {
         user_id: uid,
         id: item.id,
         name: String(item.name || '').trim(),
         categoryId: item.categoryId || 'other',
         expiryDate: item.expiryDate,
         remindDays: item.remindDays ?? 7,
         note: String(item.note || '').trim(),
         photos: Array.isArray(item.photos) ? item.photos.filter(Boolean) : [],
         createdAt: item.createdAt || now,
         updatedAt: now,
      };
      const existing = await itemsColl()
         .where({ user_id: uid, id: item.id })
         .limit(1)
         .get();
      if (existing.data?.length) {
         const old = existing.data[0];
         const removed = (old.photos || []).filter(
            (p) => !payload.photos.includes(p),
         );
         await deleteCloudFiles(removed);
         await itemsColl().doc(old._id).update(payload);
      } else {
         await itemsColl().add(payload);
      }
      return { data: formatItem(payload) };
   },

   async remove(id) {
      const uid = this.uid;
      const res = await itemsColl().where({ user_id: uid, id }).limit(1).get();
      const doc = res.data?.[0];
      if (!doc) return { data: false };
      await deleteCloudFiles(doc.photos);
      await itemsColl().doc(doc._id).remove();
      return { data: true };
   },

   async clearAll() {
      const uid = this.uid;
      const res = await itemsColl().where({ user_id: uid }).limit(500).get();
      const docs = res.data || [];
      for (const doc of docs) {
         await deleteCloudFiles(doc.photos);
      }
      if (docs.length) {
         const ids = docs.map((d) => d._id);
         await Promise.all(ids.map((_id) => itemsColl().doc(_id).remove()));
      }
      return { data: true };
   },

   async getSettings() {
      const uid = this.uid;
      const res = await settingsColl().where({ user_id: uid }).limit(1).get();
      if (!res.data?.length) {
         return { data: { ...DEFAULT_SETTINGS } };
      }
      const { user_id, _id, updatedAt, ...settings } = res.data[0];
      return { data: { ...DEFAULT_SETTINGS, ...settings } };
   },

   async saveSettings(settings) {
      const uid = this.uid;
      const merged = { ...DEFAULT_SETTINGS, ...settings };
      const payload = {
         user_id: uid,
         defaultRemindDays: merged.defaultRemindDays,
         enableNotify: merged.enableNotify,
         themeId: merged.themeId,
         customHue: merged.customHue,
         updatedAt: Date.now(),
      };
      const res = await settingsColl().where({ user_id: uid }).limit(1).get();
      if (res.data?.length) {
         await settingsColl().doc(res.data[0]._id).update(payload);
      } else {
         await settingsColl().add(payload);
      }
      return { data: { ...DEFAULT_SETTINGS, ...payload } };
   },
};
