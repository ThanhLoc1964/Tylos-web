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
      const firstLink = drawer.querySelector('a, button');
      if (firstLink) firstLink.focus();
    };
    menuBtn.addEventListener('click', () => {
      if (drawer.hidden) openDrawer();
      else closeDrawer();
    });
    drawer.querySelectorAll('[data-close-drawer]').forEach((el) => {
      el.addEventListener('click', closeDrawer);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        closeDrawer();
        menuBtn.focus();
      }
    });
  }

  /* ---------- 2. Hero interactive fragment (tabs + permission gate) ---------- */
  const heroTabs = [...document.querySelectorAll('[data-hero-tab]')];
  const heroPanels = [...document.querySelectorAll('[data-hero-panel]')];
  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.heroTab;
      heroTabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      heroPanels.forEach((p) => { p.hidden = p.dataset.heroPanel !== target; });
    });
  });

  const heroGateStatus = document.getElementById('hero-gate-status');
  document.querySelectorAll('[data-hero-approve]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!heroGateStatus) return;
      const action = btn.dataset.heroApprove;
      if (action === 'once') {
        heroGateStatus.textContent = 'Approved once: cargo test -p ipc-core passed (14/14) in wt/pipe-reconnect.';
      } else if (action === 'always') {
        heroGateStatus.textContent = 'Saved workspace rule: auto-allow cargo test inside isolated worktrees.';
      } else {
        heroGateStatus.textContent = 'Rejected: claude-acp turn paused cleanly without modifying the worktree.';
      }
    });
  });

  /* ---------- 3. Live Dual Workspace instrument (Showcase 62/38) ---------- */
  const workspace = document.getElementById('live-workspace');
  if (workspace) {
    const modeButtons = [...document.querySelectorAll('[data-ctrl-mode]')];
    const wsTabs = [...workspace.querySelectorAll('[data-ws-tab]')];
    const wsViews = [...workspace.querySelectorAll('[data-ws-view]')];
    const railBtns = [...workspace.querySelectorAll('[data-rail-active]')];

    const setMode = (mode) => {
      modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ctrlMode === mode)));
      wsTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.wsTab === mode)));
      wsViews.forEach((v) => { v.hidden = v.dataset.wsView !== mode; });
      railBtns.forEach((r) => r.classList.toggle('is-active', r.dataset.railActive === mode));
    };

    modeButtons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.ctrlMode)));
    wsTabs.forEach((t) => t.addEventListener('click', () => setMode(t.dataset.wsTab)));
    setMode('code');

    // Built-in theme presets (Obsidian, Midnight, Nord, Light)
    const themeBtns = [...document.querySelectorAll('[data-ctrl-theme]')];
    themeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const theme = b.dataset.ctrlTheme;
        workspace.dataset.uiTheme = theme;
        themeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
    });

    // Agent tiers (Tier 1 ACP, Tier 2 ConPTY, Tier 3 Local AI + MCP)
    const tierBtns = [...document.querySelectorAll('[data-ctrl-tier]')];
    const tierBadge = document.getElementById('ws-tier-badge');
    const missionMeta = document.getElementById('ws-mission-meta');
    const termLine = document.getElementById('ws-term-line');
    const tierInfo = {
      acp: {
        badge: 'Tier 1 · ACP',
        meta: 'core-api · wt/ntfs-junction-guard · claude-acp (JSON-RPC stdio)',
        term: 'cargo test -p core-api -- 14 passed in 0.41s'
      },
      pty: {
        badge: 'Tier 2 · ConPTY',
        meta: 'core-api · wt/ntfs-junction-guard · codex (portable-pty + vt100)',
        term: 'ConPTY session attached · PATHEXT shim resolved · ring log 48 KB'
      },
      native: {
        badge: 'Tier 3 · Local AI',
        meta: 'core-api · wt/ntfs-junction-guard · llama-server (Vulkan + MCP)',
        term: 'llama-server 127.0.0.1:8081 · 44 tok/s Vulkan · MCP tools ready'
      }
    };
    tierBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.ctrlTier;
        const info = tierInfo[key];
        if (!info) return;
        tierBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        if (tierBadge) tierBadge.textContent = info.badge;
        if (missionMeta) missionMeta.textContent = info.meta;
        if (termLine) termLine.textContent = info.term;
      });
    });

    // Toggles: Daemon, Git Gutter, Idle VRAM Unload
    const daemonToggle = document.getElementById('ctrl-daemon');
    const gutterToggle = document.getElementById('ctrl-gutter');
    const vramToggle = document.getElementById('ctrl-vram');
    const daemonStatus = document.getElementById('ws-status-daemon');
    const gutterStatus = document.getElementById('ws-status-gutter');
    const vramStatus = document.getElementById('ws-status-vram');

    if (daemonToggle && daemonStatus) {
      daemonToggle.addEventListener('change', () => {
        workspace.dataset.uiDaemon = daemonToggle.checked ? 'on' : 'off';
        daemonStatus.textContent = daemonToggle.checked
          ? 'tylosd: \\\\.\\pipe\\tylosd'
          : 'In-process runtime (stops on close)';
      });
    }
    if (gutterToggle && gutterStatus) {
      gutterToggle.addEventListener('change', () => {
        workspace.dataset.uiGutter = gutterToggle.checked ? 'on' : 'off';
        gutterStatus.textContent = gutterToggle.checked ? 'Git gutter: active' : 'Git gutter: hidden';
      });
    }
    if (vramToggle && vramStatus) {
      vramToggle.addEventListener('change', () => {
        workspace.dataset.uiVram = vramToggle.checked ? 'on' : 'off';
        vramStatus.textContent = vramToggle.checked
          ? 'VRAM: 0 MB (30s idle unload)'
          : 'VRAM: 2.4 GB kept resident';
      });
    }

    // Editor font stepper
    const fontDec = document.getElementById('font-dec');
    const fontInc = document.getElementById('font-inc');
    const fontVal = document.getElementById('font-val');
    let fontSize = 14;
    const updateFont = (next) => {
      fontSize = Math.min(16, Math.max(12, next));
      workspace.style.setProperty('--ui-font-size', `${fontSize}px`);
      if (fontVal) fontVal.textContent = `${fontSize}\u00A0px`;
    };
    if (fontDec) fontDec.addEventListener('click', () => updateFont(fontSize - 1));
    if (fontInc) fontInc.addEventListener('click', () => updateFont(fontSize + 1));

    // Inner interactive IDE buttons
    const wsApproveBtn = document.getElementById('ws-approve-btn');
    const wsOpenEditorBtn = document.getElementById('ws-open-editor-btn');
    const wsMissionLog = document.getElementById('ws-mission-log');
    if (wsApproveBtn && wsMissionLog) {
      wsApproveBtn.addEventListener('click', () => {
        wsMissionLog.textContent = 'Approved: wrote core-api/src/worktree.rs and verified 14 unit tests.';
        wsApproveBtn.textContent = 'Approved';
      });
    }
    if (wsOpenEditorBtn) {
      wsOpenEditorBtn.addEventListener('click', () => setMode('code'));
    }

    const wsWinnerBtn = document.getElementById('ws-winner-btn');
    const wsFanoutStatus = document.getElementById('ws-fanout-status');
    if (wsWinnerBtn && wsFanoutStatus) {
      wsWinnerBtn.addEventListener('click', () => {
        wsFanoutStatus.textContent = 'Squashed claude-acp onto main ("fix(git): unlink NTFS junctions before worktree remove") and pruned codex-acp worktree.';
        wsWinnerBtn.textContent = 'Merged & Pruned';
      });
    }

    // Mobile "Show more controls" toggle
    const moreBtn = document.getElementById('ctrl-more-btn');
    const controlsWrap = document.querySelector('.showcase__controls');
    if (moreBtn && controlsWrap) {
      moreBtn.addEventListener('click', () => {
        const expanded = controlsWrap.classList.toggle('is-expanded');
        moreBtn.setAttribute('aria-expanded', String(expanded));
        moreBtn.textContent = expanded ? 'Hide extra controls' : 'Show more controls';
      });
    }
  }

  /* ---------- 4. Stats Workspace Memory Slider ---------- */
  const repoSlider = document.getElementById('repo-slider');
  const repoLabel = document.getElementById('repo-count-label');
  const ramFigure = document.getElementById('ram-figure');
  const memBreakdown = document.getElementById('memory-breakdown');
  if (repoSlider && repoLabel && ramFigure && memBreakdown) {
    const syncRam = () => {
      const repos = Number(repoSlider.value);
      const repoMb = Math.round(repos * 4.2);
      const totalMb = 22 + repoMb;
      repoLabel.textContent = repos === 1 ? '1 repo' : `${repos} repos`;
      ramFigure.textContent = String(totalMb);
      memBreakdown.textContent = `22\u00A0MB GPUI runtime plus ${repoMb}\u00A0MB indexed across ${repos} Git ${repos === 1 ? 'repository' : 'repositories'} and 5 editor tabs.`;
    };
    repoSlider.addEventListener('input', syncRam);
    syncRam();
  }

  /* ---------- 5. OS-Aware Download Hub & Clipboard Copy ---------- */
  const dlTabs = [...document.querySelectorAll('[data-dl-tab]')];
  const dlPanels = [...document.querySelectorAll('[data-dl-panel]')];
  const dlFeedback = document.getElementById('dl-feedback');

  const selectDlTab = (key) => {
    dlTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.dlTab === key)));
    dlPanels.forEach((p) => { p.hidden = p.dataset.dlPanel !== key; });
    if (dlFeedback) dlFeedback.textContent = '';
  };

  dlTabs.forEach((t) => {
    t.addEventListener('click', () => selectDlTab(t.dataset.dlTab));
    t.addEventListener('keydown', (e) => {
      const idx = dlTabs.indexOf(t);
      if (e.key === 'ArrowRight') {
        const next = dlTabs[(idx + 1) % dlTabs.length];
        selectDlTab(next.dataset.dlTab);
        next.focus();
      } else if (e.key === 'ArrowLeft') {
        const prev = dlTabs[(idx - 1 + dlTabs.length) % dlTabs.length];
        selectDlTab(prev.dataset.dlTab);
        prev.focus();
      }
    });
  });

  // Auto-detect OS & hydrate home download controls from shared release-config.js
  const heroDlBtn = document.getElementById('hero-download-btn');
  const heroDlMeta = document.getElementById('hero-download-meta');
  const bandPortableBtn = document.getElementById('band-portable-btn');
  const bandPortableSha = document.getElementById('band-portable-sha');
  const bandInstallerBtn = document.getElementById('band-installer-btn');
  const bandInstallerSha = document.getElementById('band-installer-sha');

  if (window.TylosReleases) {
    Promise.all([
      window.TylosReleases.detectPlatform(),
      window.TylosReleases.loadRelease(),
    ]).then(([platform, release]) => {
      if (platform.os === 'windows') {
        const exe = (release.assets || []).find((a) => a.id === 'windows-x64-installer' && a.available && a.url);
        const zip = (release.assets || []).find((a) => a.id === 'windows-x64-portable' && a.available && a.url);
        selectDlTab(exe ? 'installer' : 'portable');
        if (heroDlBtn) {
          const chosen = exe || zip;
          if (chosen) {
            heroDlBtn.textContent = exe ? 'Download for Windows (.exe)' : 'Download for Windows';
            heroDlBtn.setAttribute('href', chosen.url.replace(/^\//, ''));
            heroDlBtn.setAttribute('download', chosen.filename);
          }
        }
        if (bandInstallerBtn && exe) {
          bandInstallerBtn.textContent = `Download Setup .exe (${window.TylosReleases.formatBytes(exe.size_bytes)})`;
          bandInstallerBtn.setAttribute('href', exe.url);
          bandInstallerBtn.setAttribute('download', exe.filename);
          if (bandInstallerSha && exe.sha256) {
            bandInstallerSha.textContent = 'Copy SHA-256';
            bandInstallerSha.dataset.copy = exe.sha256;
          }
        }
        if (bandPortableBtn && zip) {
          bandPortableBtn.textContent = `Download Portable ZIP (${window.TylosReleases.formatBytes(zip.size_bytes)})`;
          bandPortableBtn.setAttribute('href', zip.url.replace(/^\//, ''));
          bandPortableBtn.setAttribute('download', zip.filename);
          if (bandPortableSha && zip.sha256) bandPortableSha.dataset.copy = zip.sha256;
        }
      } else {
        selectDlTab('unix');
        const best = window.TylosReleases.pickRecommendedAsset(release, platform);
        if (heroDlBtn) {
          if (best && best.available && best.url) {
            heroDlBtn.textContent = `Download for ${platform.label}`;
            heroDlBtn.setAttribute('href', best.url);
            heroDlBtn.setAttribute('download', best.filename);
          } else {
            heroDlBtn.textContent = `Download for ${platform.label}`;
            heroDlBtn.setAttribute('href', '/download');
            heroDlBtn.removeAttribute('download');
          }
        }
      }
      if (heroDlMeta && release.tag) {
        heroDlMeta.textContent = `Release ${release.tag} · Windows (.exe & .zip), macOS (.dmg arm64/x64), Linux (AppImage & .deb) — zero Electron.`;
      }
      const bandPortableNote = document.getElementById('band-portable-note');
      if (bandPortableNote && release.tag) {
        bandPortableNote.textContent = `Windows 10 or 11 x64, DirectX 11+, Release ${release.tag}.`;
      }
      const homeFooterLabel = document.getElementById('home-footer-release-label');
      if (homeFooterLabel && release.tag) {
        homeFooterLabel.textContent = `Tylos Desktop, Release ${release.tag}`;
      }
    }).catch(() => {
      selectDlTab('portable');
    });
  } else {
    selectDlTab('portable');
  }

  // Copy buttons (SHA-256 checksum, Cargo command, build script)
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        if (dlFeedback) dlFeedback.textContent = `Copied to clipboard: ${value}`;
      } catch {
        if (dlFeedback) dlFeedback.textContent = value;
      }
    });
  });

  /* ---------- 6. Choreographed scroll reveals (staggered per group, never stuck hidden) ---------- */
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (revealEls.length) {
    // Assign short stagger delays to grouped siblings (comparison rows, FAQ tiles, footer tiles)
    document.querySelectorAll('.compare-table, .faq__list, .footer-board').forEach((group) => {
      const kids = [...group.querySelectorAll('[data-reveal]')];
      kids.forEach((el, idx) => {
        el.style.setProperty('--rd', `${Math.min(idx * 55, 330)}ms`);
      });
    });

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
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
          el.classList.add('is-in');
        } else {
          io.observe(el);
        }
      });
    }
  }
})();
