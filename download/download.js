(() => {
  'use strict';

  /* ---------- 1. Mobile navigation drawer ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    const closeDrawer = () => {
      drawer.hidden = true;
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };
    const openDrawer = () => {
      drawer.hidden = false;
      menuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      const first = drawer.querySelector('a, button');
      if (first) first.focus();
    };
    menuBtn.addEventListener('click', () => (drawer.hidden ? openDrawer() : closeDrawer()));
    drawer.querySelectorAll('[data-close-drawer]').forEach((el) => el.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        closeDrawer();
        menuBtn.focus();
      }
    });
  }

  /* ---------- 2. Quick CLI Installer tabs ---------- */
  const cliTabs = [...document.querySelectorAll('[data-cli-tab]')];
  const cliPanels = [...document.querySelectorAll('[data-cli-panel]')];
  const cliCopyBtn = document.getElementById('cli-copy-btn');
  const cliCopyStatus = document.getElementById('cli-copy-status');
  let activeCliOs = 'windows';

  const getSiteOrigin = () => {
    const proto = window.location.protocol;
    const host = window.location.hostname;
    if ((proto === 'http:' || proto === 'https:') && host !== '127.0.0.1' && host !== 'localhost') {
      return window.location.origin;
    }
    return 'https://tylos.locchomchia.io.vn';
  };

  const getCliCommands = () => {
    const origin = getSiteOrigin();
    const cfg = (window.TylosReleases && window.TylosReleases.config) || {};
    const tapPrefix = cfg.homebrewTap ? `${cfg.homebrewTap}/` : '';
    return {
      windows: `irm ${origin}/install.ps1 | iex`,
      macos: `curl -fsSL ${origin}/install.sh | sh`,
      linux: `curl -fsSL ${origin}/install.sh | sh`,
      brew: `brew install --cask ${tapPrefix}tylos`,
      winget: `winget install ${cfg.wingetId || 'Tylos.Tylos'}`,
    };
  };

  const syncCliDisplay = () => {
    const cmds = getCliCommands();
    const winEl = document.getElementById('cli-cmd-windows');
    const macEl = document.getElementById('cli-cmd-macos');
    const linEl = document.getElementById('cli-cmd-linux');
    const macAlt = document.getElementById('cli-alt-macos');
    const winAlt = document.getElementById('cli-alt-windows');
    if (winEl) winEl.innerHTML = `<span class="tok-fn">PS&gt;</span> ${escapeHtml(cmds.windows)}`;
    if (macEl) macEl.innerHTML = `<span class="tok-fn">$</span> ${escapeHtml(cmds.macos)}`;
    if (linEl) linEl.innerHTML = `<span class="tok-fn">$</span> ${escapeHtml(cmds.linux)}`;
    if (macAlt) macAlt.textContent = cmds.brew;
    if (winAlt) winAlt.textContent = cmds.winget;
  };

  const selectCliTab = (osKey) => {
    activeCliOs = osKey;
    cliTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.cliTab === osKey)));
    cliPanels.forEach((p) => {
      p.hidden = p.dataset.cliPanel !== osKey;
    });
  };

  cliTabs.forEach((t) => t.addEventListener('click', () => selectCliTab(t.dataset.cliTab)));
  if (cliCopyBtn) {
    cliCopyBtn.addEventListener('click', async () => {
      const cmds = getCliCommands();
      const cmd = cmds[activeCliOs] || cmds.windows;
      const ok = window.TylosReleases ? await window.TylosReleases.copyText(cmd) : false;
      if (cliCopyStatus) {
        cliCopyStatus.textContent = ok ? `Copied command: ${cmd}` : cmd;
      }
      cliCopyBtn.textContent = ok ? 'Copied' : 'Copy';
      setTimeout(() => {
        cliCopyBtn.textContent = 'Copy';
      }, 1800);
    });
  }

  /* ---------- 3. OS filter tabs & Platform Matrix Rendering ---------- */
  const OS_META = {
    windows: {
      title: 'Windows',
      subtitle: 'Windows 10 & 11 (x64) · DirectX 11+ · Zero Administrator prompt',
    },
    macos: {
      title: 'macOS',
      subtitle: 'macOS 12 Monterey or newer · Native Metal GPUI · Apple Silicon & Intel',
    },
    linux: {
      title: 'Linux',
      subtitle: 'Ubuntu, Debian, Fedora, Arch & NixOS · Vulkan + Wayland / X11',
    },
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveAssetUrl(rawUrl) {
    if (!rawUrl) return '';
    if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
    if (window.location.protocol === 'file:' && rawUrl.startsWith('/')) {
      return `..${rawUrl}`;
    }
    return rawUrl;
  }

  function renderReleaseNotes(release) {
    const heading = document.getElementById('release-notes-heading');
    const dateEl = document.getElementById('release-notes-date');
    const bodyEl = document.getElementById('release-notes-body');
    if (heading) heading.textContent = `Release Notes · ${release.tag || `v${release.version}`}`;
    if (dateEl && release.published_at) {
      dateEl.textContent = `Published ${window.TylosReleases.formatDate(release.published_at)}`;
    }
    if (!bodyEl) return;

    const lines = String(release.body || release.summary || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const bullets = lines.filter((l) => /^[-*]\s+/.test(l));
    if (bullets.length) {
      const ul = document.createElement('ul');
      ul.className = 'dl-notes-list';
      for (const b of bullets.slice(0, 12)) {
        const li = document.createElement('li');
        const cleaned = escapeHtml(b.replace(/^[-*]\s+/, ''))
          .replace(/`([^`]+)`/g, '<code>$1</code>');
        li.innerHTML = cleaned;
        ul.appendChild(li);
      }
      bodyEl.innerHTML = '';
      bodyEl.appendChild(ul);
    } else {
      bodyEl.innerHTML = `<p>${escapeHtml(release.summary || 'Native Rust & GPUI release.')}</p>`;
    }
  }

  let currentFilter = 'all';
  let cachedRelease = null;
  let detectedPlatform = { os: 'windows', arch: 'x64', key: 'windows-x64', label: 'Windows (x64)' };

  function renderMatrix() {
    const container = document.getElementById('dl-groups');
    if (!container || !cachedRelease) return;

    const osOrder = ['windows', 'macos', 'linux'];
    // Put visitor's detected OS first when showing All Platforms
    const sortedOs = currentFilter === 'all'
      ? [detectedPlatform.os, ...osOrder.filter((o) => o !== detectedPlatform.os)]
      : [currentFilter];

    container.innerHTML = '';

    for (const osKey of sortedOs) {
      const assets = (cachedRelease.assets || []).filter((a) => a.os === osKey);
      if (!assets.length) continue;

      const meta = OS_META[osKey];
      const group = document.createElement('section');
      group.className = 'dl-group';
      group.setAttribute('aria-label', `${meta.title} downloads`);

      const isDetectedOs = osKey === detectedPlatform.os;
      const head = document.createElement('div');
      head.className = 'dl-group__head';
      head.innerHTML = `
        <div>
          <h3>${escapeHtml(meta.title)}</h3>
          <p class="small muted">${escapeHtml(meta.subtitle)}</p>
        </div>
        ${isDetectedOs ? `<span class="dl-group__detected">Detected on this device (${escapeHtml(detectedPlatform.arch)})</span>` : ''}
      `;
      group.appendChild(head);

      const rowsWrap = document.createElement('div');
      rowsWrap.className = 'dl-rows';

      assets.forEach((asset, idx) => {
        const isAvailable = Boolean(asset.available && asset.url);
        const isRec = Boolean(asset.recommended);
        const resolvedUrl = resolveAssetUrl(asset.url);
        const row = document.createElement('div');
        row.className = `dl-row${idx % 2 === 1 ? ' is-alt' : ''}${isRec ? ' is-recommended' : ''}`;

        const sizeLabel = asset.size_bytes > 0 ? window.TylosReleases.formatBytes(asset.size_bytes) : 'CI Release Artifact';
        const btnLabel = isAvailable
          ? (asset.kind === 'installer' ? 'Download Installer' : asset.kind === 'dmg' ? 'Download DMG' : asset.kind === 'appimage' ? 'Download AppImage' : asset.kind === 'deb' ? 'Download .deb' : 'Download Archive')
          : 'Built via GitHub Release';

        const actionHtml = isAvailable
          ? `<a class="button${isRec ? '' : ' is-secondary'}" href="${escapeHtml(resolvedUrl)}" download="${escapeHtml(asset.filename)}">${escapeHtml(btnLabel)}</a>`
          : (cachedRelease.notes_url
              ? `<a class="button is-secondary" href="${escapeHtml(cachedRelease.notes_url)}" target="_blank" rel="noopener">View GitHub Releases</a>`
              : `<span class="button is-disabled" aria-disabled="true">${escapeHtml(btnLabel)}</span>`);

        const shaHtml = asset.sha256
          ? `<button type="button" class="dl-sha-btn" data-copy-sha="${escapeHtml(asset.sha256)}" data-copy-file="${escapeHtml(asset.filename)}">Copy SHA-256</button>`
          : '';

        row.innerHTML = `
          <div class="dl-row__info">
            <div class="dl-row__title-line">
              <span class="dl-row__title">${escapeHtml(asset.label)}</span>
              ${isRec ? '<span class="dl-tag dl-tag--rec">Recommended</span>' : ''}
              <span class="dl-tag dl-tag--arch">${escapeHtml(asset.arch)}</span>
              ${!isAvailable ? '<span class="dl-tag dl-tag--ci">Release Pipeline Ready</span>' : ''}
            </div>
            ${asset.detail ? `<p class="dl-row__desc small muted">${escapeHtml(asset.detail)}</p>` : ''}
            ${asset.requirements ? `<p class="dl-row__req small">${escapeHtml(asset.requirements)}</p>` : ''}
          </div>
          <div class="dl-row__meta small nums">
            <span class="dl-row__filename">${escapeHtml(asset.filename)}</span>
            <span class="dl-row__size">${escapeHtml(sizeLabel)}</span>
          </div>
          <div class="dl-row__actions">
            ${shaHtml}
            ${actionHtml}
          </div>
        `;
        rowsWrap.appendChild(row);
      });

      group.appendChild(rowsWrap);
      container.appendChild(group);
    }

    // Bind SHA-256 copy buttons
    container.querySelectorAll('[data-copy-sha]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const hash = btn.dataset.copySha;
        const fname = btn.dataset.copyFile || '';
        const ok = await window.TylosReleases.copyText(hash);
        const orig = btn.textContent;
        btn.textContent = ok ? 'SHA-256 Copied' : hash.slice(0, 12);
        const fb = document.getElementById('primary-dl-feedback');
        if (fb && ok) fb.textContent = `Copied SHA-256 for ${fname}: ${hash.slice(0, 16)}…`;
        setTimeout(() => {
          btn.textContent = orig;
        }, 1800);
      });
    });
  }

  const filterBtns = [...document.querySelectorAll('[data-os-filter]')];
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.osFilter;
      filterBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      renderMatrix();
    });
  });

  function hydrateHero(release, platform) {
    const versionLine = document.getElementById('dl-version-line');
    const primaryBtn = document.getElementById('primary-dl-btn');
    const primaryShaBtn = document.getElementById('primary-sha-btn');
    const primaryMeta = document.getElementById('primary-dl-meta');
    const cliTag = document.getElementById('cli-release-tag');
    const verifyTag = document.getElementById('verify-tag-badge');
    const verifyGh = document.getElementById('verify-github-link');
    const footerVer = document.getElementById('footer-release-label');
    const banner = document.getElementById('dl-source-banner');
    const bannerText = document.getElementById('dl-source-banner-text');

    const tag = release.tag || `v${release.version}`;
    const dateStr = release.published_at ? ` · ${window.TylosReleases.formatDate(release.published_at)}` : '';
    if (versionLine) versionLine.textContent = `Release ${tag}${dateStr} · Native Rust & GPUI Desktop`;
    if (cliTag) cliTag.textContent = tag;
    if (verifyTag) verifyTag.textContent = tag;
    if (footerVer) footerVer.textContent = `Tylos Desktop, Release ${tag}`;

    if (verifyGh && release.notes_url) {
      verifyGh.href = release.notes_url;
      verifyGh.target = '_blank';
      verifyGh.rel = 'noopener';
      verifyGh.textContent = `GitHub Release ${tag}`;
    }

    const best = window.TylosReleases.pickRecommendedAsset(release, platform);
    const anyAvailable = best && best.available && best.url;

    if (primaryBtn && best) {
      if (anyAvailable) {
        const shortLabel = best.kind === 'installer'
          ? `Download for ${platform.label}`
          : best.kind === 'portable'
            ? `Download Windows Portable`
            : `Download for ${platform.label}`;
        primaryBtn.textContent = shortLabel;
        primaryBtn.href = resolveAssetUrl(best.url);
        primaryBtn.setAttribute('download', best.filename);
      } else {
        // Fallback cleanly to any immediately downloadable build (e.g. Windows Portable ZIP) or scroll to matrix
        const fallbackAvail = (release.assets || []).find((a) => a.available && a.url);
        if (fallbackAvail && platform.os === 'windows') {
          primaryBtn.textContent = 'Download Windows Portable';
          primaryBtn.href = resolveAssetUrl(fallbackAvail.url);
          primaryBtn.setAttribute('download', fallbackAvail.filename);
        } else {
          primaryBtn.textContent = `View ${platform.label} Options`;
          primaryBtn.href = '#platforms';
          primaryBtn.removeAttribute('download');
        }
      }
    }

    const activeAsset = anyAvailable ? best : (release.assets || []).find((a) => a.os === platform.os && a.available) || best;
    if (primaryShaBtn) {
      if (activeAsset && activeAsset.sha256) {
        primaryShaBtn.hidden = false;
        primaryShaBtn.dataset.copy = activeAsset.sha256;
      } else {
        primaryShaBtn.hidden = true;
      }
    }

    if (primaryMeta && activeAsset) {
      const sizeStr = activeAsset.size_bytes > 0 ? window.TylosReleases.formatBytes(activeAsset.size_bytes) : 'CI artifact';
      primaryMeta.textContent = `Detected ${platform.label} · ${activeAsset.filename} (${sizeStr}) · ${tag}`;
    }

    if (banner && bannerText) {
      if (release.source === 'github') {
        banner.hidden = false;
        bannerText.textContent = `Live release feed connected to github.com/${release.github_repo} (${tag}). All installers stream directly from GitHub Releases CDN.`;
      } else if (!window.TylosReleases.config.githubRepo) {
        banner.hidden = false;
        bannerText.textContent = 'Windows Portable ZIP is ready to download immediately. Connect your GitHub repository in release-config.js and push tag v0.1.0 to activate automatic Windows .exe, macOS .dmg, and Linux .AppImage/.deb builds.';
      }
    }
  }

  // Primary SHA-256 copy button
  const primaryShaBtn = document.getElementById('primary-sha-btn');
  if (primaryShaBtn) {
    primaryShaBtn.addEventListener('click', async () => {
      const hash = primaryShaBtn.dataset.copy;
      if (!hash) return;
      const ok = await window.TylosReleases.copyText(hash);
      const fb = document.getElementById('primary-dl-feedback');
      if (fb) fb.textContent = ok ? `Copied SHA-256: ${hash}` : hash;
    });
  }

  /* ---------- 4. Scroll reveals ---------- */
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

      revealEls.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          el.classList.add('is-in');
        } else {
          io.observe(el);
        }
      });
    }
  }

  /* ---------- 5. Boot ---------- */
  async function init() {
    syncCliDisplay();
    detectedPlatform = await window.TylosReleases.detectPlatform();
    selectCliTab(detectedPlatform.os);
    cachedRelease = await window.TylosReleases.loadRelease();
    hydrateHero(cachedRelease, detectedPlatform);
    renderMatrix();
    renderReleaseNotes(cachedRelease);
  }

  init();
})();
