# 🌿 鲜活区间 — 保质期管家

一款基于 **uni-app + Vue 3** 的物品保质期管理应用，帮助您轻松记录食品、药品、化妆品等物品的保质期，及时提醒即将过期的物品，避免浪费。

## ✨ 功能特性

- **物品管理**：添加、编辑、删除物品，支持名称、分类、过期日期、备注等信息录入
- **多照片支持**：每件物品最多添加 9 张照片（拍照 / 相册），方便识别包装与保质期标签
- **分类管理**：内置食品 🥗、乳品 🥛、药品 💊、化妆品 💄、其他 📦 五大分类
- **智能状态**：根据过期日期与提醒天数自动标记为"新鲜"（绿）、"即将过期"（橙）、"已过期"（红）
- **进度可视化**：进度条直观展示物品从录入到过期的时间进度
- **过期提醒**：打开应用时自动弹窗提示即将过期 / 已过期物品，每日仅提醒一次
- **多主题切换**：青翠、晴空、暮光、绯红、暖阳、深靛 六种主题色一键切换
- **云端存储**：数据通过 uniCloud 阿里云存储，支持多设备数据同步（基于设备 ID 隔离）
- **灵活筛选**：首页支持按"全部 / 即将过期 / 已过期"快速筛选

## 🛠 技术栈

| 类别     | 技术                    |
| -------- | ----------------------- |
| 前端框架 | Vue 3 (Composition API) |
| 跨端框架 | uni-app                 |
| 后端服务 | uniCloud (阿里云)       |
| 数据库   | 云数据库 (MongoDB)      |
| 文件存储 | 云存储                  |
| IDE      | HBuilderX               |

## 📁 项目结构

```
demouniapp/
├── pages/                          # 页面目录
│   ├── index/index.vue             # 首页 - 物品列表与统计概览
│   ├── add/add.vue                 # 添加/编辑物品页
│   └── settings/settings.vue       # 设置页（主题、提醒、数据管理）
├── utils/                          # 工具模块
│   ├── storage.js                  # 数据存取（云对象 CRUD 封装）
│   ├── date.js                     # 日期计算与状态判断
│   ├── photo.js                    # 拍照/相册选择与云存储上传
│   ├── remind.js                   # 过期提醒弹窗逻辑
│   ├── theme.js                    # 多主题定义与切换
│   └── deviceId.js                 # 设备 ID 生成（数据隔离标识）
├── uniCloud-aliyun/                # uniCloud 阿里云
│   ├── cloudfunctions/freshguard/  # 云对象 - 服务端业务逻辑
│   │   └── index.obj.js            #   list / upsert / remove / settings 等
│   └── database/                   # 数据库 Schema
│       ├── freshguard_items.schema.json      # 物品表
│       └── freshguard_settings.schema.json   # 设置表
├── App.vue                         # 应用入口
├── main.js                         # 主入口
├── pages.json                      # 页面配置
├── manifest.json                   # 应用配置
└── uni.scss                        # 全局样式变量
```

## 🚀 快速开始

### 环境准备

1. 安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html)（推荐最新正式版）
2. 注册 [DCloud 开发者账号](https://dev.dcloud.net.cn/) 并创建 uniCloud 阿里云服务空间

### 运行步骤

```bash
# 1. 克隆项目
git clone <your-repo-url>
cd demouniapp

# 2. 使用 HBuilderX 打开项目
#    文件 → 打开目录 → 选择 demouniapp 文件夹

# 3. 关联云开发环境
#    右键 uniCloud-aliyun → 关联云服务空间 → 选择你的阿里云服务空间

# 4. 上传 Schema 到云端
#    右键 database 目录下的 .schema.json 文件 → 上传 DB Schema

# 5. 上传云对象
#    右键 cloudfunctions/freshguard → 上传部署

# 6. 运行到手机/模拟器
#    菜单栏 → 运行 → 运行到手机或模拟器
```

## 📊 数据模型

### 物品表 `freshguard_items`

| 字段       | 类型      | 说明                                         |
| ---------- | --------- | -------------------------------------------- |
| owner_id   | string    | 设备标识，用于数据隔离                       |
| id         | string    | 业务主键                                     |
| name       | string    | 物品名称                                     |
| categoryId | string    | 分类 ID (food/dairy/medicine/cosmetic/other) |
| expiryDate | string    | 过期日期 (YYYY-MM-DD)                        |
| remindDays | int       | 提前提醒天数 (1~30)                          |
| note       | string    | 备注信息                                     |
| photos     | array     | 云存储 fileID 列表                           |
| createdAt  | timestamp | 创建时间                                     |
| updatedAt  | timestamp | 更新时间                                     |

### 设置表 `freshguard_settings`

| 字段              | 类型   | 说明             |
| ----------------- | ------ | ---------------- |
| owner_id          | string | 设备标识         |
| defaultRemindDays | int    | 默认提前提醒天数 |
| enableNotify      | bool   | 是否开启提醒     |
| themeId           | string | 主题 ID          |

## 🎨 主题色

应用内置 6 套主题色方案：

| 主题 | ID       | 主色调    |
| ---- | -------- | --------- |
| 青翠 | `teal`   | `#14b8a6` |
| 晴空 | `blue`   | `#3b82f6` |
| 暮光 | `purple` | `#8b5cf6` |
| 绯红 | `rose`   | `#f43f5e` |
| 暖阳 | `amber`  | `#f59e0b` |
| 深靛 | `indigo` | `#6366f1` |

## 📱 支持平台

- Android App
- iOS App
- 微信小程序

## 📝 使用说明

1. **添加物品**：点击首页右下角 `+` 按钮，填写物品信息并拍照/选择相册上传
2. **编辑/删除**：点击物品卡片进入编辑页，或长按物品卡片快速操作
3. **照片预览**：点击物品左侧的照片区域可预览大图
4. **筛选查看**：点击顶部统计卡片可按状态筛选物品
5. **提醒设置**：在设置页面可调整默认提前提醒天数和开关
6. **主题切换**：在设置页面选择喜欢的主题色
