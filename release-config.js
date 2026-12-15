/**
 * Tylos Release Distribution Configuration (Single Source of Truth)
 *
 * After pushing the Tylos repository to GitHub and tagging your first release (e.g. `v0.1.0`):
 *   1. Set `githubRepo` below to `"<your-github-username>/<repo-name>"` (e.g. `"nguyenthanhloc/Tylos"`).
 *   2. Optionally set `homebrewTap` (e.g. `"nguyenthanhloc/tylos"`).
 *   3. Deploy `Tylos-web` to Vercel — `/download` automatically pulls live Windows (.exe/.zip),
 *      macOS (.dmg arm64/x64), and Linux (.AppImage/.deb/.tar.gz) binaries, SHA-256 hashes,
 *      sizes, and release notes directly from GitHub Releases.
 */
(() => {
  'use strict';

  const CONFIG = Object.assign(
    {
      githubRepo: 'ThanhLoc1964/Tylos',
      fallbackManifestUrl: '/releases/latest.json',
      homebrewTap: '',
      wingetId: 'Tylos.Tylos',
      fallbackVersion: '0.2.0',
    },
    window.TYLOS_RELEASE_CONFIG || {}
  );
  window.TYLOS_RELEASE_CONFIG = CONFIG;

  const CACHE_KEY = 'tylos_release_cache_v1';
  const CACHE_TTL_MS = 5 * 60 * 1000;

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let val = bytes;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx += 1;
    }
    return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)}\u00A0${units[idx]}`;
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function detectAppleSiliconHeuristic() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) {
          const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
          if (/apple\s*m\d|apple\s*gpu/i.test(renderer)) return 'arm64';
          if (/intel/i.test(renderer)) return 'x64';
        }
      }
    } catch {
      // ignore WebGL restrictions
    }
    return 'arm64';
  }

  async function detectPlatform() {
    let os = 'windows';
    let arch = 'x64';

    const ua = navigator.userAgent || '';
    let platformStr = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ua;

    if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
      try {
        const hints = await navigator.userAgentData.getHighEntropyValues(['platform', 'architecture', 'bitness']);
        if (hints.platform) platformStr = hints.platform;
        if (hints.architecture) {
          arch = /arm/i.test(hints.architecture) ? 'arm64' : 'x64';
        }
      } catch {
        // fall through to UA detection
      }
    }

    if (/mac|darwin|iphone|ipad/i.test(platformStr)) {
      os = 'macos';
      if (arch !== 'arm64' && !/intel/i.test(ua)) {
        arch = detectAppleSiliconHeuristic();
      }
    } else if (/linux|x11|cros/i.test(platformStr) && !/android/i.test(ua)) {
      os = 'linux';
      if (/aarch64|arm64/i.test(ua)) arch = 'arm64';
    } else if (/win/i.test(platformStr)) {
      os = 'windows';
      if (/arm64|woa/i.test(ua)) arch = 'arm64';
    }

    const labelMap = {
      'windows-x64': 'Windows (x64)',
      'windows-arm64': 'Windows (ARM64)',
      'macos-arm64': 'macOS (Apple Silicon)',
      'macos-x64': 'macOS (Intel)',
      'linux-x64': 'Linux (x64)',
      'linux-arm64': 'Linux (ARM64)',
    };

    return {
      os,
      arch,
      key: `${os}-${arch}`,
      label: labelMap[`${os}-${arch}`] || 'Windows (x64)',
    };
  }

  function classifyGithubAsset(name) {
    const lower = name.toLowerCase();
    if (lower.endsWith('.exe') && lower.includes('setup')) {
      const arch = lower.includes('arm64') ? 'arm64' : 'x64';
      return {
        id: `windows-${arch}-installer`,
        os: 'windows',
        arch,
        kind: 'installer',
        label: arch === 'arm64' ? 'Windows ARM64 Setup (.exe)' : 'Windows Setup Installer (.exe)',
        recommended: true,
      };
    }
    if (lower.endsWith('.zip') && lower.includes('win')) {
      const arch = lower.includes('arm64') ? 'arm64' : 'x64';
      return {
        id: `windows-${arch}-portable`,
        os: 'windows',
        arch,
        kind: 'portable',
        label: arch === 'arm64' ? 'Windows ARM64 Portable (.zip)' : 'Windows Portable Archive (.zip)',
        recommended: false,
      };
    }
    if (lower.endsWith('.dmg')) {
      const arch = lower.includes('arm64') || lower.includes('aarch64') ? 'arm64' : 'x64';
      return {
        id: `macos-${arch}-dmg`,
        os: 'macos',
        arch,
        kind: 'dmg',
        label: arch === 'arm64' ? 'macOS Apple Silicon (.dmg)' : 'macOS Intel (.dmg)',
        recommended: true,
      };
    }
    if (lower.endsWith('.appimage')) {
      const arch = lower.includes('arm64') || lower.includes('aarch64') ? 'arm64' : 'x64';
      return {
        id: `linux-${arch}-appimage`,
        os: 'linux',
        arch,
        kind: 'appimage',
        label: 'Linux Universal AppImage',
        recommended: true,
      };
    }
    if (lower.endsWith('.deb')) {
      const arch = lower.includes('arm64') || lower.includes('aarch64') ? 'arm64' : 'x64';
      return {
        id: `linux-${arch}-deb`,
        os: 'linux',
        arch,
        kind: 'deb',
        label: 'Debian / Ubuntu (.deb)',
        recommended: false,
      };
    }
    if (lower.endsWith('.tar.gz') && lower.includes('linux')) {
      const arch = lower.includes('arm64') || lower.includes('aarch64') ? 'arm64' : 'x64';
      return {
        id: `linux-${arch}-tarball`,
        os: 'linux',
        arch,
        kind: 'tarball',
        label: 'Linux Tarball (.tar.gz)',
        recommended: false,
      };
    }
    return null;
  }

  function parseSha256Sums(text) {
    const map = {};
    for (const line of String(text || '').split(/\r?\n/)) {
      const m = line.trim().match(/^([a-fA-F0-9]{64})\s+\*?(.+)$/);
      if (m) map[m[2].trim()] = m[1].toLowerCase();
    }
    return map;
  }

  async function fetchFromGithub(repo) {
    try {
      const cachedRaw = sessionStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.repo === repo && Date.now() - cached.at < CACHE_TTL_MS && cached.data) {
          return cached.data;
        }
      }
    } catch {
      // ignore storage errors
    }

    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const rel = await res.json();

    let shaMap = {};
    const sumsAsset = (rel.assets || []).find((a) => a.name === 'SHA256SUMS.txt');
    if (sumsAsset && sumsAsset.browser_download_url) {
      try {
        const sRes = await fetch(sumsAsset.browser_download_url);
        if (sRes.ok) shaMap = parseSha256Sums(await sRes.text());
      } catch {
        // GitHub releases asset redirects may be blocked by CORS in some browsers; digest field or fallback covers it
      }
    }

    const assets = [];
    for (const item of rel.assets || []) {
      const meta = classifyGithubAsset(item.name);
      if (!meta) continue;
      let sha = shaMap[item.name] || '';
      if (!sha && typeof item.digest === 'string' && item.digest.startsWith('sha256:')) {
        sha = item.digest.slice('sha256:'.length).toLowerCase();
      }
      assets.push({
        ...meta,
        filename: item.name,
        url: item.browser_download_url,
        size_bytes: item.size || 0,
        sha256: sha,
        available: true,
      });
    }

    const data = {
      source: 'github',
      github_repo: repo,
      version: String(rel.tag_name || CONFIG.fallbackVersion).replace(/^v/i, ''),
      tag: rel.tag_name || `v${CONFIG.fallbackVersion}`,
      published_at: rel.published_at || '',
      notes_url: rel.html_url || `https://github.com/${repo}/releases`,
      checksums_url: sumsAsset ? sumsAsset.browser_download_url : '',
      summary: rel.name || `Tylos ${rel.tag_name}`,
      body: rel.body || '',
      assets,
    };

    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ repo, at: Date.now(), data }));
    } catch {
      // ignore quota errors
    }
    return data;
  }

  async function fetchFallbackManifest() {
    const candidates = [CONFIG.fallbackManifestUrl, '/releases/latest.json', '../releases/latest.json', 'releases/latest.json'];
    for (const url of candidates) {
      if (!url) continue;
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) {
          const json = await res.json();
          return { source: 'manifest', ...json };
        }
      } catch {
        // try next candidate
      }
    }
    return null;
  }

  function mergeManifests(fallback, live) {
    if (!live && !fallback) {
      return {
        source: 'default',
        github_repo: CONFIG.githubRepo,
        version: CONFIG.fallbackVersion,
        tag: `v${CONFIG.fallbackVersion}`,
        published_at: '',
        notes_url: CONFIG.githubRepo ? `https://github.com/${CONFIG.githubRepo}/releases` : '',
        checksums_url: '',
        summary: `Tylos v${CONFIG.fallbackVersion}`,
        body: '',
        assets: [],
      };
    }
    if (!live) return fallback;
    if (!fallback) return live;

    // Preserve catalog rows from fallback while overlaying live GitHub URLs, sizes, and hashes
    const byId = new Map();
    for (const a of fallback.assets || []) {
      byId.set(a.id, { ...a });
    }
    for (const a of live.assets || []) {
      const existing = byId.get(a.id) || {};
      byId.set(a.id, {
        ...existing,
        ...a,
        sha256: a.sha256 || existing.sha256 || '',
        available: true,
      });
    }
    return {
      ...fallback,
      ...live,
      assets: [...byId.values()],
    };
  }

  async function loadRelease() {
    const fallback = await fetchFallbackManifest();
    const repo = CONFIG.githubRepo || (fallback && fallback.github_repo) || '';
    if (repo) {
      try {
        const live = await fetchFromGithub(repo);
        return mergeManifests(fallback, live);
      } catch {
        // fall back cleanly to static manifest
      }
    }
    return mergeManifests(fallback, null);
  }

  function pickRecommendedAsset(release, platform) {
    const assets = (release && release.assets) || [];
    const exact = assets.filter((a) => a.os === platform.os && a.arch === platform.arch);
    const availExact = exact.filter((a) => a.available && a.url);
    const pickFrom = availExact.length ? availExact : exact;
    if (pickFrom.length) {
      return pickFrom.find((a) => a.recommended) || pickFrom[0];
    }
    const sameOs = assets.filter((a) => a.os === platform.os);
    const availOs = sameOs.filter((a) => a.available && a.url);
    if (availOs.length) return availOs.find((a) => a.recommended) || availOs[0];
    if (sameOs.length) return sameOs.find((a) => a.recommended) || sameOs[0];
    return assets.find((a) => a.available && a.url) || assets[0] || null;
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  window.TylosReleases = {
    config: CONFIG,
    detectPlatform,
    loadRelease,
    pickRecommendedAsset,
    formatBytes,
    formatDate,
    copyText,
  };
})();
