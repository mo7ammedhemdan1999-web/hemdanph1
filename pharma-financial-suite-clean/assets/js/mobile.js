// ============ MOBILE-SPECIFIC JAVASCRIPT (CLEAN) ============

(function() {
  'use strict';

  // Wait for DOM and app.js to be ready
  if (typeof window.state === 'undefined') {
    setTimeout(() => {
      if (typeof window.state !== 'undefined') {
        initMobileApp();
      }
    }, 100);
  } else {
    initMobileApp();
  }

  function initMobileApp() {
    if (!document.getElementById('screen-login')) return;

    initMobileLogin();
    initMobileSidebar();
    initMobileBottomNav();
    initMobileNavigation();
    initMobileToast();
    initMobileLoading();
    initPullToRefresh();
    setTimeout(initMobileFaceID, 300);

    // Hide splash screen (shortened so app feels faster on mobile)
    setTimeout(() => {
      const splash = document.getElementById('splash-screen');
      if (splash) {
        splash.classList.add('hidden');
        setTimeout(() => splash.remove(), 400);
      }
    }, 1200);
  }

  // ============ MOBILE LOGIN ============
  function initMobileLogin() {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    // app.js already binds the login form with dataset.bound guard — skip if already bound
    if (loginForm.dataset.bound === 'true') return;

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value.trim();

      if (!username) {
        showMobileToast('Please enter username', 'error');
        return;
      }

      if (typeof window.ensureDefaultAdminUser === 'function' && window.state) {
        window.ensureDefaultAdminUser(window.state);
      }

      const fixed = window.FIXED_DEFAULT_USER;
      if (fixed && String(username || '').toLowerCase() === String(fixed.username || '').toLowerCase() && (typeof window.checkPassword === 'function' ? window.checkPassword(password, fixed.password) : (password || '') === (fixed.password || ''))) {
        window.state.currentUser = Object.assign({}, fixed);
        window.state.user = window.state.currentUser.displayName || window.state.currentUser.username;
        if (typeof window.saveState === 'function') {
          const r = window.saveState();
          if (r && typeof r.then === 'function') await r;
        }
        var optIn = document.getElementById('faceid-opt-in');
        if (optIn && optIn.checked && typeof window.saveCredentialsForFaceID === 'function') {
          window.saveCredentialsForFaceID(username, password, window.state.currentUser);
        }
        document.getElementById('screen-login').classList.remove('active');
        if (!window.state.currentBranch) {
          window.state.currentBranch = null;
          document.getElementById('screen-branch-select').classList.add('active');
          renderMobileBranchSelection();
        } else {
          document.getElementById('screen-app').classList.add('active');
          initAfterMobileLogin();
        }
        return;
      }

      let users = Array.isArray(window.state?.users) ? window.state.users : [];
      const uname = String(username || '').toLowerCase();
      let user = users.find(u => String(u.username || '').toLowerCase() === uname);

      if (!user && typeof window.refreshCloudBeforeRender === 'function') {
        await window.refreshCloudBeforeRender(0, true);
        if (typeof window.ensureDefaultAdminUser === 'function' && window.state) window.ensureDefaultAdminUser(window.state);
        users = Array.isArray(window.state?.users) ? window.state.users : [];
        user = users.find(u => String(u.username || '').toLowerCase() === uname);
      }

      if (!user) {
        showMobileToast('المستخدم غير موجود. اطلب من المدير إضافتك.', 'error');
        return;
      }

      if (user.isActive === false) {
        showMobileToast('هذا المستخدم غير مفعل.', 'error');
        return;
      }

      const savedPass = user.password || '';
      if (savedPass && !(typeof window.checkPassword === 'function' ? window.checkPassword(password || '', savedPass) : savedPass === (password || ''))) {
        showMobileToast('كلمة السر غير صحيحة', 'error');
        return;
      }

      window.state.currentUser = user;
      window.state.user = user.displayName || user.username;
      if (typeof window.saveState === 'function') {
        const r = window.saveState();
        if (r && typeof r.then === 'function') await r;
      }
      var optIn = document.getElementById('faceid-opt-in');
      if (optIn && optIn.checked && typeof window.saveCredentialsForFaceID === 'function') {
        window.saveCredentialsForFaceID(username, password, window.state.currentUser);
      }

      document.getElementById('screen-login').classList.remove('active');
      
      if (!window.state.currentBranch) {
        document.getElementById('screen-branch-select').classList.add('active');
        renderMobileBranchSelection();
      } else {
        document.getElementById('screen-app').classList.add('active');
        initAfterMobileLogin();
      }
    });
  }

  // ---------- Face ID: complete login with saved credentials (after Face ID success) ----------
  async function completeMobileLoginWithSavedCreds(savedCreds) {
    if (!savedCreds || !savedCreds.userSnapshot) return;
    window.state.currentUser = savedCreds.userSnapshot;
    window.state.user = (savedCreds.userSnapshot.displayName || savedCreds.userSnapshot.username) || savedCreds.username;
    if (typeof window.saveState === 'function') {
      var r = window.saveState();
      if (r && typeof r.then === 'function') await r;
    }
    if (typeof window.hydrateAppFromCloud === 'function') {
      await window.hydrateAppFromCloud();
    }
    document.getElementById('screen-login').classList.remove('active');
    if (!window.state.currentBranch) {
      document.getElementById('screen-branch-select').classList.add('active');
      renderMobileBranchSelection();
    } else {
      document.getElementById('screen-app').classList.add('active');
      initAfterMobileLogin();
    }
  }

  // ---------- Face ID: show button, auto-prompt on open ----------
  function initMobileFaceID() {
    var savedCreds = typeof window.getSavedCredentials === 'function' ? window.getSavedCredentials() : null;
    var faceIdBtn = document.getElementById('mobile-faceid-btn');
    var usePasswordLink = document.getElementById('mobile-use-password-link');
    if (!faceIdBtn) return;
    if (savedCreds) {
      faceIdBtn.style.display = 'flex';
      faceIdBtn.disabled = false;
      if (usePasswordLink) usePasswordLink.style.display = 'block';
      faceIdBtn.onclick = function() {
        faceIdBtn.disabled = true;
        if (typeof window.authenticateWithFaceID !== 'function') {
          faceIdBtn.disabled = false;
          return;
        }
        window.authenticateWithFaceID({
          onSuccess: function(creds) {
            completeMobileLoginWithSavedCreds(creds);
          }
        }).then(function(ok) {
          if (!ok) faceIdBtn.disabled = false;
        }).catch(function() { faceIdBtn.disabled = false; });
      };
      if (usePasswordLink) {
        var linkBtn = usePasswordLink.querySelector('.mobile-link-btn');
        if (linkBtn) linkBtn.onclick = function() {
          faceIdBtn.style.display = 'none';
          if (usePasswordLink) usePasswordLink.style.display = 'none';
        };
      }
      if (!window.__mobileFaceIDAutoTriggered) {
        window.__mobileFaceIDAutoTriggered = true;
        var delay = 1400;
        setTimeout(function() {
          if (!document.getElementById('screen-login') || !document.getElementById('screen-login').classList.contains('active')) return;
          if (typeof window.authenticateWithFaceID !== 'function') return;
          window.authenticateWithFaceID({
            onSuccess: function(creds) {
              completeMobileLoginWithSavedCreds(creds);
            }
          }).catch(function() {});
        }, delay);
      }
    } else {
      faceIdBtn.style.display = 'none';
      if (usePasswordLink) usePasswordLink.style.display = 'none';
    }
  }

  // ============ MOBILE BRANCH SELECTION ============
  function renderMobileBranchSelection() {
    const container = document.getElementById('branch-select-buttons');
    if (!container) return;

    container.innerHTML = '';
    const branches = window.state?.branches || ['Qotour', 'Beltaj', 'Samatay', 'HOME'];

    branches.forEach(branch => {
      const card = document.createElement('button');
      card.className = 'mobile-branch-card';
      card.innerHTML = `
        <div class="branch-icon">${branch === 'HOME' ? '🏠' : '🏢'}</div>
        <div class="branch-name">${branch}</div>
      `;
      card.addEventListener('click', () => {
        selectMobileBranch(branch);
      });
      container.appendChild(card);
    });
  }

  function selectMobileBranch(branch) {
    if (typeof window.selectBranch === 'function') {
      window.selectBranch(branch);
    } else {
      window.state.currentBranch = branch;
      if (typeof window.saveState === 'function') {
        window.saveState();
      }
    }
    
    document.getElementById('screen-branch-select').classList.remove('active');
    document.getElementById('screen-app').classList.add('active');
    initAfterMobileLogin();
  }

  // ============ AFTER LOGIN INIT ============
  function initAfterMobileLogin() {
    updateMobileBranchLabel();
    renderMobileSidebar();
    updateMobileBottomNav();
    
    // Safety check for window.state
    if (!window.state) window.state = {};

    const defaultPage = window.state.currentPage || 'page-dashboard';
    if (typeof window.showPage === 'function') {
      window.showPage(defaultPage);
    } else {
      showMobilePage(defaultPage);
    }
  }

  // ============ MOBILE SIDEBAR (CLEAN TOGGLE) ============
  function initMobileSidebar() {
    const menuBtn = document.getElementById('btn-menu');
    const closeBtn = document.getElementById('btn-close-sidebar');
    const overlay = document.getElementById('mobile-sidebar-overlay');

    // Hamburger button - ONLY toggles body.sidebar-open
    if (menuBtn) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.body.classList.toggle('sidebar-open');
      });
    }

    // Close button
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        document.body.classList.remove('sidebar-open');
      });
    }

    // Backdrop click closes sidebar
    if (overlay) {
      overlay.addEventListener('click', () => {
        document.body.classList.remove('sidebar-open');
      });
    }

    // ESC key closes sidebar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('sidebar-open')) {
        document.body.classList.remove('sidebar-open');
      }
    });

    // Close sidebar when clicking nav items
    const navItems = document.querySelectorAll('.mobile-nav-item-sidebar');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        setTimeout(() => {
          document.body.classList.remove('sidebar-open');
        }, 300);
      });
    });
  }

  function renderMobileSidebar() {
    const container = document.getElementById('mobile-sidebar-nav');
    if (!container) return;

    const isHome = window.state?.currentBranch === 'HOME';
    const isAllBranches = window.state?.currentBranch === 'ALL_BRANCHES';

    container.innerHTML = '';

    if (!isAllBranches) {
      addMobileNavGroup(container, 'Dashboard', [
        { id: 'page-dashboard', label: 'Branch Dashboard', icon: '📊' }
      ]);
    }

    if (isAllBranches) {
      addMobileNavGroup(container, 'Dashboard', [
        { id: 'page-all-branches', label: 'All Branches Dashboard', icon: '📊' }
      ]);
    }

    if (!isHome && !isAllBranches) {
      addMobileNavGroup(container, 'Sales', [
        { id: 'page-daily-quick-entry', label: 'Daily Quick Entry', icon: '⚡' },
        { id: 'page-sales-entry', label: 'Sales Entry', icon: '💰' },
        { id: 'page-sales-report', label: 'Sales Report', icon: '📈' }
      ]);

      addMobileNavGroup(container, 'Purchases', [
        { id: 'page-purch-invoice', label: 'Purchase Invoice', icon: '📦' },
        { id: 'page-purch-return', label: 'Purchase Return', icon: '↩️' },
        { id: 'page-purch-report', label: 'Purchase Report', icon: '📊' },
        { id: 'page-purch-returns-report', label: 'Purchase Returns Report', icon: '📋' }
      ]);

      addMobileNavGroup(container, 'Suppliers', [
        { id: 'page-sup-manage', label: 'Manage Suppliers', icon: '👥' },
        { id: 'page-sup-statement', label: 'Supplier Statement', icon: '📄' },
        { id: 'page-sup-monthly', label: 'Suppliers Monthly', icon: '📅' }
      ]);

      addMobileNavGroup(container, 'Treasury', [
        { id: 'page-cash-out', label: 'Cash Out', icon: '🏦' },
        { id: 'page-expenses-report', label: 'Expenses Report', icon: '💸' },
        { id: 'page-profit-analysis', label: 'Profit Analysis', icon: '📊' },
        { id: 'page-inventory', label: 'Inventory', icon: '📦' }
      ]);
    }

    if (isHome) {
      addMobileNavGroup(container, 'Home Wallet', [
        { id: 'page-home-dashboard', label: 'Home Dashboard', icon: '🏠' },
        { id: 'page-home-benef', label: 'Beneficiaries', icon: '👥' },
        { id: 'page-home-exp', label: 'Home Expenses', icon: '💸' },
        { id: 'page-home-report', label: 'Home Report', icon: '📊' }
      ]);
    }

    addMobileNavGroup(container, 'Settings', [
      { id: 'page-settings', label: 'System Settings', icon: '⚙️' },
      { id: 'page-users', label: 'Manage Users', icon: '👤' }
    ]);

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'mobile-nav-item-sidebar';
    logoutBtn.innerHTML = '<span class="nav-icon">⏏</span><span>Logout</span>';
    logoutBtn.addEventListener('click', () => {
      if (typeof window.logout === 'function') {
        window.logout();
      } else {
        window.state.currentUser = null;
        window.state.currentBranch = null;
        if (typeof window.clearCredentialsForFaceID === 'function') window.clearCredentialsForFaceID();
        if (typeof window.saveState === 'function') {
          window.saveState();
        }
        document.getElementById('screen-app').classList.remove('active');
        document.getElementById('screen-login').classList.add('active');
      }
      document.body.classList.remove('sidebar-open');
    });
    container.appendChild(logoutBtn);
  }

  function addMobileNavGroup(container, title, items) {
    const group = document.createElement('div');
    group.className = 'mobile-nav-group';
    
    const titleEl = document.createElement('div');
    titleEl.className = 'mobile-nav-group-title';
    titleEl.textContent = title;
    group.appendChild(titleEl);

    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'mobile-nav-item-sidebar';
      btn.dataset.pageId = item.id;
      btn.innerHTML = `<span class="nav-icon">${item.icon}</span><span>${item.label}</span>`;
      btn.addEventListener('click', async () => {
        document.body.classList.remove('sidebar-open');
        // Navigate immediately — no delay needed
        if (typeof window.showPage === 'function') {
          window.showPage(item.id);
        } else {
          showMobilePage(item.id);
        }
      });
      group.appendChild(btn);
    });

    container.appendChild(group);
  }

  // ============ MOBILE BOTTOM NAV ============
  function initMobileBottomNav() {
    const navItems = document.querySelectorAll('.mobile-nav-item[data-page]');
    navItems.forEach(item => {
      item.addEventListener('click', async () => {
        const pageId = item.dataset.page;
        if (typeof window.showPage === 'function') {
          await window.showPage(pageId);
        } else {
          await showMobilePage(pageId);
        }
      });
    });
  }

  function updateMobileBottomNav() {
    const currentPage = window.state?.currentPage || 'page-dashboard';
    document.querySelectorAll('.mobile-nav-item[data-page]').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.page === currentPage) {
        item.classList.add('active');
      }
    });
  }

  // ============ MOBILE PAGE NAVIGATION ============
  async function showMobilePage(pageId) {
    // Never block navigation on cloud sync — do it silently in background
    if (typeof window.refreshCloudBeforeRender === 'function') {
      window.refreshCloudBeforeRender(0, false).catch(() => {});
    }

    window.state.currentPage = pageId;
    // Save state in background — don't await it
    if (typeof window.saveState === 'function') {
      window.saveState();
    }

    updateMobileBottomNav();

    document.querySelectorAll('.mobile-nav-item-sidebar').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.pageId === pageId) item.classList.add('active');
    });

    // Hide all pages with CSS class only (no inline styles — much faster)
    document.querySelectorAll('.page, .mobile-page, .app-page').forEach(p => {
      p.classList.remove('active');
    });

    renderMobilePageContent(pageId);

    // Scroll to top instantly
    const mainContent = document.querySelector('.mobile-main-content');
    if (mainContent) mainContent.scrollTop = 0;
  }

  function renderMobilePageContent(pageId) {
    const container = document.getElementById('mobile-page-container');
    if (!container) return;

    // Hide all with CSS class — never touch inline styles (much faster)
    document.querySelectorAll('.mobile-page, .page, .app-page').forEach(p => {
      p.classList.remove('active');
    });

    let pageEl = container.querySelector('#' + pageId);

    if (!pageEl) {
      pageEl = document.getElementById(pageId);

      if (pageEl && pageEl.parentElement !== container) {
        const cloned = pageEl.cloneNode(true);
        cloned.id = pageId;
        cloned.classList.add('mobile-page', 'page');
        pageEl.remove();
        container.appendChild(cloned);
        pageEl = cloned;
      } else if (!pageEl) {
        pageEl = document.createElement('section');
        pageEl.id = pageId;
        pageEl.className = 'page mobile-page app-page';
        const pageInner = document.createElement('div');
        pageInner.className = 'page-inner';
        pageEl.appendChild(pageInner);
        container.appendChild(pageEl);
      } else {
        if (pageEl.parentElement !== container) {
          container.appendChild(pageEl);
        }
      }
    }

    // Show target page with class only
    pageEl.classList.add('mobile-page', 'page', 'app-page', 'active');

    // Let app.js render the page content
    if (typeof window.showPage === 'function') {
      window.showPage(pageId);
    }
  }

  // ============ MOBILE BRANCH LABEL ============
  function updateMobileBranchLabel() {
    const label = document.getElementById('mobile-branch-name');
    if (label) {
      const branch = window.state?.currentBranch || 'None';
      label.textContent = branch;
    }
  }

  // ============ MOBILE TOAST ============
  function initMobileToast() {
    if (!document.getElementById('mobile-toast')) {
      const toast = document.createElement('div');
      toast.id = 'mobile-toast';
      toast.className = 'mobile-toast';
      document.body.appendChild(toast);
    }
  }

  function showMobileToast(message, type = 'info') {
    const toast = document.getElementById('mobile-toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `mobile-toast ${type}`;
    toast.classList.add('show');

    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  if (typeof window.showToast === 'function') {
    const originalShowToast = window.showToast;
    window.showToast = function(message, type) {
      originalShowToast.call(this, message, type);
      showMobileToast(message, type);
    };
  } else {
    window.showToast = showMobileToast;
  }

  // ============ PULL-TO-REFRESH (Facebook-style on mobile) ============
  function initPullToRefresh() {
    const scrollEl = document.getElementById('mobile-main-scroll') || document.querySelector('.mobile-main-content');
    const innerEl = document.querySelector('.mobile-main-content-inner');
    const ptrEl = document.getElementById('mobile-pull-to-refresh');
    if (!scrollEl || !innerEl || !ptrEl) return;

    const PTR_THRESHOLD = 60;
    const PTR_MAX = 100;
    let startY = 0;
    let pullDistance = 0;
    let isRefreshing = false;

    function getScrollTop() {
      return scrollEl.scrollTop || 0;
    }

    scrollEl.addEventListener('touchstart', function(ev) {
      if (isRefreshing) return;
      if (getScrollTop() <= 0) {
        startY = ev.touches[0].clientY;
        pullDistance = 0;
      }
    }, { passive: true });

    scrollEl.addEventListener('touchmove', function(ev) {
      if (isRefreshing) return;
      if (getScrollTop() > 0) return;
      const y = ev.touches[0].clientY;
      const delta = y - startY;
      if (delta > 0) {
        pullDistance = Math.min(delta * 0.5, PTR_MAX);
        innerEl.style.transition = 'none';
        innerEl.style.transform = 'translateY(' + pullDistance + 'px)';
        ptrEl.setAttribute('aria-hidden', 'false');
        const textEl = ptrEl.querySelector('.ptr-text');
        if (textEl) {
          textEl.textContent = pullDistance >= PTR_THRESHOLD
            ? (textEl.dataset.pull || 'أفلت للتحديث')
            : (textEl.dataset.idle || 'اسحب للتحديث');
        }
        if (pullDistance > 10) ev.preventDefault();
      }
    }, { passive: false });

    scrollEl.addEventListener('touchend', async function() {
      if (isRefreshing) return;
      innerEl.style.transition = 'transform 0.25s ease-out';
      if (pullDistance >= PTR_THRESHOLD) {
        isRefreshing = true;
        ptrEl.classList.add('refreshing');
        const textEl = ptrEl.querySelector('.ptr-text');
        if (textEl) textEl.textContent = textEl.dataset.loading || 'جاري التحديث...';
        innerEl.style.transform = 'translateY(56px)';
        try {
          if (typeof window.refreshCloudBeforeRender === 'function') {
            await window.refreshCloudBeforeRender(150, true);
          }
          const currentPage = window.state?.currentPage || 'page-dashboard';
          renderMobilePageContent(currentPage);
          updateMobileBottomNav();
          document.querySelectorAll('.mobile-nav-item-sidebar').forEach(function(item) {
            item.classList.remove('active');
            if (item.dataset.pageId === currentPage) item.classList.add('active');
          });
          showMobileToast('تم التحديث', 'info');
        } catch (e) {
          showMobileToast('حدث خطأ أثناء التحديث', 'error');
        }
        ptrEl.classList.remove('refreshing');
        isRefreshing = false;
      }
      pullDistance = 0;
      innerEl.style.transform = 'translateY(0)';
      ptrEl.setAttribute('aria-hidden', 'true');
      const textEl = ptrEl.querySelector('.ptr-text');
      if (textEl) textEl.textContent = textEl.dataset.idle || 'اسحب للتحديث';
    }, { passive: true });
  }

  // ============ MOBILE LOADING ============
  function initMobileLoading() {
    const loading = document.getElementById('mobile-loading');
    if (!loading) return;

    const originalShowLoading = window.showLoading;
    const originalHideLoading = window.hideLoading;

    window.showLoading = function() {
      if (loading) loading.classList.add('show');
      if (originalShowLoading) originalShowLoading();
    };

    window.hideLoading = function() {
      if (loading) loading.classList.remove('show');
      if (originalHideLoading) originalHideLoading();
    };
  }

  // ============ INITIALIZE NAVIGATION ============
  function initMobileNavigation() {
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (typeof window.logout === 'function') {
          window.logout();
        } else {
          window.state.currentUser = null;
          window.state.currentBranch = null;
          if (typeof window.saveState === 'function') {
            window.saveState();
          }
          document.getElementById('screen-app').classList.remove('active');
          document.getElementById('screen-login').classList.add('active');
        }
      });
    }
  }

  // Patch showPage to enforce single page visibility on mobile
  function patchShowPage() {
    if (typeof window.showPage === 'function') {
      const originalShowPage = window.showPage;
      window.showPage = async function(id) {
        // On mobile, use CSS class only (no inline styles — much faster)
        if (window.innerWidth <= 900) {
          document.querySelectorAll('.page, .mobile-page, .app-page').forEach(p => {
            if (p.id !== id) p.classList.remove('active');
          });
        }
        await originalShowPage.call(this, id);
        // Scroll to top instantly
        if (window.innerWidth <= 900) {
          const main = document.querySelector('.mobile-main-content');
          if (main) main.scrollTop = 0;
        }
      };
    }
  }

  // Patch functions to update mobile UI
  function patchMobileFunctions() {
    patchShowPage();
    
    if (typeof window.renderBranchLabel === 'function') {
      const originalRenderBranchLabel = window.renderBranchLabel;
      window.renderBranchLabel = function() {
        originalRenderBranchLabel.call(this);
        updateMobileBranchLabel();
      };
    }

    if (typeof window.selectBranch === 'function') {
      const originalSelectBranch = window.selectBranch;
      window.selectBranch = function(branch) {
        originalSelectBranch.call(this, branch);
        updateMobileBranchLabel();
        renderMobileSidebar();
        document.getElementById('screen-branch-select')?.classList.remove('active');
        document.getElementById('screen-app')?.classList.add('active');
        initAfterMobileLogin();
      };
    }

    if (typeof window.showBranchSelectionScreen === 'function') {
      const originalShowBranchSelectionScreen = window.showBranchSelectionScreen;
      window.showBranchSelectionScreen = function() {
        originalShowBranchSelectionScreen.call(this);
        document.getElementById('screen-app')?.classList.remove('active');
        document.getElementById('screen-branch-select')?.classList.add('active');
        renderMobileBranchSelection();
      };
    }

    if (typeof window.logout === 'function') {
      const originalLogout = window.logout;
      window.logout = function() {
        originalLogout.call(this);
        document.getElementById('screen-app')?.classList.remove('active');
        document.getElementById('screen-branch-select')?.classList.remove('active');
        document.getElementById('screen-login')?.classList.add('active');
      };
    }
  }

  // Initialize patches after app.js loads
  setTimeout(patchMobileFunctions, 100);
  setTimeout(patchMobileFunctions, 800);

  function ensureMobileOperationModal() {
    if (!document.getElementById('mobile-page-container')) return;
    document.querySelectorAll('#mobile-page-container .btn-print-primary').forEach(function (btn) {
      const oc = btn.getAttribute('onclick') || '';
      if (oc.indexOf('openSupplierPrintPreview') !== -1 && oc.indexOf('dashboard') === -1) {
        btn.setAttribute('onclick', 'printDashboard()');
      }
    });
  }
  setTimeout(ensureMobileOperationModal, 3000);

  // ============ DASHBOARD TOOLBAR SEGMENTED CONTROL UI ============
  function initDashboardToolbarUI() {
    // Get dashboard quick filter buttons
    const todayBtn = document.getElementById('dashboard-filter-today');
    const monthBtn = document.getElementById('dashboard-filter-month');
    const yearBtn = document.getElementById('dashboard-filter-year');
    const fromDate = document.getElementById('dashboard-from-date');
    const toDate = document.getElementById('dashboard-to-date');
    const quickFilters = [todayBtn, monthBtn, yearBtn].filter(Boolean);

    if (quickFilters.length === 0) return;

    // Function to update active state
    function updateActiveState(activeBtn) {
      quickFilters.forEach(btn => {
        if (btn) btn.classList.remove('active');
      });
      if (activeBtn) activeBtn.classList.add('active');
    }

    // Add click handlers for UI state (existing logic in app.js will handle date setting)
    quickFilters.forEach(btn => {
      if (!btn || btn.dataset.mobileUIPatched) return;
      btn.dataset.mobileUIPatched = 'true';
      
      // Use capture phase to set UI state before app.js handlers
      btn.addEventListener('click', function() {
        updateActiveState(btn);
      }, true);
    });

    // Remove active state when dates are manually changed
    if (fromDate && !fromDate.dataset.mobileUIPatched) {
      fromDate.dataset.mobileUIPatched = 'true';
      fromDate.addEventListener('change', () => {
        quickFilters.forEach(btn => {
          if (btn) btn.classList.remove('active');
        });
      });
    }

    if (toDate && !toDate.dataset.mobileUIPatched) {
      toDate.dataset.mobileUIPatched = 'true';
      toDate.addEventListener('change', () => {
        quickFilters.forEach(btn => {
          if (btn) btn.classList.remove('active');
        });
      });
    }
  }

  // Initialize dashboard toolbar UI after app loads
  function tryInitDashboardToolbar() {
    if (document.getElementById('dashboard-filter-today')) {
      initDashboardToolbarUI();
    } else {
      setTimeout(tryInitDashboardToolbar, 200);
    }
  }

  setTimeout(tryInitDashboardToolbar, 500);

  // Re-initialize when dashboard page is shown
  const originalShowMobilePage = showMobilePage;
  showMobilePage = async function(pageId) {
    await originalShowMobilePage.call(this, pageId);
    if (pageId === 'page-dashboard') {
      setTimeout(initDashboardToolbarUI, 200);
    }
  };

  // Expose mobile functions globally
  window.mobileApp = {
    showPage: showMobilePage,
    showToast: showMobileToast,
    updateBranchLabel: updateMobileBranchLabel,
    renderSidebar: renderMobileSidebar
  };

})();
