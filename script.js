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
                    closeBtn.focus();
                }
            } else if (!closedByNavigation) {
                menuBtn.focus();
            }
        });

        const menuToggleButtons = Array.from(
            menuDrawer.querySelectorAll('.menu-toggle-btn[aria-expanded][aria-controls]')
        );

        menuToggleButtons.forEach(function (btn) {
            const targetId = btn.getAttribute('aria-controls');
            const panel = targetId ? document.getElementById(targetId) : null;
            btn.setAttribute('aria-expanded', 'false');
            if (panel) {
                panel.hidden = true;
            }
        });

        menuDrawer.addEventListener('click', function (event) {
            const toggleBtn = event.target.closest('.menu-toggle-btn[aria-expanded][aria-controls]');
            if (toggleBtn && menuDrawer.contains(toggleBtn)) {
                const targetId = toggleBtn.getAttribute('aria-controls');
                const panel = targetId ? document.getElementById(targetId) : null;
                if (panel) {
                    const nextExpanded = toggleBtn.getAttribute('aria-expanded') !== 'true';
                    toggleBtn.setAttribute('aria-expanded', String(nextExpanded));
                    panel.hidden = !nextExpanded;
                }
                return;
            }

            const link = event.target.closest('a[href]');
            if (!link) {
                return;
            }
            closedByNavigation = true;
            menuDrawer.hidePopover();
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

        /* Collapse all panels on initial load */
        if (isThreeLevelAccordion) {
            toggleButtons.forEach(function (btn) {
                const targetId = btn.getAttribute('aria-controls');
                const panel = targetId ? document.getElementById(targetId) : null;
                btn.setAttribute('aria-expanded', 'false');
                if (panel) {
                    panel.hidden = true;
                }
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
        filterInput.placeholder = 'Filter topics (e.g., ARIA, flexbox, grid, meta)...';

        const toggleAllBtn = document.createElement('button');
        toggleAllBtn.type = 'button';
        toggleAllBtn.className = 'toc-toggle-all-btn';

        const statusText = document.createElement('span');
        statusText.className = 'toc-filter-status';
        statusText.setAttribute('aria-live', 'polite');

        function setPanelState(btn, expanded) {
            const targetId = btn.getAttribute('aria-controls');
            const panel = targetId ? document.getElementById(targetId) : null;
            btn.setAttribute('aria-expanded', String(expanded));
            if (panel) {
                panel.hidden = !expanded;
            }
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
       5. BACK-TO-TOP BUTTON FOR LONG PAGES
       ---------------------------------------------------------------------- */
    function initBackToTop() {
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'back-to-top-btn';
        backBtn.textContent = '\u2191 Top';
        backBtn.setAttribute('aria-label', 'Scroll back to top');

        document.body.appendChild(backBtn);

        function updateVisibility() {
            const shouldShow = window.scrollY > 420;
            backBtn.classList.toggle('is-visible', shouldShow);
            backBtn.tabIndex = shouldShow ? 0 : -1;
            backBtn.setAttribute('aria-hidden', String(!shouldShow));
        }

        backBtn.addEventListener('click', function () {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
            const firstHeading = document.querySelector('main h1');
            if (firstHeading) {
                firstHeading.setAttribute('tabindex', '-1');
                firstHeading.focus({ preventScroll: true });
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

        const baseCss =
            '*, *::before, *::after { box-sizing: border-box; }\n' +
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
            js: { label: 'JS', file: 'script.js' }
        };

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

            /* Top Toolbar */
            const topbar = document.createElement('div');
            topbar.className = 'playground-topbar';

            const tabsWrap = document.createElement('div');
            tabsWrap.className = 'playground-tabs';

            const tabButtons = {};
            if (editorOrder.length === 1) {
                const singleMeta = roleMeta[editorOrder[0]] || { label: 'CODE' };
                const badge = document.createElement('span');
                badge.className = 'playground-mode-badge';
                badge.textContent = singleMeta.label + ' Playground';
                tabsWrap.appendChild(badge);
            } else {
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
            }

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

            const clearBtn = document.createElement('button');
            clearBtn.type = 'button';
            clearBtn.className = 'pg-btn pg-btn-clear';
            clearBtn.textContent = 'Clear';
            clearBtn.title = 'Clear active editor';

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'pg-btn pg-btn-copy';
            copyBtn.textContent = 'Copy';
            copyBtn.title = 'Copy active code';

            const expandBtn = document.createElement('button');
            expandBtn.type = 'button';
            expandBtn.className = 'pg-btn pg-btn-expand';
            expandBtn.textContent = 'Expand';
            expandBtn.setAttribute('aria-pressed', 'false');
            expandBtn.title = 'Toggle full-width preview';

            actionsWrap.appendChild(runBtn);
            actionsWrap.appendChild(resetBtn);
            actionsWrap.appendChild(clearBtn);
            actionsWrap.appendChild(copyBtn);
            actionsWrap.appendChild(expandBtn);

            topbar.appendChild(tabsWrap);
            topbar.appendChild(actionsWrap);

            /* Workspace */
            const workspace = document.createElement('div');
            workspace.className = 'playground-workspace';

            /* Editor pane */
            const editorPane = document.createElement('div');
            editorPane.className = 'playground-pane playground-editor-pane';

            const editorBar = document.createElement('div');
            editorBar.className = 'playground-pane-bar playground-pane-bar-code';

            const editorLabel = document.createElement('span');
            editorLabel.className = 'playground-pane-label';

            const editorStatus = document.createElement('span');
            editorStatus.className = 'playground-status-pill';
            editorStatus.textContent = 'Original';

            editorBar.appendChild(editorLabel);
            editorBar.appendChild(editorStatus);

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
            previewFrame.setAttribute('title', 'Output preview ' + (idx + 1));

            const placeholder = document.createElement('div');
            placeholder.className = 'playground-preview-placeholder';

            const placeholderText = document.createElement('p');
            placeholderText.className = 'playground-placeholder-text';
            placeholderText.textContent = 'Edit the code and click Run to preview live output.';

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

            container.insertBefore(topbar, container.firstChild);
            container.insertBefore(workspace, topbar.nextSibling);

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

            playgroundRegistry.set(playgroundId, {
                frame: previewFrame,
                onSandboxMessage: appendConsoleLine
            });

            function updateDirtyIndicators() {
                let anyDirty = false;
                editorOrder.forEach(function (role) {
                    const isDirty = editors[role].textarea.value !== editors[role].initialValue;
                    if (isDirty) {
                        anyDirty = true;
                    }
                    if (tabButtons[role]) {
                        tabButtons[role].classList.toggle('is-dirty', isDirty);
                    }
                });

                if (anyDirty) {
                    editorStatus.textContent = 'Modified';
                    editorStatus.className = 'playground-status-pill is-dirty';
                } else {
                    editorStatus.textContent = 'Original';
                    editorStatus.className = 'playground-status-pill';
                }
            }

            function syncEditorVisuals() {
                const current = editors[activeRole];
                if (!current) {
                    return;
                }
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

            function runPlayground() {
                const htmlCode = editors.html ? editors.html.textarea.value : '';
                const cssCode = editors.css ? editors.css.textarea.value : '';
                const jsCode = editors.js ? editors.js.textarea.value : '';
                const hasScripts = Boolean(jsCode.trim()) ||
                    /<script\b/i.test(htmlCode) ||
                    /\bon[a-z]+\s*=/i.test(htmlCode);

                hasExecuted = true;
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
                announce('Code executed. Output updated.');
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

                if (hasExecuted) {
                    runPlayground();
                } else {
                    placeholder.hidden = false;
                    previewFrame.removeAttribute('srcdoc');
                    setPreviewStatus('Ready', '');
                }

                announce('Playground reset to original code.');
            }

            function clearActiveEditor() {
                const current = editors[activeRole];
                if (!current) {
                    return;
                }
                current.textarea.value = '';
                syncEditorVisuals();
                if (hasExecuted) {
                    setPreviewStatus('Pending Run', 'is-dirty');
                }
                current.textarea.focus();
                announce(roleMeta[activeRole].label + ' editor cleared.');
            }

            function copyActiveCode() {
                const current = editors[activeRole];
                if (!current) {
                    return;
                }
                const text = current.textarea.value;

                function confirmCopied() {
                    copyBtn.textContent = 'Copied!';
                    window.setTimeout(function () {
                        copyBtn.textContent = 'Copy';
                    }, 1500);
                }

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(confirmCopied).catch(function () {
                        current.textarea.select();
                        document.execCommand('copy');
                        confirmCopied();
                    });
                } else {
                    current.textarea.select();
                    document.execCommand('copy');
                    confirmCopied();
                }
            }

            function toggleExpand() {
                const nextExpanded = !container.classList.contains('is-expanded');
                container.classList.toggle('is-expanded', nextExpanded);
                expandBtn.setAttribute('aria-pressed', nextExpanded ? 'true' : 'false');
                expandBtn.textContent = nextExpanded ? 'Compact' : 'Expand';
            }

            Object.keys(tabButtons).forEach(function (role) {
                tabButtons[role].addEventListener('click', function () {
                    switchTab(role);
                    editors[role].textarea.focus();
                });
            });

            runBtn.addEventListener('click', runPlayground);
            placeholderRunBtn.addEventListener('click', runPlayground);
            resetBtn.addEventListener('click', resetPlayground);
            clearBtn.addEventListener('click', clearActiveEditor);
            copyBtn.addEventListener('click', copyActiveCode);
            expandBtn.addEventListener('click', toggleExpand);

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
                        runPlayground();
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

            syncEditorVisuals();
        });
    }

    /* Initialize all enhancements */
    initGlobalMenu();
    initCourseToc();
    initCodePlaygrounds();
    initHardwareLightboxes();
    initBackToTop();

    /* Ensure TOC details are closed on load */
    const tocDetails = document.querySelectorAll('.toc-details');
    tocDetails.forEach(function (detail) {
        detail.open = false;
    });
})();