// YouTube's player methods are available only in the page's JavaScript world.
// This script has no extension privileges. It never makes network requests.
(() => {
  'use strict';
  const CONFIG = 'original-track:config';
  let audio = false, titles = false, timer, lastReport;
  let state = {};
  const events = ['yt-navigate-finish','yt-player-updated','loadedmetadata','playing','canplay','pageshow'];

  function getTrackInfo(track) {
    const info = track?.getLanguageInfo?.() || track?.audioTrack || track || {};
    return {id: info.id || info.audioTrackId, name: info.name || info.displayName || '',
            original: info.isOriginal === true || track?.isOriginal === true};
  }

  function isOriginal(track) {
    const {id, name, original} = getTrackInfo(track);
    // The default flag follows the viewer's locale, even for dubbed tracks.
    if (original || /\.4$/.test(id)) return true;
    try {
      const encoded = track.getXtags?.();
      if (encoded && atob(encoded.replace(/-/g, '+').replace(/_/g, '/')).includes('original')) return true;
    } catch { /* Some player versions don't expose encoded tags. */ }
    return /(?:^|[ (·-])(?:original|orijinal|origineel|originale|oryginał|оригинал|オリジナル|원본|原始|原声|الأصلية)\)?$/iu.test(name);
  }

  function inspect() {
    const short = location.pathname.startsWith('/shorts/');
    if (!short && !['/watch','/live/','/embed/'].some(path => location.pathname.startsWith(path))) {
      state = {};
      return;
    }
    const player = short
      ? document.querySelector('ytd-reel-video-renderer[is-active] .html5-video-player, #shorts-player')
      : document.getElementById('movie_player');
    if (!player || player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')) return;
    const expected = location.pathname === '/watch'
      ? new URLSearchParams(location.search).get('v') : location.pathname.split('/')[2];
    const response = player.getPlayerResponse?.();
    const details = response?.videoDetails;
    const id = player.getVideoData?.()?.video_id || details?.videoId;
    if (!id || id !== expected || (details && details.videoId !== id)) return;
    if (state.id !== id || state.player !== player) {
      state = {id, player, attempts:0, nextTry:0, done:false, stableAfter:performance.now() + 3200};
      lastReport = null;
    }
    let status = audio ? 'checking' : 'off';
    if (audio && player.getAvailableAudioTracks && player.setAudioTrack) {
      const tracks = Array.from(player.getAvailableAudioTracks() || []);
      const target = tracks.find(isOriginal);
      const active = player.getAudioTrack?.();
      const current = getTrackInfo(active);
      if (tracks.length === 1) status = 'single';
      if (tracks.length > 1) {
        status = 'unknown';
        if (target && active) {
          const selected = active === target || isOriginal(active) ||
            (current.id && current.id === getTrackInfo(target).id);
          if (selected) {
            status = 'original';
            // YouTube can restore its locale default a second time during startup.
            // Keep checking until initialization settles, unless the user picked a track.
            if (performance.now() >= state.stableAfter) state.done = true;
          } else if (state.done) {
            status = 'manual';
          } else if (state.attempts < 3 || performance.now() < state.nextTry) {
            status = 'switching';
            if (performance.now() >= state.nextTry) {
              state.attempts++;
              state.nextTry = performance.now() + 1400;
              player.setAudioTrack(target);
            }
          }
        }
      }
    }
    const report = JSON.stringify({id,status,title:titles ? details?.title : undefined});
    if (report !== lastReport) {
      lastReport = report;
      document.dispatchEvent(new CustomEvent('original-track:report', {detail:report}));
    }
  }

  let deadline = 0;
  function check() {
    clearTimeout(timer);
    try { inspect(); } catch { /* The player can disappear during navigation. */ }
    if (performance.now() < deadline) timer = setTimeout(check, state.done ? 1100 : 270);
  }
  function wake() {
    if (!audio && !titles) return;
    deadline = performance.now() + 8000;
    check();
  }
  document.addEventListener(CONFIG, e => {
    if (!['00','01','10','11'].includes(e.detail)) return;
    const enabled = e.detail[0] === '1';
    if (enabled !== audio) state = {};
    audio = enabled;
    titles = e.detail[1] === '1';
    lastReport = null;
    clearTimeout(timer);
    wake();
  });
  function manualChoice(event) {
    if (!event.isTrusted || !audio || !state.player?.contains(event.target)) return;
    if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
    if (event.target.closest?.('.ytp-menuitem[role="menuitemradio"], .ytp-menuitem[aria-checked]'))
      state.done = true;
  }
  document.addEventListener('click', manualChoice, true);
  document.addEventListener('keydown', manualChoice, true);
  document.addEventListener('original-track:query', () => {
    if (audio) check();
  });
  for (const event of events) window.addEventListener(event, wake, true);
  document.dispatchEvent(new Event('original-track:ready'));
})();
