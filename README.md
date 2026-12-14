# 面试练习室 · Vue 3 + TypeScript

一个展示前端交互和 AI 接入能力的面试练习项目。默认提供无需密钥的**预设演示模式**；配置服务端密钥后可连接兼容 OpenAI Chat Completions 流式协议的模型。演示模式的回答不是 AI 生成。

## 功能与技术

- Vue 3 Composition API + TypeScript + Vite；响应式布局。
- Fetch Streams 增量展示、AbortController 停止生成、重新回答和异常提示。
- 多会话保存在浏览器 localStorage，可切换、删除与复制回答。
- 简单 Markdown 渲染先转义 HTML；支持标题、列表、引用、粗体和行内代码。
- Node.js 服务提供演示响应、托管构建文件和模型代理，模型密钥不进入前端代码。

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm ci
npm run build
npm start
```

打开 http://127.0.0.1:3000 。默认演示模式无需密钥。开发模式需要两个终端：第一个运行 `npm start`（需先构建），第二个运行 `npm run dev`，然后访问 Vite 显示的地址，API 由 Vite 代理。

## 部署到 Render，分享给 HR

1. 在 GitHub 新建一个公开仓库（例如 `frontend-interview-studio`）。解压项目，将**项目目录里的文件和 src 文件夹**上传到仓库根目录，不要上传 node_modules 和 dist。确认 GitHub 页面能直接看到 `package.json`、`package-lock.json`、`server.js` 和 `src`。也可用 Git 命令提交。
2. 登录 https://dashboard.render.com/ ，点击 **New → Web Service**，连接 GitHub 并选中仓库。
3. 填写：Language/Runtime 选 **Node**；Branch 选代码所在分支（通常 `main`）；Build Command 填 `npm ci && npm run build`；Start Command 填 `npm start`。Root Directory 留空。
4. 在 Environment 添加 `HOST`，值为 `0.0.0.0`。`PORT` 由 Render 提供，不要手动指定。选择合适的实例类型后点击 **Deploy Web Service**。
5. 等待部署成功，打开 Render 提供的 `https://...onrender.com` 地址，确认页面显示“演示模式”，并测试对话。把这个地址放到简历和 GitHub README 中。

Render 免费实例有使用限制；闲置约 15 分钟会休眠，再次访问需要等待唤醒。详情查看 https://render.com/docs/free 和 https://render.com/docs/web-services 。

### 关于真实 AI 与公网费用

默认公开部署不配置 `AI_API_KEY`，HR 可体验预设回复，不产生模型调用费。**不要直接把付费密钥配置到公开的演示站**：任何人都可能调用接口，本项目尚无身份认证、可靠的分布式限流或调用额度控制，可能产生不可控的费用。要公开真实模型，应先增加访问控制、服务端限流和预算上限，并在模型供应商设置用量限制；这份项目尚未实现这些保护。

仅用于本地调试真实模型时，可在当前终端设置环境变量：

```bash
export AI_API_KEY='替换为自己的密钥'
export AI_BASE_URL='https://api.openai.com/v1'
export AI_MODEL='gpt-4o-mini'
npm start
```

服务商地址、模型名称和兼容性以供应商文档为准，可能需要付费和相应网络条件。密钥不要上传到 GitHub。真实模式会向模型服务商发送会话内容，避免输入个人敏感信息或公司机密。

## 测试

```bash
npm run build
npm test
```

测试覆盖演示接口、输入校验及构建资源入口；真实模型需配置密钥后单独验证。

## 简历参考（理解和验证后使用）

**前端面试练习室｜个人项目**

- 使用 Vue 3、TypeScript 和 Vite 构建响应式前端，实现多会话管理、本地持久化、消息复制与重新回答。
- 使用 Fetch Streams 实现消息增量展示，通过 AbortController 支持中止请求，并处理接口错误。
- 使用 Node.js 代理模型接口，避免在浏览器暴露服务端密钥；提供清晰标识的预设演示模式。
- 对模型返回文本进行 HTML 转义并渲染常见 Markdown，降低不可信内容的注入风险。

本项目由 AI 辅助完成；建议在简历中客观描述自己的实际参与和理解，不要把演示回复说成真实模型生成。
