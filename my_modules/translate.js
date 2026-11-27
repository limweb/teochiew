'use strict';

// Live zh→th translation via an OpenAI-compatible chat endpoint.
// Defaults to local Ollama (ollama serve); for DashScope set
// QWEN_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode/v1 and QWEN_API_KEY.
const BASE = (process.env.QWEN_BASE_URL || 'http://localhost:11434/v1').replace(/\/+$/, '');
const MODEL = process.env.QWEN_MODEL || 'qwen2.5:3b';

const CJK = /[一-鿿]/;

async function once(text, strict) {
    const headers = {'Content-Type': 'application/json'};
    if (process.env.QWEN_API_KEY) {
        headers.Authorization = 'Bearer ' + process.env.QWEN_API_KEY;
    }
    const res = await fetch(BASE + '/chat/completions', {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(90000),
        body: JSON.stringify({
            model: MODEL,
            temperature: 0.2,
            stream: false,
            messages: [
                {role: 'system', content: strict
                        ? 'Translate the Chinese text to Thai. Do NOT output any Chinese characters, pinyin, or explanation — only Thai.'
                        : 'Translate the Chinese text to Thai. Reply with only the Thai translation.'},
                {role: 'user', content: '谢谢'},
                {role: 'assistant', content: 'ขอบคุณ'},
                {role: 'user', content: '你身体好吗？'},
                {role: 'assistant', content: 'คุณสบายดีไหม'},
                {role: 'user', content: '我们好久没见面了'},
                {role: 'assistant', content: 'เราไม่ได้เจอกันนานแล้ว'},
                {role: 'user', content: text}
            ]
        })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.choices[0].message.content || '').trim() || null;
}

async function translate(text) {
    try {
        // small local models sometimes leave Chinese in the output — retry once
        const first = await once(text, false);
        return first && !CJK.test(first) ? first : await once(text, true);
    } catch (e) {
        return null;
    }
}

module.exports = {translate};
