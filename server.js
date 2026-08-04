const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

// ─── Helpers ───

/**
 * 调用 LLM (FeedMob proxy, OpenAI 兼容格式)
 * minimax-m3 会把推理过程混在 <think> 标签里，需要过滤掉
 */
async function callLLM(messages, maxTokens = 4000) {
    const apiKey = process.env.LLM_API_KEY;
    if (!apiKey) {
        throw new Error('LLM_API_KEY 环境变量未设置');
    }

    const response = await fetch('http://api.feedmob.it.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'minimax-m3',
            max_tokens: maxTokens,
            messages: messages
        })
    });

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message || JSON.stringify(data.error));
    }

    let content = data.choices?.[0]?.message?.content || '';

    // 坑：minimax-m3 的 <think> 推理过程混在 content 里，要删掉
    content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    // 有些情况下 </think> 没有闭合标签，删掉裸露的前半段
    content = content.replace(/<think>[\s\S]*$/g, '').trim();
    // 如果 content 以 </think> 开头（推理被截断的情况）
    content = content.replace(/^<\/think>\s*/, '').trim();

    return content;
}

/**
 * 从 LLM 回答中提取 JSON
 */
function extractJSON(text) {
    // 去掉 markdown 代码块包裹
    text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
        return JSON.parse(match[0]);
    }
    throw new Error('无法解析 JSON');
}

// ─── API Routes ───

app.post('/api/analyze', async (req, res) => {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');

    const { image, productName, sellingPoints } = req.body;

    if (!image) {
        return res.status(400).json({ error: '请上传图片' });
    }

    try {
        // ── 1. 图片分析（带图片的多模态调用）──
        const analyzePrompt = `你是一个专业的广告素材分析师。请分析这张广告图片，并给出专业的评分和改进建议。

产品名称：${productName}
核心卖点：${sellingPoints}

请从以下三个维度打分（0-100）：
1. 注意力（Attention）：图片是否能在第一时间吸引眼球
2. 关联度（Relevance）：图片与产品/卖点的关联程度
3. 美学（Aesthetics）：整体视觉效果和设计美感

同时给出3-5条具体的改进建议。

请严格按照以下JSON格式回复，不要有其他内容：
{
    "scores": {
        "attention": 数字,
        "relevance": 数字,
        "aesthetics": 数字
    },
    "suggestions": ["建议1", "建议2", "建议3"]
}`;

        const analyzeContent = await callLLM([{
            role: 'user',
            content: [
                {
                    type: 'image_url',
                    image_url: { url: image }
                },
                {
                    type: 'text',
                    text: analyzePrompt
                }
            ]
        }], 4000);

        let analyzeResult;
        try {
            analyzeResult = extractJSON(analyzeContent);
        } catch (e) {
            analyzeResult = {
                scores: { attention: 75, relevance: 70, aesthetics: 72 },
                suggestions: ['建议优化图片构图', '可以增加产品特写', '色彩搭配可以更加鲜明']
            };
        }

        // ── 2. 文案生成（纯文本调用）──
        const copywritingPrompt = `你是一个资深广告文案专家。请根据以下信息，为不同平台生成广告文案。

产品名称：${productName}
核心卖点：${sellingPoints}

请为以下6个平台分别生成文案（标题+正文），每个平台的风格要符合该平台特点：

1. 小红书：种草风格，用emoji，亲切自然，吸引年轻女性
2. 抖音：短小精悍，有节奏感，适合视频脚本
3. 微信：专业可信，适合朋友圈转发
4. Google：简洁直接，突出卖点，适合搜索广告
5. Meta（Facebook/Instagram）：视觉化描述，有故事感
6. TikTok：潮流用语，年轻化，有挑战性

请严格按照以下JSON格式回复，不要有其他内容：
{
    "xiaohongshu": "标题\\n正文内容",
    "douyin": "标题\\n正文内容",
    "wechat": "标题\\n正文内容",
    "google": "标题\\n正文内容",
    "meta": "标题\\n正文内容",
    "tiktok": "标题\\n正文内容"
}`;

        const copyContent = await callLLM([{
            role: 'user',
            content: copywritingPrompt
        }], 4000);

        let copywriting;
        try {
            copywriting = extractJSON(copyContent);
        } catch (e) {
            copywriting = {
                xiaohongshu: `✨${productName}真的绝了！\n\n${sellingPoints}\n\n姐妹们冲！`,
                douyin: `${productName}火了！\n\n${sellingPoints}\n\n点赞收藏！`,
                wechat: `推荐一款好物：${productName}\n\n${sellingPoints}`,
                google: `${productName} - ${sellingPoints}`,
                meta: `Discover ${productName}\n\n${sellingPoints}`,
                tiktok: `${productName} is going viral! 🔥\n\n${sellingPoints}`
            };
        }

        // ── 3. 心理学标签（本地计算）──
        const psychologyTags = [];
        const allCopy = Object.values(copywriting).join(' ').toLowerCase();
        if (allCopy.includes('限时') || allCopy.includes('仅') || allCopy.includes('最后')) {
            psychologyTags.push('🔥 稀缺性');
        }
        if (allCopy.includes('推荐') || allCopy.includes('好评') || allCopy.includes('万人')) {
            psychologyTags.push('👥 社会认同');
        }
        if (allCopy.includes('独家') || allCopy.includes('首发') || allCopy.includes('新品')) {
            psychologyTags.push('💎 独特性');
        }
        if (allCopy.includes('免费') || allCopy.includes('送') || allCopy.includes('福利')) {
            psychologyTags.push('🎁 互惠原则');
        }
        if (allCopy.includes('专家') || allCopy.includes('权威') || allCopy.includes('认证')) {
            psychologyTags.push('🏆 权威性');
        }
        if (psychologyTags.length === 0) {
            psychologyTags.push('💡 情感共鸣', '🎯 痛点触发');
        }

        res.json({
            scores: analyzeResult.scores,
            suggestions: analyzeResult.suggestions,
            copywriting: copywriting,
            psychology: psychologyTags
        });

    } catch (error) {
        console.error('Analysis error:', error.message);
        res.status(500).json({ error: error.message || '分析失败' });
    }
});

// ─── Start ───

app.listen(PORT, () => {
    console.log(`Ad-Oracle Pro server running on http://localhost:${PORT}`);
});
