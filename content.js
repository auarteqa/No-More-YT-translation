(() => {
  'use strict';
  const WATCH = 'ytd-watch-metadata h1 yt-formatted-string, ytd-video-primary-info-renderer h1 yt-formatted-string, #above-the-fold #title h1 > .ytAttributedStringHost';
  const SHORT = 'ytd-reel-video-renderer[is-active] h2.ytShortsVideoTitleViewModelTitle, ytd-reel-video-renderer[is-active] #video-title';
  const CARDS = [
    'a#video-title', 'a#video-title-link', 'a.ytLockupMetadataViewModelTitle',
    'yt-lockup-view-model h3 a[href]', 'a.shortsLockupViewModelHostEndpoint',
    'ytm-shorts-lockup-view-model h3 a[href]', 'ytd-compact-video-renderer #video-title',
    'ytd-playlist-panel-video-renderer #video-title', 'ytd-grid-video-renderer #video-title',
    'ytd-reel-item-renderer #video-title'
  ].join(',');
  const SELECTOR = [WATCH, SHORT, CARDS].join(',');
  const valid = id => typeof id === 'string' && /^[\w-]{11}$/.test(id);
  const validTitle = title => typeof title === 'string' && title.trim() && title.length <= 512;
  const cache = new Map(), pending = new Map(), visible = new Set(), changed = new Map();
  let settings, pauseUntil = 0, tabChange, scheduled, lastReport;

  function videoId(href) {
    if (!href) return null;
    try {
      const url = new URL(href, location.origin);
      if (url.origin !== location.origin) return null;
      const id = url.pathname === '/watch' ? url.searchParams.get('v')
        : url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})(?:\/|$)/)?.[1];
      return valid(id) ? id : null;
    } catch { return null; }
  }
  function identify(el) {
    if (el.matches(WATCH)) {
      if (!/^\/(watch$|live\/)/.test(location.pathname)) return null;
      const id = videoId(location.href);
      const renderer = el.closest('ytd-watch-flexy')?.getAttribute('video-id');
      return renderer && renderer !== id ? null : id;
    }
    if (el.matches(SHORT)) return location.pathname.startsWith('/shorts/') ? videoId(location.href) : null;
    const anchor = el.closest('a[href]') || el.closest('ytd-reel-item-renderer')?.querySelector('a[href]');
    return videoId(anchor?.getAttribute('href'));
  }

  // Keep the existing nodes and event handlers, including links inside formatted titles.
  function restore(el) {
    const record = changed.get(el);
    if (!record) return;
    changed.delete(el);
    for (const [node,before,after] of record.text) {
      if (el.contains(node) && node.data === after) node.data = before;
    }
    for (const [node,key,before,after] of record.attrs) {
      if (node.getAttribute(key) === after) node.setAttribute(key,before);
    }
  }
  function replace(el, id, title) {
    const previous = changed.get(el);
    if (previous && previous.id === id && el.textContent.trim() === title) return;
    if (previous) restore(el);
    const old = el.textContent.trim();
    if (!old || old === title || el.querySelector('img, button, video, yt-thumbnail-view-model, ytd-thumbnail')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const text = [], attrs = [];
    for (let node; (node = walker.nextNode());) {
      if (!node.data.trim()) continue;
      text.push([node, node.data, text.length ? '' : title]);
    }
    if (!text.length) return;
    for (const [node,,after] of text) node.data = after;
    for (const node of new Set([el, el.closest('h3'), el.closest('a'), el.querySelector('[title]'), el.querySelector('[aria-label]')])) {
      if (!node) continue;
      for (const key of ['title','aria-label']) {
        const before = node.getAttribute(key);
        if (!before?.includes(old)) continue;
        const after = before.replace(old, () => title);
        attrs.push([node,key,before,after]);
        node.setAttribute(key, after);
      }
    }
    changed.set(el,{id,text,attrs});
  }

  function updateTab(id, title) {
    if (id !== videoId(location.href) || !title) return;
    const prefix = document.title.match(/^\(\d+\)\s+/)?.[0] || '';
    const after = prefix + title + ' - YouTube';
    if (document.title === after) return;
    if (!document.title.endsWith(' - YouTube')) return;
    tabChange = {before:document.title, after, id};
    document.title = after;
  }
  function remember(id, title) {
    cache.delete(id);
    cache.set(id, {title, until: Date.now() + (title ? 1800000 : 120000)});
    if (cache.size > 500) cache.delete(cache.keys().next().value);
  }
  // Lookup only currently visible cards. No account cookies, API keys, or third-party services.
  async function request(id) {
    const controller = new AbortController();
    pending.set(id, controller);
    try {
      const url = new URL('/oembed',location.origin);
      url.searchParams.set('url','https://www.youtube.com/watch?v=' + id);
      url.searchParams.set('format','json');
      const response = await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer',
        redirect:'error', signal:AbortSignal.any([controller.signal, AbortSignal.timeout(7000)])});
      if (response.status === 429) pauseUntil = Date.now() + 90000;
      const data = response.ok ? await response.json() : null;
      if (!controller.signal.aborted && !cache.get(id)?.title)
        remember(id,validTitle(data?.title) ? data.title.trim() : null);
    } catch {
      if (!controller.signal.aborted && !cache.get(id)?.title) remember(id,null);
    } finally {
      pending.delete(id);
      schedule();
    }
  }

  function refresh() {
    scheduled = null;
    if (!settings?.titles) return;
    const wanted = new Set();
    const current = videoId(location.href);
    if (tabChange && tabChange.id !== current) tabChange = null;
    if (current) wanted.add(current);
    for (const el of visible) {
      if (!el.isConnected) { visible.delete(el); continue; }
      const id = identify(el);
      if (changed.has(el) && changed.get(el).id !== id) restore(el);
      if (!id) continue;
      wanted.add(id);
      const entry = cache.get(id);
      if (entry?.title) replace(el,id,entry.title);
    }
    if (current) updateTab(current, cache.get(current)?.title);
    for (const el of changed.keys()) if (!el.isConnected) changed.delete(el);
    if (Date.now() < pauseUntil) return;
    for (const id of wanted) {
      if (pending.size >= 3) break;
      if (cache.get(id)?.until > Date.now() || pending.has(id)) continue;
      request(id);
    }
  }
  function schedule() {
    if (settings?.titles && !scheduled) scheduled = setTimeout(refresh, 45);
  }
  const viewport = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    schedule();
  });
  function discover(root) {
    if (root.matches?.(SELECTOR)) viewport.observe(root);
    root.querySelectorAll(SELECTOR).forEach(el => viewport.observe(el));
  }
  const mutations = new MutationObserver(records => {
    for (const record of records) {
      const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (record.type === 'attributes') {
        if (record.attributeName !== 'href') discover(parent);
        schedule();
      }
      if (parent && (parent.localName === 'title' || (visible.size && parent.closest(SELECTOR)))) schedule();
      for (const child of record.addedNodes) {
        if (child.nodeType === 1 && child.isConnected) discover(child);
      }
    }
  });
  function configure() {
    if (settings) document.dispatchEvent(new CustomEvent('original-track:config',
      {detail:(settings.audio ? '1':'0') + (settings.titles ? '1':'0')}));
  }
  function apply(next) {
    const old = settings;
    settings = next;
    configure();
    if (next.titles === old?.titles) return;
    if (next.titles) {
      mutations.observe(document,{childList:true,subtree:true,characterData:true,
        attributes:true,attributeFilter:['href','video-id','is-active']});
      discover(document);
      schedule();
    } else {
      mutations.disconnect();
      viewport.disconnect();
      for (const request of pending.values()) request.abort();
      for (const el of changed.keys()) restore(el);
      if (tabChange?.id === videoId(location.href) && tabChange.after === document.title)
        document.title = tabChange.before;
      tabChange = null;
      visible.clear();
      cache.clear();
    }
  }
  document.addEventListener('original-track:ready',configure);
  document.addEventListener('original-track:report', event => {
    let data;
    try { data = JSON.parse(event.detail); } catch { return; }
    if (!valid(data?.id) || data.id !== videoId(location.href)) return;
    lastReport = data;
    if (settings?.titles && validTitle(data.title)) {
      remember(data.id, data.title.trim());
      schedule();
    }
  });
  window.addEventListener('yt-navigate-finish',schedule,true);
  window.addEventListener('popstate',schedule);
  chrome.runtime.onMessage.addListener((message,sender,reply) => {
    if (message === 'status') {
      if (settings?.audio) document.dispatchEvent(new Event('original-track:query'));
      const id = videoId(location.href);
      reply({status:id && lastReport?.id === id ? lastReport.status : null});
    }
  });
  const load = () => chrome.storage.local.get({titles:true,audio:true}).then(apply);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.audio || changes.titles)) load();
  });
  load();
})();
