/* ==========================================================================
   G1 TECH 101 FOUNDATION — PROGRESSIVE ENHANCEMENT SCRIPT
   Works with: index.html, webrespo.html, computer-hardware-guide.html,
               build-guide.html, conversions.html
   ========================================================================== */

(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Shared polite live region for screen-reader feedback */
    const liveRegion = document.createElement('div');
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    document.body.appendChild(liveRegion);

    function announce(message) {
        liveRegion.textContent = '';
        window.setTimeout(function () {
            liveRegion.textContent = message;
        }, 20);
    }

    function smoothJumpTo(targetEl) {
        if (!targetEl) {
            return;
        }
        const header = document.querySelector('.site-header');
        const headerOffset = header ? header.getBoundingClientRect().height + 14 : 20;
        const rect = targetEl.getBoundingClientRect();
        const targetY = Math.max(0, Math.round(rect.top + window.scrollY - headerOffset));

        if (prefersReducedMotion) {
            window.scrollTo(0, targetY);
            return;
        }

        const currentY = window.scrollY;
        const distance = targetY - currentY;
        let startY = currentY;

        /* Avoid frame drops when jumping across 20,000px+ curriculum pages */
        if (Math.abs(distance) > 950) {
            const preJumpY = Math.max(0, targetY - (distance > 0 ? 240 : -240));
            window.scrollTo({ top: preJumpY, behavior: 'auto' });
            startY = preJumpY;
        }

        const delta = targetY - startY;
        if (Math.abs(delta) < 2) {
            targetEl.classList.remove('g1-scroll-highlight');
            void targetEl.offsetWidth;
            targetEl.classList.add('g1-scroll-highlight');
            return;
        }

        const duration = 190;
        const startTime = performance.now();

        function step(now) {
            const elapsed = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'auto' });
            if (elapsed < 1) {
                window.requestAnimationFrame(step);
            } else {
                targetEl.classList.remove('g1-scroll-highlight');
                targetEl.classList.add('g1-scroll-highlight');
                window.setTimeout(function () {
                    targetEl.classList.remove('g1-scroll-highlight');
                }, 560);
            }
        }

        window.requestAnimationFrame(step);
    }

    function setAccordionState(btn, expanded, options) {
        if (!btn) {
            return;
        }
        const targetId = btn.getAttribute('aria-controls');
        const panel = targetId ? document.getElementById(targetId) : null;
        btn.setAttribute('aria-expanded', String(expanded));
        if (!panel) {
            return;
        }

        if (panel._g1CloseTimer) {
            window.clearTimeout(panel._g1CloseTimer);
            panel._g1CloseTimer = null;
        }

        const immediate = Boolean(options && options.immediate) || prefersReducedMotion;

        if (expanded) {
            panel.classList.remove('is-closing');
            panel.removeAttribute('hidden');
            panel.setAttribute('data-open', 'true');
            panel.setAttribute('aria-hidden', 'false');
            if ('inert' in panel) {
                panel.inert = false;
            }
            return;
        }

        panel.setAttribute('data-open', 'false');
        panel.setAttribute('aria-hidden', 'true');
        if ('inert' in panel) {
            panel.inert = true;
        }

        if (immediate || panel.hasAttribute('hidden')) {
            panel.classList.remove('is-closing');
            panel.setAttribute('hidden', '');
            return;
        }

        panel.classList.add('is-closing');
        panel._g1CloseTimer = window.setTimeout(function () {
            panel._g1CloseTimer = null;
            panel.classList.remove('is-closing');
            panel.setAttribute('hidden', '');
        }, 100);
    }

    function copyTextToClipboard(text, buttonEl, fallbackSelectEl) {
        const originalLabel = buttonEl.dataset.originalLabel || buttonEl.textContent || 'Copy';
        buttonEl.dataset.originalLabel = originalLabel;

        function confirmCopied() {
            buttonEl.textContent = 'Copied!';
            window.setTimeout(function () {
                buttonEl.textContent = originalLabel;
            }, 1500);
        }

        function legacyCopy() {
            if (fallbackSelectEl && typeof fallbackSelectEl.select === 'function') {
                fallbackSelectEl.select();
                document.execCommand('copy');
                confirmCopied();
                return;
            }
            const temp = document.createElement('textarea');
            temp.value = text;
            temp.setAttribute('readonly', '');
            temp.style.position = 'fixed';
            temp.style.top = '-9999px';
            temp.style.opacity = '0';
            document.body.appendChild(temp);
            temp.select();
            try {
                document.execCommand('copy');
                confirmCopied();
            } finally {
                document.body.removeChild(temp);
            }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(confirmCopied).catch(legacyCopy);
        } else {
            legacyCopy();
        }
    }

    /* ----------------------------------------------------------------------
       1. GLOBAL MENU DRAWER ACCESSIBILITY & AUTO-DISMISS
       ---------------------------------------------------------------------- */
    function initGlobalMenu() {
        const menuDrawer = document.getElementById('global-menu');
        const menuBtn = document.querySelector('.menu-btn[popovertarget="global-menu"]');

        if (!menuDrawer || !menuBtn || typeof menuDrawer.hidePopover !== 'function') {
            return;
        }

        menuBtn.setAttribute('aria-expanded', 'false');
        let closedByNavigation = false;

        menuDrawer.addEventListener('toggle', function (event) {
            const isOpen = event.newState === 'open';
            menuBtn.setAttribute('aria-expanded', String(isOpen));

            if (isOpen) {
                closedByNavigation = false;
                const closeBtn = menuDrawer.querySelector('.close-btn');
                if (closeBtn) {
                    closeBtn.focus({ preventScroll: true });
                }
            } else if (!closedByNavigation) {
                menuBtn.focus({ preventScroll: true });
            }
        });

        const menuToggleButtons = Array.from(
            menuDrawer.querySelectorAll('.menu-toggle-btn[aria-expanded][aria-controls]')
        );

        menuToggleButtons.forEach(function (btn) {
            setAccordionState(btn, false, { immediate: true });
        });

        menuDrawer.addEventListener('click', function (event) {
            const toggleBtn = event.target.closest('.menu-toggle-btn[aria-expanded][aria-controls]');
            if (toggleBtn && menuDrawer.contains(toggleBtn)) {
                const nextExpanded = toggleBtn.getAttribute('aria-expanded') !== 'true';
                setAccordionState(toggleBtn, nextExpanded);
                return;
            }

            const link = event.target.closest('a[href]');
            if (!link) {
                return;
            }
            closedByNavigation = true;
            menuDrawer.hidePopover();

            if (link.hash) {
                const targetId = decodeURIComponent(link.hash.slice(1));
                const linkPath = link.pathname.split('/').pop() || 'index.html';
                const currPath = window.location.pathname.split('/').pop() || 'index.html';
                if (linkPath === currPath) {
                    const scrollToTarget = function () {
                        const targetEl = document.getElementById(targetId);
                        if (targetEl) {
                            window.requestAnimationFrame(function () {
                                smoothJumpTo(targetEl);
                                try {
                                    history.pushState(null, '', '#' + targetId);
                                } catch (e) {
                                    /* ignore history errors */
                                }
                            });
                            return true;
                        }
                        return false;
                    };

                    if (scrollToTarget()) {
                        event.preventDefault();
                    } else if (reviewIncludesPromise) {
                        event.preventDefault();
                        reviewIncludesPromise.then(function () {
                            scrollToTarget();
                        });
                    }
                }
            }
        });

        /* Highlight current page or hash target in menu on load */
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const currentHash = window.location.hash;
        if (currentHash) {
            const matchedMenuLink = menuDrawer.querySelector(
                'a[href="' + currentPage + currentHash + '"]'
            );
            if (matchedMenuLink) {
                matchedMenuLink.classList.add('menu-current');
                matchedMenuLink.setAttribute('aria-current', 'location');
            }
        }
    }

    /* ----------------------------------------------------------------------
       2. COURSE TABLE OF CONTENTS: FILTER, EXPAND/COLLAPSE, SCROLL SPY
       ---------------------------------------------------------------------- */
    function initCourseToc() {
        const toc = document.getElementById('course-toc');
        if (!toc) {
            return;
        }

        const heading = toc.querySelector('h2');
        const toggleButtons = Array.from(
            toc.querySelectorAll('.toc-toggle-btn[aria-expanded][aria-controls]')
        );
        const isThreeLevelAccordion = toggleButtons.length > 0;
        const partDetails = Array.from(toc.querySelectorAll('.toc-details'));
        const theoryItems = Array.from(toc.querySelectorAll('.toc-theory-list > li'));

        /* Collapse all panels on initial load without animation delay */
        if (isThreeLevelAccordion) {
            toggleButtons.forEach(function (btn) {
                setAccordionState(btn, false, { immediate: true });
            });
        } else {
            partDetails.forEach(function (detail) {
                detail.open = false;
            });
        }

        /* Build filter + expand/collapse toolbar */
        const toolbar = document.createElement('div');
        toolbar.className = 'toc-toolbar';

        const filterLabel = document.createElement('label');
        filterLabel.className = 'sr-only';
        filterLabel.setAttribute('for', 'toc-filter');
        filterLabel.textContent = 'Filter course topics';

        const filterInput = document.createElement('input');
        filterInput.id = 'toc-filter';
        filterInput.type = 'search';
        filterInput.className = 'toc-filter-input';
        filterInput.autocomplete = 'off';
        filterInput.value = '';
        filterInput.placeholder = (document.getElementById('database-contents') && !document.getElementById('html-curriculum'))
            ? 'Filter topics (e.g., SQL, PostgreSQL, Bash, Git, SSH)...'
            : 'Filter topics (e.g., ARIA, flexbox, box-model)...';

        const toggleAllBtn = document.createElement('button');
        toggleAllBtn.type = 'button';
        toggleAllBtn.className = 'toc-toggle-all-btn';

        const statusText = document.createElement('span');
        statusText.className = 'toc-filter-status';
        statusText.setAttribute('aria-live', 'polite');

        function setPanelState(btn, expanded, immediate) {
            setAccordionState(btn, expanded, { immediate: Boolean(immediate) });
        }

        function updateToggleButtonLabel() {
            if (isThreeLevelAccordion) {
                const visibleBtns = toggleButtons.filter(function (btn) {
                    const item = btn.closest('.toc-main-item, .toc-category-item');
                    return !item || !item.classList.contains('is-hidden');
                });
                const allOpen = visibleBtns.length > 0 && visibleBtns.every(function (btn) {
                    return btn.getAttribute('aria-expanded') === 'true';
                });
                toggleAllBtn.textContent = allOpen ? 'Collapse All' : 'Expand All';
                toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
                return;
            }

            const allOpen = partDetails.every(function (detail) {
                return detail.open;
            });
            toggleAllBtn.textContent = allOpen ? 'Collapse All Parts' : 'Expand All Parts';
            toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
        }

        updateToggleButtonLabel();

        toc.addEventListener('click', function (event) {
            const tocLink = event.target.closest('a[href^="#"]');
            if (tocLink && toc.contains(tocLink)) {
                const targetId = decodeURIComponent(tocLink.getAttribute('href').slice(1));
                const targetEl = targetId ? document.getElementById(targetId) : null;
                if (targetEl) {
                    event.preventDefault();
                    smoothJumpTo(targetEl);
                    try {
                        history.pushState(null, '', '#' + targetId);
                    } catch (e) {
                        /* ignore history errors */
                    }
                }
                return;
            }

            if (isThreeLevelAccordion) {
                const btn = event.target.closest('.toc-toggle-btn[aria-expanded][aria-controls]');
                if (!btn || !toc.contains(btn)) {
                    return;
                }
                const nextExpanded = btn.getAttribute('aria-expanded') !== 'true';
                setPanelState(btn, nextExpanded, false);
                updateToggleButtonLabel();
            }
        });

        if (!isThreeLevelAccordion) {
            partDetails.forEach(function (detail) {
                detail.addEventListener('toggle', updateToggleButtonLabel);
            });
        }

        toggleAllBtn.addEventListener('click', function () {
            if (isThreeLevelAccordion) {
                const visibleBtns = toggleButtons.filter(function (btn) {
                    const item = btn.closest('.toc-main-item, .toc-category-item');
                    return !item || !item.classList.contains('is-hidden');
                });
                const shouldOpen = !visibleBtns.every(function (btn) {
                    return btn.getAttribute('aria-expanded') === 'true';
                });
                visibleBtns.forEach(function (btn) {
                    setPanelState(btn, shouldOpen, !shouldOpen);
                });
                updateToggleButtonLabel();
                return;
            }

            const shouldOpen = !partDetails.every(function (d) {
                return d.open;
            });
            partDetails.forEach(function (detail) {
                detail.open = shouldOpen;
            });
            updateToggleButtonLabel();
        });

        filterInput.addEventListener('input', function () {
            const query = filterInput.value.trim().toLowerCase();

            if (isThreeLevelAccordion) {
                const mainItems = Array.from(toc.querySelectorAll('.toc-main-item'));

                if (!query) {
                    mainItems.forEach(function (mainItem) {
                        mainItem.classList.remove('is-hidden');
                        mainItem.querySelectorAll('.toc-category-item').forEach(function (catItem) {
                            catItem.classList.remove('is-hidden');
                        });
                        mainItem.querySelectorAll('.toc-theory-list > li').forEach(function (item) {
                            item.classList.remove('is-hidden');
                        });
                        mainItem.querySelectorAll('.toc-question-list li').forEach(function (q) {
                            q.classList.remove('is-hidden');
                        });
                    });
                    toggleButtons.forEach(function (btn) {
                        setPanelState(btn, false, true);
                    });
                    statusText.textContent = '';
                    updateToggleButtonLabel();
                    return;
                }

                let visibleQuestions = 0;

                mainItems.forEach(function (mainItem) {
                    const mainBtn = mainItem.querySelector('.toc-main-toggle');
                    const catItems = Array.from(mainItem.querySelectorAll('.toc-category-item'));
                    let mainHasMatch = false;

                    catItems.forEach(function (catItem) {
                        const catBtn = catItem.querySelector('.toc-cat-toggle');
                        const catLabelEl = catBtn ? catBtn.querySelector('.toc-toggle-label') : null;
                        const catMatches = catLabelEl && catLabelEl.textContent.toLowerCase().includes(query);
                        const localTheories = Array.from(catItem.querySelectorAll('.toc-theory-list > li'));
                        let catHasMatch = false;

                        localTheories.forEach(function (theoryLi) {
                            const theoryLink = theoryLi.querySelector('.toc-theory-link');
                            const theoryMatch = catMatches || (theoryLink && theoryLink.textContent.toLowerCase().includes(query));
                            const questions = Array.from(theoryLi.querySelectorAll('.toc-question-list li'));
                            let theoryHasVisibleQuestion = false;

                            questions.forEach(function (qLi) {
                                const qMatch = theoryMatch || qLi.textContent.toLowerCase().includes(query);
                                qLi.classList.toggle('is-hidden', !qMatch);
                                if (qMatch) {
                                    theoryHasVisibleQuestion = true;
                                    visibleQuestions += 1;
                                }
                            });

                            const showTheory = theoryMatch || theoryHasVisibleQuestion;
                            theoryLi.classList.toggle('is-hidden', !showTheory);
                            if (showTheory) {
                                catHasMatch = true;
                            }
                        });

                        if (!localTheories.length && catMatches) {
                            catHasMatch = true;
                        }

                        catItem.classList.toggle('is-hidden', !catHasMatch);
                        if (catBtn) {
                            setPanelState(catBtn, catHasMatch, true);
                        }
                        if (catHasMatch) {
                            mainHasMatch = true;
                        }
                    });

                    mainItem.classList.toggle('is-hidden', !mainHasMatch);
                    if (mainBtn) {
                        setPanelState(mainBtn, mainHasMatch, true);
                    }
                });

                statusText.textContent = visibleQuestions === 0
                    ? 'No matching topics found.'
                    : visibleQuestions + ' matching topic' + (visibleQuestions === 1 ? '' : 's') + ' shown.';
                updateToggleButtonLabel();
                return;
            }

            if (!query) {
                theoryItems.forEach(function (item) {
                    item.classList.remove('is-hidden');
                    item.querySelectorAll('.toc-question-list li').forEach(function (q) {
                        q.classList.remove('is-hidden');
                    });
                });
                partDetails.forEach(function (detail) {
                    detail.classList.remove('is-hidden');
                    detail.open = false;
                });
                statusText.textContent = '';
                updateToggleButtonLabel();
                return;
            }

            let visibleQuestions = 0;

            partDetails.forEach(function (detail) {
                let partHasMatch = false;
                const localTheories = Array.from(detail.querySelectorAll('.toc-theory-list > li'));

                localTheories.forEach(function (theoryLi) {
                    const theoryLink = theoryLi.querySelector('.toc-theory-link');
                    const theoryMatch = theoryLink && theoryLink.textContent.toLowerCase().includes(query);
                    const questions = Array.from(theoryLi.querySelectorAll('.toc-question-list li'));
                    let theoryHasVisibleQuestion = false;

                    questions.forEach(function (qLi) {
                        const qMatch = theoryMatch || qLi.textContent.toLowerCase().includes(query);
                        qLi.classList.toggle('is-hidden', !qMatch);
                        if (qMatch) {
                            theoryHasVisibleQuestion = true;
                            visibleQuestions += 1;
                        }
                    });

                    const showTheory = theoryMatch || theoryHasVisibleQuestion;
                    theoryLi.classList.toggle('is-hidden', !showTheory);
                    if (showTheory) {
                        partHasMatch = true;
                    }
                });

                detail.classList.toggle('is-hidden', !partHasMatch);
                detail.open = partHasMatch;
            });

            statusText.textContent = visibleQuestions === 0
                ? 'No matching topics found.'
                : visibleQuestions + ' matching topic' + (visibleQuestions === 1 ? '' : 's') + ' shown.';
            updateToggleButtonLabel();
        });

        toolbar.appendChild(filterLabel);
        toolbar.appendChild(filterInput);
        toolbar.appendChild(toggleAllBtn);
        toolbar.appendChild(statusText);

        if (heading) {
            heading.insertAdjacentElement('afterend', toolbar);
        } else {
            toc.prepend(toolbar);
        }

        /* Highlight currently visible section in TOC and global menu */
        if ('IntersectionObserver' in window) {
            const tocLinks = new Map();
            toc.querySelectorAll('a[href^="#"]').forEach(function (link) {
                const targetId = link.getAttribute('href').slice(1);
                if (targetId && !tocLinks.has(targetId)) {
                    tocLinks.set(targetId, link);
                }
            });

            const menuDrawer = document.getElementById('global-menu');
            const currentPage = window.location.pathname.split('/').pop() || 'index.html';
            const menuLinks = new Map();
            if (menuDrawer) {
                menuDrawer.querySelectorAll('a[href*="#"]').forEach(function (link) {
                    const href = link.getAttribute('href') || '';
                    const parts = href.split('#');
                    if (parts.length === 2 && (!parts[0] || parts[0] === currentPage)) {
                        menuLinks.set(parts[1], link);
                    }
                });
            }

            const observedSections = Array.from(
                document.querySelectorAll('main .question-theory[id], main > section[id]')
            );

            let currentActiveLink = null;
            let currentActiveMenuLink = null;

            const observer = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) {
                            return;
                        }
                        const matchedLink = tocLinks.get(entry.target.id);
                        if (matchedLink) {
                            if (currentActiveLink) {
                                currentActiveLink.classList.remove('toc-current');
                                currentActiveLink.removeAttribute('aria-current');
                            }
                            matchedLink.classList.add('toc-current');
                            matchedLink.setAttribute('aria-current', 'location');
                            currentActiveLink = matchedLink;
                        }

                        const matchedMenu = menuLinks.get(entry.target.id);
                        if (matchedMenu) {
                            if (currentActiveMenuLink) {
                                currentActiveMenuLink.classList.remove('menu-current');
                                currentActiveMenuLink.removeAttribute('aria-current');
                            }
                            matchedMenu.classList.add('menu-current');
                            matchedMenu.setAttribute('aria-current', 'location');
                            currentActiveMenuLink = matchedMenu;
                        }
                    });
                },
                { rootMargin: '-15% 0px -70% 0px', threshold: 0 }
            );

            observedSections.forEach(function (section) {
                observer.observe(section);
            });

            window.addEventListener('g1-review-loaded', function (event) {
                const container = event && event.detail ? event.detail.container : null;
                if (!container) {
                    return;
                }
                container.querySelectorAll('.question-theory[id]').forEach(function (section) {
                    observer.observe(section);
                });
            });
        }
    }

    /* ----------------------------------------------------------------------
       3. HARDWARE IMAGE LIGHTBOX PREV/NEXT & FOCUS RESTORATION
       ---------------------------------------------------------------------- */
    function initHardwareLightboxes() {
        const modals = Array.from(document.querySelectorAll('.modal-popover[popover]'));
        if (!modals.length || typeof modals[0].showPopover !== 'function') {
            return;
        }

        let lastTrigger = null;
        let switchingModal = false;

        document.addEventListener('click', function (event) {
            const trigger = event.target.closest('.preview-trigger[popovertarget]');
            if (trigger) {
                lastTrigger = trigger;
            }
        });

        function openModalAt(index) {
            const targetIndex = (index + modals.length) % modals.length;
            const currentOpen = modals.find(function (m) {
                return m.matches(':popover-open');
            });

            switchingModal = true;
            if (currentOpen) {
                currentOpen.hidePopover();
            }
            modals[targetIndex].showPopover();
            lastTrigger = document.querySelector('.preview-trigger[popovertarget="' + modals[targetIndex].id + '"]');
        }

        modals.forEach(function (modal, index) {
            const content = modal.querySelector('.modal-content');
            if (!content) {
                return;
            }

            if (modals.length > 1) {
                const navBar = document.createElement('div');
                navBar.className = 'modal-nav';

                const prevBtn = document.createElement('button');
                prevBtn.type = 'button';
                prevBtn.className = 'modal-nav-btn';
                prevBtn.textContent = '\u2190 Previous';
                prevBtn.addEventListener('click', function () {
                    openModalAt(index - 1);
                });

                const counter = document.createElement('span');
                counter.className = 'modal-counter';
                counter.textContent = (index + 1) + ' / ' + modals.length;

                const nextBtn = document.createElement('button');
                nextBtn.type = 'button';
                nextBtn.className = 'modal-nav-btn';
                nextBtn.textContent = 'Next \u2192';
                nextBtn.addEventListener('click', function () {
                    openModalAt(index + 1);
                });

                navBar.appendChild(prevBtn);
                navBar.appendChild(counter);
                navBar.appendChild(nextBtn);
                content.appendChild(navBar);
            }

            modal.addEventListener('toggle', function (event) {
                if (event.newState === 'open') {
                    switchingModal = false;
                    const closeBtn = modal.querySelector('.close-btn');
                    if (closeBtn) {
                        closeBtn.focus();
                    }
                } else if (!switchingModal && lastTrigger) {
                    lastTrigger.focus();
                }
            });
        });

        document.addEventListener('keydown', function (event) {
            const openIndex = modals.findIndex(function (m) {
                return m.matches(':popover-open');
            });
            if (openIndex === -1) {
                return;
            }
            if (event.key === 'ArrowRight') {
                event.preventDefault();
                openModalAt(openIndex + 1);
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                openModalAt(openIndex - 1);
            }
        });
    }

    /* ----------------------------------------------------------------------
       5. BACK-TO-TOC / TOP BUTTON FOR LONG PAGES
       ---------------------------------------------------------------------- */
    function initBackToTop() {
        const toc = document.getElementById('course-toc');
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'back-to-top-btn';
        backBtn.textContent = toc ? '\u2191 Back to TOC' : '\u2191 Top';
        backBtn.setAttribute('aria-label', toc ? 'Back to Table of Contents' : 'Scroll back to top');

        document.body.appendChild(backBtn);

        function updateVisibility() {
            const shouldShow = window.scrollY > 420;
            backBtn.classList.toggle('is-visible', shouldShow);
            backBtn.tabIndex = shouldShow ? 0 : -1;
            backBtn.setAttribute('aria-hidden', String(!shouldShow));
        }

        backBtn.addEventListener('click', function () {
            if (toc) {
                smoothJumpTo(toc);
                const tocHeading = toc.querySelector('h2') || toc;
                tocHeading.setAttribute('tabindex', '-1');
                tocHeading.focus({ preventScroll: true });
            } else {
                const topTarget = document.querySelector('main') || document.body;
                smoothJumpTo(topTarget);
                const firstHeading = document.querySelector('main h1');
                if (firstHeading) {
                    firstHeading.setAttribute('tabindex', '-1');
                    firstHeading.focus({ preventScroll: true });
                }
            }
        });

        window.addEventListener('scroll', updateVisibility, { passive: true });
        updateVisibility();
    }

    /* ----------------------------------------------------------------------
       6. INTERACTIVE MULTI-LANGUAGE CODE PLAYGROUNDS (HTML / CSS / JS)
       ---------------------------------------------------------------------- */
    function appendToken(parent, className, text) {
        if (!text) {
            return;
        }
        if (!className) {
            parent.appendChild(document.createTextNode(text));
            return;
        }
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        parent.appendChild(span);
    }

    function tokenizeTagInterior(parent, rawInside) {
        let i = 0;
        const len = rawInside.length;

        /* Tag name immediately following < or </ */
        const nameMatch = rawInside.match(/^[a-zA-Z0-9:-]+/);
        if (nameMatch) {
            appendToken(parent, 'tok-tag', nameMatch[0]);
            i = nameMatch[0].length;
        }

        while (i < len) {
            const ch = rawInside[i];

            if (/\s/.test(ch)) {
                let wsEnd = i + 1;
                while (wsEnd < len && /\s/.test(rawInside[wsEnd])) {
                    wsEnd += 1;
                }
                appendToken(parent, '', rawInside.slice(i, wsEnd));
                i = wsEnd;
                continue;
            }

            if (ch === '"' || ch === "'") {
                const quote = ch;
                let end = i + 1;
                while (end < len && rawInside[end] !== quote) {
                    end += 1;
                }
                if (end < len) {
                    end += 1;
                }
                appendToken(parent, 'tok-val', rawInside.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '=') {
                appendToken(parent, 'tok-eq', '=');
                i += 1;
                continue;
            }

            let wordEnd = i + 1;
            while (wordEnd < len && !/[\s="']/.test(rawInside[wordEnd])) {
                wordEnd += 1;
            }
            appendToken(parent, 'tok-attr', rawInside.slice(i, wordEnd));
            i = wordEnd;
        }
    }

    function renderTextWithEntities(parent, text) {
        const entityRegex = /&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g;
        let lastIndex = 0;
        let match;

        while ((match = entityRegex.exec(text)) !== null) {
            if (match.index > lastIndex) {
                appendToken(parent, '', text.slice(lastIndex, match.index));
            }
            appendToken(parent, 'tok-entity', match[0]);
            lastIndex = match.index + match[0].length;
        }

        if (lastIndex < text.length) {
            appendToken(parent, '', text.slice(lastIndex));
        }
    }

    function renderHighlightedHtml(codeEl, source) {
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ltIndex = source.indexOf('<', i);
            if (ltIndex === -1) {
                renderTextWithEntities(codeEl, source.slice(i));
                break;
            }

            if (ltIndex > i) {
                renderTextWithEntities(codeEl, source.slice(i, ltIndex));
            }

            if (source.startsWith('<!--', ltIndex)) {
                const commentEnd = source.indexOf('-->', ltIndex + 4);
                const end = commentEnd === -1 ? len : commentEnd + 3;
                appendToken(codeEl, 'tok-comment', source.slice(ltIndex, end));
                i = end;
                continue;
            }

            if (/^<!doctype\b/i.test(source.slice(ltIndex))) {
                const gtIndex = source.indexOf('>', ltIndex);
                const end = gtIndex === -1 ? len : gtIndex + 1;
                appendToken(codeEl, 'tok-doctype', source.slice(ltIndex, end));
                i = end;
                continue;
            }

            /* Find tag closing > outside quotes */
            let cursor = ltIndex + 1;
            let activeQuote = '';
            while (cursor < len) {
                const c = source[cursor];
                if (activeQuote) {
                    if (c === activeQuote) {
                        activeQuote = '';
                    }
                } else if (c === '"' || c === "'") {
                    activeQuote = c;
                } else if (c === '>') {
                    break;
                }
                cursor += 1;
            }

            if (cursor >= len) {
                appendToken(codeEl, '', source.slice(ltIndex));
                break;
            }

            const isClosing = source[ltIndex + 1] === '/';
            const openBracket = isClosing ? '</' : '<';
            const innerStart = ltIndex + openBracket.length;
            let innerEnd = cursor;
            let closeBracket = '>';

            if (!isClosing && cursor > innerStart && source[cursor - 1] === '/') {
                innerEnd = cursor - 1;
                closeBracket = '/>';
            }

            appendToken(codeEl, 'tok-bracket', openBracket);
            tokenizeTagInterior(codeEl, source.slice(innerStart, innerEnd));
            appendToken(codeEl, 'tok-bracket', closeBracket);

            i = cursor + 1;
        }

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function renderHighlightedCss(codeEl, source) {
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;
        let braceDepth = 0;

        while (i < len) {
            const ch = source[i];

            if (ch === '/' && source[i + 1] === '*') {
                const endIdx = source.indexOf('*/', i + 2);
                const end = endIdx === -1 ? len : endIdx + 2;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '"' || ch === "'") {
                const quote = ch;
                let end = i + 1;
                while (end < len && source[end] !== quote) {
                    if (source[end] === '\\' && end + 1 < len) {
                        end += 2;
                    } else {
                        end += 1;
                    }
                }
                if (end < len) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '{') {
                braceDepth += 1;
                appendToken(codeEl, 'tok-bracket', '{');
                i += 1;
                continue;
            }

            if (ch === '}') {
                braceDepth = Math.max(0, braceDepth - 1);
                appendToken(codeEl, 'tok-bracket', '}');
                i += 1;
                continue;
            }

            if (ch === '@' && /[a-zA-Z-]/.test(source[i + 1] || '')) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_-]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-kw', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '#' && /[0-9a-fA-F]/.test(source[i + 1] || '')) {
                let end = i + 1;
                while (end < len && /[0-9a-fA-F]/.test(source[end])) {
                    end += 1;
                }
                if (braceDepth > 0) {
                    appendToken(codeEl, 'tok-num', source.slice(i, end));
                } else {
                    appendToken(codeEl, 'tok-tag', source.slice(i, end));
                }
                i = end;
                continue;
            }

            if (/\s/.test(ch)) {
                let end = i + 1;
                while (end < len && /\s/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, '', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === ':' || ch === ';' || ch === '(' || ch === ')' || ch === ',') {
                appendToken(codeEl, 'tok-bracket', ch);
                i += 1;
                continue;
            }

            if (braceDepth > 0 && /[-+]?\d/.test(ch)) {
                let end = i + 1;
                while (end < len && /[0-9.%a-zA-Z]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-num', source.slice(i, end));
                i = end;
                continue;
            }

            if (/[a-zA-Z_.-]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_.-]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (braceDepth > 0) {
                    let look = end;
                    while (look < len && (source[look] === ' ' || source[look] === '\t')) {
                        look += 1;
                    }
                    if (source[look] === ':') {
                        appendToken(codeEl, 'tok-prop', word);
                    } else if (source[look] === '(') {
                        appendToken(codeEl, 'tok-fn', word);
                    } else {
                        appendToken(codeEl, 'tok-val', word);
                    }
                } else {
                    appendToken(codeEl, 'tok-tag', word);
                }
                i = end;
                continue;
            }

            appendToken(codeEl, '', ch);
            i += 1;
        }

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function renderHighlightedJs(codeEl, source) {
        const keywords = new Set([
            'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete',
            'do', 'else', 'export', 'extends', 'false', 'finally', 'for', 'function',
            'if', 'import', 'in', 'instanceof', 'let', 'new', 'null', 'return',
            'switch', 'this', 'throw', 'true', 'try', 'typeof', 'undefined', 'var',
            'void', 'while', 'async', 'await'
        ]);
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];

            if (ch === '/' && source[i + 1] === '/') {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '/' && source[i + 1] === '*') {
                const endIdx = source.indexOf('*/', i + 2);
                const end = endIdx === -1 ? len : endIdx + 2;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '"' || ch === "'" || ch === '`') {
                const quote = ch;
                let end = i + 1;
                while (end < len && source[end] !== quote) {
                    if (source[end] === '\\' && end + 1 < len) {
                        end += 2;
                    } else {
                        end += 1;
                    }
                }
                if (end < len) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (/\d/.test(ch)) {
                let end = i + 1;
                while (end < len && /[0-9._xXa-fA-F]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-num', source.slice(i, end));
                i = end;
                continue;
            }

            if (/[a-zA-Z_$]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_$]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (keywords.has(word)) {
                    appendToken(codeEl, 'tok-kw', word);
                } else if (source[end] === '(') {
                    appendToken(codeEl, 'tok-fn', word);
                } else {
                    appendToken(codeEl, 'tok-attr', word);
                }
                i = end;
                continue;
            }

            if (/[{}()[\];,.]/.test(ch)) {
                appendToken(codeEl, 'tok-bracket', ch);
                i += 1;
                continue;
            }

            appendToken(codeEl, '', ch);
            i += 1;
        }

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function renderHighlightedSql(codeEl, source) {
        const keywords = new Set([
            'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
            'CREATE', 'DATABASE', 'TABLE', 'DROP', 'ALTER', 'ADD', 'COLUMN', 'CONSTRAINT',
            'PRIMARY', 'FOREIGN', 'KEY', 'REFERENCES', 'UNIQUE', 'NOT', 'NULL', 'DEFAULT',
            'CHECK', 'SERIAL', 'INTEGER', 'INT', 'SMALLINT', 'BIGINT', 'NUMERIC', 'DECIMAL',
            'VARCHAR', 'CHAR', 'TEXT', 'NTEXT', 'NVARCHAR', 'BINARY', 'VARBINARY', 'BOOLEAN',
            'DATE', 'TIME', 'TIMESTAMP', 'WITH', 'ZONE', 'XML', 'JOIN', 'INNER', 'LEFT',
            'RIGHT', 'FULL', 'OUTER', 'CROSS', 'SELF', 'ON', 'AS', 'AND', 'OR', 'IN', 'IS',
            'LIMIT', 'OFFSET', 'ORDER', 'BY', 'ASC', 'DESC', 'GROUP', 'HAVING', 'DISTINCT',
            'TRUE', 'FALSE', 'AUTO_INCREMENT', 'IF', 'EXISTS', 'CASCADE'
        ]);
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];

            if (ch === '-' && source[i + 1] === '-') {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '/' && source[i + 1] === '*') {
                const endIdx = source.indexOf('*/', i + 2);
                const end = endIdx === -1 ? len : endIdx + 2;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === "'" || ch === '"') {
                const quote = ch;
                let end = i + 1;
                while (end < len && source[end] !== quote) {
                    if (source[end] === '\\' && end + 1 < len) {
                        end += 2;
                    } else {
                        end += 1;
                    }
                }
                if (end < len) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '\\' && /[a-zA-Z?+]/.test(source[i + 1] || '')) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_+?]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-fn', source.slice(i, end));
                i = end;
                continue;
            }

            if (/\d/.test(ch)) {
                let end = i + 1;
                while (end < len && /[0-9.]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-num', source.slice(i, end));
                i = end;
                continue;
            }

            if (/[a-zA-Z_]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (source.slice(end, end + 2) === '=#') {
                    appendToken(codeEl, 'tok-prop', word + '=#');
                    i = end + 2;
                    continue;
                }
                if (keywords.has(word.toUpperCase())) {
                    appendToken(codeEl, 'tok-kw', word);
                } else if (source[end] === '(') {
                    appendToken(codeEl, 'tok-fn', word);
                } else {
                    appendToken(codeEl, 'tok-attr', word);
                }
                i = end;
                continue;
            }

            if (/[()[\];,.=]/.test(ch)) {
                appendToken(codeEl, 'tok-bracket', ch);
                i += 1;
                continue;
            }

            appendToken(codeEl, '', ch);
            i += 1;
        }

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function renderHighlightedBash(codeEl, source) {
        const keywords = new Set([
            'for', 'in', 'do', 'done', 'if', 'then', 'else', 'elif', 'fi', 'while', 'case', 'esac',
            'pwd', 'cd', 'ls', 'less', 'cat', 'mkdir', 'touch', 'mv', 'rm', 'cp', 'echo', 'head',
            'tail', 'chown', 'chmod', 'man', 'rsync', 'setxkbmap', 'brew', 'sudo', 'apt-get', 'pacman',
            'choco', 'code', 'git', 'gh', 'gpg', 'ssh-keygen', 'psql', 'nano', 'cls', 'bg', 'fg',
            'init', 'status', 'add', 'reset', 'commit', 'log', 'remote', 'push', 'pull', 'clone',
            'fetch', 'merge', 'branch', 'checkout', 'switch', 'rebase', 'config', 'install'
        ]);
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];

            if ((ch === '<' || ch === '=' || ch === '>') && source.slice(i, i + 7) === ch.repeat(7)) {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-doctype', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '#' && source[i + 1] === '!') {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-doctype', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '#' && (i === 0 || /\s/.test(source[i - 1]))) {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '"' || ch === "'") {
                const quote = ch;
                let end = i + 1;
                while (end < len && source[end] !== quote) {
                    if (source[end] === '\\' && end + 1 < len) {
                        end += 2;
                    } else {
                        end += 1;
                    }
                }
                if (end < len) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '$' && /[a-zA-Z_{@(]/.test(source[i + 1] || '')) {
                let end = i + 1;
                if (source[end] === '{') {
                    const closeBrace = source.indexOf('}', end + 1);
                    end = closeBrace === -1 ? len : closeBrace + 1;
                } else {
                    while (end < len && /[a-zA-Z0-9_]/.test(source[end])) {
                        end += 1;
                    }
                }
                appendToken(codeEl, 'tok-prop', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '-' && /[a-zA-Z-]/.test(source[i + 1] || '') && (i === 0 || /\s/.test(source[i - 1]))) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_-]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-attr', source.slice(i, end));
                i = end;
                continue;
            }

            if (/\d/.test(ch) && (i === 0 || /[\s=:]/.test(source[i - 1]))) {
                let end = i + 1;
                while (end < len && /[0-9.]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-num', source.slice(i, end));
                i = end;
                continue;
            }

            if (/[a-zA-Z_]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_.-]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (keywords.has(word)) {
                    appendToken(codeEl, 'tok-kw', word);
                } else {
                    appendToken(codeEl, '', word);
                }
                i = end;
                continue;
            }

            if (/[{}()[\]|>;=]/.test(ch)) {
                appendToken(codeEl, 'tok-bracket', ch);
                i += 1;
                continue;
            }

            appendToken(codeEl, '', ch);
            i += 1;
        }

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function renderHighlightedYaml(codeEl, source) {
        codeEl.textContent = '';
        const lines = source.split('\n');
        lines.forEach(function (line, lineIdx) {
            if (lineIdx > 0) {
                appendToken(codeEl, '', '\n');
            }
            const commentIdx = line.search(/(^|\s)#/);
            const mainPart = commentIdx === -1 ? line : line.slice(0, commentIdx);
            const commentPart = commentIdx === -1 ? '' : line.slice(commentIdx);

            const keyMatch = mainPart.match(/^(\s*(?:-\s+)?)([a-zA-Z0-9_.-]+)(:\s*)(.*)$/);
            if (keyMatch) {
                if (keyMatch[1]) {
                    appendToken(codeEl, 'tok-bracket', keyMatch[1]);
                }
                appendToken(codeEl, 'tok-prop', keyMatch[2]);
                appendToken(codeEl, 'tok-bracket', keyMatch[3]);
                const val = keyMatch[4];
                if (val) {
                    if (/^(true|false|\d+)$/i.test(val.trim())) {
                        appendToken(codeEl, 'tok-num', val);
                    } else if (val.includes('@') || val.trim().startsWith('uses')) {
                        appendToken(codeEl, 'tok-fn', val);
                    } else {
                        appendToken(codeEl, 'tok-val', val);
                    }
                }
            } else {
                const listMatch = mainPart.match(/^(\s*-\s+)(.+)$/);
                if (listMatch) {
                    appendToken(codeEl, 'tok-bracket', listMatch[1]);
                    appendToken(codeEl, 'tok-kw', listMatch[2]);
                } else if (mainPart) {
                    appendToken(codeEl, '', mainPart);
                }
            }

            if (commentPart) {
                appendToken(codeEl, 'tok-comment', commentPart);
            }
        });

        if (source.endsWith('\n')) {
            codeEl.appendChild(document.createTextNode(' '));
        }
    }

    function buildSandboxBridgeScript(playgroundId) {
        const safeId = JSON.stringify(playgroundId);
        return (
            '<script data-g1-sandbox-bridge>\n' +
            '(function () {\n' +
            '  var PG_ID = ' + safeId + ';\n' +
            '  function send(kind, text) {\n' +
            '    try {\n' +
            '      window.parent.postMessage({ type: "g1-pg-msg", id: PG_ID, kind: kind, text: String(text) }, "*");\n' +
            '    } catch (e) {}\n' +
            '  }\n' +
            '  function showBanner(label, text, isError) {\n' +
            '    var mount = function () {\n' +
            '      if (!document.body) return;\n' +
            '      var bar = document.createElement("div");\n' +
            '      bar.setAttribute("role", "status");\n' +
            '      bar.style.cssText = "margin:0 0 10px 0;padding:8px 10px;border-radius:6px;font:600 13px/1.4 system-ui,sans-serif;border-left:4px solid " + (isError ? "#dc2626;background:#fef2f2;color:#991b1b" : "#d97706;background:#fffbeb;color:#92400e") + ";";\n' +
            '      bar.textContent = label + ": " + text;\n' +
            '      document.body.insertBefore(bar, document.body.firstChild);\n' +
            '    };\n' +
            '    if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);\n' +
            '  }\n' +
            '  window.__g1ReportError = function (err) {\n' +
            '    var msg = err && err.message ? err.message : String(err);\n' +
            '    send("error", msg);\n' +
            '    showBanner("Runtime Error", msg, true);\n' +
            '  };\n' +
            '  window.onerror = function (msg, _src, line, col) {\n' +
            '    var loc = line ? " (line " + line + (col ? ":" + col : "") + ")" : "";\n' +
            '    var full = String(msg) + loc;\n' +
            '    send("error", full);\n' +
            '    showBanner("Runtime Error", full, true);\n' +
            '    return true;\n' +
            '  };\n' +
            '  window.addEventListener("unhandledrejection", function (ev) {\n' +
            '    window.__g1ReportError(ev && ev.reason ? ev.reason : "Unhandled promise rejection");\n' +
            '  });\n' +
            '  window.alert = function (msg) {\n' +
            '    var txt = msg === undefined ? "" : String(msg);\n' +
            '    send("alert", txt);\n' +
            '    showBanner("Alert", txt, false);\n' +
            '  };\n' +
            '  window.confirm = function (msg) { send("log", "confirm: " + String(msg || "")); return true; };\n' +
            '  window.prompt = function (msg, def) { send("log", "prompt: " + String(msg || "")); return def || ""; };\n' +
            '  function fmt(args) {\n' +
            '    return Array.prototype.slice.call(args).map(function (v) {\n' +
            '      if (typeof v === "object" && v !== null) { try { return JSON.stringify(v); } catch (e) { return String(v); } }\n' +
            '      return String(v);\n' +
            '    }).join(" ");\n' +
            '  }\n' +
            '  if (window.console) {\n' +
            '    var origLog = console.log, origWarn = console.warn, origErr = console.error;\n' +
            '    console.log = function () { send("log", fmt(arguments)); if (origLog) origLog.apply(console, arguments); };\n' +
            '    console.warn = function () { send("log", "Warning: " + fmt(arguments)); if (origWarn) origWarn.apply(console, arguments); };\n' +
            '    console.error = function () { send("error", fmt(arguments)); if (origErr) origErr.apply(console, arguments); };\n' +
            '  }\n' +
            '})();\n' +
            '<\/script>'
        );
    }

    function buildPreviewDocument(options) {
        const rawHtml = options.html || '';
        const rawCss = options.css || '';
        const rawJs = options.js || '';
        const hasScripts = Boolean(options.hasScripts);
        const playgroundId = options.playgroundId || 'pg-0';
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        const baseCss = isDark
            ? '*, *::before, *::after { box-sizing: border-box; }\n' +
              'html, body { background: #060d18; color: #e2e8f0; color-scheme: dark; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }\n' +
              'body { margin: 0; padding: 14px; overflow-wrap: break-word; }\n' +
              'a { color: #bfdbfe; }\n' +
              'img, video, audio, iframe, svg { max-width: 100%; }\n' +
              'img, video { height: auto; }\n' +
              'table { border-collapse: collapse; margin: 0.4rem 0; }\n' +
              'th, td { border: 1px solid #1a3561; padding: 0.4rem 0.65rem; text-align: left; }\n' +
              'caption { font-weight: 700; margin-bottom: 0.35rem; text-align: left; color: #f8fafc; }\n' +
              'fieldset { border: 1px solid #1a3561; border-radius: 4px; padding: 0.65rem 0.85rem; margin: 0 0 0.75rem 0; }\n' +
              'legend { font-weight: 600; padding: 0 0.35rem; color: #f8fafc; }\n' +
              'pre { background: #0d1a30; color: #e2e8f0; padding: 0.65rem; border-radius: 4px; overflow-x: auto; }\n' +
              'blockquote { border-left: 3px solid #1a3561; margin: 0.5rem 0; padding-left: 0.85rem; color: #cbd5e1; }\n' +
              'figure { margin: 0.5rem 0; }\n' +
              'figcaption { margin-top: 0.35rem; font-size: 0.92rem; color: #cbd5e1; }'
            : '*, *::before, *::after { box-sizing: border-box; }\n' +
              'html, body { background: #ffffff; color: #0f172a; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }\n' +
              'body { margin: 0; padding: 14px; overflow-wrap: break-word; }\n' +
              'img, video, audio, iframe, svg { max-width: 100%; }\n' +
              'img, video { height: auto; }\n' +
              'table { border-collapse: collapse; margin: 0.4rem 0; }\n' +
              'th, td { border: 1px solid #94a3b8; padding: 0.4rem 0.65rem; text-align: left; }\n' +
              'caption { font-weight: 700; margin-bottom: 0.35rem; text-align: left; }\n' +
              'fieldset { border: 1px solid #94a3b8; border-radius: 4px; padding: 0.65rem 0.85rem; margin: 0 0 0.75rem 0; }\n' +
              'legend { font-weight: 600; padding: 0 0.35rem; }\n' +
              'pre { background: #f1f5f9; padding: 0.65rem; border-radius: 4px; overflow-x: auto; }\n' +
              'blockquote { border-left: 3px solid #cbd5e1; margin: 0.5rem 0; padding-left: 0.85rem; color: #334155; }\n' +
              'figure { margin: 0.5rem 0; }\n' +
              'figcaption { margin-top: 0.35rem; font-size: 0.92rem; color: #334155; }';

        const baseStyleTag = '<style data-g1-preview-base>\n' + baseCss + '\n</style>';
        const safeUserCss = rawCss.replace(/<\/style>/gi, '<\\/style>');
        const userStyleTag = rawCss.trim()
            ? '<style data-g1-user-css>\n' + safeUserCss + '\n</style>'
            : '';
        const headExtras = (hasScripts ? buildSandboxBridgeScript(playgroundId) + '\n' : '') +
            baseStyleTag +
            (userStyleTag ? '\n' + userStyleTag : '');

        /* Prevent dummy <link rel="stylesheet" href="styles.css"> from causing 404 requests inside sandboxed srcdoc */
        let cleanedHtml = rawHtml.replace(
            /<link\b[^>]*href=["'](?:\.\/)?styles\.css["'][^>]*>\s*/gi,
            ''
        );

        const safeUserJs = rawJs.replace(/<\/script>/gi, '<\\/script>');
        const userScriptTag = rawJs.trim()
            ? '<script data-g1-user-js>\n' +
              'try {\n' + safeUserJs + '\n} catch (err) {\n' +
              '  if (window.__g1ReportError) window.__g1ReportError(err);\n' +
              '}\n' +
              '<\/script>'
            : '';

        if (/<!doctype\b|<html\b/i.test(cleanedHtml)) {
            let doc = cleanedHtml;
            if (/<\/head>/i.test(doc)) {
                doc = doc.replace(/<\/head>/i, function (m) {
                    return headExtras + '\n' + m;
                });
            } else if (/<head\b[^>]*>/i.test(doc)) {
                doc = doc.replace(/<head\b[^>]*>/i, function (m) {
                    return m + '\n' + headExtras;
                });
            } else if (/<body\b[^>]*>/i.test(doc)) {
                doc = doc.replace(/<body\b[^>]*>/i, function (m) {
                    return '<head>\n' + headExtras + '\n</head>\n' + m;
                });
            } else {
                doc = headExtras + '\n' + doc;
            }

            if (userScriptTag) {
                if (/<\/body>/i.test(doc)) {
                    doc = doc.replace(/<\/body>/i, function (m) {
                        return userScriptTag + '\n' + m;
                    });
                } else {
                    doc = doc + '\n' + userScriptTag;
                }
            }
            return doc;
        }

        return (
            '<!DOCTYPE html>\n' +
            '<html lang="en">\n' +
            '<head>\n' +
            '<meta charset="UTF-8" />\n' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
            headExtras + '\n' +
            '</head>\n' +
            '<body>\n' +
            cleanedHtml + '\n' +
            (userScriptTag ? userScriptTag + '\n' : '') +
            '</body>\n' +
            '</html>'
        );
    }

    const playgroundRegistry = new Map();
    let playgroundCounter = 0;
    let playgroundListenersBound = false;

    function initCodePlaygrounds(rootEl) {
        const scope = rootEl || document;
        const playgrounds = Array.from(scope.querySelectorAll('.code-playground')).filter(function (el) {
            return el.dataset.pgInitialized !== 'true';
        });
        if (!playgrounds.length) {
            return;
        }

        const roleMeta = {
            html: { label: 'HTML', file: 'index.html' },
            css: { label: 'CSS', file: 'styles.css' },
            js: { label: 'JS', file: 'script.js' }
        };

        if (!playgroundListenersBound) {
            playgroundListenersBound = true;
            window.addEventListener('message', function (event) {
                const data = event.data;
                if (!data || data.type !== 'g1-pg-msg' || !data.id) {
                    return;
                }
                const entry = playgroundRegistry.get(data.id);
                if (!entry || event.source !== entry.frame.contentWindow) {
                    return;
                }
                entry.onSandboxMessage(data.kind, data.text);
            });

            window.addEventListener('g1-theme-change', function () {
                playgroundRegistry.forEach(function (entry) {
                    if (typeof entry.refreshTheme === 'function') {
                        entry.refreshTheme();
                    }
                });
            });
        }

        playgrounds.forEach(function (container) {
            const rawTextareas = Array.from(container.querySelectorAll('.playground-textarea'));
            if (!rawTextareas.length) {
                return;
            }
            container.dataset.pgInitialized = 'true';
            playgroundCounter += 1;

            const playgroundId = 'g1-pg-' + playgroundCounter;
            const editors = {};
            const editorOrder = [];

            rawTextareas.forEach(function (ta) {
                const roleAttr = (ta.getAttribute('data-role') || '').trim().toLowerCase();
                const langAttr = (ta.getAttribute('data-lang') || container.getAttribute('data-lang') || 'html').trim().toLowerCase();
                const role = (roleAttr === 'html' || roleAttr === 'css' || roleAttr === 'js')
                    ? roleAttr
                    : (langAttr === 'css' || langAttr === 'js' ? langAttr : 'html');

                if (!editors[role]) {
                    editors[role] = {
                        role: role,
                        textarea: ta,
                        initialValue: ta.value
                    };
                    editorOrder.push(role);
                }
            });

            if (!editorOrder.length) {
                return;
            }

            const defaultTabAttr = (container.getAttribute('data-default-tab') || '').trim().toLowerCase();
            let activeRole = editors[defaultTabAttr] ? defaultTabAttr : editorOrder[0];
            let hasExecuted = false;
            let lastRenderedSignature = null;
            let isPlaygroundOpen = false;
            let hasSyncedEditorVisuals = false;

            /* Minimize entire playground (both code editor and live output) by default */
            container.classList.add('is-playground-collapsed');

            /* Top Toolbar */
            const topbar = document.createElement('div');
            topbar.className = 'playground-topbar';

            const topbarLeft = document.createElement('div');
            topbarLeft.className = 'playground-topbar-left';

            const badge = document.createElement('span');
            badge.className = 'playground-mode-badge';
            if (editorOrder.length === 1) {
                const singleMeta = roleMeta[editorOrder[0]] || { label: 'CODE' };
                badge.textContent = singleMeta.label + ' Playground';
            } else {
                badge.textContent = editorOrder.map(function (role) {
                    return roleMeta[role].label;
                }).join(' + ') + ' Playground';
            }

            const playgroundBodyId = playgroundId + '-body';
            const playgroundToggleBtn = document.createElement('button');
            playgroundToggleBtn.type = 'button';
            playgroundToggleBtn.className = 'pg-code-toggle-btn pg-playground-toggle-btn';
            playgroundToggleBtn.textContent = 'SHOW CODE \u2193';
            playgroundToggleBtn.setAttribute('aria-expanded', 'false');
            playgroundToggleBtn.setAttribute('aria-controls', playgroundBodyId);
            playgroundToggleBtn.title = 'Show or hide code and live output';

            topbarLeft.appendChild(badge);
            topbar.appendChild(topbarLeft);
            topbar.appendChild(playgroundToggleBtn);

            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'playground-actions';

            const runBtn = document.createElement('button');
            runBtn.type = 'button';
            runBtn.className = 'pg-btn pg-btn-run';
            runBtn.textContent = 'Run';
            runBtn.title = 'Run code (Ctrl+Enter)';

            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.className = 'pg-btn pg-btn-reset';
            resetBtn.textContent = 'Reset';
            resetBtn.title = 'Restore original code and output';

            actionsWrap.appendChild(runBtn);
            actionsWrap.appendChild(resetBtn);

            /* Smooth Collapse Wrapper around BOTH Editor and Live Output */
            const playgroundCollapse = document.createElement('div');
            playgroundCollapse.className = 'playground-collapse';
            playgroundCollapse.id = playgroundBodyId;
            playgroundCollapse.setAttribute('aria-hidden', 'true');
            if ('inert' in playgroundCollapse) {
                playgroundCollapse.inert = true;
            }

            const playgroundInner = document.createElement('div');
            playgroundInner.className = 'playground-collapse-inner';

            /* Workspace */
            const workspace = document.createElement('div');
            workspace.className = 'playground-workspace';

            const editorPane = document.createElement('div');
            editorPane.className = 'playground-pane playground-editor-pane';

            const tabButtons = {};
            if (editorOrder.length > 1) {
                const tabsWrap = document.createElement('div');
                tabsWrap.className = 'playground-tabs';
                tabsWrap.setAttribute('role', 'tablist');
                tabsWrap.setAttribute('aria-label', 'Code files');

                editorOrder.forEach(function (role) {
                    const meta = roleMeta[role];
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'pg-tab-btn';
                    btn.setAttribute('role', 'tab');
                    btn.setAttribute('data-role', role);
                    btn.setAttribute('aria-selected', role === activeRole ? 'true' : 'false');
                    if (role === activeRole) {
                        btn.classList.add('is-active');
                    }

                    const textSpan = document.createElement('span');
                    textSpan.textContent = meta.file;
                    const dot = document.createElement('span');
                    dot.className = 'pg-tab-dot';
                    dot.setAttribute('aria-hidden', 'true');

                    btn.appendChild(textSpan);
                    btn.appendChild(dot);
                    tabsWrap.appendChild(btn);
                    tabButtons[role] = btn;
                });

                editorPane.appendChild(tabsWrap);
            }

            const editorBar = document.createElement('div');
            editorBar.className = 'playground-pane-bar playground-pane-bar-code';

            const editorLabel = document.createElement('span');
            editorLabel.className = 'playground-pane-label';
            editorLabel.textContent = roleMeta[activeRole].label + ' CODE (' + roleMeta[activeRole].file + ')';

            editorBar.appendChild(editorLabel);
            editorBar.appendChild(actionsWrap);

            const editorShell = document.createElement('div');
            editorShell.className = 'playground-editor-shell';

            const gutter = document.createElement('div');
            gutter.className = 'playground-gutter';
            gutter.setAttribute('aria-hidden', 'true');

            const codeStage = document.createElement('div');
            codeStage.className = 'playground-code-stage';

            const highlightPre = document.createElement('pre');
            highlightPre.className = 'playground-highlight';
            highlightPre.setAttribute('aria-hidden', 'true');

            const highlightCode = document.createElement('code');
            highlightPre.appendChild(highlightCode);

            codeStage.appendChild(highlightPre);

            editorOrder.forEach(function (role) {
                const ta = editors[role].textarea;
                ta.setAttribute('spellcheck', 'false');
                ta.setAttribute('autocomplete', 'off');
                ta.setAttribute('autocapitalize', 'off');
                if (!ta.getAttribute('aria-label')) {
                    ta.setAttribute('aria-label', roleMeta[role].label + ' code editor example ' + playgroundCounter);
                }
                ta.hidden = role !== activeRole;
                codeStage.appendChild(ta);
            });

            editorShell.appendChild(gutter);
            editorShell.appendChild(codeStage);
            editorPane.appendChild(editorBar);
            editorPane.appendChild(editorShell);

            /* Preview pane */
            const previewPane = document.createElement('div');
            previewPane.className = 'playground-pane playground-preview-pane';

            const previewBar = document.createElement('div');
            previewBar.className = 'playground-pane-bar playground-pane-bar-output';

            const previewLabel = document.createElement('span');
            previewLabel.className = 'playground-pane-label';
            previewLabel.textContent = 'LIVE OUTPUT';

            const previewStatus = document.createElement('span');
            previewStatus.className = 'playground-status-pill';
            previewStatus.textContent = 'Ready';

            previewBar.appendChild(previewLabel);
            previewBar.appendChild(previewStatus);

            const previewWrap = document.createElement('div');
            previewWrap.className = 'playground-preview-wrap';

            const previewFrame = document.createElement('iframe');
            previewFrame.className = 'playground-preview-frame';
            previewFrame.setAttribute('sandbox', 'allow-forms');
            previewFrame.setAttribute('title', 'Output preview ' + playgroundCounter);

            const placeholder = document.createElement('div');
            placeholder.className = 'playground-preview-placeholder';

            const placeholderText = document.createElement('p');
            placeholderText.className = 'playground-placeholder-text';
            placeholderText.textContent = 'Loading live preview...';

            const placeholderRunBtn = document.createElement('button');
            placeholderRunBtn.type = 'button';
            placeholderRunBtn.className = 'playground-placeholder-run';
            placeholderRunBtn.textContent = 'Run Example';

            placeholder.appendChild(placeholderText);
            placeholder.appendChild(placeholderRunBtn);

            previewWrap.appendChild(previewFrame);
            previewWrap.appendChild(placeholder);

            const consolePanel = document.createElement('div');
            consolePanel.className = 'playground-console';
            consolePanel.setAttribute('role', 'log');
            consolePanel.setAttribute('aria-live', 'polite');
            consolePanel.hidden = true;

            previewPane.appendChild(previewBar);
            previewPane.appendChild(previewWrap);
            previewPane.appendChild(consolePanel);

            workspace.appendChild(editorPane);
            workspace.appendChild(previewPane);

            playgroundInner.appendChild(workspace);
            playgroundCollapse.appendChild(playgroundInner);

            container.insertBefore(topbar, container.firstChild);
            container.insertBefore(playgroundCollapse, topbar.nextSibling);

            function setPreviewStatus(text, stateClass) {
                previewStatus.textContent = text;
                previewStatus.className = 'playground-status-pill' + (stateClass ? ' ' + stateClass : '');
            }

            function appendConsoleLine(kind, text) {
                consolePanel.hidden = false;
                const line = document.createElement('div');
                line.className = 'playground-console-line' +
                    (kind === 'error' ? ' is-error' : (kind === 'alert' ? ' is-alert' : ''));
                const prefix = kind === 'error' ? '[Error] ' : (kind === 'alert' ? '[Alert] ' : '> ');
                line.textContent = prefix + text;
                consolePanel.appendChild(line);
                if (kind === 'error') {
                    setPreviewStatus('Error', 'is-error');
                }
            }

            function getCodeSignature() {
                const h = editors.html ? editors.html.textarea.value : '';
                const c = editors.css ? editors.css.textarea.value : '';
                const j = editors.js ? editors.js.textarea.value : '';
                return h + '\u0000' + c + '\u0000' + j;
            }

            function updateDirtyIndicators() {
                editorOrder.forEach(function (role) {
                    const isDirty = editors[role].textarea.value !== editors[role].initialValue;
                    if (tabButtons[role]) {
                        tabButtons[role].classList.toggle('is-dirty', isDirty);
                    }
                });
            }

            function syncEditorVisuals() {
                const current = editors[activeRole];
                if (!current) {
                    return;
                }
                hasSyncedEditorVisuals = true;
                const ta = current.textarea;
                const value = ta.value;
                const lineCount = value.split('\n').length;
                const lines = [];
                for (let n = 1; n <= lineCount; n += 1) {
                    lines.push(String(n));
                }
                gutter.textContent = lines.join('\n');

                if (activeRole === 'css') {
                    renderHighlightedCss(highlightCode, value);
                } else if (activeRole === 'js') {
                    renderHighlightedJs(highlightCode, value);
                } else {
                    renderHighlightedHtml(highlightCode, value);
                }

                editorLabel.textContent = roleMeta[activeRole].label + ' CODE (' + roleMeta[activeRole].file + ')';
                highlightPre.scrollTop = ta.scrollTop;
                highlightPre.scrollLeft = ta.scrollLeft;
                gutter.scrollTop = ta.scrollTop;
                updateDirtyIndicators();
            }

            function switchTab(nextRole) {
                if (!editors[nextRole] || nextRole === activeRole) {
                    return;
                }
                activeRole = nextRole;
                editorOrder.forEach(function (role) {
                    const isMatch = role === activeRole;
                    editors[role].textarea.hidden = !isMatch;
                    if (tabButtons[role]) {
                        tabButtons[role].classList.toggle('is-active', isMatch);
                        tabButtons[role].setAttribute('aria-selected', isMatch ? 'true' : 'false');
                    }
                });
                syncEditorVisuals();
            }

            function runPlayground(options) {
                const force = Boolean(options && options.force);
                const silent = Boolean(options && options.silent);
                const sig = getCodeSignature();

                if (!force && hasExecuted && sig === lastRenderedSignature) {
                    placeholder.hidden = true;
                    return;
                }

                const htmlCode = editors.html ? editors.html.textarea.value : '';
                const cssCode = editors.css ? editors.css.textarea.value : '';
                const jsCode = editors.js ? editors.js.textarea.value : '';
                const hasScripts = Boolean(jsCode.trim()) ||
                    /<script\b/i.test(htmlCode) ||
                    /\bon[a-z]+\s*=/i.test(htmlCode);

                hasExecuted = true;
                lastRenderedSignature = sig;
                placeholder.hidden = true;
                consolePanel.textContent = '';
                consolePanel.hidden = true;

                previewFrame.setAttribute(
                    'sandbox',
                    hasScripts ? 'allow-scripts allow-forms' : 'allow-forms'
                );

                previewFrame.srcdoc = buildPreviewDocument({
                    html: htmlCode,
                    css: cssCode,
                    js: jsCode,
                    hasScripts: hasScripts,
                    playgroundId: playgroundId
                });

                setPreviewStatus('Rendered', 'is-rendered');
                if (!silent) {
                    announce('Code executed. Output updated.');
                }
            }

            function ensureAutoRendered() {
                if (!hasExecuted) {
                    runPlayground({ silent: true, force: false });
                }
            }

            function togglePlayground(forceOpen) {
                isPlaygroundOpen = typeof forceOpen === 'boolean' ? forceOpen : !isPlaygroundOpen;
                if (container._g1CloseTimer) {
                    window.clearTimeout(container._g1CloseTimer);
                    container._g1CloseTimer = null;
                }

                playgroundToggleBtn.setAttribute('aria-expanded', String(isPlaygroundOpen));
                playgroundToggleBtn.textContent = isPlaygroundOpen ? 'HIDE CODE \u2191' : 'SHOW CODE \u2193';
                playgroundCollapse.setAttribute('aria-hidden', isPlaygroundOpen ? 'false' : 'true');
                if ('inert' in playgroundCollapse) {
                    playgroundCollapse.inert = !isPlaygroundOpen;
                }

                if (isPlaygroundOpen) {
                    container.classList.remove('is-playground-closing', 'is-playground-collapsed');
                    /* Defer heavy DOM syntax highlighting & iframe srcdoc mount to next frame so open animation starts at 0ms */
                    window.requestAnimationFrame(function () {
                        if (!isPlaygroundOpen) {
                            return;
                        }
                        if (!hasSyncedEditorVisuals) {
                            syncEditorVisuals();
                        }
                        ensureAutoRendered();
                    });
                    return;
                }

                if (prefersReducedMotion) {
                    container.classList.remove('is-playground-closing');
                    container.classList.add('is-playground-collapsed');
                    return;
                }

                container.classList.add('is-playground-closing');
                container._g1CloseTimer = window.setTimeout(function () {
                    container._g1CloseTimer = null;
                    container.classList.remove('is-playground-closing');
                    container.classList.add('is-playground-collapsed');
                }, 105);
            }

            function resetPlayground() {
                editorOrder.forEach(function (role) {
                    editors[role].textarea.value = editors[role].initialValue;
                    editors[role].textarea.scrollTop = 0;
                    editors[role].textarea.scrollLeft = 0;
                });

                const resetTarget = editors[defaultTabAttr] ? defaultTabAttr : editorOrder[0];
                activeRole = resetTarget;
                editorOrder.forEach(function (role) {
                    const isMatch = role === activeRole;
                    editors[role].textarea.hidden = !isMatch;
                    if (tabButtons[role]) {
                        tabButtons[role].classList.toggle('is-active', isMatch);
                        tabButtons[role].setAttribute('aria-selected', isMatch ? 'true' : 'false');
                    }
                });

                consolePanel.textContent = '';
                consolePanel.hidden = true;
                if (isPlaygroundOpen || hasSyncedEditorVisuals) {
                    syncEditorVisuals();
                } else {
                    editorLabel.textContent = roleMeta[activeRole].label + ' CODE (' + roleMeta[activeRole].file + ')';
                    updateDirtyIndicators();
                }

                if (isPlaygroundOpen || hasExecuted) {
                    runPlayground({ force: true, silent: true });
                }
                announce('Playground reset to original code and output.');
            }

            const entryRecord = {
                frame: previewFrame,
                onSandboxMessage: appendConsoleLine,
                refreshTheme: function () {
                    if (hasExecuted) {
                        runPlayground({ force: true, silent: true });
                    }
                }
            };
            playgroundRegistry.set(playgroundId, entryRecord);

            Object.keys(tabButtons).forEach(function (role) {
                tabButtons[role].addEventListener('click', function () {
                    switchTab(role);
                    editors[role].textarea.focus();
                });
            });

            playgroundToggleBtn.addEventListener('click', function () {
                togglePlayground();
            });
            runBtn.addEventListener('click', function () {
                if (!isPlaygroundOpen) {
                    togglePlayground(true);
                }
                runPlayground({ force: true, silent: false });
            });
            placeholderRunBtn.addEventListener('click', function () {
                runPlayground({ force: true, silent: false });
            });
            resetBtn.addEventListener('click', resetPlayground);

            editorOrder.forEach(function (role) {
                const ta = editors[role].textarea;

                ta.addEventListener('input', function () {
                    if (role === activeRole) {
                        syncEditorVisuals();
                    } else {
                        updateDirtyIndicators();
                    }
                    if (hasExecuted) {
                        setPreviewStatus('Pending Run', 'is-dirty');
                    }
                });

                ta.addEventListener('scroll', function () {
                    if (role === activeRole) {
                        highlightPre.scrollTop = ta.scrollTop;
                        highlightPre.scrollLeft = ta.scrollLeft;
                        gutter.scrollTop = ta.scrollTop;
                    }
                });

                ta.addEventListener('keydown', function (event) {
                    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                        event.preventDefault();
                        runPlayground({ force: true, silent: false });
                        return;
                    }

                    if (event.key === 'Escape') {
                        event.preventDefault();
                        ta.blur();
                        return;
                    }

                    if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
                        event.preventDefault();
                        const start = ta.selectionStart;
                        const end = ta.selectionEnd;
                        const value = ta.value;

                        if (event.shiftKey) {
                            const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                            if (value.slice(lineStart, lineStart + 2) === '  ') {
                                ta.value = value.slice(0, lineStart) + value.slice(lineStart + 2);
                                const nextStart = Math.max(lineStart, start - 2);
                                const nextEnd = Math.max(lineStart, end - 2);
                                ta.setSelectionRange(nextStart, nextEnd);
                            }
                        } else {
                            ta.value = value.slice(0, start) + '  ' + value.slice(end);
                            ta.setSelectionRange(start + 2, start + 2);
                        }

                        syncEditorVisuals();
                        if (hasExecuted) {
                            setPreviewStatus('Pending Run', 'is-dirty');
                        }
                    }
                });
            });
        });
    }

    /* ----------------------------------------------------------------------
       7. SYNTAX REFERENCE PANELS (MINIMIZED BY DEFAULT, UNIFIED CODE DESIGN)
       ---------------------------------------------------------------------- */
    let syntaxRefCounter = 0;

    function initSyntaxReferences(rootEl) {
        const scope = rootEl || document;
        const panels = Array.from(scope.querySelectorAll('.static-code-panel.is-syntax-ref')).filter(function (el) {
            return el.dataset.refInitialized !== 'true';
        });
        if (!panels.length) {
            return;
        }

        panels.forEach(function (panel) {
            const labelEl = panel.querySelector('.static-code-label');
            const preEl = panel.querySelector('pre');
            if (!preEl) {
                return;
            }
            panel.dataset.refInitialized = 'true';
            syntaxRefCounter += 1;
            const codeEl = preEl.querySelector('code') || preEl;
            const rawCode = codeEl.textContent || '';
            const labelText = labelEl ? labelEl.textContent.trim() : 'SYNTAX REFERENCE';
            const refBodyId = 'g1-ref-' + syntaxRefCounter;
            const isCssRef = panel.classList.contains('static-code-css') ||
                /\bCSS\b|PSEUDO-CLASS|PSEUDO-ELEMENT|@FONT-FACE|GLOBAL BORDER-BOX/i.test(labelText);
            const isJsRef = /\bJS\b|\bJAVASCRIPT\b/i.test(labelText);
            const isSqlRef = panel.classList.contains('static-code-sql') ||
                /\bSQL\b|POSTGRESQL|PSQL/i.test(labelText);
            const isYamlRef = panel.classList.contains('static-code-yaml') ||
                /\bYAML\b|GITHUB ACTIONS|WORKFLOW/i.test(labelText);
            const isBashRef = panel.classList.contains('static-code-bash') ||
                panel.classList.contains('static-code-git') ||
                /\bBASH\b|\bSHELL\b|\bTERMINAL\b|\bCLI\b|\bGIT\b|GITIGNORE|\bNANO\b/i.test(labelText);

            let isExpanded = false;
            let isHighlighted = false;

            panel.classList.add('is-code-collapsed');

            const topbar = document.createElement('div');
            topbar.className = 'code-ref-topbar';

            const topbarLeft = document.createElement('div');
            topbarLeft.className = 'code-ref-topbar-left';

            const badge = document.createElement('span');
            badge.className = 'playground-mode-badge';
            badge.textContent = labelText;

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'pg-code-toggle-btn code-ref-toggle-btn';
            toggleBtn.textContent = 'SHOW CODE \u2193';
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.setAttribute('aria-controls', refBodyId);

            topbarLeft.appendChild(badge);
            topbar.appendChild(topbarLeft);
            topbar.appendChild(toggleBtn);

            const collapseWrap = document.createElement('div');
            collapseWrap.className = 'code-ref-collapse';
            collapseWrap.id = refBodyId;
            collapseWrap.setAttribute('aria-hidden', 'true');
            if ('inert' in collapseWrap) {
                collapseWrap.inert = true;
            }

            const bodyWrap = document.createElement('div');
            bodyWrap.className = 'code-ref-body';
            bodyWrap.appendChild(preEl);
            collapseWrap.appendChild(bodyWrap);

            if (labelEl) {
                labelEl.remove();
            }
            panel.appendChild(topbar);
            panel.appendChild(collapseWrap);

            toggleBtn.addEventListener('click', function () {
                isExpanded = !isExpanded;
                if (panel._g1CloseTimer) {
                    window.clearTimeout(panel._g1CloseTimer);
                    panel._g1CloseTimer = null;
                }

                toggleBtn.setAttribute('aria-expanded', String(isExpanded));
                toggleBtn.textContent = isExpanded ? 'HIDE CODE \u2191' : 'SHOW CODE \u2193';
                collapseWrap.setAttribute('aria-hidden', isExpanded ? 'false' : 'true');
                if ('inert' in collapseWrap) {
                    collapseWrap.inert = !isExpanded;
                }

                if (isExpanded) {
                    panel.classList.remove('is-code-closing', 'is-code-collapsed');
                    if (!isHighlighted) {
                        isHighlighted = true;
                        window.requestAnimationFrame(function () {
                            if (isCssRef) {
                                renderHighlightedCss(codeEl, rawCode);
                            } else if (isJsRef) {
                                renderHighlightedJs(codeEl, rawCode);
                            } else if (isSqlRef) {
                                renderHighlightedSql(codeEl, rawCode);
                            } else if (isYamlRef) {
                                renderHighlightedYaml(codeEl, rawCode);
                            } else if (isBashRef) {
                                renderHighlightedBash(codeEl, rawCode);
                            } else {
                                renderHighlightedHtml(codeEl, rawCode);
                            }
                        });
                    }
                    return;
                }

                if (prefersReducedMotion) {
                    panel.classList.remove('is-code-closing');
                    panel.classList.add('is-code-collapsed');
                    return;
                }

                panel.classList.add('is-code-closing');
                panel._g1CloseTimer = window.setTimeout(function () {
                    panel._g1CloseTimer = null;
                    panel.classList.remove('is-code-closing');
                    panel.classList.add('is-code-collapsed');
                }, 100);
            });
        });
    }

    /* ----------------------------------------------------------------------
       8. YOUTUBE FACADES & SINGLE-ACTIVE-PLAYER COORDINATION
       ---------------------------------------------------------------------- */
    function initYouTubePlayers() {
        const containers = Array.from(document.querySelectorAll('.video-container'));
        if (!containers.length) {
            return;
        }

        const players = new Map();
        let activePlayerId = null;

        function formatTimestamp(seconds) {
            const total = Number.parseInt(seconds, 10);
            if (Number.isNaN(total) || total <= 0) {
                return '';
            }
            const hrs = Math.floor(total / 3600);
            const mins = Math.floor((total % 3600) / 60);
            const secs = total % 60;
            const secStr = secs < 10 ? '0' + secs : String(secs);
            if (hrs > 0) {
                const minStr = mins < 10 ? '0' + mins : String(mins);
                return hrs + ':' + minStr + ':' + secStr;
            }
            return mins + ':' + secStr;
        }

        function sendCommand(entry, func, args) {
            if (!entry || !entry.iframe || !entry.iframe.contentWindow) {
                return;
            }
            try {
                entry.iframe.contentWindow.postMessage(
                    JSON.stringify({
                        event: 'command',
                        func: func,
                        args: args || []
                    }),
                    '*'
                );
            } catch (err) {
                /* Ignore cross-frame messaging errors if frame navigated away */
            }
        }

        function pauseOtherPlayers(currentId) {
            players.forEach(function (other, otherId) {
                if (otherId !== currentId && other.loaded && other.iframe) {
                    other.isPlaying = false;
                    sendCommand(other, 'pauseVideo', []);
                }
            });
        }

        containers.forEach(function (container, idx) {
            const origIframe = container.querySelector('iframe[src]');
            if (!origIframe) {
                return;
            }

            const rawSrc = origIframe.getAttribute('src') || '';
            let parsedUrl;
            try {
                parsedUrl = new URL(rawSrc, window.location.href);
            } catch (err) {
                return;
            }

            if (!/youtube\.com$|youtube-nocookie\.com$/i.test(parsedUrl.hostname)) {
                return;
            }

            const idMatch = parsedUrl.pathname.match(/\/embed\/([a-zA-Z0-9_-]{6,})/);
            if (!idMatch) {
                return;
            }

            const ytVideoId = idMatch[1];
            const playerId = 'g1-yt-' + (idx + 1);
            const videoTitle = origIframe.getAttribute('title') || 'Video lesson';
            const startParam = parsedUrl.searchParams.get('start');
            const startFormatted = formatTimestamp(startParam);

            const entry = {
                id: playerId,
                container: container,
                videoId: ytVideoId,
                title: videoTitle,
                baseUrl: parsedUrl,
                iframe: null,
                loaded: false,
                isPlaying: false
            };
            players.set(playerId, entry);

            const facade = document.createElement('button');
            facade.type = 'button';
            facade.className = 'yt-facade';
            facade.setAttribute('aria-label', 'Play video: ' + videoTitle);
            facade.setAttribute('data-yt-video-id', ytVideoId);
            if (startParam !== null && startParam !== '') {
                facade.setAttribute('data-yt-start', startParam);
            }

            const thumb = document.createElement('img');
            thumb.className = 'yt-facade-thumb';
            thumb.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(ytVideoId) + '/hqdefault.jpg';
            thumb.alt = '';
            thumb.loading = 'lazy';
            thumb.decoding = 'async';
            thumb.referrerPolicy = 'no-referrer';
            thumb.addEventListener('error', function () {
                thumb.hidden = true;
            });

            const scrim = document.createElement('span');
            scrim.className = 'yt-facade-scrim';
            scrim.setAttribute('aria-hidden', 'true');

            const playIcon = document.createElement('span');
            playIcon.className = 'yt-facade-play';
            playIcon.setAttribute('aria-hidden', 'true');
            const svgNs = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(svgNs, 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('width', '28');
            svg.setAttribute('height', '28');
            svg.setAttribute('fill', 'currentColor');
            const poly = document.createElementNS(svgNs, 'polygon');
            poly.setAttribute('points', '8,5 19,12 8,19');
            svg.appendChild(poly);
            playIcon.appendChild(svg);

            const meta = document.createElement('span');
            meta.className = 'yt-facade-meta';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'yt-facade-title';
            titleSpan.textContent = videoTitle;

            const badgeSpan = document.createElement('span');
            badgeSpan.className = 'yt-facade-badge';
            badgeSpan.textContent = startFormatted
                ? ('Starts at ' + startFormatted + ' \u00B7 Play')
                : 'Click to play';

            meta.appendChild(titleSpan);
            meta.appendChild(badgeSpan);

            facade.appendChild(thumb);
            facade.appendChild(scrim);
            facade.appendChild(playIcon);
            facade.appendChild(meta);

            container.replaceChild(facade, origIframe);

            facade.addEventListener('click', function () {
                activePlayerId = playerId;
                pauseOtherPlayers(playerId);

                const playUrl = new URL(entry.baseUrl.toString());
                playUrl.searchParams.set('autoplay', '1');
                playUrl.searchParams.set('enablejsapi', '1');
                playUrl.searchParams.set('rel', '0');
                playUrl.searchParams.set('playsinline', '1');
                if (window.location.origin && window.location.origin !== 'null') {
                    playUrl.searchParams.set('origin', window.location.origin);
                }

                const iframe = document.createElement('iframe');
                iframe.src = playUrl.toString();
                iframe.title = videoTitle;
                iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
                iframe.allowFullscreen = true;
                iframe.referrerPolicy = 'strict-origin-when-cross-origin';
                iframe.setAttribute('data-yt-player-id', playerId);

                entry.iframe = iframe;
                entry.loaded = true;
                entry.isPlaying = true;

                iframe.addEventListener('load', function () {
                    if (iframe.contentWindow) {
                        try {
                            iframe.contentWindow.postMessage(
                                JSON.stringify({ event: 'listening', id: playerId, channel: 'widget' }),
                                '*'
                            );
                        } catch (err) {
                            /* Ignore */
                        }
                        sendCommand(entry, 'addEventListener', ['onStateChange']);
                    }

                    /* Guard against race when user activated another video while this iframe loaded */
                    if (activePlayerId !== playerId) {
                        entry.isPlaying = false;
                        sendCommand(entry, 'pauseVideo', []);
                    }
                });

                container.replaceChild(iframe, facade);
                iframe.focus({ preventScroll: true });
            });
        });

        /* Coordinate playback state updates from mounted YouTube players */
        window.addEventListener('message', function (event) {
            if (typeof event.data !== 'string' || event.data.charAt(0) !== '{') {
                return;
            }
            let payload;
            try {
                payload = JSON.parse(event.data);
            } catch (err) {
                return;
            }
            if (!payload) {
                return;
            }

            let senderEntry = null;
            players.forEach(function (entry) {
                if (entry.loaded && entry.iframe && event.source === entry.iframe.contentWindow) {
                    senderEntry = entry;
                }
            });

            if (!senderEntry && payload.id && players.has(payload.id)) {
                senderEntry = players.get(payload.id);
            }
            if (!senderEntry) {
                return;
            }

            const playerState = payload.event === 'onStateChange'
                ? payload.info
                : (payload.event === 'infoDelivery' && payload.info ? payload.info.playerState : undefined);

            if (playerState === 1) {
                activePlayerId = senderEntry.id;
                senderEntry.isPlaying = true;
                pauseOtherPlayers(senderEntry.id);
            } else if (playerState === 2 || playerState === 0) {
                senderEntry.isPlaying = false;
            }
        });

        /* Fallback: if user interacts directly with a previously-loaded YouTube iframe, pause other loaded players */
        window.addEventListener('blur', function () {
            window.setTimeout(function () {
                const activeEl = document.activeElement;
                if (!activeEl || activeEl.tagName !== 'IFRAME') {
                    return;
                }
                const pid = activeEl.getAttribute('data-yt-player-id');
                if (pid && players.has(pid) && activePlayerId !== pid) {
                    activePlayerId = pid;
                    const entry = players.get(pid);
                    entry.isPlaying = true;
                    pauseOtherPlayers(pid);
                }
            }, 0);
        });
    }

    function initThemeToggle() {
        const THEME_KEY = 'g1-theme';
        const toggleButtons = document.querySelectorAll('.theme-toggle-btn');

        const moonIconSvg =
            '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
            '</svg>';

        const sunIconSvg =
            '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<circle cx="12" cy="12" r="4"></circle>' +
            '<line x1="12" y1="2" x2="12" y2="5"></line>' +
            '<line x1="12" y1="19" x2="12" y2="22"></line>' +
            '<line x1="4.93" y1="4.93" x2="7.05" y2="7.05"></line>' +
            '<line x1="16.95" y1="16.95" x2="19.07" y2="19.07"></line>' +
            '<line x1="2" y1="12" x2="5" y2="12"></line>' +
            '<line x1="19" y1="12" x2="22" y2="12"></line>' +
            '<line x1="4.93" y1="19.07" x2="7.05" y2="16.95"></line>' +
            '<line x1="16.95" y1="7.05" x2="19.07" y2="4.93"></line>' +
            '</svg>';

        function applyTheme(isDark, shouldAnnounce) {
            if (isDark) {
                document.documentElement.setAttribute('data-theme', 'dark');
            } else {
                document.documentElement.removeAttribute('data-theme');
            }

            toggleButtons.forEach(function (btn) {
                btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
                const nextLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';
                btn.setAttribute('aria-label', nextLabel);
                btn.setAttribute('title', nextLabel);
                btn.innerHTML = isDark ? sunIconSvg : moonIconSvg;
            });

            if (shouldAnnounce) {
                announce(isDark ? 'Dark mode enabled.' : 'Light mode enabled.');
            }
        }

        let initialDark = document.documentElement.getAttribute('data-theme') === 'dark';
        try {
            const savedTheme = window.localStorage.getItem(THEME_KEY);
            if (savedTheme === 'dark') {
                initialDark = true;
            } else if (savedTheme === 'light') {
                initialDark = false;
            }
        } catch (err) {
            /* Ignore storage access errors */
        }

        applyTheme(initialDark, false);

        let activeTransition = null;
        const reducedMotionQuery = window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)')
            : null;

        function commitTheme(nextDark) {
            applyTheme(nextDark, true);
            try {
                window.localStorage.setItem(THEME_KEY, nextDark ? 'dark' : 'light');
            } catch (err) {
                /* Ignore storage access errors */
            }
            window.dispatchEvent(new CustomEvent('g1-theme-change', { detail: { dark: nextDark } }));
        }

        function clearTransitionClasses() {
            document.documentElement.classList.remove(
                'theme-anim-to-dark',
                'theme-anim-to-light',
                'theme-snap-freeze'
            );
        }

        function runFallbackCurtain(nextDark) {
            const existingCurtain = document.querySelector('.theme-rise-curtain');
            if (existingCurtain) {
                existingCurtain.remove();
            }

            const curtain = document.createElement('div');
            curtain.className = 'theme-rise-curtain ' + (nextDark ? 'is-to-dark' : 'is-to-light');
            curtain.setAttribute('aria-hidden', 'true');
            document.body.appendChild(curtain);

            window.setTimeout(function () {
                commitTheme(nextDark);
            }, 340);

            const cleanup = function () {
                if (curtain.parentNode) {
                    curtain.parentNode.removeChild(curtain);
                }
            };
            curtain.addEventListener('animationend', cleanup, { once: true });
            window.setTimeout(cleanup, 800);
        }

        toggleButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const nextDark = document.documentElement.getAttribute('data-theme') !== 'dark';
                const isReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);

                if (isReduced) {
                    clearTransitionClasses();
                    commitTheme(nextDark);
                    return;
                }

                if (typeof document.startViewTransition === 'function') {
                    if (activeTransition && typeof activeTransition.skipTransition === 'function') {
                        activeTransition.skipTransition();
                    }
                    clearTransitionClasses();
                    document.documentElement.classList.add(
                        'theme-snap-freeze',
                        nextDark ? 'theme-anim-to-dark' : 'theme-anim-to-light'
                    );

                    try {
                        const transition = document.startViewTransition(function () {
                            commitTheme(nextDark);
                        });
                        activeTransition = transition;
                        if (transition && transition.finished && typeof transition.finished.finally === 'function') {
                            transition.finished.finally(function () {
                                if (activeTransition === transition) {
                                    activeTransition = null;
                                }
                                clearTransitionClasses();
                            });
                        } else {
                            window.setTimeout(clearTransitionClasses, 750);
                        }
                    } catch (err) {
                        clearTransitionClasses();
                        commitTheme(nextDark);
                    }
                    return;
                }

                runFallbackCurtain(nextDark);
            });
        });
    }

    /* ----------------------------------------------------------------------
       9. COMBINE EXTERNAL REVIEW SECTIONS INTO WEBRESPO.HTML
       ---------------------------------------------------------------------- */
    let reviewIncludesPromise = null;

    function initExternalReviewIncludes() {
        const mounts = Array.from(document.querySelectorAll('[data-review-include]'));
        if (!mounts.length || typeof window.fetch !== 'function' || typeof window.DOMParser !== 'function') {
            return null;
        }

        const sourceCache = new Map();

        function fetchDocument(url) {
            if (!sourceCache.has(url)) {
                const resolvedUrl = new URL(url, window.location.href).href;
                sourceCache.set(
                    url,
                    window.fetch(resolvedUrl, { cache: 'no-cache' }).then(function (response) {
                        if (!response.ok) {
                            throw new Error('Failed to load ' + url);
                        }
                        return response.text();
                    }).then(function (html) {
                        return new window.DOMParser().parseFromString(html, 'text/html');
                    })
                );
            }
            return sourceCache.get(url);
        }

        const tasks = mounts.map(function (mountEl) {
            const spec = (mountEl.getAttribute('data-review-include') || '').trim();
            const spaceIdx = spec.indexOf(' ');
            if (spaceIdx === -1) {
                return Promise.resolve();
            }
            const sourceUrl = spec.slice(0, spaceIdx).trim();
            const selector = spec.slice(spaceIdx + 1).trim();

            return fetchDocument(sourceUrl).then(function (doc) {
                const sourceSection = doc.querySelector(selector);
                if (!sourceSection) {
                    return;
                }

                const loadingNote = mountEl.querySelector('.review-loading-note');
                if (loadingNote) {
                    loadingNote.remove();
                }

                const fragment = document.createDocumentFragment();
                Array.from(sourceSection.children).forEach(function (child) {
                    if (child.tagName === 'H2') {
                        return;
                    }
                    fragment.appendChild(document.importNode(child, true));
                });

                mountEl.appendChild(fragment);
                initCodePlaygrounds(mountEl);
                initSyntaxReferences(mountEl);
                window.dispatchEvent(new CustomEvent('g1-review-loaded', { detail: { container: mountEl } }));
            }).catch(function () {
                const loadingNote = mountEl.querySelector('.review-loading-note');
                if (loadingNote) {
                    loadingNote.innerHTML = 'Open <a href="' + sourceUrl + selector + '">Review Page</a> to view this section.';
                }
            });
        });

        reviewIncludesPromise = Promise.all(tasks).then(function () {
            if (window.location.hash && window.location.hash.length > 1) {
                const targetId = decodeURIComponent(window.location.hash.slice(1));
                const targetEl = document.getElementById(targetId);
                const isInsideMount = targetEl && mounts.some(function (mountEl) {
                    return mountEl.contains(targetEl);
                });
                if (isInsideMount) {
                    window.requestAnimationFrame(function () {
                        targetEl.scrollIntoView({
                            behavior: 'auto',
                            block: 'start'
                        });
                    });
                }
            }
        });

        return reviewIncludesPromise;
    }

    /* ----------------------------------------------------------------------
       10. SMOOTH DIRECTIONAL PAGE & HOME NAVIGATION TRANSITIONS
       ---------------------------------------------------------------------- */
    function initNavigationTransitions() {
        let navBar = document.getElementById('g1-nav-bar');
        if (!navBar) {
            navBar = document.createElement('div');
            navBar.id = 'g1-nav-bar';
            navBar.setAttribute('aria-hidden', 'true');
            document.body.appendChild(navBar);
        }

        function clearNavUi() {
            navBar.classList.remove('is-active');
            document.querySelectorAll('.is-navigating').forEach(function (el) {
                el.classList.remove('is-navigating');
            });
        }

        if (document.documentElement.hasAttribute('data-nav-dir')) {
            window.setTimeout(function () {
                document.documentElement.removeAttribute('data-nav-dir');
            }, 260);
        }

        window.addEventListener('pageshow', clearNavUi);

        document.addEventListener('click', function (event) {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }
            const link = event.target.closest('a[href]');
            if (!link || link.target === '_blank' || link.hasAttribute('download')) {
                return;
            }

            let targetUrl;
            try {
                targetUrl = new URL(link.href, window.location.href);
            } catch (err) {
                return;
            }

            if (targetUrl.origin !== window.location.origin) {
                return;
            }

            const currFile = window.location.pathname.split('/').pop() || 'index.html';
            const nextFile = targetUrl.pathname.split('/').pop() || 'index.html';

            /* Same-page hash link: jump smoothly instead of page-transition */
            if (currFile === nextFile && targetUrl.hash) {
                const targetId = decodeURIComponent(targetUrl.hash.slice(1));
                const targetEl = targetId ? document.getElementById(targetId) : null;
                if (targetEl) {
                    event.preventDefault();
                    smoothJumpTo(targetEl);
                    try {
                        history.pushState(null, '', '#' + targetId);
                    } catch (e) {
                        /* ignore history errors */
                    }
                }
                return;
            }

            if (currFile === nextFile && !targetUrl.hash) {
                return;
            }

            let dir = 'lateral';
            if (nextFile === 'index.html' || link.classList.contains('brand-link') || link.getAttribute('aria-label') === 'Home') {
                dir = 'home';
            } else if (currFile === 'index.html' || link.classList.contains('action-btn') || link.classList.contains('global-area-link')) {
                dir = 'forward';
            }

            try {
                window.sessionStorage.setItem('g1-nav-dir', dir);
            } catch (err) {
                /* ignore storage errors */
            }
            document.documentElement.setAttribute('data-nav-dir', dir);

            if (link.classList.contains('action-btn') || link.classList.contains('icon-btn')) {
                link.classList.add('is-navigating');
            }
            if (!prefersReducedMotion) {
                navBar.classList.remove('is-active');
                void navBar.offsetWidth;
                navBar.classList.add('is-active');
            }
        });
    }

    function initHomeCourseIndex() {
        const indexEl = document.getElementById('home-course-index');
        if (!indexEl) {
            return;
        }
        const toggleButtons = Array.from(
            indexEl.querySelectorAll('.toc-toggle-btn[aria-expanded][aria-controls]')
        );
        toggleButtons.forEach(function (btn) {
            setAccordionState(btn, false, { immediate: true });
        });

        indexEl.addEventListener('click', function (event) {
            const btn = event.target.closest('.toc-toggle-btn[aria-expanded][aria-controls]');
            if (!btn || !indexEl.contains(btn)) {
                return;
            }
            const nextExpanded = btn.getAttribute('aria-expanded') !== 'true';
            setAccordionState(btn, nextExpanded, { immediate: false });
        });
    }

    function safeInit(fn) {
        try {
            fn();
        } catch (err) {
            if (window.console && typeof window.console.error === 'function') {
                window.console.error('[IndevPhase]', err);
            }
        }
    }

    /* Initialize all enhancements */
    safeInit(initThemeToggle);
    safeInit(initGlobalMenu);
    safeInit(initCourseToc);
    safeInit(initHomeCourseIndex);
    safeInit(function () { initCodePlaygrounds(); });
    safeInit(function () { initSyntaxReferences(); });
    safeInit(initYouTubePlayers);
    safeInit(initHardwareLightboxes);
    safeInit(initBackToTop);
    safeInit(initNavigationTransitions);
    safeInit(initExternalReviewIncludes);

    /* Ensure TOC details are closed on load */
    const tocDetails = document.querySelectorAll('.toc-details');
    tocDetails.forEach(function (detail) {
        detail.open = false;
    });
})();