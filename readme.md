# 鲜活区间

uni-app / Vue 3 保质期管理应用。数据接口由本项目的 Node.js 服务提供，用户、会话、物品、设置和照片均保存在本机 PostgreSQL 中。

## 结构

- `pages/`：登录、物品列表和编辑、设置页面
- `utils/api.js`：客户端 API 地址与请求封装
- `server/index.js`：REST API、账号验证与照片上传
- `server/schema.sql`：PostgreSQL 数据表
- `server/deepseek-ocr.js`：调用 DeepSeek 独立 OCR 接口并提取商品候选信息

## 运行

1. 本机 PostgreSQL 已创建独立的 `freshguard` 数据库与 `freshguard_app` 账号，凭据保存在 `%LOCALAPPDATA%\PostgreSQL\G-freshguard_app.credential.xml`，不在仓库内。其他主机部署时需自行创建数据库和账号。
2. 在 `server` 目录执行 `npm install`。
3. 本机可运行 `server/start.ps1`，脚本读取本机加密凭据并启动 API。其他主机可设置 `DATABASE_URL`、`PUBLIC_BASE_URL` 和可选的 `PORT`，示例见 `server/.env.example`。
4. 执行 `npm start`。访问 `http://主机地址:3000/api/health` 应返回 `{"ok":true}`。
5. 将 `utils/api.js` 中的 `API_BASE_URL` 改成手机可访问的服务地址，使用 HBuilderX 运行前端。手机与主机位于同一局域网时可使用主机局域网 IP；发布时应配置 HTTPS 和平台对应的网络域名设置。

## 图片文字识别

添加物品时，上传照片后点击“识别第一张照片的名称和日期”。Node 服务会把当前用户的图片发送到 DeepSeek 独立 OCR API，解析文字并返回候选名称和到期日；用户确认后才填入表单。生产日期不会自动作为到期日。

本机的 DeepSeek Key 存在 `%LOCALAPPDATA%\Freshguard\deepseek.credential.xml`，由 `server/start.ps1` 读取。其他主机可通过 `DEEPSEEK_API_KEY` 环境变量配置。不要在前端代码或仓库中保存 Key。DeepSeek OCR 按成功识别的页数计费。

其他主机的 PowerShell 启动示例：

```powershell
cd server
$env:DATABASE_URL = 'postgresql://freshguard:你的密码@127.0.0.1:5432/freshguard'
$env:PUBLIC_BASE_URL = 'http://192.168.3.33:3000'
npm start
```

旧版 uniCloud 账号、会话和数据不会自动迁移。旧云端数据需要另行导出并导入 PostgreSQL；新客户端使用新的登录会话，需要重新注册或导入账号。
