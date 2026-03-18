# Ad-Oracle Pro V2

AI 广告素材智能诊断工具 - 新版 UI

## 功能

- ✅ 图片诊断（评分 + 建议）
- ✅ 文案生成（6平台变体：小红书/抖音/微信/Google/Meta/TikTok）
- 🔥 视觉热力图 — 即将上线
- 📈 Viral Score — 即将上线
- 🎭 情绪热力图 — 即将上线

## 部署

### 1. 下载
```bash
scp ubuntu@18.226.169.159:/home/ubuntu/.openclaw/workspace/ad-oracle-pro-v2.tar.gz ./
```

### 2. 解压
```bash
tar -xzvf ad-oracle-pro-v2.tar.gz
cd ad-oracle-pro-v2
```

### 3. 推送到 GitHub
```bash
git init
git add .
git commit -m "Initial commit: Ad-Oracle Pro V2"
git remote add origin https://github.com/YOUR_USERNAME/ad-oracle-pro-v2.git
git push -u origin main
```

### 4. Vercel 部署
1. 在 Vercel 导入 GitHub 仓库
2. 添加环境变量：
   - Name: `ANTHROPIC_API_KEY`
   - Value: `sk-JEFckRyccQFxSaGQi4Drj0w49Op0CrTFDuf2oJEAAMLwSXjG`

## 技术栈

- 前端：Tailwind CSS + 原生 JavaScript
- 后端：Vercel Serverless Functions
- AI：Claude API（通过中转站 api.zhongzhuan.win）
