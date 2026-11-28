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

推送到 `main` 后由 `.github/workflows/deploy.yml` 自动构建并发布。

需要在仓库 **Settings → Secrets and variables → Actions → Variables** 中配置：

| 变量 | 说明 |
| --- | --- |
| `VITE_API_BASE` | 后端 Worker 地址，例如 `https://api.example.workers.dev` |
| `VITE_TURNSTILE_SITE_KEY` | 可选，Turnstile 站点 Key |

并在 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。

> 组织为免费计划，Pages 仅支持公开仓库，因此本仓库为 public。
> 前端不包含任何密钥，所有敏感配置都存放在私有后端。

## 与后端约定

- 申请提交：`POST {API}/api/applications`
- 状态查询：`POST {API}/api/applications/status`
- 管理员接口：`GET/POST {API}/api/admin/*`，使用 `Authorization: Bearer <sessionToken>`
- 管理员登录入口：`GET {API}/api/auth/github/login?redirect_uri=...`，回调通过 URL fragment 回传会话令牌
