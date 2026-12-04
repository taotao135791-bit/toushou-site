/* 投手官网 · 下载解析
 *
 * 版本号以项目 release-channels 分支的 stable.json 为准：macOS 和 Windows 是两条独立渠道，
 * 版本号可以不同。GitHub 的 /releases/latest 指向的不是最新版本，所以这里不用它。
 *
 * 取版本号的顺序：jsDelivr 镜像、raw.githubusercontent.com、GitHub API 推导。
 * 三个来源都取不到时，回退到 FALLBACK 里写死的版本（页面上的默认链接也是它）。
 */
(function () {
  'use strict';

  var REPO = 'taotao135791-bit/toushou';
  var FALLBACK = { macos: '3.2.2', windows: '3.1.8' };
  var CACHE_KEY = 'toushou:channels';
  var CACHE_TTL = 10 * 60 * 1000;
  var VERSION_RE = /^\d+\.\d+\.\d+$/;

  var PLATFORMS = {
    'mac-arm64': { channel: 'macos', file: 'TouShou-arm64.dmg', sha: 'SHA256SUMS.txt', label: 'macOS Apple Silicon' },
    'mac-x64': { channel: 'macos', file: 'TouShou-x64.dmg', sha: 'SHA256SUMS.txt', label: 'macOS Intel' },
    'win-x64': { channel: 'windows', file: 'TouShou-x64.exe', sha: 'SHA256SUMS-windows.txt', label: 'Windows x64' }
  };

  /* ---------- 平台识别 ---------- */

  function detect() {
    var ua = navigator.userAgent || '';
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    var s = (platform + ' ' + ua).toLowerCase();
    if (/win/.test(s)) return 'win-x64';
    // 浏览器无法可靠区分 Apple Silicon 和 Intel，Mac 默认给 Apple Silicon，Intel 版在下方并列展示
    if (/mac/.test(s)) return 'mac-arm64';
    return null;
  }

  /* ---------- 链接 ---------- */

  function assetUrl(version, file) {
    return 'https://github.com/' + REPO + '/releases/download/v' + version + '/' + file;
  }

  function notesUrl(version) {
    return 'https://github.com/' + REPO + '/releases/tag/v' + version;
  }

  /* ---------- 取版本号 ---------- */

  function getJson(url, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    var init = ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' };
    return fetch(url, init)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        return data;
      }, function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function parseManifest(data) {
    if (!data || typeof data !== 'object') throw new Error('bad manifest');
    var out = {};
    ['macos', 'windows'].forEach(function (key) {
      var v = typeof data[key] === 'string' ? data[key].replace(/^v/, '') : '';
      if (!VERSION_RE.test(v)) throw new Error('bad version: ' + key);
      out[key] = v;
    });
    return out;
  }

  // 从发布列表推导：按发布时间取第一个带对应安装包的正式版
  function fromReleases(list) {
    if (!Array.isArray(list)) throw new Error('bad releases');
    var out = {};
    list.forEach(function (rel) {
      if (rel.draft || rel.prerelease) return;
      var names = (rel.assets || []).map(function (a) { return a.name; });
      var v = String(rel.tag_name || '').replace(/^v/, '');
      if (!VERSION_RE.test(v)) return;
      if (!out.macos && names.indexOf('TouShou-arm64.dmg') > -1 && names.indexOf('TouShou-x64.dmg') > -1) out.macos = v;
      if (!out.windows && names.indexOf('TouShou-x64.exe') > -1) out.windows = v;
    });
    if (!out.macos || !out.windows) throw new Error('incomplete releases');
    return out;
  }

  var SOURCES = [
    function () {
      return getJson('https://cdn.jsdelivr.net/gh/' + REPO + '@release-channels/stable.json', 5000).then(parseManifest);
    },
    function () {
      return getJson('https://raw.githubusercontent.com/' + REPO + '/release-channels/stable.json', 5000).then(parseManifest);
    },
    function () {
      return getJson('https://api.github.com/repos/' + REPO + '/releases?per_page=30', 6000).then(fromReleases);
    }
  ];

  function resolve(i) {
    if (i >= SOURCES.length) return Promise.resolve(FALLBACK);
    return SOURCES[i]().catch(function () { return resolve(i + 1); });
  }

  function readCache() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (!c || Date.now() - c.t > CACHE_TTL) return null;
      return parseManifest(c.v);
    } catch (err) {
      return null;
    }
  }

  function writeCache(v) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), v: v }));
    } catch (err) {
      /* 无痕模式等场景写不进去，忽略 */
    }
  }

  /* ---------- 渲染 ---------- */

  function apply(versions, pending) {
    var detected = detect();

    Object.keys(PLATFORMS).forEach(function (id) {
      var p = PLATFORMS[id];
      var v = versions[p.channel];
      var card = document.querySelector('.dl__row[data-platform="' + id + '"]');
      if (!card) return;
      card.querySelector('[data-dl-version]').textContent = v;
      card.querySelector('[data-dl-file]').textContent = p.file;
      card.querySelector('[data-download]').href = assetUrl(v, p.file);
      card.querySelector('[data-dl-notes]').href = notesUrl(v);
      card.querySelector('[data-dl-sha]').href = assetUrl(v, p.sha);
      card.classList.toggle('is-primary', id === detected);
    });

    document.querySelectorAll('[data-download="auto"]').forEach(function (a) {
      if (detected) {
        a.href = assetUrl(versions[PLATFORMS[detected].channel], PLATFORMS[detected].file);
      } else {
        a.href = '#download';
      }
    });

    if (pending) return;

    var meta = document.querySelector('[data-download-meta]');
    var dockMeta = document.querySelector('[data-dock-meta]');
    if (detected) {
      var p = PLATFORMS[detected];
      if (meta) {
        meta.textContent = '';
        meta.appendChild(document.createTextNode('已为你的设备选择 '));
        var b = document.createElement('b');
        b.textContent = p.label;
        meta.appendChild(b);
        meta.appendChild(document.createTextNode(' · v' + versions[p.channel]));
      }
      if (dockMeta) dockMeta.textContent = p.label + ' · v' + versions[p.channel];
    } else {
      if (meta) meta.textContent = '暂未提供你的系统版本，可在下方查看全部平台';
      if (dockMeta) dockMeta.textContent = 'macOS · Windows';
    }
  }

  /* ---------- 启动 ---------- */

  apply(FALLBACK, true);

  var cached = readCache();
  if (cached) apply(cached);

  resolve(0).then(function (versions) {
    writeCache(versions);
    apply(versions);
  });
})();
