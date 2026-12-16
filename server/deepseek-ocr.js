import { fetch, ProxyAgent } from 'undici';

const endpoint = 'https://api.deepseek.com/v1/tools/ocr';
const proxy = process.env.DEEPSEEK_PROXY_URL ? new ProxyAgent(process.env.DEEPSEEK_PROXY_URL) : undefined;
const datePattern = /(?<!\d)(?:20\d{2}\s*[年.\/-]\s*(?:1[0-2]|0?[1-9])\s*[月.\/-]\s*(?:3[01]|[12]\d|0?[1-9])\s*日?|20\d{2}(?:1[0-2]|0[1-9])(?:3[01]|[12]\d|0[1-9]))(?!\d)/g;
const expiryLabel = /有效期至|保质期至|失效日期|到期日期|到期日|截止日期|限用日期|exp(?:iry)?\s*(?:date)?/i;
const productionLabel = /生产日期|制造日期|生产时间|生产批次|mfg/i;
const skipName = /生产|保质|有效期|净含量|配料|营养|执行标准|许可证|储存|贮存|地址|电话|厂家|条形码|扫码|成分|批号|注意事项|说明书|食用方法/;

function normalizeDate(raw) {
  const digits = raw.match(/\d+/g) || [];
  const [year, month, day] = digits.length === 1 && digits[0].length === 8
    ? [Number(digits[0].slice(0, 4)), Number(digits[0].slice(4, 6)), Number(digits[0].slice(6, 8))]
    : digits.map(Number);
  if (!year || !month || !day) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function extractProductInfo(pageTexts) {
  const lines = pageTexts.join('\n')
    .replace(/<｜box｜>[\s\S]*?<｜\/box｜>/g, '\n')
    .replace(/<｜\/ref｜>/g, '\n')
    .replace(/<｜ref｜>/g, '')
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const dates = [];
  let expiryDate = '';
  for (let i = 0; i < lines.length; i++) {
    const current = lines[i];
    const previous = lines[i - 1] || '';
    for (const match of current.matchAll(datePattern)) {
      const date = normalizeDate(match[0]);
      if (!date) continue;
      if (!dates.includes(date)) dates.push(date);
      if (!expiryDate && (expiryLabel.test(current) || (!productionLabel.test(current) && expiryLabel.test(previous)))) expiryDate = date;
    }
  }
  const named = lines.map(line => line.replace(/^(?:品名|产品名称|商品名称|食品名称)\s*[:：]\s*/, ''));
  const name = named.find(text => {
    const compact = text.replace(/\s/g, '');
    return /[\u4e00-\u9fff]/.test(compact) && compact.length >= 2 && compact.length <= 24 && !skipName.test(compact) && !/20\d{2}[年.\/-]/.test(compact);
  }) || '';
  return { name, expiryDate, dates, lines: lines.slice(0, 30) };
}

export async function recognizeWithDeepSeek(content, mimeType) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw Object.assign(new Error('OCR 服务尚未配置'), { status: 503 });
  const form = new FormData();
  form.set('purpose', 'text_recognition');
  form.set('file', new Blob([content], { type: mimeType }), `product.${mimeType.split('/')[1] || 'jpg'}`);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
    dispatcher: proxy,
    signal: AbortSignal.timeout(195000),
  });
  const result = await response.json();
  if (!response.ok || result.error) {
    console.warn('DeepSeek OCR response', response.status, result.error?.code || '');
    const status = response.status === 402 ? 503 : response.status === 429 ? 429 : 502;
    const message = response.status === 401 ? 'DeepSeek API Key 无效' : response.status === 402 ? 'OCR 账户余额不足' : response.status === 429 ? 'OCR 请求过多，请稍后再试' : 'OCR 服务识别失败';
    throw Object.assign(new Error(message), { status: response.status === 401 ? 503 : status });
  }
  return extractProductInfo((result.pages || []).map(page => page.text || ''));
}
