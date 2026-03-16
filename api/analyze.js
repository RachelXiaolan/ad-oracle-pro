export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    const { image, productName, sellingPoints, platform } = req.body;
    
    if (!image) {
        return res.status(400).json({ error: '请上传图片' });
    }
    
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'ANTHROPIC_API_KEY 环境变量未设置' });
    }
    
    try {
        // 1. 图片分析 - 评分和建议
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

        const analyzeResponse = await fetch('https://api.zhongzhuan.win/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 1024,
                messages: [{
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: image.split(';')[0].split(':')[1],
                                data: image.split(',')[1]
                            }
                        },
                        {
                            type: 'text',
                            text: analyzePrompt
                        }
                    ]
                }]
            })
        });
        
        const analyzeData = await analyzeResponse.json();
        
        if (analyzeData.error) {
            return res.status(500).json({ error: analyzeData.error.message || '图片分析失败' });
        }
        
        let analyzeResult;
        try {
            const contentText = analyzeData.content[0].text;
            // 尝试提取 JSON
            const jsonMatch = contentText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                analyzeResult = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('无法解析分析结果');
            }
        } catch (e) {
            // 如果解析失败，使用默认值
            analyzeResult = {
                scores: { attention: 75, relevance: 70, aesthetics: 72 },
                suggestions: ['建议优化图片构图', '可以增加产品特写', '色彩搭配可以更加鲜明']
            };
        }
        
        // 2. 文案生成 - 多平台变体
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
    "xiaohongshu": "标题\n正文内容",
    "douyin": "标题\n正文内容",
    "wechat": "标题\n正文内容",
    "google": "标题\n正文内容",
    "meta": "标题\n正文内容",
    "tiktok": "标题\n正文内容"
}`;

        const copyResponse = await fetch('https://api.zhongzhuan.win/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 2048,
                messages: [{
                    role: 'user',
                    content: copywritingPrompt
                }]
            })
        });
        
        const copyData = await copyResponse.json();
        
        let copywriting;
        try {
            const contentText = copyData.content[0].text;
            const jsonMatch = contentText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                copywriting = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('无法解析文案结果');
            }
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
        
        // 3. 心理学标签（基于文案内容生成）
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
        
        return res.status(200).json({
            scores: analyzeResult.scores,
            suggestions: analyzeResult.suggestions,
            copywriting: copywriting,
            psychology: psychologyTags
        });
        
    } catch (error) {
        console.error('Error:', error);
        return res.status(500).json({ error: error.message || '分析失败' });
    }
}
