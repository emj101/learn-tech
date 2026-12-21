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

    function prepareAccordionPanel(panel) {
        if (!panel) {
            return null;
        }
        if (!panel.dataset.accordionReady) {
            const inner = document.createElement('div');
            inner.className = 'accordion-inner';
            while (panel.firstChild) {
                inner.appendChild(panel.firstChild);
            }
            panel.appendChild(inner);
            panel.removeAttribute('hidden');
            panel.dataset.accordionReady = 'true';
        }
        return panel;
    }

    function setAccordionState(btn, expanded) {
        if (!btn) {
            return;
        }
        const targetId = btn.getAttribute('aria-controls');
        const panel = targetId ? document.getElementById(targetId) : null;
        btn.setAttribute('aria-expanded', String(expanded));
        if (panel) {
            const isTocPanel = panel.classList.contains('toc-level-panel') ||
                panel.classList.contains('toc-cat-panel');

            if (isTocPanel) {
                if (expanded) {
                    panel.removeAttribute('hidden');
                } else {
                    panel.setAttribute('hidden', '');
                }
                panel.setAttribute('data-open', expanded ? 'true' : 'false');
                panel.setAttribute('aria-hidden', expanded ? 'false' : 'true');
                if ('inert' in panel) {
                    panel.inert = !expanded;
                }
                return;
            }

            if (!expanded && !panel.dataset.accordionReady) {
                panel.setAttribute('hidden', '');
                panel.setAttribute('aria-hidden', 'true');
                if ('inert' in panel) {
                    panel.inert = true;
                }
                return;
            }
            const needsInitialOpenTransition = expanded && !panel.dataset.accordionReady;
            prepareAccordionPanel(panel);
            if (needsInitialOpenTransition) {
                panel.setAttribute('data-open', 'false');
                void panel.offsetHeight;
            }
            panel.setAttribute('data-open', expanded ? 'true' : 'false');
            panel.setAttribute('aria-hidden', expanded ? 'false' : 'true');
            if ('inert' in panel) {
                panel.inert = !expanded;
            }
        }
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

    let activeHighlightTimer = null;
    let activeHighlightedEl = null;

    function highlightAnchorTarget(targetEl) {
        if (!targetEl) {
            return;
        }
        if (activeHighlightTimer) {
            window.clearTimeout(activeHighlightTimer);
            activeHighlightTimer = null;
        }
        if (activeHighlightedEl && activeHighlightedEl !== targetEl) {
            activeHighlightedEl.classList.remove('is-anchor-highlighted');
        }
        targetEl.classList.remove('is-anchor-highlighted');
        void targetEl.offsetWidth;
        targetEl.classList.add('is-anchor-highlighted');
        activeHighlightedEl = targetEl;
        activeHighlightTimer = window.setTimeout(function () {
            targetEl.classList.remove('is-anchor-highlighted');
            if (activeHighlightedEl === targetEl) {
                activeHighlightedEl = null;
            }
            activeHighlightTimer = null;
        }, 2000);
    }

    function scrollToTargetId(targetId, options) {
        if (!targetId) {
            return false;
        }
        const targetEl = document.getElementById(targetId);
        if (!targetEl) {
            return false;
        }

        const header = document.querySelector('.site-header');
        const headerHeight = header ? header.getBoundingClientRect().height : 0;
        const subNav = document.querySelector('.sub-nav-bar');
        const subNavHeight = (subNav && window.getComputedStyle(subNav).position === 'sticky')
            ? subNav.getBoundingClientRect().height
            : 0;
        const offset = Math.round(headerHeight + subNavHeight) + 16;
        const targetTop = Math.max(0, window.scrollY + targetEl.getBoundingClientRect().top - offset);
        const distance = Math.abs(targetTop - window.scrollY);
        const instant = Boolean((options && options.instant) || prefersReducedMotion || distance > 3500);

        window.scrollTo({
            top: targetTop,
            behavior: instant ? 'instant' : 'smooth'
        });

        highlightAnchorTarget(targetEl);

        if (options && options.pushHistory) {
            try {
                history.pushState(null, '', '#' + encodeURIComponent(targetId));
            } catch (e) {
                /* ignore history errors */
            }
        }
        return true;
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
            setAccordionState(btn, false);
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
                if (linkPath === currPath && document.getElementById(targetId)) {
                    event.preventDefault();
                    window.setTimeout(function () {
                        scrollToTargetId(targetId, { pushHistory: true });
                    }, 20);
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

        /* Collapse all panels on initial load with smooth grid-row accordion wrapper */
        if (isThreeLevelAccordion) {
            toggleButtons.forEach(function (btn) {
                setAccordionState(btn, false);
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
        filterInput.placeholder = 'Filter topics (e.g., ARIA, flexbox, grid, meta)...';

        const toggleAllBtn = document.createElement('button');
        toggleAllBtn.type = 'button';
        toggleAllBtn.className = 'toc-toggle-all-btn';

        const statusText = document.createElement('span');
        statusText.className = 'toc-filter-status';
        statusText.setAttribute('aria-live', 'polite');

        function setPanelState(btn, expanded) {
            setAccordionState(btn, expanded);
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

        if (isThreeLevelAccordion) {
            toc.addEventListener('click', function (event) {
                const btn = event.target.closest('.toc-toggle-btn[aria-expanded][aria-controls]');
                if (!btn || !toc.contains(btn)) {
                    return;
                }
                const nextExpanded = btn.getAttribute('aria-expanded') !== 'true';
                setPanelState(btn, nextExpanded);
                updateToggleButtonLabel();
            });
        } else {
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
                    setPanelState(btn, shouldOpen);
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
                        setPanelState(btn, false);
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
                            setPanelState(catBtn, catHasMatch);
                        }
                        if (catHasMatch) {
                            mainHasMatch = true;
                        }
                    });

                    mainItem.classList.toggle('is-hidden', !mainHasMatch);
                    if (mainBtn) {
                        setPanelState(mainBtn, mainHasMatch);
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
        }

        /* Pinpoint anchoring for TOC links (.toc-part-jump, .toc-theory-link, .toc-question-list a) */
        toc.addEventListener('click', function (event) {
            const link = event.target.closest('a[href^="#"]');
            if (!link || !toc.contains(link)) {
                return;
            }
            const rawHash = link.getAttribute('href') || '';
            const targetId = decodeURIComponent(rawHash.slice(1));
            if (targetId && document.getElementById(targetId)) {
                event.preventDefault();
                scrollToTargetId(targetId, { pushHistory: true });
            }
        });
    }

    /* ----------------------------------------------------------------------
       3. IMAGE LIGHTBOX FOCUS MANAGEMENT (TITLE & CLOSE BUTTON ONLY)
       ---------------------------------------------------------------------- */
    function initHardwareLightboxes() {
        const modals = Array.from(document.querySelectorAll('.modal-popover[popover]'));
        if (!modals.length || typeof modals[0].showPopover !== 'function') {
            return;
        }

        let lastTrigger = null;

        document.addEventListener('click', function (event) {
            const trigger = event.target.closest('.preview-trigger[popovertarget]');
            if (trigger) {
                lastTrigger = trigger;
            }
        });

        modals.forEach(function (modal) {
            modal.addEventListener('toggle', function (event) {
                if (event.newState === 'open') {
                    const closeBtn = modal.querySelector('.close-btn');
                    if (closeBtn) {
                        closeBtn.focus();
                    }
                } else if (lastTrigger) {
                    lastTrigger.focus();
                }
            });
        });
    }

    /* ----------------------------------------------------------------------
       5. LEFT-SIDE "BACK TO VIDEO" BUTTON (REPLACES BACK TO TOC)
       ---------------------------------------------------------------------- */
    function createBackToVideoController() {
        let activeEntry = null;
        let isPlaying = false;
        let btn = null;
        let textSpan = null;

        function ensureButton() {
            if (btn) {
                return;
            }
            btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'back-to-video-btn';
            btn.setAttribute('aria-label', 'Scroll back to playing video');
            btn.tabIndex = -1;
            btn.setAttribute('aria-hidden', 'true');

            const dot = document.createElement('span');
            dot.className = 'btv-dot';
            dot.setAttribute('aria-hidden', 'true');

            const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            iconSvg.setAttribute('viewBox', '0 0 24 24');
            iconSvg.setAttribute('width', '15');
            iconSvg.setAttribute('height', '15');
            iconSvg.setAttribute('fill', 'currentColor');
            iconSvg.setAttribute('aria-hidden', 'true');
            const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
            poly.setAttribute('points', '7,5 19,12 7,19');
            iconSvg.appendChild(poly);

            textSpan = document.createElement('span');
            textSpan.className = 'btv-text';
            textSpan.textContent = 'Back to Video';

            btn.appendChild(dot);
            btn.appendChild(iconSvg);
            btn.appendChild(textSpan);

            btn.addEventListener('click', function () {
                if (!activeEntry || !activeEntry.container) {
                    return;
                }
                const target = activeEntry.container;
                target.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth',
                    block: 'center'
                });
                highlightAnchorTarget(target);
                if (activeEntry.iframe) {
                    activeEntry.iframe.focus({ preventScroll: true });
                }
            });

            document.body.appendChild(btn);
            window.addEventListener('scroll', updateVisibility, { passive: true });
            window.addEventListener('resize', updateVisibility, { passive: true });
        }

        function isContainerInViewport(el) {
            if (!el) {
                return false;
            }
            const rect = el.getBoundingClientRect();
            const vh = window.innerHeight || document.documentElement.clientHeight;
            const visibleH = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
            return rect.height > 0 && visibleH >= Math.min(120, rect.height * 0.4);
        }

        function updateVisibility() {
            if (!btn) {
                return;
            }
            const shouldShow = Boolean(activeEntry && activeEntry.container && !isContainerInViewport(activeEntry.container));
            btn.classList.toggle('is-visible', shouldShow);
            btn.classList.toggle('is-playing', isPlaying);
            btn.tabIndex = shouldShow ? 0 : -1;
            btn.setAttribute('aria-hidden', String(!shouldShow));
            if (activeEntry && textSpan) {
                textSpan.textContent = isPlaying ? 'Back to Playing Video' : 'Back to Video';
                btn.title = (isPlaying ? 'Return to playing video: ' : 'Return to video: ') + (activeEntry.title || 'YouTube Video');
            }
        }

        return {
            setActive: function (entry, playing) {
                if (!entry || !entry.container) {
                    return;
                }
                ensureButton();
                activeEntry = entry;
                isPlaying = Boolean(playing);
                updateVisibility();
            },
            setPlaying: function (entry, playing) {
                if (!entry || !activeEntry || activeEntry.id !== entry.id) {
                    return;
                }
                isPlaying = Boolean(playing);
                updateVisibility();
            }
        };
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
        let standaloneAfterColon = false;

        function isStandaloneDeclarationLine(pos) {
            let lineStart = pos;
            while (lineStart > 0 && source[lineStart - 1] !== '\n') {
                lineStart -= 1;
            }
            let lineEnd = source.indexOf('\n', pos);
            if (lineEnd === -1) {
                lineEnd = len;
            }
            const segment = source.slice(lineStart, lineEnd);
            return segment.indexOf('{') === -1 && segment.indexOf(':') !== -1;
        }

        while (i < len) {
            const ch = source[i];

            if (ch === '\n') {
                standaloneAfterColon = false;
                let end = i + 1;
                while (end < len && /\s/.test(source[end])) {
                    if (source[end] === '\n') {
                        standaloneAfterColon = false;
                    }
                    end += 1;
                }
                appendToken(codeEl, '', source.slice(i, end));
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
                standaloneAfterColon = false;
                appendToken(codeEl, 'tok-bracket', '{');
                i += 1;
                continue;
            }

            if (ch === '}') {
                braceDepth = Math.max(0, braceDepth - 1);
                standaloneAfterColon = false;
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
                if (braceDepth > 0 || standaloneAfterColon) {
                    appendToken(codeEl, 'tok-num', source.slice(i, end));
                } else {
                    appendToken(codeEl, 'tok-tag', source.slice(i, end));
                }
                i = end;
                continue;
            }

            if (/\s/.test(ch)) {
                let end = i + 1;
                while (end < len && ch !== '\n' && /[ \t\r]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, '', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === ':' || ch === ';' || ch === '(' || ch === ')' || ch === ',') {
                if (ch === ':' && braceDepth === 0 && isStandaloneDeclarationLine(i)) {
                    standaloneAfterColon = true;
                } else if (ch === ';') {
                    standaloneAfterColon = false;
                }
                appendToken(codeEl, 'tok-bracket', ch);
                i += 1;
                continue;
            }

            if ((braceDepth > 0 || standaloneAfterColon) && /[-+]?\d/.test(ch)) {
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
                let look = end;
                while (look < len && (source[look] === ' ' || source[look] === '\t')) {
                    look += 1;
                }
                if (braceDepth > 0) {
                    if (source[look] === ':') {
                        appendToken(codeEl, 'tok-prop', word);
                    } else if (source[look] === '(') {
                        appendToken(codeEl, 'tok-fn', word);
                    } else {
                        appendToken(codeEl, 'tok-val', word);
                    }
                } else if (isStandaloneDeclarationLine(i)) {
                    if (!standaloneAfterColon && source[look] === ':') {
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

    function renderHighlightedPython(codeEl, source) {
        const keywords = new Set([
            'and', 'as', 'assert', 'async', 'await', 'break', 'case', 'class',
            'continue', 'def', 'del', 'elif', 'else', 'except', 'False', 'finally',
            'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match',
            'None', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'True',
            'try', 'while', 'with', 'yield'
        ]);
        const builtins = new Set([
            'abs', 'all', 'any', 'bool', 'dict', 'enumerate', 'filter', 'float',
            'getattr', 'hasattr', 'delattr', 'setattr', 'input', 'int', 'isinstance',
            'issubclass', 'iter', 'len', 'list', 'map', 'max', 'min', 'next',
            'object', 'open', 'print', 'range', 'repr', 'reversed', 'round', 'set',
            'slice', 'sorted', 'str', 'sum', 'super', 'tuple', 'type', 'zip'
        ]);
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];

            if (ch === '#') {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-comment', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '@' && (i === 0 || source[i - 1] === '\n' || source[i - 1] === ' ')) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_.]/.test(source[end])) {
                    end += 1;
                }
                if (end > i + 1) {
                    appendToken(codeEl, 'tok-kw', source.slice(i, end));
                    i = end;
                    continue;
                }
            }

            if ((ch === 'f' || ch === 'r' || ch === 'b' || ch === 'F' || ch === 'R' || ch === 'B') &&
                (source[i + 1] === '"' || source[i + 1] === "'")) {
                const quote = source[i + 1];
                const isTriple = source[i + 2] === quote && source[i + 3] === quote;
                let end = i + (isTriple ? 4 : 2);
                if (isTriple) {
                    const closeIdx = source.indexOf(quote.repeat(3), end);
                    end = closeIdx === -1 ? len : closeIdx + 3;
                } else {
                    while (end < len && source[end] !== quote && source[end] !== '\n') {
                        end += (source[end] === '\\' && end + 1 < len) ? 2 : 1;
                    }
                    if (end < len && source[end] === quote) {
                        end += 1;
                    }
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '"' || ch === "'") {
                const quote = ch;
                const isTriple = source[i + 1] === quote && source[i + 2] === quote;
                let end = i + (isTriple ? 3 : 1);
                if (isTriple) {
                    const closeIdx = source.indexOf(quote.repeat(3), end);
                    end = closeIdx === -1 ? len : closeIdx + 3;
                } else {
                    while (end < len && source[end] !== quote && source[end] !== '\n') {
                        end += (source[end] === '\\' && end + 1 < len) ? 2 : 1;
                    }
                    if (end < len && source[end] === quote) {
                        end += 1;
                    }
                }
                appendToken(codeEl, 'tok-val', source.slice(i, end));
                i = end;
                continue;
            }

            if (/\d/.test(ch)) {
                let end = i + 1;
                while (end < len && /[0-9._xXbBoOa-fA-FjJ]/.test(source[end])) {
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
                if (keywords.has(word)) {
                    appendToken(codeEl, 'tok-kw', word);
                } else if (builtins.has(word) && source[end] === '(') {
                    appendToken(codeEl, 'tok-fn', word);
                } else if (source[end] === '(') {
                    appendToken(codeEl, 'tok-fn', word);
                } else {
                    appendToken(codeEl, 'tok-attr', word);
                }
                i = end;
                continue;
            }

            if (/[{}()[\]:,.]/.test(ch)) {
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
            'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
            'DELETE', 'CREATE', 'ALTER', 'DROP', 'TABLE', 'DATABASE', 'INDEX', 'VIEW',
            'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON', 'USING',
            'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'LIKE', 'ILIKE', 'BETWEEN',
            'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'DISTINCT', 'ASC', 'DESC',
            'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'UNIQUE', 'CHECK', 'DEFAULT',
            'CONSTRAINT', 'CASCADE', 'RESTRICT', 'SERIAL', 'BIGSERIAL', 'INT', 'INTEGER',
            'BIGINT', 'SMALLINT', 'NUMERIC', 'DECIMAL', 'REAL', 'DOUBLE', 'PRECISION',
            'VARCHAR', 'CHAR', 'TEXT', 'BOOLEAN', 'BOOL', 'DATE', 'TIME', 'TIMESTAMP',
            'TRUE', 'FALSE', 'IF', 'EXISTS', 'ADD', 'COLUMN', 'RENAME', 'TO', 'RETURNING',
            'BEGIN', 'COMMIT', 'ROLLBACK', 'GRANT', 'REVOKE', 'UNION', 'ALL', 'CASE',
            'WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX'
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

            if ((ch === '\\' && (i === 0 || source[i - 1] === '\n'))) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_?+]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-fn', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === "'" || ch === '"') {
                const quote = ch;
                let end = i + 1;
                while (end < len) {
                    if (source[end] === quote && source[end + 1] === quote) {
                        end += 2;
                    } else if (source[end] === '\\' && end + 1 < len) {
                        end += 2;
                    } else if (source[end] === quote) {
                        end += 1;
                        break;
                    } else {
                        end += 1;
                    }
                }
                appendToken(codeEl, quote === "'" ? 'tok-val' : 'tok-attr', source.slice(i, end));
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

            if (/[();,.]/.test(ch)) {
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
        const commands = new Set([
            'git', 'gh', 'psql', 'bash', 'sh', 'zsh', 'cd', 'ls', 'pwd', 'mkdir',
            'rmdir', 'rm', 'cp', 'mv', 'touch', 'cat', 'echo', 'printf', 'grep',
            'find', 'head', 'tail', 'wc', 'sort', 'chmod', 'chown', 'export', 'source',
            'sudo', 'apt', 'brew', 'npm', 'npx', 'node', 'code', 'nano', 'vim',
            'curl', 'ssh', 'ssh-keygen', 'man', 'which', 'clear', 'exit', 'setxkbmap',
            'localectl', 'pg_isready', 'createdb', 'dropdb', 'for', 'in', 'do', 'done',
            'if', 'then', 'else', 'fi', 'while', 'function', 'return', 'local'
        ]);
        codeEl.textContent = '';
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];
            const atLineStart = i === 0 || source[i - 1] === '\n';

            if (atLineStart && (source.startsWith('<<<<<<<', i) || source.startsWith('=======', i) || source.startsWith('>>>>>>>', i))) {
                const nl = source.indexOf('\n', i);
                const end = nl === -1 ? len : nl;
                appendToken(codeEl, 'tok-kw', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '#' && (atLineStart || /\s/.test(source[i - 1] || ''))) {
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

            if (ch === '$' && /[a-zA-Z_{(@]/.test(source[i + 1] || '')) {
                let end = i + 1;
                if (source[end] === '{' || source[end] === '(') {
                    const close = source[end] === '{' ? '}' : ')';
                    while (end < len && source[end] !== close && source[end] !== '\n') {
                        end += 1;
                    }
                    if (source[end] === close) {
                        end += 1;
                    }
                } else {
                    while (end < len && /[a-zA-Z0-9_]/.test(source[end])) {
                        end += 1;
                    }
                }
                appendToken(codeEl, 'tok-attr', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '-' && (atLineStart || /\s/.test(source[i - 1] || '')) && /[a-zA-Z-]/.test(source[i + 1] || '')) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_-]/.test(source[end])) {
                    end += 1;
                }
                appendToken(codeEl, 'tok-tag', source.slice(i, end));
                i = end;
                continue;
            }

            if (/[a-zA-Z_]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_.-]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (commands.has(word)) {
                    appendToken(codeEl, 'tok-kw', word);
                } else if (source[end] === '=') {
                    appendToken(codeEl, 'tok-attr', word);
                } else {
                    appendToken(codeEl, '', word);
                }
                i = end;
                continue;
            }

            if (/[|&;(){}[\]]/.test(ch)) {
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
        let i = 0;
        const len = source.length;

        while (i < len) {
            const ch = source[i];
            const atLineStart = i === 0 || source[i - 1] === '\n';

            if (ch === '#' && (atLineStart || /\s/.test(source[i - 1] || ''))) {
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

            if (ch === '$' && source[i + 1] === '{' && source[i + 2] === '{') {
                const closeIdx = source.indexOf('}}', i + 3);
                const end = closeIdx === -1 ? len : closeIdx + 2;
                appendToken(codeEl, 'tok-fn', source.slice(i, end));
                i = end;
                continue;
            }

            if (ch === '-' && (atLineStart || /\s/.test(source[i - 1] || '')) && (source[i + 1] === ' ' || source[i + 1] === '\n')) {
                appendToken(codeEl, 'tok-bracket', '-');
                i += 1;
                continue;
            }

            if (/[a-zA-Z0-9_-]/.test(ch)) {
                let end = i + 1;
                while (end < len && /[a-zA-Z0-9_.-]/.test(source[end])) {
                    end += 1;
                }
                const word = source.slice(i, end);
                if (source[end] === ':' && (end + 1 >= len || /\s/.test(source[end + 1]))) {
                    appendToken(codeEl, 'tok-kw', word);
                    appendToken(codeEl, 'tok-bracket', ':');
                    i = end + 1;
                } else if (/^(true|false|null|yes|no|on|off)$/i.test(word)) {
                    appendToken(codeEl, 'tok-num', word);
                    i = end;
                } else if (/^\d+(\.\d+)?$/.test(word)) {
                    appendToken(codeEl, 'tok-num', word);
                    i = end;
                } else {
                    appendToken(codeEl, 'tok-val', word);
                    i = end;
                }
                continue;
            }

            if (/[[\]{}:,]/.test(ch)) {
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
              'html, body { background: #131822; color: #e6ecf5; color-scheme: dark; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }\n' +
              'body { margin: 0; padding: 14px; overflow-wrap: break-word; }\n' +
              'a { color: #7dd3fc; }\n' +
              'img, video, audio, iframe, svg { max-width: 100%; }\n' +
              'img, video { height: auto; }\n' +
              'table { border-collapse: collapse; margin: 0.4rem 0; }\n' +
              'th, td { border: 1px solid #2d3544; padding: 0.4rem 0.65rem; text-align: left; }\n' +
              'caption { font-weight: 700; margin-bottom: 0.35rem; text-align: left; color: #f8fafc; }\n' +
              'fieldset { border: 1px solid #2d3544; border-radius: 4px; padding: 0.65rem 0.85rem; margin: 0 0 0.75rem 0; }\n' +
              'legend { font-weight: 600; padding: 0 0.35rem; color: #f8fafc; }\n' +
              'pre { background: #1c212b; color: #e6ecf5; padding: 0.65rem; border-radius: 4px; overflow-x: auto; }\n' +
              'blockquote { border-left: 3px solid #3b465b; margin: 0.5rem 0; padding-left: 0.85rem; color: #cbd5e1; }\n' +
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

    function initCodePlaygrounds() {
        const playgrounds = Array.from(document.querySelectorAll('.code-playground'));
        if (!playgrounds.length) {
            return;
        }

        const roleMeta = {
            html: { label: 'HTML', file: 'index.html' },
            css: { label: 'CSS', file: 'styles.css' },
            js: { label: 'JS', file: 'script.js' },
            python: { label: 'PYTHON', file: 'main.py' },
            sql: { label: 'SQL', file: 'query.sql' }
        };

        function loadExternalScript(src) {
            return new Promise(function (resolve, reject) {
                const existing = document.querySelector('script[src="' + src + '"]');
                if (existing) {
                    if (existing.getAttribute('data-loaded') === 'true') {
                        resolve();
                        return;
                    }
                    existing.addEventListener('load', resolve, { once: true });
                    existing.addEventListener('error', function () { reject(new Error('Failed to load ' + src)); }, { once: true });
                    return;
                }
                const s = document.createElement('script');
                s.src = src;
                s.async = true;
                s.addEventListener('load', function () {
                    s.setAttribute('data-loaded', 'true');
                    resolve();
                }, { once: true });
                s.addEventListener('error', function () { reject(new Error('Failed to load ' + src)); }, { once: true });
                document.head.appendChild(s);
            });
        }

        function ensurePyodide() {
            if (!window.__g1PyodidePromise) {
                window.__g1PyodidePromise = loadExternalScript('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js')
                    .then(function () {
                        return window.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
                    })
                    .catch(function (err) {
                        window.__g1PyodidePromise = null;
                        throw err;
                    });
            }
            return window.__g1PyodidePromise;
        }

        function ensureSqlJs() {
            if (!window.__g1SqlJsPromise) {
                window.__g1SqlJsPromise = loadExternalScript('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js')
                    .then(function () {
                        return window.initSqlJs({
                            locateFile: function (file) {
                                return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/' + file;
                            }
                        });
                    })
                    .catch(function (err) {
                        window.__g1SqlJsPromise = null;
                        throw err;
                    });
            }
            return window.__g1SqlJsPromise;
        }

        function normalizeSqlForSqlite(rawSql) {
            const notes = [];
            const lines = rawSql.split('\n').filter(function (ln) {
                const t = ln.trim();
                if (/^psql\s+/i.test(t) || /^\\(c|l|dt|d|q|du|conninfo)\b/i.test(t) || /^CREATE\s+DATABASE\b/i.test(t) || /^DROP\s+DATABASE\b/i.test(t) || /^USE\s+/i.test(t)) {
                    notes.push('Skipped psql/server command: ' + t);
                    return false;
                }
                return true;
            });
            let sql = lines.join('\n');
            sql = sql.replace(/\bSERIAL\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
            sql = sql.replace(/\bSERIAL\b/gi, 'INTEGER');
            sql = sql.replace(/\bBIGSERIAL\b/gi, 'INTEGER');
            sql = sql.replace(/\bILIKE\b/gi, 'LIKE');
            sql = sql.replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP');
            sql = sql.replace(/\bALTER\s+TABLE\s+(\S+)\s+ALTER\s+COLUMN\s+[^\n;]+;/gi, function (m) {
                notes.push('Skipped Postgres-specific ALTER COLUMN: ' + m.trim());
                return '';
            });
            sql = sql.replace(/\bALTER\s+TABLE\s+(\S+)\s+DROP\s+COLUMN\s+/gi, 'ALTER TABLE $1 DROP COLUMN ');
            return { sql: sql.trim(), notes: notes };
        }

        const playgroundRegistry = new Map();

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

        playgrounds.forEach(function (container, idx) {
            const rawTextareas = Array.from(container.querySelectorAll('.playground-textarea'));
            if (!rawTextareas.length) {
                return;
            }

            const playgroundId = 'g1-pg-' + (idx + 1);
            const editors = {};
            const editorOrder = [];

            rawTextareas.forEach(function (ta) {
                const roleAttr = (ta.getAttribute('data-role') || '').trim().toLowerCase();
                const langAttr = (ta.getAttribute('data-lang') || container.getAttribute('data-lang') || 'html').trim().toLowerCase();
                let role = 'html';
                if (roleAttr === 'html' || roleAttr === 'css' || roleAttr === 'js' || roleAttr === 'python' || roleAttr === 'sql') {
                    role = roleAttr;
                } else if (langAttr === 'css' || langAttr === 'js' || langAttr === 'javascript') {
                    role = 'js' === langAttr || langAttr === 'javascript' ? 'js' : 'css';
                } else if (langAttr === 'python' || langAttr === 'py') {
                    role = 'python';
                } else if (langAttr === 'sql' || langAttr === 'postgresql' || langAttr === 'postgres') {
                    role = 'sql';
                }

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
            const isTerminalMode = editorOrder.length === 1 && (activeRole === 'python' || activeRole === 'sql');
            const initialExpectedOutput = container.getAttribute('data-expected-output') || '';
            let isPlaygroundOpen = false;
            let hasExecuted = false;
            let lastRenderedSignature = null;
            let hasSyncedEditorVisuals = false;
            let isMounted = false;
            let entryRecord = null;
            let mountedControls = null;

            /* Minimize entire playground (both code editor and live output) by default */
            container.classList.add('is-playground-collapsed');
            rawTextareas.forEach(function (ta) {
                ta.hidden = true;
            });

            /* Top Toolbar (lightweight initial shell) */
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

            const playgroundCollapse = document.createElement('div');
            playgroundCollapse.className = 'playground-collapse';
            playgroundCollapse.id = playgroundBodyId;
            playgroundCollapse.setAttribute('aria-hidden', 'true');
            if ('inert' in playgroundCollapse) {
                playgroundCollapse.inert = true;
            }

            container.insertBefore(topbar, container.firstChild);
            container.insertBefore(playgroundCollapse, topbar.nextSibling);

            function ensureWorkspaceMounted() {
                if (isMounted) {
                    return mountedControls;
                }
                isMounted = true;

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

                const playgroundInner = document.createElement('div');
                playgroundInner.className = 'playground-collapse-inner';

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
                        ta.setAttribute('aria-label', roleMeta[role].label + ' code editor example ' + (idx + 1));
                    }
                    ta.hidden = role !== activeRole;
                    codeStage.appendChild(ta);
                });

                editorShell.appendChild(gutter);
                editorShell.appendChild(codeStage);
                editorPane.appendChild(editorBar);
                editorPane.appendChild(editorShell);

                const previewPane = document.createElement('div');
                previewPane.className = 'playground-pane playground-preview-pane';

                const previewBar = document.createElement('div');
                previewBar.className = 'playground-pane-bar playground-pane-bar-output';

                const previewLabel = document.createElement('span');
                previewLabel.className = 'playground-pane-label';
                previewLabel.textContent = isTerminalMode
                    ? (activeRole === 'python' ? 'PYTHON OUTPUT' : 'SQL OUTPUT')
                    : 'LIVE OUTPUT';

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
                previewFrame.setAttribute('title', 'Output preview ' + (idx + 1));

                const terminalWrap = document.createElement('div');
                terminalWrap.className = 'playground-terminal-wrap';
                terminalWrap.setAttribute('role', 'region');
                terminalWrap.setAttribute('aria-live', 'polite');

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

                if (isTerminalMode) {
                    previewWrap.appendChild(terminalWrap);
                    previewFrame.hidden = true;
                    placeholder.hidden = true;
                } else {
                    previewWrap.appendChild(previewFrame);
                    previewWrap.appendChild(placeholder);
                }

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
                    } else if (activeRole === 'python') {
                        renderHighlightedPython(highlightCode, value);
                    } else if (activeRole === 'sql') {
                        renderHighlightedSql(highlightCode, value);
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

                function showTerminalText(text, isError, note) {
                    terminalWrap.textContent = '';
                    const pre = document.createElement('pre');
                    pre.className = 'playground-terminal-pre' + (isError ? ' is-error' : '');
                    pre.textContent = text;
                    terminalWrap.appendChild(pre);
                    if (note) {
                        const p = document.createElement('p');
                        p.className = 'playground-terminal-note';
                        p.textContent = note;
                        terminalWrap.appendChild(p);
                    }
                }

                function showInitialTerminalOutput() {
                    if (initialExpectedOutput) {
                        showTerminalText(initialExpectedOutput, false, 'Expected output shown. Click Run to execute live in your browser.');
                        setPreviewStatus('Expected', 'is-rendered');
                    } else {
                        showTerminalText('Click Run (or press Ctrl+Enter) to execute this ' + (activeRole === 'python' ? 'Python' : 'SQL') + ' code live in your browser.', false, '');
                        setPreviewStatus('Ready', '');
                    }
                }

                function runPythonPlayground(code, silent) {
                    if (/\binput\s*\(/.test(code)) {
                        showTerminalText('Interactive input() prompts are skipped in the browser runner. Edit variables directly and click Run.', false, 'Tip: replace input(...) with a test string or number to try it out.');
                        setPreviewStatus('Edit Input', 'is-dirty');
                        return;
                    }
                    setPreviewStatus('Running…', 'is-dirty');
                    if (!window.__g1PyodidePromise) {
                        showTerminalText('Loading Python 3 runtime (first run only)…', false, '');
                    }
                    ensurePyodide().then(function (pyodide) {
                        const outLines = [];
                        const errLines = [];
                        pyodide.setStdout({ batched: function (line) { outLines.push(line); } });
                        pyodide.setStderr({ batched: function (line) { errLines.push(line); } });
                        return pyodide.runPythonAsync(code).then(function () {
                            const out = outLines.join('\n');
                            const err = errLines.join('\n');
                            if (err) {
                                showTerminalText((out ? out + '\n' : '') + err, true, 'Executed with Python 3 (Pyodide).');
                                setPreviewStatus('Error', 'is-error');
                            } else {
                                showTerminalText(out || '(Finished with no printed output)', false, 'Executed live with Python 3.');
                                setPreviewStatus('Executed', 'is-rendered');
                            }
                            if (!silent) {
                                announce('Python code executed.');
                            }
                        }).catch(function (pyErr) {
                            const out = outLines.join('\n');
                            const msg = String(pyErr && pyErr.message ? pyErr.message : pyErr);
                            const lines = msg.trim().split('\n');
                            const compact = lines.length > 6 ? lines.slice(-6).join('\n') : msg.trim();
                            showTerminalText((out ? out + '\n' : '') + compact, true, 'Executed live with Python 3.');
                            setPreviewStatus('Error', 'is-error');
                            if (!silent) {
                                announce('Python code raised an error.');
                            }
                        });
                    }).catch(function () {
                        if (initialExpectedOutput) {
                            showTerminalText(initialExpectedOutput, false, 'Live Python runtime could not be loaded (offline or blocked). Showing verified output.');
                            setPreviewStatus('Expected', 'is-rendered');
                        } else {
                            showTerminalText('Could not load the in-browser Python runtime. Please check your internet connection and try again.', true, '');
                            setPreviewStatus('Offline', 'is-error');
                        }
                    });
                }

                function runSqlPlayground(code, silent) {
                    setPreviewStatus('Running…', 'is-dirty');
                    if (!window.__g1SqlJsPromise) {
                        showTerminalText('Loading SQL engine (first run only)…', false, '');
                    }
                    ensureSqlJs().then(function (SQL) {
                        const db = new SQL.Database();
                        const prep = normalizeSqlForSqlite(code);
                        terminalWrap.textContent = '';
                        if (!prep.sql) {
                            showTerminalText('This block contains psql/server commands only.', false, prep.notes.join(' | '));
                            setPreviewStatus('CLI Only', '');
                            db.close();
                            return;
                        }
                        try {
                            const results = db.exec(prep.sql);
                            if (results.length) {
                                results.forEach(function (res) {
                                    const wrap = document.createElement('div');
                                    wrap.className = 'playground-sql-table-wrap';
                                    const tbl = document.createElement('table');
                                    tbl.className = 'playground-sql-table';
                                    const thead = document.createElement('thead');
                                    const htr = document.createElement('tr');
                                    res.columns.forEach(function (col) {
                                        const th = document.createElement('th');
                                        th.textContent = col;
                                        htr.appendChild(th);
                                    });
                                    thead.appendChild(htr);
                                    tbl.appendChild(thead);
                                    const tbody = document.createElement('tbody');
                                    res.values.forEach(function (row) {
                                        const tr = document.createElement('tr');
                                        row.forEach(function (cell) {
                                            const td = document.createElement('td');
                                            td.textContent = cell === null ? 'NULL' : String(cell);
                                            tr.appendChild(td);
                                        });
                                        tbody.appendChild(tr);
                                    });
                                    tbl.appendChild(tbody);
                                    wrap.appendChild(tbl);
                                    terminalWrap.appendChild(wrap);
                                });
                            } else {
                                const pre = document.createElement('pre');
                                pre.className = 'playground-terminal-pre';
                                const modified = db.getRowsModified();
                                pre.textContent = 'Query executed successfully.' + (modified ? ' (' + modified + ' row(s) affected)' : '');
                                terminalWrap.appendChild(pre);
                            }
                            const noteText = ['Executed live in SQLite (in-memory).'].concat(prep.notes).join(' ');
                            const noteEl = document.createElement('p');
                            noteEl.className = 'playground-terminal-note';
                            noteEl.textContent = noteText;
                            terminalWrap.appendChild(noteEl);
                            setPreviewStatus('Executed', 'is-rendered');
                            if (!silent) {
                                announce('SQL query executed.');
                            }
                        } catch (sqlErr) {
                            const msg = String(sqlErr && sqlErr.message ? sqlErr.message : sqlErr);
                            showTerminalText(msg, true, prep.notes.length ? prep.notes.join(' | ') : 'Note: standalone SELECT/JOIN queries need a CREATE TABLE + INSERT in the same box.');
                            setPreviewStatus('Error', 'is-error');
                        } finally {
                            db.close();
                        }
                    }).catch(function () {
                        if (initialExpectedOutput) {
                            showTerminalText(initialExpectedOutput, false, 'Live SQL engine could not be loaded (offline or blocked). Showing verified output.');
                            setPreviewStatus('Expected', 'is-rendered');
                        } else {
                            showTerminalText('Could not load the in-browser SQL engine. Please check your internet connection and try again.', true, '');
                            setPreviewStatus('Offline', 'is-error');
                        }
                    });
                }

                function runPlayground(options) {
                    const force = Boolean(options && options.force);
                    const silent = Boolean(options && options.silent);
                    const sig = getCodeSignature();

                    if (isTerminalMode) {
                        if (!force && !hasExecuted) {
                            hasExecuted = true;
                            lastRenderedSignature = sig;
                            showInitialTerminalOutput();
                            return;
                        }
                        if (!force && hasExecuted && sig === lastRenderedSignature) {
                            return;
                        }
                        hasExecuted = true;
                        lastRenderedSignature = sig;
                        const codeVal = editors[activeRole].textarea.value;
                        if (activeRole === 'python') {
                            runPythonPlayground(codeVal, silent);
                        } else {
                            runSqlPlayground(codeVal, silent);
                        }
                        return;
                    }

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
                    syncEditorVisuals();
                    if (isTerminalMode) {
                        hasExecuted = true;
                        lastRenderedSignature = getCodeSignature();
                        showInitialTerminalOutput();
                    } else if (isPlaygroundOpen || hasExecuted) {
                        runPlayground({ force: true, silent: true });
                    }
                    announce('Playground reset to original code and output.');
                }

                entryRecord = {
                    frame: previewFrame,
                    onSandboxMessage: appendConsoleLine,
                    refreshTheme: function () {
                        if (!isTerminalMode && hasExecuted) {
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
                            const indentUnit = role === 'python' ? '    ' : '  ';
                            const indentLen = indentUnit.length;

                            if (event.shiftKey) {
                                const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                                const leading = value.slice(lineStart, lineStart + indentLen);
                                const removeLen = leading.startsWith(indentUnit) ? indentLen : (leading.startsWith('  ') ? 2 : 0);
                                if (removeLen) {
                                    ta.value = value.slice(0, lineStart) + value.slice(lineStart + removeLen);
                                    const nextStart = Math.max(lineStart, start - removeLen);
                                    const nextEnd = Math.max(lineStart, end - removeLen);
                                    ta.setSelectionRange(nextStart, nextEnd);
                                }
                            } else {
                                ta.value = value.slice(0, start) + indentUnit + value.slice(end);
                                ta.setSelectionRange(start + indentLen, start + indentLen);
                            }

                            syncEditorVisuals();
                            if (hasExecuted) {
                                setPreviewStatus('Pending Run', 'is-dirty');
                            }
                        }
                    });
                });

                mountedControls = {
                    syncEditorVisuals: syncEditorVisuals,
                    ensureAutoRendered: function () {
                        if (!hasExecuted) {
                            runPlayground({ silent: true, force: false });
                        }
                    }
                };
                return mountedControls;
            }

            function togglePlayground(forceOpen) {
                isPlaygroundOpen = typeof forceOpen === 'boolean' ? forceOpen : !isPlaygroundOpen;
                if (isPlaygroundOpen) {
                    const controls = ensureWorkspaceMounted();
                    if (!hasSyncedEditorVisuals) {
                        controls.syncEditorVisuals();
                    }
                    controls.ensureAutoRendered();
                }

                container.classList.toggle('is-playground-collapsed', !isPlaygroundOpen);
                playgroundToggleBtn.setAttribute('aria-expanded', String(isPlaygroundOpen));
                playgroundToggleBtn.textContent = isPlaygroundOpen ? 'HIDE CODE \u2191' : 'SHOW CODE \u2193';
                playgroundCollapse.setAttribute('aria-hidden', isPlaygroundOpen ? 'false' : 'true');
                if ('inert' in playgroundCollapse) {
                    playgroundCollapse.inert = !isPlaygroundOpen;
                }
            }

            playgroundToggleBtn.addEventListener('click', function () {
                togglePlayground();
            });
        });

        window.addEventListener('g1-theme-change', function () {
            playgroundRegistry.forEach(function (entry) {
                if (typeof entry.refreshTheme === 'function') {
                    entry.refreshTheme();
                }
            });
        });
    }

    /* ----------------------------------------------------------------------
       7. SYNTAX REFERENCE & STATIC CODE PANELS (HIGHLIGHTED IN LIGHT & DARK)
       ---------------------------------------------------------------------- */
    function highlightStaticCodeElement(panel, codeEl, rawCode, labelText) {
        const hasHtmlClass = panel.classList.contains('static-code-html');
        const hasPythonClass = panel.classList.contains('static-code-python') ||
            /\bPYTHON\b|\bPY\b/i.test(labelText);
        const hasSqlClass = panel.classList.contains('static-code-sql') ||
            /\bSQL\b|\bPSQL\b|\bPOSTGRES/i.test(labelText);
        const hasYamlClass = panel.classList.contains('static-code-yaml') ||
            /\bYAML\b|\bYML\b/i.test(labelText);
        const hasBashClass = panel.classList.contains('static-code-bash') ||
            panel.classList.contains('static-code-git') ||
            /\bBASH\b|\bCLI\b|\bTERMINAL\b|\bSHELL\b|\bGITIGNORE\b/i.test(labelText);
        const hasJsClass = panel.classList.contains('static-code-js') ||
            /\bJS\b|\bJAVASCRIPT\b/i.test(labelText);
        const hasCssClass = panel.classList.contains('static-code-css') ||
            /\bCSS\b|PSEUDO-CLASS|PSEUDO-ELEMENT|@FONT-FACE|@PROPERTY|@KEYFRAMES|@MEDIA|GLOBAL BORDER-BOX/i.test(labelText);
        const trimmed = rawCode.trim();

        if (hasHtmlClass) {
            renderHighlightedHtml(codeEl, rawCode);
        } else if (hasPythonClass) {
            renderHighlightedPython(codeEl, rawCode);
        } else if (hasJsClass) {
            renderHighlightedJs(codeEl, rawCode);
        } else if (hasSqlClass) {
            renderHighlightedSql(codeEl, rawCode);
        } else if (hasYamlClass) {
            renderHighlightedYaml(codeEl, rawCode);
        } else if (hasBashClass) {
            renderHighlightedBash(codeEl, rawCode);
        } else if (hasCssClass && !trimmed.startsWith('<')) {
            renderHighlightedCss(codeEl, rawCode);
        } else if (trimmed.startsWith('<')) {
            renderHighlightedHtml(codeEl, rawCode);
        } else if (hasCssClass || /[{};:]/.test(trimmed)) {
            renderHighlightedCss(codeEl, rawCode);
        } else {
            renderHighlightedHtml(codeEl, rawCode);
        }
    }

    function initSyntaxReferences() {
        const plainPanels = Array.from(document.querySelectorAll('.static-code-panel:not(.is-syntax-ref)'));
        plainPanels.forEach(function (panel) {
            const labelEl = panel.querySelector('.static-code-label');
            const preEl = panel.querySelector('pre');
            if (!preEl) {
                return;
            }
            const codeEl = preEl.querySelector('code') || preEl;
            const rawCode = codeEl.textContent || '';
            const labelText = labelEl ? labelEl.textContent.trim() : '';
            highlightStaticCodeElement(panel, codeEl, rawCode, labelText);
        });

        const panels = Array.from(document.querySelectorAll('.static-code-panel.is-syntax-ref'));
        if (!panels.length) {
            return;
        }

        panels.forEach(function (panel, idx) {
            const labelEl = panel.querySelector('.static-code-label');
            const preEl = panel.querySelector('pre');
            if (!preEl) {
                return;
            }
            const codeEl = preEl.querySelector('code') || preEl;
            const rawCode = codeEl.textContent || '';
            const labelText = labelEl ? labelEl.textContent.trim() : 'SYNTAX REFERENCE';
            const refBodyId = 'g1-ref-' + (idx + 1);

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
                if (isExpanded && !isHighlighted) {
                    isHighlighted = true;
                    highlightStaticCodeElement(panel, codeEl, rawCode, labelText);
                }

                panel.classList.toggle('is-code-collapsed', !isExpanded);
                toggleBtn.setAttribute('aria-expanded', String(isExpanded));
                toggleBtn.textContent = isExpanded ? 'HIDE CODE \u2191' : 'SHOW CODE \u2193';
                collapseWrap.setAttribute('aria-hidden', isExpanded ? 'false' : 'true');
                if ('inert' in collapseWrap) {
                    collapseWrap.inert = !isExpanded;
                }
            });
        });
    }

    /* ----------------------------------------------------------------------
       8. YOUTUBE FACADES & SINGLE-ACTIVE-PLAYER COORDINATION
       ---------------------------------------------------------------------- */
    function initYouTubePlayers(backToVideo) {
        const containers = Array.from(document.querySelectorAll('.video-container'));
        if (!containers.length) {
            return;
        }

        const players = new Map();
        let activePlayerId = null;

        function formatTimestamp(seconds, allowZero) {
            const total = Number.parseInt(seconds, 10);
            if (Number.isNaN(total) || total < 0 || (total === 0 && !allowZero)) {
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
            const endParam = parsedUrl.searchParams.get('end');
            const parsedStart = startParam !== null && startParam !== '' ? Number.parseInt(startParam, 10) : NaN;
            const parsedEnd = endParam !== null && endParam !== '' ? Number.parseInt(endParam, 10) : NaN;
            const startSeconds = Number.isNaN(parsedStart) ? 0 : parsedStart;
            const endSeconds = !Number.isNaN(parsedEnd) && parsedEnd > startSeconds ? parsedEnd : null;
            const startFormatted = formatTimestamp(startParam, endSeconds !== null);
            const endFormatted = endSeconds !== null ? formatTimestamp(endSeconds, false) : '';

            const entry = {
                id: playerId,
                container: container,
                videoId: ytVideoId,
                title: videoTitle,
                baseUrl: parsedUrl,
                startSeconds: startSeconds,
                endSeconds: endSeconds,
                stoppedAtEnd: false,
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
            if (endSeconds !== null) {
                facade.setAttribute('data-yt-end', String(endSeconds));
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
            if (endFormatted && startFormatted) {
                badgeSpan.textContent = 'Segment ' + startFormatted + ' \u2013 ' + endFormatted + ' \u00B7 Play';
            } else if (startFormatted) {
                badgeSpan.textContent = 'Starts at ' + startFormatted + ' \u00B7 Play';
            } else {
                badgeSpan.textContent = 'Click to play';
            }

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
                if (backToVideo) {
                    backToVideo.setActive(entry, true);
                }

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

            const currentTime = payload.event === 'infoDelivery' && payload.info && typeof payload.info.currentTime === 'number'
                ? payload.info.currentTime
                : null;

            if (senderEntry.endSeconds !== null && currentTime !== null) {
                if (currentTime < senderEntry.endSeconds - 1) {
                    senderEntry.stoppedAtEnd = false;
                } else if (currentTime >= senderEntry.endSeconds && !senderEntry.stoppedAtEnd && senderEntry.isPlaying) {
                    senderEntry.stoppedAtEnd = true;
                    senderEntry.isPlaying = false;
                    if (backToVideo) {
                        backToVideo.setPlaying(senderEntry, false);
                    }
                    sendCommand(senderEntry, 'pauseVideo', []);
                    announce('Related video segment finished.');
                    return;
                }
            }

            if (playerState === 1) {
                activePlayerId = senderEntry.id;
                senderEntry.isPlaying = true;
                pauseOtherPlayers(senderEntry.id);
                if (backToVideo) {
                    backToVideo.setActive(senderEntry, true);
                }
            } else if (playerState === 2 || playerState === 0) {
                senderEntry.isPlaying = false;
                if (backToVideo) {
                    backToVideo.setPlaying(senderEntry, false);
                }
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
                    if (backToVideo) {
                        backToVideo.setActive(entry, true);
                    }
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
                        if (transition && transition.ready && typeof transition.ready.catch === 'function') {
                            transition.ready.catch(function () {});
                        }
                        if (transition && transition.finished && typeof transition.finished.then === 'function') {
                            transition.finished
                                .then(function () {}, function () {})
                                .then(function () {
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

    function initHeroLanguageCycle() {
        const headingEl = document.getElementById('index-rotating-question');
        if (!headingEl) {
            return;
        }
        const langLabelEl = document.getElementById('index-question-lang');
        const phrases = [
            { lang: 'en', label: 'English', text: 'Ready to Start Learning Now?' },
            { lang: 'fil', label: 'Filipino', text: 'Handa Ka Na Bang Matuto Ngayon?' },
            { lang: 'es', label: 'Español', text: '¿Listo para empezar a aprender ahora?' },
            { lang: 'fr', label: 'Français', text: 'Prêt à commencer à apprendre maintenant ?' },
            { lang: 'ja', label: '日本語', text: '今すぐ学び始めますか？' }
        ];

        const reducedMotionQuery = window.matchMedia
            ? window.matchMedia('(prefers-reduced-motion: reduce)')
            : null;
        if (reducedMotionQuery && reducedMotionQuery.matches) {
            return;
        }

        let currentIdx = 0;
        let fadeTimerId = null;

        window.setInterval(function () {
            if (reducedMotionQuery && reducedMotionQuery.matches) {
                return;
            }
            if (fadeTimerId !== null) {
                window.clearTimeout(fadeTimerId);
                fadeTimerId = null;
            }

            headingEl.classList.add('is-fading');
            if (langLabelEl) {
                langLabelEl.classList.add('is-fading');
            }

            fadeTimerId = window.setTimeout(function () {
                currentIdx = (currentIdx + 1) % phrases.length;
                const nextPhrase = phrases[currentIdx];
                headingEl.textContent = nextPhrase.text;
                headingEl.setAttribute('lang', nextPhrase.lang);
                if (langLabelEl) {
                    langLabelEl.textContent = nextPhrase.label;
                }
                headingEl.classList.remove('is-fading');
                if (langLabelEl) {
                    langLabelEl.classList.remove('is-fading');
                }
                fadeTimerId = null;
            }, 450);
        }, 4000);
    }

    /* ----------------------------------------------------------------------
       10. INTERACTIVE NUMBER CONVERSION & VERTICAL CARRY/BORROW LABS
       ---------------------------------------------------------------------- */
    function initNumberConversionLabs() {
        const labs = document.querySelectorAll('.conv-lab[data-conv-lab]');
        if (!labs.length) {
            return;
        }

        function el(tag, className, text) {
            const node = document.createElement(tag);
            if (className) {
                node.className = className;
            }
            if (text !== undefined) {
                node.textContent = text;
            }
            return node;
        }

        function buildControls(state, onRender) {
            const controls = el('div', 'conv-controls');
            const btns = el('div', 'conv-controls-btns');
            const status = el('span', 'conv-step-status');

            const prevBtn = el('button', 'conv-ctrl-btn', 'Prev Step');
            prevBtn.type = 'button';
            const nextBtn = el('button', 'conv-ctrl-btn is-primary', 'Next Step');
            nextBtn.type = 'button';
            const playBtn = el('button', 'conv-ctrl-btn', 'Auto-Play');
            playBtn.type = 'button';
            const allBtn = el('button', 'conv-ctrl-btn', 'Show All');
            allBtn.type = 'button';
            const resetBtn = el('button', 'conv-ctrl-btn', 'Reset');
            resetBtn.type = 'button';

            function stopPlay() {
                if (state.timerId !== null) {
                    window.clearInterval(state.timerId);
                    state.timerId = null;
                    playBtn.textContent = 'Auto-Play';
                }
            }

            prevBtn.addEventListener('click', function () {
                stopPlay();
                if (state.step > 0) {
                    state.step -= 1;
                    onRender();
                }
            });

            nextBtn.addEventListener('click', function () {
                stopPlay();
                if (state.step < state.totalSteps) {
                    state.step += 1;
                    onRender();
                }
            });

            playBtn.addEventListener('click', function () {
                if (state.timerId !== null) {
                    stopPlay();
                    return;
                }
                if (state.step >= state.totalSteps) {
                    state.step = 0;
                    onRender();
                }
                playBtn.textContent = 'Pause';
                state.timerId = window.setInterval(function () {
                    if (state.step >= state.totalSteps) {
                        stopPlay();
                        return;
                    }
                    state.step += 1;
                    onRender();
                }, 950);
            });

            allBtn.addEventListener('click', function () {
                stopPlay();
                state.step = state.totalSteps;
                onRender();
            });

            resetBtn.addEventListener('click', function () {
                stopPlay();
                state.step = 0;
                onRender();
            });

            btns.appendChild(prevBtn);
            btns.appendChild(nextBtn);
            btns.appendChild(playBtn);
            btns.appendChild(allBtn);
            btns.appendChild(resetBtn);
            controls.appendChild(btns);
            controls.appendChild(status);

            return {
                el: controls,
                stopPlay: stopPlay,
                sync: function () {
                    prevBtn.disabled = state.step <= 0;
                    nextBtn.disabled = state.step >= state.totalSteps;
                    allBtn.disabled = state.step >= state.totalSteps;
                    status.textContent = 'Step ' + state.step + ' of ' + state.totalSteps;
                }
            };
        }

        function attachDecimalLab(root) {
            const state = { value: '92', step: 1, totalSteps: 2, timerId: null };

            const header = el('div', 'conv-lab-header');
            header.appendChild(el('h3', 'conv-lab-title', 'Interactive Place-Value Expansion (Base-10)'));
            header.appendChild(el('span', 'conv-lab-subtitle', 'Step through each digit’s positional power and vertical sum'));
            root.appendChild(header);

            const inputsRow = el('div', 'conv-inputs-row');
            const field = el('div', 'conv-field');
            const inputId = 'conv-dec-input';
            const lbl = el('label', '', 'Decimal Value');
            lbl.setAttribute('for', inputId);
            const inp = el('input', 'conv-input');
            inp.id = inputId;
            inp.type = 'text';
            inp.value = state.value;
            inp.setAttribute('maxlength', '10');
            field.appendChild(lbl);
            field.appendChild(inp);
            inputsRow.appendChild(field);

            const presets = el('div', 'conv-presets');
            ['92', '30.2', '239', '3839'].forEach(function (preset) {
                const pBtn = el('button', 'conv-preset-btn', preset);
                pBtn.type = 'button';
                pBtn.addEventListener('click', function () {
                    ctrl.stopPlay();
                    state.value = preset;
                    inp.value = preset;
                    state.step = 1;
                    render();
                });
                presets.appendChild(pBtn);
            });
            inputsRow.appendChild(presets);
            root.appendChild(inputsRow);

            const errBox = el('div', 'conv-error');
            errBox.hidden = true;
            root.appendChild(errBox);

            const stage = el('div', 'conv-stage');
            root.appendChild(stage);

            const explain = el('div', 'conv-explain');
            const ctrl = buildControls(state, render);
            root.appendChild(ctrl.el);
            root.appendChild(explain);

            function placeName(exp) {
                const names = {
                    3: 'Thousands', 2: 'Hundreds', 1: 'Tens', 0: 'Ones',
                    '-1': 'Tenths', '-2': 'Hundredths', '-3': 'Thousandths'
                };
                return names[String(exp)] || ('10^' + exp);
            }

            function render() {
                stage.innerHTML = '';
                errBox.hidden = true;
                const clean = state.value.trim();
                if (!/^\d+(\.\d+)?$/.test(clean) || clean.replace('.', '').length > 8) {
                    errBox.hidden = false;
                    errBox.textContent = 'Enter a positive decimal number (e.g., 92, 30.2, or 3839).';
                    state.totalSteps = 0;
                    state.step = 0;
                    ctrl.sync();
                    explain.textContent = 'Waiting for a valid decimal number.';
                    return;
                }

                const parts = clean.split('.');
                const intPart = parts[0];
                const fracPart = parts[1] || '';
                const entries = [];
                for (let i = 0; i < intPart.length; i++) {
                    const exp = intPart.length - 1 - i;
                    const digit = Number(intPart[i]);
                    const factor = Math.pow(10, exp);
                    entries.push({ digit: intPart[i], exp: exp, factor: factor, term: digit * factor, isDot: false });
                }
                if (fracPart.length > 0) {
                    entries.push({ isDot: true, digit: '.' });
                    for (let j = 0; j < fracPart.length; j++) {
                        const expF = -(j + 1);
                        const digitF = Number(fracPart[j]);
                        const factorF = Math.pow(10, expF);
                        entries.push({
                            digit: fracPart[j],
                            exp: expF,
                            factor: factorF,
                            term: Number((digitF * factorF).toFixed(6)),
                            isDot: false
                        });
                    }
                }

                const digitEntries = entries.filter(function (e) { return !e.isDot; });
                state.totalSteps = digitEntries.length + 1;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const groups = el('div', 'conv-groups');
                let activeIdx = 0;
                entries.forEach(function (item) {
                    if (item.isDot) {
                        const dot = el('div', 'conv-cell', '.');
                        dot.style.alignSelf = 'center';
                        groups.appendChild(dot);
                        return;
                    }
                    const stepNum = activeIdx + 1;
                    activeIdx += 1;
                    const box = el('div', 'conv-group-box');
                    if (state.step === stepNum) {
                        box.classList.add('is-active');
                    } else if (state.step < stepNum) {
                        box.classList.add('is-pending');
                    }
                    box.appendChild(el('div', 'conv-group-weights', '10^' + item.exp + ' · ' + placeName(item.exp)));
                    box.appendChild(el('div', 'conv-group-bits', item.digit));
                    box.appendChild(el('div', 'conv-group-val', item.digit + ' × ' + item.factor + ' = ' + item.term));
                    groups.appendChild(box);
                });
                stage.appendChild(groups);

                // Vertical stacked sum of revealed terms
                const ladder = el('div', 'conv-ladder');
                ladder.style.marginTop = '0.9rem';
                const revealedCount = Math.min(state.step, digitEntries.length);
                for (let k = 0; k < revealedCount; k++) {
                    const d = digitEntries[k];
                    const row = el('div', 'conv-ladder-row' + (state.step === k + 1 ? ' is-active' : ''));
                    row.appendChild(el('span', '', d.digit + ' × 10^' + d.exp));
                    row.appendChild(el('span', '', '='));
                    row.appendChild(el('span', 'conv-ladder-rem', (k > 0 ? '+ ' : '  ') + d.term));
                    ladder.appendChild(row);
                }
                if (state.step === state.totalSteps) {
                    const totalRow = el('div', 'conv-ladder-row is-active');
                    totalRow.appendChild(el('span', '', 'Total Base-10 Value'));
                    totalRow.appendChild(el('span', '', '='));
                    totalRow.appendChild(el('span', 'conv-ladder-rem', '(' + clean + ')₁₀'));
                    ladder.appendChild(totalRow);
                }
                stage.appendChild(ladder);

                if (state.step === 0) {
                    explain.textContent = 'Click Next Step to expand each digit vertically by its power of 10.';
                } else if (state.step <= digitEntries.length) {
                    const cur = digitEntries[state.step - 1];
                    explain.textContent = 'Place 10^' + cur.exp + ' (' + placeName(cur.exp) + '): ' +
                        cur.digit + ' × ' + cur.factor + ' = ' + cur.term + '.';
                } else {
                    explain.textContent = 'Summing every vertical place value confirms (' + clean + ')₁₀ = ' + clean + '.';
                }
                ctrl.sync();
            }

            inp.addEventListener('input', function () {
                ctrl.stopPlay();
                state.value = inp.value;
                state.step = 1;
                render();
            });

            render();
        }

        function attachDivisionLab(root, config) {
            const state = {
                mode: config.modes ? config.modes[0].id : 'div',
                value: config.defaultValue,
                step: 1,
                totalSteps: 1,
                timerId: null
            };

            const header = el('div', 'conv-lab-header');
            header.appendChild(el('h3', 'conv-lab-title', config.title));
            header.appendChild(el('span', 'conv-lab-subtitle', config.subtitle));
            root.appendChild(header);

            const modeButtons = [];
            if (config.modes && config.modes.length > 1) {
                const tabs = el('div', 'conv-tabs');
                tabs.setAttribute('role', 'tablist');
                config.modes.forEach(function (m) {
                    const b = el('button', 'conv-tab-btn', m.label);
                    b.type = 'button';
                    b.setAttribute('role', 'tab');
                    b.setAttribute('aria-selected', m.id === state.mode ? 'true' : 'false');
                    b.addEventListener('click', function () {
                        ctrl.stopPlay();
                        state.mode = m.id;
                        state.value = m.defaultValue;
                        inp.value = m.defaultValue;
                        lbl.textContent = m.inputLabel;
                        state.step = 1;
                        modeButtons.forEach(function (pair) {
                            pair.btn.setAttribute('aria-selected', pair.id === state.mode ? 'true' : 'false');
                        });
                        renderPresets(m.presets);
                        render();
                    });
                    tabs.appendChild(b);
                    modeButtons.push({ id: m.id, btn: b });
                });
                root.appendChild(tabs);
            }

            const inputsRow = el('div', 'conv-inputs-row');
            const field = el('div', 'conv-field');
            const inputId = 'conv-input-' + config.id;
            const lbl = el('label', '', config.modes ? config.modes[0].inputLabel : config.inputLabel);
            lbl.setAttribute('for', inputId);
            const inp = el('input', 'conv-input');
            inp.id = inputId;
            inp.type = 'text';
            inp.value = state.value;
            inp.setAttribute('maxlength', '16');
            field.appendChild(lbl);
            field.appendChild(inp);
            inputsRow.appendChild(field);

            const presetsWrap = el('div', 'conv-presets');
            function renderPresets(list) {
                presetsWrap.innerHTML = '';
                list.forEach(function (p) {
                    const pb = el('button', 'conv-preset-btn', p);
                    pb.type = 'button';
                    pb.addEventListener('click', function () {
                        ctrl.stopPlay();
                        state.value = p;
                        inp.value = p;
                        state.step = 1;
                        render();
                    });
                    presetsWrap.appendChild(pb);
                });
            }
            renderPresets(config.modes ? config.modes[0].presets : config.presets);
            inputsRow.appendChild(presetsWrap);
            root.appendChild(inputsRow);

            const errBox = el('div', 'conv-error');
            errBox.hidden = true;
            root.appendChild(errBox);

            const stage = el('div', 'conv-stage');
            root.appendChild(stage);

            const explain = el('div', 'conv-explain');
            const ctrl = buildControls(state, render);
            root.appendChild(ctrl.el);
            root.appendChild(explain);

            const hexDigits = '0123456789ABCDEF';

            function render() {
                stage.innerHTML = '';
                errBox.hidden = true;
                const raw = state.value.trim();

                const activeModeObj = config.modes
                    ? config.modes.find(function (m) { return m.id === state.mode; })
                    : { id: 'div', radix: config.radix };

                if (activeModeObj.id === 'bin-group') {
                    if (!/^[01]{1,16}$/.test(raw)) {
                        errBox.hidden = false;
                        errBox.textContent = 'Enter 1 to 16 binary digits (0 and 1 only).';
                        state.totalSteps = 0;
                        state.step = 0;
                        ctrl.sync();
                        explain.textContent = 'Waiting for valid binary digits.';
                        return;
                    }
                    const gSize = activeModeObj.groupSize;
                    const rem = raw.length % gSize;
                    const padded = rem === 0 ? raw : ('0'.repeat(gSize - rem) + raw);
                    const chunks = [];
                    for (let i = 0; i < padded.length; i += gSize) {
                        const slice = padded.slice(i, i + gSize);
                        const dec = parseInt(slice, 2);
                        chunks.push({ bits: slice, dec: dec, sym: hexDigits[dec] });
                    }
                    state.totalSteps = chunks.length;
                    if (state.step > state.totalSteps) {
                        state.step = state.totalSteps;
                    }

                    const groups = el('div', 'conv-groups');
                    const weightsText = gSize === 3 ? '4 2 1' : '8 4 2 1';
                    chunks.forEach(function (c, idx) {
                        const box = el('div', 'conv-group-box');
                        if (state.step === idx + 1) {
                            box.classList.add('is-active');
                        } else if (state.step < idx + 1) {
                            box.classList.add('is-pending');
                        }
                        box.appendChild(el('div', 'conv-group-weights', weightsText));
                        box.appendChild(el('div', 'conv-group-bits', c.bits));
                        box.appendChild(el('div', 'conv-group-val', '= ' + c.dec + (c.dec >= 10 ? ' (' + c.sym + ')' : '')));
                        groups.appendChild(box);
                    });
                    stage.appendChild(groups);

                    const built = chunks.slice(0, state.step).map(function (c) { return c.sym; }).join('') || '?';
                    const footer = el('div', 'conv-ladder-footer', activeModeObj.outLabel + ' (Base-' + activeModeObj.radix + '):');
                    footer.appendChild(el('span', 'conv-ladder-bits', built));
                    stage.appendChild(footer);

                    if (state.step === 0) {
                        explain.textContent = 'Pad on the left to groups of ' + gSize + ' bits, then press Next Step.';
                    } else {
                        const curG = chunks[state.step - 1];
                        explain.textContent = 'Group ' + state.step + ' (' + curG.bits + '): weighted sum = ' +
                            curG.dec + (curG.dec >= 10 ? ' -> Hex letter ' + curG.sym : '') + '.';
                    }
                    ctrl.sync();
                    return;
                }

                // Repeated division ladder
                if (!/^\d+$/.test(raw) || Number(raw) > 65535) {
                    errBox.hidden = false;
                    errBox.textContent = 'Enter a whole decimal number from 0 to 65535.';
                    state.totalSteps = 0;
                    state.step = 0;
                    ctrl.sync();
                    explain.textContent = 'Waiting for a valid whole decimal number.';
                    return;
                }

                const radix = activeModeObj.radix;
                let n = Number(raw);
                const rows = [];
                if (n === 0) {
                    rows.push({ dividend: 0, quotient: 0, rem: 0, sym: '0' });
                } else {
                    while (n > 0) {
                        const q = Math.floor(n / radix);
                        const r = n % radix;
                        rows.push({ dividend: n, quotient: q, rem: r, sym: hexDigits[r] });
                        n = q;
                    }
                }

                state.totalSteps = rows.length;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const ladder = el('div', 'conv-ladder');
                rows.forEach(function (row, idx) {
                    const rEl = el('div', 'conv-ladder-row');
                    if (state.step === idx + 1) {
                        rEl.classList.add('is-active');
                    } else if (state.step < idx + 1) {
                        rEl.classList.add('is-pending');
                    }
                    const remLabel = row.rem >= 10 ? (row.rem + ' -> ' + row.sym) : String(row.rem);
                    const posTag = idx === 0 ? ' (LSB)' : (idx === rows.length - 1 ? ' (MSB ↑)' : '');
                    rEl.appendChild(el('span', '', row.dividend + ' ÷ ' + radix));
                    rEl.appendChild(el('span', '', '= ' + row.quotient));
                    rEl.appendChild(el('span', 'conv-ladder-rem', 'Rem: ' + remLabel + posTag));
                    ladder.appendChild(rEl);
                });
                stage.appendChild(ladder);

                const collected = rows.slice(0, state.step).map(function (r) { return r.sym; }).reverse().join('') || '?';
                const footer = el('div', 'conv-ladder-footer', 'Read remainders bottom-to-top (MSB -> LSB):');
                footer.appendChild(el('span', 'conv-ladder-bits', collected + ' (Base-' + radix + ')'));
                stage.appendChild(footer);

                if (state.step === 0) {
                    explain.textContent = 'Click Next Step to divide vertically by ' + radix + ' and track each remainder.';
                } else {
                    const curR = rows[state.step - 1];
                    explain.textContent = curR.dividend + ' ÷ ' + radix + ' = ' + curR.quotient +
                        ' with remainder ' + curR.rem + (curR.rem >= 10 ? ' (symbol ' + curR.sym + ')' : '') +
                        '. Collected so far (bottom-up): ' + collected + '.';
                }
                ctrl.sync();
            }

            inp.addEventListener('input', function () {
                ctrl.stopPlay();
                state.value = inp.value;
                state.step = 1;
                render();
            });

            render();
        }

        function attachColumnArithmeticLab(root) {
            const modes = [
                { id: 'dec-add', label: 'Decimal Addition (239 + 3839)', op: '+', base: 10, a: '239', b: '3839', presets: [['239', '3839'], ['987', '654'], ['456', '789']] },
                { id: 'bin-add', label: 'Binary Addition (1101 + 1001)', op: '+', base: 2, a: '1101', b: '1001', presets: [['1101', '1001'], ['1111', '111'], ['10110', '1101']] },
                { id: 'bin-sub', label: 'Binary Subtraction (1101 - 1010)', op: '-', base: 2, a: '1101', b: '1010', presets: [['1101', '1010'], ['1010', '0111'], ['10000', '101']] },
                { id: 'bin-mul', label: 'Binary Multiplication (1101 × 1010)', op: '×', base: 2, a: '1101', b: '1010', presets: [['1101', '1010'], ['1011', '101'], ['111', '11']] },
                { id: 'bin-div', label: 'Binary Division (1010 ÷ 10)', op: '÷', base: 2, a: '1010', b: '10', presets: [['1010', '10'], ['1100', '11'], ['10110', '101']] }
            ];

            const state = {
                modeId: 'dec-add',
                a: '239',
                b: '3839',
                step: 1,
                totalSteps: 4,
                timerId: null
            };

            const header = el('div', 'conv-lab-header');
            header.appendChild(el('h3', 'conv-lab-title', 'Interactive Vertical Column Arithmetic & Carrying Simulator'));
            header.appendChild(el('span', 'conv-lab-subtitle', 'Step column-by-column to watch carry 1 and borrow 1 in action'));
            root.appendChild(header);

            const tabs = el('div', 'conv-tabs');
            tabs.setAttribute('role', 'tablist');
            const tabButtons = [];
            modes.forEach(function (m) {
                const tb = el('button', 'conv-tab-btn', m.label);
                tb.type = 'button';
                tb.setAttribute('role', 'tab');
                tb.setAttribute('aria-selected', m.id === state.modeId ? 'true' : 'false');
                tb.addEventListener('click', function () {
                    ctrl.stopPlay();
                    state.modeId = m.id;
                    state.a = m.a;
                    state.b = m.b;
                    inA.value = m.a;
                    inB.value = m.b;
                    state.step = 1;
                    tabButtons.forEach(function (item) {
                        item.btn.setAttribute('aria-selected', item.id === state.modeId ? 'true' : 'false');
                    });
                    renderPresets(m.presets);
                    render();
                });
                tabs.appendChild(tb);
                tabButtons.push({ id: m.id, btn: tb });
            });
            root.appendChild(tabs);

            const inputsRow = el('div', 'conv-inputs-row');
            const fieldA = el('div', 'conv-field');
            const lblA = el('label', '', 'Top Number');
            lblA.setAttribute('for', 'conv-arith-a');
            const inA = el('input', 'conv-input');
            inA.id = 'conv-arith-a';
            inA.type = 'text';
            inA.value = state.a;
            inA.setAttribute('maxlength', '10');
            fieldA.appendChild(lblA);
            fieldA.appendChild(inA);

            const fieldB = el('div', 'conv-field');
            const lblB = el('label', '', 'Bottom Number');
            lblB.setAttribute('for', 'conv-arith-b');
            const inB = el('input', 'conv-input');
            inB.id = 'conv-arith-b';
            inB.type = 'text';
            inB.value = state.b;
            inB.setAttribute('maxlength', '10');
            fieldB.appendChild(lblB);
            fieldB.appendChild(inB);

            const presetsWrap = el('div', 'conv-presets');
            function renderPresets(list) {
                presetsWrap.innerHTML = '';
                list.forEach(function (pair) {
                    const m = modes.find(function (x) { return x.id === state.modeId; });
                    const pb = el('button', 'conv-preset-btn', pair[0] + ' ' + m.op + ' ' + pair[1]);
                    pb.type = 'button';
                    pb.addEventListener('click', function () {
                        ctrl.stopPlay();
                        state.a = pair[0];
                        state.b = pair[1];
                        inA.value = pair[0];
                        inB.value = pair[1];
                        state.step = 1;
                        render();
                    });
                    presetsWrap.appendChild(pb);
                });
            }

            inputsRow.appendChild(fieldA);
            inputsRow.appendChild(fieldB);
            inputsRow.appendChild(presetsWrap);
            root.appendChild(inputsRow);

            const errBox = el('div', 'conv-error');
            errBox.hidden = true;
            root.appendChild(errBox);

            const stage = el('div', 'conv-stage');
            root.appendChild(stage);

            const explain = el('div', 'conv-explain');
            const ctrl = buildControls(state, render);
            root.appendChild(ctrl.el);
            root.appendChild(explain);

            renderPresets(modes[0].presets);

            function renderAddition(aStr, bStr, base) {
                const cols = Math.max(aStr.length, bStr.length) + 1;
                const padA = aStr.padStart(cols, '0');
                const padB = bStr.padStart(cols, '0');
                const steps = [];
                let carry = 0;

                for (let rightIdx = 0; rightIdx < cols; rightIdx++) {
                    const colIdx = cols - 1 - rightIdx;
                    const da = Number(padA[colIdx]);
                    const db = Number(padB[colIdx]);
                    const isOverflowCol = colIdx === 0;
                    if (isOverflowCol && carry === 0 && da === 0 && db === 0) {
                        continue;
                    }
                    const total = da + db + carry;
                    const writeDigit = total % base;
                    const nextCarry = Math.floor(total / base);
                    const placePow = base === 10 ? ('10^' + rightIdx) : ('2^' + rightIdx);
                    steps.push({
                        colIdx: colIdx,
                        placePow: placePow,
                        da: da,
                        db: db,
                        carryIn: carry,
                        total: total,
                        writeDigit: writeDigit,
                        carryOut: nextCarry
                    });
                    carry = nextCarry;
                }

                state.totalSteps = steps.length;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const eqScroll = el('div', 'conv-eq-scroll');
                const grid = el('div', 'conv-eq-grid');
                grid.style.gridTemplateColumns = '2.4rem repeat(' + cols + ', minmax(2.25rem, 2.55rem))';

                // Place headers
                grid.appendChild(el('div', 'conv-cell conv-cell-label', ''));
                for (let c = 0; c < cols; c++) {
                    const exp = cols - 1 - c;
                    grid.appendChild(el('div', 'conv-cell conv-cell-label', base + '^' + exp));
                }

                // Carry row
                grid.appendChild(el('div', 'conv-cell conv-cell-label', 'Carry'));
                const carryMap = {};
                for (let s = 0; s < Math.min(state.step, steps.length); s++) {
                    const st = steps[s];
                    if (st.carryOut > 0 && st.colIdx - 1 >= 0) {
                        carryMap[st.colIdx - 1] = st.carryOut;
                    }
                }
                const activeStep = state.step > 0 ? steps[state.step - 1] : null;

                for (let c = 0; c < cols; c++) {
                    const carryCell = el('div', 'conv-cell conv-cell-carry');
                    if (carryMap[c] !== undefined) {
                        carryCell.textContent = '+' + carryMap[c];
                        carryCell.classList.add('is-carry-active');
                    } else {
                        carryCell.textContent = '·';
                    }
                    grid.appendChild(carryCell);
                }

                // Operand A row (hide leading padding zeros visually)
                grid.appendChild(el('div', 'conv-cell conv-cell-op', ''));
                for (let c = 0; c < cols; c++) {
                    const isPad = c < cols - aStr.length;
                    const cell = el('div', 'conv-cell', isPad ? '' : padA[c]);
                    if (activeStep && activeStep.colIdx === c) {
                        cell.classList.add('is-col-active');
                    }
                    grid.appendChild(cell);
                }

                // Operator + Operand B row
                grid.appendChild(el('div', 'conv-cell conv-cell-op', '+'));
                for (let c = 0; c < cols; c++) {
                    const isPad = c < cols - bStr.length;
                    const cell = el('div', 'conv-cell', isPad ? '' : padB[c]);
                    if (activeStep && activeStep.colIdx === c) {
                        cell.classList.add('is-col-active');
                    }
                    grid.appendChild(cell);
                }

                grid.appendChild(el('div', 'conv-eq-divider'));

                // Result row
                grid.appendChild(el('div', 'conv-cell conv-cell-label', '='));
                const resultByCol = {};
                const plannedCols = {};
                steps.forEach(function (st) {
                    plannedCols[st.colIdx] = true;
                });
                for (let s = 0; s < Math.min(state.step, steps.length); s++) {
                    resultByCol[steps[s].colIdx] = String(steps[s].writeDigit);
                }
                for (let c = 0; c < cols; c++) {
                    const resCell = el('div', 'conv-cell conv-cell-result');
                    if (resultByCol[c] !== undefined) {
                        resCell.textContent = resultByCol[c];
                    } else if (plannedCols[c]) {
                        resCell.textContent = '';
                        resCell.classList.add('is-pending');
                    } else {
                        resCell.textContent = '';
                    }
                    if (activeStep && activeStep.colIdx === c) {
                        resCell.classList.add('is-col-active');
                    }
                    grid.appendChild(resCell);
                }

                eqScroll.appendChild(grid);
                stage.appendChild(eqScroll);

                if (state.step === 0) {
                    explain.textContent = 'Aligned vertically right-to-left. Click Next Step to start adding the rightmost (' + base + '^0) column.';
                } else {
                    const st = steps[state.step - 1];
                    const carryText = st.carryIn > 0 ? (' + carry ' + st.carryIn) : '';
                    const outText = st.carryOut > 0
                        ? (' -> Write ' + st.writeDigit + ', Carry ' + st.carryOut + ' left!')
                        : (' -> Write ' + st.writeDigit + ', no carry.');
                    explain.textContent = 'Column ' + st.placePow + ': ' + st.da + ' + ' + st.db + carryText + ' = ' +
                        st.total + (base === 2 ? ' (' + st.total.toString(2).padStart(2, '0') + '₂)' : '') + outText;
                }
            }

            function renderBinarySubtraction(aStr, bStr) {
                const aNum = parseInt(aStr, 2);
                const bNum = parseInt(bStr, 2);
                if (aNum < bNum) {
                    errBox.hidden = false;
                    errBox.textContent = 'Top binary number (' + aStr + ') must be >= bottom number (' + bStr + ') for unsigned subtraction.';
                    state.totalSteps = 0;
                    state.step = 0;
                    ctrl.sync();
                    explain.textContent = 'Swap operands or choose a preset where Top >= Bottom.';
                    return;
                }

                const cols = Math.max(aStr.length, bStr.length);
                const workTop = aStr.padStart(cols, '0').split('').map(Number);
                const origTop = workTop.slice();
                const bot = bStr.padStart(cols, '0').split('').map(Number);
                const steps = [];
                const borrowedColSet = {};

                for (let rightIdx = 0; rightIdx < cols; rightIdx++) {
                    const c = cols - 1 - rightIdx;
                    let topVal = workTop[c];
                    const botVal = bot[c];
                    let borrowed = false;
                    let donorCol = -1;

                    if (topVal < botVal) {
                        borrowed = true;
                        let scan = c - 1;
                        while (scan >= 0 && workTop[scan] === 0) {
                            workTop[scan] = 1;
                            borrowedColSet[scan] = true;
                            scan -= 1;
                        }
                        if (scan >= 0) {
                            workTop[scan] -= 1;
                            borrowedColSet[scan] = true;
                            donorCol = scan;
                        }
                        topVal += 2;
                        workTop[c] = topVal;
                    }

                    const diff = topVal - botVal;
                    steps.push({
                        colIdx: c,
                        placePow: '2^' + rightIdx,
                        origBit: origTop[c],
                        effectiveTop: topVal,
                        botBit: botVal,
                        borrowed: borrowed,
                        donorCol: donorCol,
                        diff: diff
                    });
                }

                state.totalSteps = steps.length;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const activeStep = state.step > 0 ? steps[state.step - 1] : null;
                const eqScroll = el('div', 'conv-eq-scroll');
                const grid = el('div', 'conv-eq-grid');
                grid.style.gridTemplateColumns = '2.8rem repeat(' + cols + ', minmax(2.4rem, 2.75rem))';

                grid.appendChild(el('div', 'conv-cell conv-cell-label', ''));
                for (let c = 0; c < cols; c++) {
                    grid.appendChild(el('div', 'conv-cell conv-cell-label', '2^' + (cols - 1 - c)));
                }

                // Borrow row
                grid.appendChild(el('div', 'conv-cell conv-cell-label', 'Borrow'));
                const borrowNotice = {};
                for (let s = 0; s < Math.min(state.step, steps.length); s++) {
                    const st = steps[s];
                    if (st.borrowed) {
                        borrowNotice[st.colIdx] = '10₂';
                        if (st.donorCol >= 0) {
                            borrowNotice[st.donorCol] = '-1';
                        }
                    }
                }

                for (let c = 0; c < cols; c++) {
                    const bc = el('div', 'conv-cell conv-cell-carry');
                    if (borrowNotice[c]) {
                        bc.textContent = borrowNotice[c];
                        bc.classList.add('is-borrow-active');
                    } else {
                        bc.textContent = '·';
                    }
                    grid.appendChild(bc);
                }

                // Minuend
                grid.appendChild(el('div', 'conv-cell conv-cell-op', ''));
                for (let c = 0; c < cols; c++) {
                    const cell = el('div', 'conv-cell', String(origTop[c]));
                    if (activeStep && activeStep.colIdx === c) {
                        cell.classList.add('is-col-active');
                    }
                    if (borrowNotice[c]) {
                        cell.classList.add('is-borrowed-from');
                    }
                    grid.appendChild(cell);
                }

                // Subtrahend
                grid.appendChild(el('div', 'conv-cell conv-cell-op', '−'));
                for (let c = 0; c < cols; c++) {
                    const cell = el('div', 'conv-cell', String(bot[c]));
                    if (activeStep && activeStep.colIdx === c) {
                        cell.classList.add('is-col-active');
                    }
                    grid.appendChild(cell);
                }

                grid.appendChild(el('div', 'conv-eq-divider'));

                // Result
                grid.appendChild(el('div', 'conv-cell conv-cell-label', '='));
                const resMap = {};
                for (let s = 0; s < Math.min(state.step, steps.length); s++) {
                    resMap[steps[s].colIdx] = String(steps[s].diff);
                }
                for (let c = 0; c < cols; c++) {
                    const rc = el('div', 'conv-cell conv-cell-result');
                    if (resMap[c] !== undefined) {
                        rc.textContent = resMap[c];
                    } else {
                        rc.textContent = '0';
                        rc.classList.add('is-pending');
                    }
                    if (activeStep && activeStep.colIdx === c) {
                        rc.classList.add('is-col-active');
                    }
                    grid.appendChild(rc);
                }

                eqScroll.appendChild(grid);
                stage.appendChild(eqScroll);

                if (state.step === 0) {
                    explain.textContent = 'Click Next Step to subtract bit-by-bit from right to left (borrowing 10₂ = 2 when 0 − 1 occurs).';
                } else {
                    const st = steps[state.step - 1];
                    explain.textContent = st.borrowed
                        ? ('Column ' + st.placePow + ': 0 − 1 requires a borrow! Borrow 1 from left -> 10₂ (2) − 1 = ' + st.diff + '.')
                        : ('Column ' + st.placePow + ': ' + st.effectiveTop + ' − ' + st.botBit + ' = ' + st.diff + ' (no borrow needed).');
                }
            }

            function renderBinaryMultiplication(aStr, bStr) {
                const aNum = parseInt(aStr, 2);
                const bNum = parseInt(bStr, 2);
                const productStr = (aNum * bNum).toString(2);
                const cols = Math.max(productStr.length, aStr.length + bStr.length);
                const partials = [];

                for (let rightIdx = 0; rightIdx < bStr.length; rightIdx++) {
                    const bBit = bStr[bStr.length - 1 - rightIdx];
                    const rowDigits = bBit === '1'
                        ? (aStr + '0'.repeat(rightIdx))
                        : ('0'.repeat(aStr.length) + '0'.repeat(rightIdx));
                    partials.push({
                        bit: bBit,
                        shift: rightIdx,
                        padded: rowDigits.padStart(cols, ' '),
                        raw: rowDigits
                    });
                }

                state.totalSteps = partials.length + 1;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const eqScroll = el('div', 'conv-eq-scroll');
                const grid = el('div', 'conv-eq-grid');
                grid.style.gridTemplateColumns = '2.4rem repeat(' + cols + ', minmax(1.9rem, 2.25rem))';

                const padA = aStr.padStart(cols, ' ');
                const padB = bStr.padStart(cols, ' ');

                grid.appendChild(el('div', 'conv-cell conv-cell-op', ''));
                for (let c = 0; c < cols; c++) {
                    grid.appendChild(el('div', 'conv-cell', padA[c].trim()));
                }

                grid.appendChild(el('div', 'conv-cell conv-cell-op', '×'));
                for (let c = 0; c < cols; c++) {
                    const bOffset = c - (cols - bStr.length);
                    const isActiveMultiplierBit = state.step > 0 && state.step <= partials.length &&
                        bOffset === (bStr.length - state.step);
                    const cell = el('div', 'conv-cell', padB[c].trim());
                    if (isActiveMultiplierBit) {
                        cell.classList.add('is-col-active');
                    }
                    grid.appendChild(cell);
                }

                grid.appendChild(el('div', 'conv-eq-divider'));

                const shownPartials = Math.min(state.step, partials.length);
                for (let p = 0; p < partials.length; p++) {
                    const row = partials[p];
                    const isVisible = p < shownPartials;
                    const isActive = state.step === p + 1;
                    grid.appendChild(el('div', 'conv-cell conv-cell-label', p > 0 ? '+' : ''));
                    for (let c = 0; c < cols; c++) {
                        const ch = row.padded[c].trim();
                        const cell = el('div', 'conv-cell', isVisible ? ch : '');
                        if (isActive && ch !== '') {
                            cell.classList.add('is-col-active');
                        }
                        grid.appendChild(cell);
                    }
                }

                grid.appendChild(el('div', 'conv-eq-divider'));
                grid.appendChild(el('div', 'conv-cell conv-cell-label', '='));
                const padProd = productStr.padStart(cols, ' ');
                const showSum = state.step === state.totalSteps;
                for (let c = 0; c < cols; c++) {
                    const ch = padProd[c].trim();
                    const cell = el('div', 'conv-cell conv-cell-result' + (showSum ? '' : ' is-pending'), ch || '');
                    grid.appendChild(cell);
                }

                eqScroll.appendChild(grid);
                stage.appendChild(eqScroll);

                if (state.step === 0) {
                    explain.textContent = 'Multiply by each bit of the bottom number, shifting one place left per step, then sum.';
                } else if (state.step <= partials.length) {
                    const p = partials[state.step - 1];
                    explain.textContent = 'Multiplier bit 2^' + p.shift + ' is ' + p.bit + ' -> partial product shifted left by ' +
                        p.shift + ': ' + p.raw + '.';
                } else {
                    explain.textContent = 'Add all shifted partial products with binary carry -> ' + aStr + '₂ × ' + bStr + '₂ = ' +
                        productStr + '₂ (' + (aNum * bNum) + '₁₀).';
                }
            }

            function renderBinaryDivision(aStr, bStr) {
                const dividend = parseInt(aStr, 2);
                const divisor = parseInt(bStr, 2);
                if (divisor === 0) {
                    errBox.hidden = false;
                    errBox.textContent = 'Divisor cannot be 0.';
                    state.totalSteps = 0;
                    state.step = 0;
                    ctrl.sync();
                    explain.textContent = 'Enter a non-zero binary divisor.';
                    return;
                }

                const lines = [];
                let rem = 0;
                let quotient = '';
                const divLen = bStr.length;

                lines.push({ text: '      ' + aStr + ' ÷ ' + bStr, kind: 'header' });
                for (let i = 0; i < aStr.length; i++) {
                    rem = rem * 2 + Number(aStr[i]);
                    const remStr = rem.toString(2);
                    const padIndent = ' '.repeat(Math.max(0, 6 + i - remStr.length + 1));
                    if (rem >= divisor) {
                        quotient += '1';
                        const after = rem - divisor;
                        lines.push({
                            text: padIndent + remStr + ' − ' + bStr + ' = ' + after.toString(2) + '  (quotient bit -> 1)',
                            desc: 'Bring down bit "' + aStr[i] + '": ' + remStr + '₂ >= ' + bStr + '₂ -> write quotient bit 1, subtract ' +
                                bStr + '₂, remainder = ' + after.toString(2) + '₂.',
                            qBit: '1'
                        });
                        rem = after;
                    } else {
                        quotient += '0';
                        lines.push({
                            text: padIndent + remStr + ' < ' + bStr + '         (quotient bit -> 0)',
                            desc: 'Bring down bit "' + aStr[i] + '": ' + remStr + '₂ < ' + bStr + '₂ -> write quotient bit 0, bring down next bit.',
                            qBit: '0'
                        });
                    }
                }

                const stepLines = lines.slice(1);
                state.totalSteps = stepLines.length;
                if (state.step > state.totalSteps) {
                    state.step = state.totalSteps;
                }

                const cleanQuotient = quotient.replace(/^0+/, '') || '0';
                const box = el('div', 'conv-longdiv');
                const revealedQ = quotient.slice(0, state.step).padEnd(aStr.length, '·');
                box.appendChild(el('div', 'conv-longdiv-line is-active', 'Quotient: ' + revealedQ + '   (Final: ' + (state.step === state.totalSteps ? cleanQuotient : '...') + ')'));
                box.appendChild(el('div', 'conv-longdiv-line', bStr + ' ) ' + aStr));

                stepLines.forEach(function (ln, idx) {
                    const rowEl = el('div', 'conv-longdiv-line', ln.text);
                    if (state.step === idx + 1) {
                        rowEl.classList.add('is-active');
                    } else if (state.step < idx + 1) {
                        rowEl.classList.add('is-pending');
                    }
                    box.appendChild(rowEl);
                });

                stage.appendChild(box);
                if (state.step === 0) {
                    explain.textContent = 'Click Next Step to bring down each bit of ' + aStr + ' and compare with divisor ' + bStr + '.';
                } else if (state.step === state.totalSteps) {
                    explain.textContent = stepLines[state.step - 1].desc + ' Final Quotient: ' + cleanQuotient + '₂ (' + Math.floor(dividend / divisor) + '₁₀), Remainder: ' + rem.toString(2) + '₂.';
                } else {
                    explain.textContent = stepLines[state.step - 1].desc;
                }
            }

            function render() {
                stage.innerHTML = '';
                errBox.hidden = true;
                const activeMode = modes.find(function (m) { return m.id === state.modeId; });
                const aClean = state.a.trim();
                const bClean = state.b.trim();
                const pattern = activeMode.base === 10 ? /^\d{1,8}$/ : /^[01]{1,8}$/;

                if (!pattern.test(aClean) || !pattern.test(bClean)) {
                    errBox.hidden = false;
                    errBox.textContent = activeMode.base === 10
                        ? 'Enter whole decimal numbers (up to 8 digits, e.g., 239 and 3839).'
                        : 'Enter binary numbers using 0 and 1 only (up to 8 bits, e.g., 1101 and 1001).';
                    state.totalSteps = 0;
                    state.step = 0;
                    ctrl.sync();
                    explain.textContent = 'Waiting for valid operands.';
                    return;
                }

                if (state.modeId === 'dec-add') {
                    renderAddition(aClean, bClean, 10);
                } else if (state.modeId === 'bin-add') {
                    renderAddition(aClean, bClean, 2);
                } else if (state.modeId === 'bin-sub') {
                    renderBinarySubtraction(aClean, bClean);
                } else if (state.modeId === 'bin-mul') {
                    renderBinaryMultiplication(aClean, bClean);
                } else if (state.modeId === 'bin-div') {
                    renderBinaryDivision(aClean, bClean);
                }
                ctrl.sync();
            }

            inA.addEventListener('input', function () {
                ctrl.stopPlay();
                state.a = inA.value;
                state.step = 1;
                render();
            });
            inB.addEventListener('input', function () {
                ctrl.stopPlay();
                state.b = inB.value;
                state.step = 1;
                render();
            });

            render();
        }

        labs.forEach(function (lab) {
            const type = lab.getAttribute('data-conv-lab');
            if (type === 'decimal') {
                attachDecimalLab(lab);
            } else if (type === 'dec-to-bin') {
                attachDivisionLab(lab, {
                    id: 'dec-bin',
                    title: 'Interactive Repeated Division by 2 (Decimal -> Binary)',
                    subtitle: 'Watch every division step stack vertically and read remainders bottom-to-top',
                    inputLabel: 'Decimal Number',
                    defaultValue: '13',
                    radix: 2,
                    presets: ['13', '45', '75', '142']
                });
            } else if (type === 'column-arith') {
                attachColumnArithmeticLab(lab);
            } else if (type === 'octal') {
                attachDivisionLab(lab, {
                    id: 'octal',
                    title: 'Interactive Octal Conversion Solver (Base-8)',
                    subtitle: 'Switch between vertical ÷ 8 division and 3-bit binary grouping',
                    defaultValue: '560',
                    modes: [
                        { id: 'dec-div', label: 'Decimal -> Octal (÷ 8)', inputLabel: 'Decimal Number', defaultValue: '560', radix: 8, presets: ['560', '142', '255'] },
                        { id: 'bin-group', label: 'Binary -> Octal (3-Bit Groups)', inputLabel: 'Binary Number', defaultValue: '101101110', radix: 8, groupSize: 3, outLabel: 'Octal Result', presets: ['101101110', '110111', '10001101'] }
                    ]
                });
            } else if (type === 'hex') {
                attachDivisionLab(lab, {
                    id: 'hex',
                    title: 'Interactive Hexadecimal Conversion Solver (Base-16)',
                    subtitle: 'Switch between vertical ÷ 16 division (A–F mapping) and 4-bit grouping',
                    defaultValue: '242',
                    modes: [
                        { id: 'dec-div', label: 'Decimal -> Hex (÷ 16)', inputLabel: 'Decimal Number', defaultValue: '242', radix: 16, presets: ['242', '255', '4095'] },
                        { id: 'bin-group', label: 'Binary -> Hex (4-Bit Groups)', inputLabel: 'Binary Number', defaultValue: '11100011', radix: 16, groupSize: 4, outLabel: 'Hex Result', presets: ['11100011', '10101111', '1101010011'] }
                    ]
                });
            }
        });
    }

    /* ----------------------------------------------------------------------
       10. STICKY HEADER HEIGHT SYNC & GLOBAL SEARCH POPOVER
       ---------------------------------------------------------------------- */
    function syncStickyHeaderHeight() {
        const header = document.querySelector('.site-header');
        const subNav = document.querySelector('.sub-nav-bar');
        if (!header) {
            return;
        }
        const update = function () {
            const h = Math.round(header.getBoundingClientRect().height);
            if (h > 0) {
                document.documentElement.style.setProperty('--site-header-h', h + 'px');
            }
            if (subNav) {
                const sh = Math.round(subNav.getBoundingClientRect().height);
                if (sh > 0) {
                    document.documentElement.style.setProperty('--sub-nav-h', sh + 'px');
                }
            }
        };
        update();
        if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(update);
            ro.observe(header);
            if (subNav) {
                ro.observe(subNav);
            }
        }
        window.addEventListener('resize', update, { passive: true });
    }

    /* ----------------------------------------------------------------------
       11. RIGHT-SIDE DOCKED COLLAPSIBLE TABLE OF CONTENTS (1/4 SIDEBAR)
       ---------------------------------------------------------------------- */
    function initTocDock() {
        const pageTheme = document.body.getAttribute('data-page-theme') || '';
        const mainEl = document.querySelector('main');
        if (!mainEl || pageTheme === 'hub') {
            return false;
        }

        const existingToc = document.getElementById('course-toc');
        let tocEl = existingToc;
        let hasBuiltSimpleToc = false;

        /* Mount fixed right-side TOC dock directly on body (ZERO <main> re-parenting reflow!) */
        const aside = document.createElement('aside');
        aside.id = 'toc-dock';
        aside.className = 'toc-dock';
        aside.setAttribute('aria-label', 'Course Table of Contents');

        const dockHeader = document.createElement('div');
        dockHeader.className = 'toc-dock-header';

        const dockTitle = document.createElement('span');
        dockTitle.className = 'toc-dock-title';
        dockTitle.innerHTML =
            '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
                '<line x1="8" y1="6" x2="21" y2="6"></line>' +
                '<line x1="8" y1="12" x2="21" y2="12"></line>' +
                '<line x1="8" y1="18" x2="21" y2="18"></line>' +
                '<line x1="3" y1="6" x2="3.01" y2="6"></line>' +
                '<line x1="3" y1="12" x2="3.01" y2="12"></line>' +
                '<line x1="3" y1="18" x2="3.01" y2="18"></line>' +
            '</svg>' +
            '<span>Table of Contents</span>';

        const collapseBtn = document.createElement('button');
        collapseBtn.type = 'button';
        collapseBtn.className = 'toc-dock-collapse-btn';
        collapseBtn.setAttribute('aria-label', 'Minimize Table of Contents');
        collapseBtn.title = 'Minimize Table of Contents';
        collapseBtn.innerHTML =
            '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
                '<polyline points="9 18 15 12 9 6"></polyline>' +
            '</svg>';

        dockHeader.appendChild(dockTitle);
        dockHeader.appendChild(collapseBtn);

        const dockBody = document.createElement('div');
        dockBody.className = 'toc-dock-body';

        if (tocEl) {
            /* Re-parent existing rich TOC out of the intro banner card */
            dockBody.appendChild(tocEl);
        } else {
            /* Auto-build a clean filterable TOC from page section/article headings */
            const sections = Array.from(mainEl.querySelectorAll(':scope > section:not(.page-banner-intro):not(.banner-only-card)'));
            if (!sections.length) {
                return false;
            }
            hasBuiltSimpleToc = true;
            tocEl = document.createElement('nav');
            tocEl.id = 'course-toc';
            tocEl.className = 'course-toc';
            tocEl.setAttribute('aria-label', 'Table of contents');

            const toolbar = document.createElement('div');
            toolbar.className = 'toc-toolbar';
            const filterInput = document.createElement('input');
            filterInput.type = 'search';
            filterInput.className = 'toc-filter-input';
            filterInput.placeholder = 'Filter sections...';
            filterInput.autocomplete = 'off';
            filterInput.setAttribute('aria-label', 'Filter table of contents sections');
            toolbar.appendChild(filterInput);

            const list = document.createElement('ul');
            list.className = 'toc-simple-list';

            const linksMap = new Map();
            const itemRecords = [];
            const usedIds = new Set();

            function cleanHeadingText(el) {
                if (!el) {
                    return '';
                }
                const clone = el.cloneNode(true);
                clone.querySelectorAll('svg').forEach(function (s) { s.remove(); });
                return (clone.textContent || '').replace(/\s+/g, ' ').trim();
            }

            function ensureSectionId(el, fallbackText, index) {
                if (el.id) {
                    usedIds.add(el.id);
                    return el.id;
                }
                const slug = (fallbackText || ('section-' + (index + 1)))
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '')
                    .slice(0, 48) || ('section-' + (index + 1));
                let candidate = slug;
                let suffix = 2;
                while (usedIds.has(candidate) || document.getElementById(candidate)) {
                    candidate = slug + '-' + suffix;
                    suffix += 1;
                }
                el.id = candidate;
                usedIds.add(candidate);
                return candidate;
            }

            sections.forEach(function (sec, idx) {
                const heading = sec.querySelector(':scope > h2, :scope > h1, :scope > h3');
                const title = cleanHeadingText(heading);
                if (title) {
                    const secId = ensureSectionId(sec, title, idx);
                    const li = document.createElement('li');
                    const a = document.createElement('a');
                    a.className = 'toc-simple-link';
                    a.href = '#' + secId;
                    a.textContent = title;
                    li.appendChild(a);
                    list.appendChild(li);
                    linksMap.set(secId, a);
                    itemRecords.push({ li: li, text: title.toLowerCase() });
                }

                const articles = Array.from(sec.querySelectorAll(':scope > article[id]'));
                articles.forEach(function (art) {
                    const subHeading = art.querySelector(':scope > h3, :scope > h2, :scope > h4');
                    const subTitle = cleanHeadingText(subHeading);
                    if (!subTitle) {
                        return;
                    }
                    const subLi = document.createElement('li');
                    const subA = document.createElement('a');
                    subA.className = 'toc-simple-link is-sub';
                    subA.href = '#' + art.id;
                    subA.textContent = subTitle;
                    subLi.appendChild(subA);
                    list.appendChild(subLi);
                    linksMap.set(art.id, subA);
                    itemRecords.push({ li: subLi, text: subTitle.toLowerCase() });
                });
            });

            if (!itemRecords.length) {
                return false;
            }

            filterInput.addEventListener('input', function () {
                const q = filterInput.value.trim().toLowerCase();
                itemRecords.forEach(function (rec) {
                    rec.li.classList.toggle('is-hidden', Boolean(q && rec.text.indexOf(q) === -1));
                });
            });

            /* Scroll spy for auto-generated TOC */
            if ('IntersectionObserver' in window && linksMap.size > 0) {
                let activeLink = null;
                const observer = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) {
                            return;
                        }
                        const matched = linksMap.get(entry.target.id);
                        if (matched) {
                            if (activeLink) {
                                activeLink.classList.remove('toc-current');
                                activeLink.removeAttribute('aria-current');
                            }
                            matched.classList.add('toc-current');
                            matched.setAttribute('aria-current', 'location');
                            activeLink = matched;
                        }
                    });
                }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });

                linksMap.forEach(function (_link, id) {
                    const el = document.getElementById(id);
                    if (el) {
                        observer.observe(el);
                    }
                });
            }

            tocEl.appendChild(toolbar);
            tocEl.appendChild(list);
            dockBody.appendChild(tocEl);
        }

        aside.appendChild(dockHeader);
        aside.appendChild(dockBody);
        document.body.appendChild(aside);

        /* Right-edge pinned toggle button with LEFT-pointing arrow */
        const edgeBtn = document.createElement('button');
        edgeBtn.type = 'button';
        edgeBtn.className = 'toc-dock-edge-btn';
        edgeBtn.setAttribute('aria-label', 'Open Table of Contents');
        edgeBtn.setAttribute('aria-controls', 'toc-dock');
        edgeBtn.title = 'Open Table of Contents';
        edgeBtn.innerHTML =
            '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
                '<polyline points="15 18 9 12 15 6"></polyline>' +
            '</svg>' +
            '<span>TOC</span>';
        document.body.appendChild(edgeBtn);

        const backdrop = document.createElement('div');
        backdrop.className = 'toc-dock-backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        document.body.appendChild(backdrop);

        document.body.classList.add('has-toc-dock');

        function setOpen(open) {
            document.body.classList.toggle('is-toc-open', open);
            document.body.classList.toggle('is-toc-collapsed', !open);
            edgeBtn.setAttribute('aria-expanded', String(open));
            collapseBtn.setAttribute('aria-expanded', String(open));
        }

        /* Open/maximized by default on desktop (>= 1024px) for 3/4 + 1/4 split view */
        setOpen(window.innerWidth >= 1024);

        edgeBtn.addEventListener('click', function () {
            setOpen(true);
        });

        collapseBtn.addEventListener('click', function () {
            setOpen(false);
        });

        backdrop.addEventListener('click', function () {
            setOpen(false);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && window.innerWidth < 1024 && document.body.classList.contains('is-toc-open')) {
                setOpen(false);
            }
        });

        /* Smooth jump & auto-close on mobile/tablet when clicking a TOC link */
        tocEl.addEventListener('click', function (event) {
            const link = event.target.closest('a[href^="#"]');
            if (!link) {
                return;
            }
            const raw = link.getAttribute('href') || '';
            const tid = decodeURIComponent(raw.slice(1));
            if (hasBuiltSimpleToc && tid && document.getElementById(tid)) {
                event.preventDefault();
                scrollToTargetId(tid, { pushHistory: true });
            }
            if (window.innerWidth < 1024) {
                setOpen(false);
            }
        });

        return !hasBuiltSimpleToc;
    }

    function initGlobalSearch() {
        const searchBtn = document.querySelector('.header-search-btn[popovertarget="global-search"]');
        if (!searchBtn) {
            return;
        }

        let dialog = document.getElementById('global-search');
        if (!dialog) {
            dialog = document.createElement('div');
            dialog.id = 'global-search';
            dialog.className = 'global-search-popover';
            dialog.setAttribute('popover', '');
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-label', 'Search IndevPhase');
            dialog.innerHTML =
                '<div class="global-search-header">' +
                    '<svg class="global-search-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                        '<circle cx="11" cy="11" r="8"></circle>' +
                        '<line x1="21" y1="21" x2="16.65" y2="16.65"></line>' +
                    '</svg>' +
                    '<input type="search" class="global-search-input" placeholder="Search courses, HTML, CSS, SQL, hardware, binary..." autocomplete="off" spellcheck="false" aria-label="Search courses and topics" />' +
                    '<button type="button" class="close-btn" popovertarget="global-search" popovertargetaction="hide" aria-label="Close search">&times;</button>' +
                '</div>' +
                '<ul class="global-search-results" role="listbox" aria-label="Search results"></ul>' +
                '<div class="global-search-footer">' +
                    '<span><kbd class="global-search-kbd">↑</kbd> <kbd class="global-search-kbd">↓</kbd> navigate · <kbd class="global-search-kbd">Enter</kbd> open</span>' +
                    '<span><kbd class="global-search-kbd">Esc</kbd> close</span>' +
                '</div>';
            document.body.appendChild(dialog);
        }

        const input = dialog.querySelector('.global-search-input');
        const resultsList = dialog.querySelector('.global-search-results');
        if (!input || !resultsList) {
            return;
        }

        const currentPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

        const siteIndex = [
            { title: 'Home — IndevPhase Learning Hub', meta: 'Overview of all self-paced courses & guides', href: 'index.html', group: 'Pages', keywords: 'home index courses guides start' },
            { title: 'Web Response Course', meta: 'Full responsive web design: HTML, CSS & live playgrounds', href: 'webrespo.html', group: 'Pages', keywords: 'web response responsive html css freecodecamp' },
            { title: 'HTML Curriculum', meta: 'Web Response · Semantic HTML, forms, tables, media & accessibility', href: 'webrespo.html#html-curriculum', group: 'Modules', keywords: 'html tags elements semantic forms tables accessibility' },
            { title: 'CSS Curriculum', meta: 'Web Response · Selectors, box model, flexbox, grid & animations', href: 'webrespo.html#css-curriculum', group: 'Modules', keywords: 'css styles box model flexbox grid colors units responsive' },
            { title: 'Web Review', meta: 'HTML Review, CSS Review & Computer Basics Review', href: 'webreview.html', group: 'Pages', keywords: 'review html css computer basics summary notes' },
            { title: 'HTML Review', meta: 'Web Review · Core HTML reference and interactive syntax', href: 'webreview.html#basic-html-review', group: 'Modules', keywords: 'html review reference cheat sheet' },
            { title: 'CSS Review', meta: 'Web Review · CSS theory, syntax reference & playgrounds', href: 'webreview.html#css-review', group: 'Modules', keywords: 'css review reference playground flexbox grid' },
            { title: 'Computer Basics Review', meta: 'Web Review · Essential computer & OS concepts', href: 'webreview.html#computer-basics-review', group: 'Modules', keywords: 'computer basics os hardware software files review' },
            { title: 'Relational Databases Course', meta: 'SQL, PostgreSQL, Bash scripting, Git & Nano fundamentals', href: 'database.html', group: 'Pages', keywords: 'database sql postgresql bash git terminal nano relational' },
            { title: 'Relational Databases Review', meta: 'Databases · Bash, SQL, PostgreSQL, normalization & Git review', href: 'database.html#relational-databases-review', group: 'Modules', keywords: 'relational databases review bash sql postgresql joins normalization git github' },
            { title: 'Python Course', meta: 'Basics, strings, loops, dicts, regex, OOP, data structures, graphs & DP', href: 'pyth.html', group: 'Pages', keywords: 'python oop classes recursion algorithms graphs trees dynamic programming data structures freecodecamp' },
            { title: 'Computer Hardware Guide', meta: 'CPU, RAM, motherboard, GPU, PSU, storage & peripherals', href: 'computer-hardware-guide.html', group: 'Pages', keywords: 'hardware cpu ram gpu motherboard storage ssd psu cooling peripherals' },
            { title: 'PC Build Guide', meta: 'Step-by-step computer assembly, safety & first boot', href: 'build-guide.html', group: 'Pages', keywords: 'build pc assembly thermal paste cables bios boot' },
            { title: 'Number Conversions Guide', meta: 'Binary, decimal, octal, hex & interactive column math', href: 'conversions.html', group: 'Pages', keywords: 'number conversions binary decimal octal hexadecimal arithmetic carry borrow' }
        ];

        const pageIndex = [];
        const seenIds = new Set();

        function cleanText(text) {
            return (text || '').replace(/\s+/g, ' ').trim();
        }

        function addPageEntry(id, title, meta) {
            if (!id || seenIds.has(id) || !document.getElementById(id)) {
                return;
            }
            const cleaned = cleanText(title);
            if (!cleaned) {
                return;
            }
            seenIds.add(id);
            pageIndex.push({
                title: cleaned,
                meta: meta,
                href: '#' + id,
                targetId: id,
                group: 'On this page',
                keywords: (cleaned + ' ' + id.replace(/[-_]/g, ' ')).toLowerCase()
            });
        }

        document.querySelectorAll('#course-toc a[href^="#"]').forEach(function (link) {
            const rawHref = link.getAttribute('href') || '';
            const id = decodeURIComponent(rawHref.slice(1));
            if (!id) {
                return;
            }
            addPageEntry(id, link.textContent, 'Jump to section on this page');
        });

        document.querySelectorAll('main > section[id], main .question-theory[id], main article[id]').forEach(function (el) {
            const id = el.id;
            if (!id || seenIds.has(id)) {
                return;
            }
            const heading = el.querySelector('h1, h2, h3, h4');
            if (!heading) {
                return;
            }
            addPageEntry(id, heading.textContent, 'Section on this page');
        });

        const allEntries = pageIndex.concat(siteIndex.map(function (item) {
            const parts = item.href.split('#');
            const targetFile = (parts[0] || '').toLowerCase();
            const isSamePage = !targetFile || targetFile === currentPath;
            return {
                title: item.title,
                meta: item.meta,
                href: isSamePage && parts[1] ? '#' + parts[1] : item.href,
                targetId: isSamePage && parts[1] ? parts[1] : null,
                group: item.group,
                keywords: (item.title + ' ' + item.meta + ' ' + item.keywords).toLowerCase()
            };
        }));

        let selectedIndex = -1;
        let currentMatches = [];

        function updateSelection(newIndex) {
            const items = resultsList.querySelectorAll('.global-search-item');
            if (!items.length) {
                selectedIndex = -1;
                return;
            }
            selectedIndex = ((newIndex % items.length) + items.length) % items.length;
            items.forEach(function (el, idx) {
                const active = idx === selectedIndex;
                el.classList.toggle('is-selected', active);
                el.setAttribute('aria-selected', String(active));
                if (active) {
                    el.scrollIntoView({ block: 'nearest' });
                }
            });
        }

        function closeDialog() {
            if (typeof dialog.hidePopover === 'function' && dialog.matches(':popover-open')) {
                dialog.hidePopover();
            } else {
                dialog.classList.remove('is-open-fallback');
            }
        }

        function openDialog() {
            if (typeof dialog.showPopover === 'function') {
                if (!dialog.matches(':popover-open')) {
                    dialog.showPopover();
                }
            } else {
                dialog.classList.add('is-open-fallback');
            }
            renderResults(input.value);
            window.requestAnimationFrame(function () {
                input.focus();
                input.select();
            });
        }

        function renderResults(rawQuery) {
            const query = cleanText(rawQuery).toLowerCase();
            const tokens = query ? query.split(/\s+/) : [];

            let matches;
            if (!tokens.length) {
                const onPageSample = pageIndex.slice(0, 6);
                const siteSample = siteIndex.slice(0, 8).map(function (item) {
                    const parts = item.href.split('#');
                    const targetFile = (parts[0] || '').toLowerCase();
                    const isSamePage = !targetFile || targetFile === currentPath;
                    return {
                        title: item.title,
                        meta: item.meta,
                        href: isSamePage && parts[1] ? '#' + parts[1] : item.href,
                        targetId: isSamePage && parts[1] ? parts[1] : null,
                        group: item.group
                    };
                });
                matches = onPageSample.concat(siteSample);
            } else {
                matches = [];
                allEntries.forEach(function (entry) {
                    const hay = entry.keywords;
                    if (tokens.every(function (t) { return hay.indexOf(t) !== -1; })) {
                        let score = 0;
                        const titleLower = entry.title.toLowerCase();
                        if (titleLower === query) score += 100;
                        else if (titleLower.indexOf(query) === 0) score += 60;
                        else if (titleLower.indexOf(query) !== -1) score += 35;
                        if (entry.group === 'On this page') score += 12;
                        if (entry.group === 'Pages') score += 15;
                        matches.push({ entry: entry, score: score });
                    }
                });
                matches.sort(function (a, b) { return b.score - a.score; });
                matches = matches.slice(0, 30).map(function (m) { return m.entry; });
            }

            currentMatches = matches;
            resultsList.innerHTML = '';

            if (!matches.length) {
                const empty = document.createElement('li');
                empty.className = 'global-search-empty';
                empty.textContent = 'No matching courses or topics found for "' + cleanText(rawQuery) + '".';
                resultsList.appendChild(empty);
                selectedIndex = -1;
                return;
            }

            let lastGroup = '';
            matches.forEach(function (item, idx) {
                if (item.group !== lastGroup) {
                    lastGroup = item.group;
                    const groupLi = document.createElement('li');
                    groupLi.className = 'global-search-group-label';
                    groupLi.setAttribute('role', 'presentation');
                    groupLi.textContent = lastGroup;
                    resultsList.appendChild(groupLi);
                }

                const li = document.createElement('li');
                const a = document.createElement('a');
                a.className = 'global-search-item';
                a.href = item.href;
                a.setAttribute('role', 'option');
                a.setAttribute('aria-selected', 'false');
                if (item.targetId) {
                    a.dataset.targetId = item.targetId;
                }

                const titleSpan = document.createElement('span');
                titleSpan.className = 'global-search-item-title';
                titleSpan.textContent = item.title;

                const metaSpan = document.createElement('span');
                metaSpan.className = 'global-search-item-meta';
                metaSpan.textContent = item.meta;

                a.appendChild(titleSpan);
                a.appendChild(metaSpan);
                a.addEventListener('click', function (event) {
                    const tid = a.dataset.targetId;
                    if (tid && document.getElementById(tid)) {
                        event.preventDefault();
                        closeDialog();
                        window.requestAnimationFrame(function () {
                            scrollToTargetId(tid, { pushHistory: true });
                        });
                    } else {
                        closeDialog();
                    }
                });
                a.addEventListener('mouseenter', function () {
                    updateSelection(idx);
                });

                li.appendChild(a);
                resultsList.appendChild(li);
            });

            updateSelection(0);
        }

        input.addEventListener('input', function () {
            renderResults(input.value);
        });

        input.addEventListener('keydown', function (event) {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                updateSelection(selectedIndex + 1);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                updateSelection(selectedIndex - 1);
            } else if (event.key === 'Enter' && selectedIndex >= 0 && currentMatches[selectedIndex]) {
                event.preventDefault();
                const links = resultsList.querySelectorAll('.global-search-item');
                if (links[selectedIndex]) {
                    links[selectedIndex].click();
                }
            } else if (event.key === 'Escape') {
                closeDialog();
            }
        });

        dialog.addEventListener('toggle', function (event) {
            const isOpen = event.newState === 'open';
            searchBtn.setAttribute('aria-expanded', String(isOpen));
            if (isOpen) {
                renderResults(input.value);
                window.requestAnimationFrame(function () {
                    input.focus();
                    input.select();
                });
            }
        });

        searchBtn.setAttribute('aria-expanded', 'false');

        document.addEventListener('keydown', function (event) {
            const isCtrlK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable);
            const isSlash = event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey;

            if (isCtrlK || isSlash) {
                event.preventDefault();
                openDialog();
            }
        });
    }

    /* Initialize all enhancements */
    initThemeToggle();
    syncStickyHeaderHeight();
    initHeroLanguageCycle();
    initGlobalMenu();
    const hasRichToc = initTocDock();
    if (hasRichToc) {
        initCourseToc();
    }
    initGlobalSearch();
    initCodePlaygrounds();
    initSyntaxReferences();
    const backToVideo = createBackToVideoController();
    initYouTubePlayers(backToVideo);
    initHardwareLightboxes();
    initNumberConversionLabs();

    /* Ensure TOC details are closed on load */
    const tocDetails = document.querySelectorAll('.toc-details');
    tocDetails.forEach(function (detail) {
        detail.open = false;
    });

    /* Re-align initial URL hash AFTER playgrounds & syntax references collapse */
    function alignCurrentHash(instant) {
        if (window.location.hash && window.location.hash.length > 1) {
            const targetId = decodeURIComponent(window.location.hash.slice(1));
            scrollToTargetId(targetId, { instant: instant });
        }
    }

    if (window.location.hash && window.location.hash.length > 1) {
        window.requestAnimationFrame(function () {
            alignCurrentHash(true);
            window.setTimeout(function () {
                alignCurrentHash(true);
            }, 60);
        });
    }

    window.addEventListener('hashchange', function () {
        alignCurrentHash(false);
    });
})();