// 意見回饋 → GitHub Issue
// 需要在 Vercel 環境變數設定：
//   GITHUB_TOKEN  = GitHub fine-grained token（只給該 repo 的 Issues: Read and write）
//   FEEDBACK_REPO = owner/repo（例：fczxt/taiwan-food-map）
const TYPES = ['推薦店家', '文章錯誤', '網站建議', '其他'];

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const body = typeof req.body === 'string' ? safeJson(req.body) : (req.body || {});
  const { name = '', email = '', type = '其他', message = '', website = '' } = body;

  // 蜜罐：機器人填了隱藏欄位就假裝成功、不建 Issue
  if (website) { res.status(200).json({ ok: true }); return; }

  const msg = String(message).trim();
  if (msg.length < 5 || msg.length > 2000) {
    res.status(400).json({ error: '回饋內容請寫 5～2000 字' });
    return;
  }
  const cleanType = TYPES.includes(type) ? type : '其他';
  const cleanName = String(name).trim().slice(0, 50) || '匿名訪客';
  const cleanEmail = String(email).trim().slice(0, 100);
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Email 格式不正確' });
    return;
  }

  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.FEEDBACK_REPO;
  if (!token || !repo) {
    res.status(503).json({ error: '回饋功能尚未設定完成，請稍後再試' });
    return;
  }

  const title = `[意見回饋] ${cleanType}：${msg.slice(0, 40)}${msg.length > 40 ? '…' : ''}`;
  const issueBody = [
    `**類型**：${cleanType}`,
    `**暱稱**：${cleanName}`,
    cleanEmail ? `**Email**：${cleanEmail}` : '**Email**：（未提供）',
    '',
    '---',
    '',
    msg,
    '',
    '---',
    '_由網站意見回饋表單自動建立_'
  ].join('\n');

  try {
    const resp = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'taiwan-food-map-feedback'
      },
      body: JSON.stringify({ title, body: issueBody, labels: ['feedback'] })
    });
    if (!resp.ok) {
      res.status(502).json({ error: '送出失敗，請稍後再試' });
      return;
    }
    res.status(200).json({ ok: true });
  } catch {
    res.status(502).json({ error: '送出失敗，請稍後再試' });
  }
};

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }
