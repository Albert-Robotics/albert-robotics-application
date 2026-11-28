# Albert Robotics · 加入申请系统（前端）

Albert-Robotics 组织成员加入申请的公开门户，部署在 GitHub Pages。
数据与审核逻辑由私有后端（Cloudflare Worker + D1）提供，本仓库只包含静态前端。

## 页面

| 路由 | 说明 |
| --- | --- |
| `/` | 加入申请表（姓名 / GitHub 用户名 / 公司邮箱 / 团队 / 申请原因） |
| `/success` | 提交成功页（含申请编号） |
| `/status` | 进度查询（邮箱 + GitHub 用户名） |
| `/admin` | 管理员控制台（GitHub OAuth 登录，仅组织管理员） |
| `/admin/callback` | OAuth 回调落地页 |

## 本地开发

```bash
npm install
cp .env.example .env.local   # 填写后端地址
npm run dev
```

`.env.local`：

```
VITE_API_BASE=http://localhost:8787
# 可选：启用 Cloudflare Turnstile 时填写
# VITE_TURNSTILE_SITE_KEY=0x4AAAAAAA...
```

## 构建

```bash
npm run build     # 产物输出到 dist/
npm run preview
```

## 部署（GitHub Pages）

本仓库通过 `gh-pages` 分支发布（组织免费计划 + 当前凭证无 `workflow` 权限，故不使用 Actions）。

```powershell
# 1. 构建（注入后端地址）
$env:VITE_API_BASE="https://<worker>.workers.dev"
npm run build

# 2. 把 dist 发布到 gh-pages 分支
cd dist
git init -b gh-pages
git add -A
git commit -m "deploy: pages"
git push -f https://github.com/Albert-Robotics/albert-robotics-application.git gh-pages
```

首次部署后，在 **Settings → Pages** 确认 Source 为 `gh-pages` 分支根目录，
访问地址：<https://albert-robotics.github.io/albert-robotics-application/>

> 组织为免费计划，Pages 仅支持公开仓库，因此本仓库为 public。
> 前端不包含任何密钥，所有敏感配置都存放在私有后端。

### 运行时配置后端地址

`public/config.js` 会随构建产物发布，可在部署后直接修改（无需重新构建）：

```js
window.__ALB_CONFIG__ = { apiBase: 'https://<worker>.workers.dev' };
```

构建时通过 `VITE_API_BASE` 注入的优先级更高。
> 由于 SPA 使用 history 路由，`dist/404.html` 需与 `index.html` 内容一致（构建后复制）。

## 与后端约定

- 申请提交：`POST {API}/api/applications`
- 状态查询：`POST {API}/api/applications/status`
- 管理员接口：`GET/POST {API}/api/admin/*`，使用 `Authorization: Bearer <sessionToken>`
- 管理员登录入口：`GET {API}/api/auth/github/login?redirect_uri=...`，回调通过 URL fragment 回传会话令牌
