# Ad-Oracle Pro - 广告素材智能诊断

Vercel 部署版本

## 功能模块

### ✅ 已实现
- 图片诊断：评分（注意力/关联度/美学）+ 改进建议
- 文案生成：6 平台多语言文案变体

### 🚧 即将上线
- 视觉热力图 (Saliency)
- Viral Score 传播力评分
- 情绪热力图 (Emotion Heatmap)
- 合规审查
- 平台规则检测
- Copy Battle 文案 PK

## 部署步骤

### 1. 下载项目文件

```bash
scp -r ubuntu@18.226.169.159:/home/ubuntu/.openclaw/workspace/ad-oracle-vercel ./ad-oracle
```

### 2. 在 Vercel 部署

1. 访问 [vercel.com](https://vercel.com) 并登录
2. 点击 "New Project"
3. 选择 "Import Git Repository" 或直接拖拽 `ad-oracle` 文件夹
4. 在部署前，点击 "Environment Variables" 添加：
   - **Name**: `ANTHROPIC_API_KEY`
   - **Value**: `你的中转站 API Key`
5. 点击 "Deploy"

### 3. 完成！

部署后会得到一个类似 `https://ad-oracle.vercel.app` 的网址。

## 本地测试

```bash
cd ad-oracle
npx vercel dev
```

## 项目结构

```
ad-oracle-vercel/
├── index.html       # 前端页面（包含所有功能模块）
├── api/
│   └── analyze.js   # Serverless API（调用 Claude）
├── vercel.json      # Vercel 配置
└── README.md        # 说明文档
```

## 注意事项

- API Key 存储在 Vercel 环境变量中，不会暴露给前端
- 使用 Claude 模型进行图片分析和文案生成
- 免费版 Vercel 有请求限制，Demo 足够用
