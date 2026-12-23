import './feedback.css';

/* ---------------------------------------------------------------------------
 * Public feedback wall · v0.6
 *
 * Reading is public and anonymous (GitHub REST API, CORS enabled).
 * Posting uses GitHub's own sign-in and prefilled Issue screen. This site is
 * static: no token, visitor tracking or server-side credential belongs here.
 * Every feedback Issue uses the title prefix [意见反馈] so it can be filtered
 * from ordinary bug reports and read later by the maintainer or the coding
 * assistant without any private database.
 * ------------------------------------------------------------------------- */

const REPO = 'LTAsCE/lng-cryo-atlas';
const FEEDBACK_PREFIX = '[意见反馈]';
const API_URL = `https://api.github.com/repos/${REPO}/issues?state=all&sort=created&direction=desc&per_page=100`;

function feedbackTemplate() {
  return [
    '### 想反馈的页面 / 模块',
    '例如：01 三维整车 / 02 系统图谱 / 03 装卸原理 / 04 消防处置 / 操作箱逐阀精读',
    '',
    '### 我看到了什么（现象或截图位置）',
    '',
    '',
    '### 希望怎么改（修改建议）',
    '',
    '',
    '### 参考资料或链接（可选）',
    '',
    '',
    '> 提示：GitHub Issue 是公开的，请勿填写手机号、车牌、企业内部资料等敏感信息。',
  ].join('\n');
}

function newIssueUrl() {
  const params = new URLSearchParams({
    title: `${FEEDBACK_PREFIX} `,
    body: feedbackTemplate(),
  });
  return `https://github.com/${REPO}/issues/new?${params.toString()}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function plainExcerpt(value = '') {
  return String(value)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/[*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDay(iso) {
  try {
    const date = new Date(iso);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  } catch {
    return '';
  }
}

export function initFeedback() {
  const section = document.getElementById('feedback');
  if (!section) return;

  const newLink = section.querySelector('[data-feedback-new]');
  if (newLink) newLink.href = newIssueUrl();

  const list = section.querySelector('[data-feedback-list]');
  const count = section.querySelector('[data-feedback-count]');
  const refresh = section.querySelector('[data-feedback-refresh]');
  const status = section.querySelector('[data-feedback-status]');
  if (!list || !count || !refresh) return;

  let loading = false;

  const setEmpty = (title, text, code = '') => {
    list.innerHTML = `<div class="fb-empty"><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p>${code ? `<code>${escapeHtml(code)}</code>` : ''}</div></div>`;
  };

  async function loadFeedback() {
    if (loading) return;
    loading = true;
    refresh.setAttribute('aria-busy', 'true');
    refresh.textContent = '读取中…';
    if (!list.children.length) setEmpty('正在读取公开意见…', '正在从项目的 GitHub Issues 获取最新反馈。');

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const issues = await response.json();
      const feedback = issues
        .filter(issue => !issue.pull_request && issue.title?.startsWith(FEEDBACK_PREFIX))
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

      count.textContent = String(feedback.length);
      if (!feedback.length) {
        setEmpty('还没有公开意见', '欢迎提出第一条修改建议。提交后会显示在这里，其他人也能直接查看。');
        if (status) status.textContent = `已连接 GitHub · 最近读取 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
        return;
      }

      list.innerHTML = feedback.map(issue => {
        const cleanTitle = issue.title.replace(FEEDBACK_PREFIX, '').trim() || '未填写标题的意见';
        const excerpt = plainExcerpt(issue.body || '（提交时没有填写正文）').slice(0, 180);
        const href = String(issue.html_url || '').startsWith(`https://github.com/${REPO}/issues/`) ? issue.html_url : `https://github.com/${REPO}/issues/${issue.number}`;
        const state = issue.state === 'open' ? '待评估 · 开放讨论' : '已关闭';
        const stateClass = issue.state === 'open' ? '' : ' fb-item--closed';
        return `<a class="fb-item${stateClass}" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 查看意见 #${escapeHtml(issue.number)}：${escapeHtml(cleanTitle)}">
          <span class="fb-item__no">#${escapeHtml(issue.number)}</span>
          <span class="fb-item__body">
            <span class="fb-item__title">${escapeHtml(cleanTitle)}</span>
            <span class="fb-item__excerpt">${escapeHtml(excerpt)}</span>
            <span class="fb-item__meta"><span>@${escapeHtml(issue.user?.login || 'GitHub 用户')}</span><span>·</span><span>${escapeHtml(formatDay(issue.created_at))}</span><span>·</span><span>${escapeHtml(issue.comments || 0)} 条讨论</span></span>
          </span>
          <span class="fb-item__state">${state}</span>
        </a>`;
      }).join('');
      if (status) status.textContent = `已连接 GitHub · 最近读取 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    } catch (error) {
      setEmpty('暂时没读到公开意见', '这不影响阅读网站或打开 GitHub 提交意见。请稍后点“刷新”，或直接前往项目 Issues 查看。', REPO);
      if (status) status.textContent = 'GitHub 连接超时或被限流，可稍后重试';
    } finally {
      loading = false;
      refresh.removeAttribute('aria-busy');
      refresh.textContent = '↻ 刷新';
    }
  }

  refresh.addEventListener('click', loadFeedback);
  loadFeedback();
}
