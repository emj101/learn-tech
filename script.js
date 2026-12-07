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

        /* Dismiss drawer when clicking links (helps same-page hash jumps) */
        menuDrawer.addEventListener('click', function (event) {
            const link = event.target.closest('a[href]');
            if (!link) {
                return;
            }
            closedByNavigation = true;
            menuDrawer.hidePopover();
        });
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
        const partDetails = Array.from(toc.querySelectorAll('.toc-details'));
        const theoryItems = Array.from(toc.querySelectorAll('.toc-theory-list > li'));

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
        filterInput.placeholder = 'Filter topics (e.g., ARIA, form, meta)...';

        const toggleAllBtn = document.createElement('button');
        toggleAllBtn.type = 'button';
        toggleAllBtn.className = 'toc-toggle-all-btn';

        const statusText = document.createElement('span');
        statusText.className = 'toc-filter-status';
        statusText.setAttribute('aria-live', 'polite');

        function updateToggleButtonLabel() {
            const allOpen = partDetails.every(function (detail) {
                return detail.open;
            });
            toggleAllBtn.textContent = allOpen ? 'Collapse All Parts' : 'Expand All Parts';
            toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
        }

        updateToggleButtonLabel();

        toggleAllBtn.addEventListener('click', function () {
            const shouldOpen = !partDetails.every(function (d) {
                return d.open;
            });
            partDetails.forEach(function (detail) {
                detail.open = shouldOpen;
            });
            updateToggleButtonLabel();
        });

        partDetails.forEach(function (detail) {
            detail.addEventListener('toggle', updateToggleButtonLabel);
        });

        filterInput.addEventListener('input', function () {
            const query = filterInput.value.trim().toLowerCase();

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

        /* Highlight currently visible section in TOC */
        if ('IntersectionObserver' in window) {
            const tocLinks = new Map();
            toc.querySelectorAll('a[href^="#"]').forEach(function (link) {
                const targetId = link.getAttribute('href').slice(1);
                if (targetId) {
                    tocLinks.set(targetId, link);
                }
            });

            const observedSections = Array.from(
                document.querySelectorAll('main .question-theory[id], main > section[id]')
            );

            let currentActiveLink = null;

            const observer = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) {
                            return;
                        }
                        const matchedLink = tocLinks.get(entry.target.id);
                        if (!matchedLink) {
                            return;
                        }
                        if (currentActiveLink) {
                            currentActiveLink.classList.remove('toc-current');
                            currentActiveLink.removeAttribute('aria-current');
                        }
                        matchedLink.classList.add('toc-current');
                        matchedLink.setAttribute('aria-current', 'location');
                        currentActiveLink = matchedLink;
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
       3. COPY CODE BUTTON FOR CODE PANELS
       ---------------------------------------------------------------------- */
    function initCodeCopyButtons() {
        const codePanels = document.querySelectorAll('.code-disclosure');
        if (!codePanels.length || !navigator.clipboard) {
            return;
        }

        codePanels.forEach(function (panel) {
            const pre = panel.querySelector('pre');
            const codeEl = pre ? pre.querySelector('code') : null;
            if (!pre || !codeEl) {
                return;
            }

            const toolbar = document.createElement('div');
            toolbar.className = 'code-toolbar';

            const label = document.createElement('span');
            label.className = 'code-lang-tag';
            label.textContent = 'HTML';

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'copy-code-btn';
            copyBtn.textContent = 'Copy code';

            copyBtn.addEventListener('click', function () {
                navigator.clipboard.writeText(codeEl.textContent).then(
                    function () {
                        copyBtn.textContent = 'Copied!';
                        copyBtn.classList.add('is-copied');
                        announce('Code copied to clipboard.');
                        window.setTimeout(function () {
                            copyBtn.textContent = 'Copy code';
                            copyBtn.classList.remove('is-copied');
                        }, 1800);
                    },
                    function () {
                        copyBtn.textContent = 'Copy failed';
                        announce('Could not copy code automatically.');
                    }
                );
            });

            toolbar.appendChild(label);
            toolbar.appendChild(copyBtn);
            panel.insertBefore(toolbar, pre);
        });
    }

    /* ----------------------------------------------------------------------
       4. HARDWARE IMAGE LIGHTBOX PREV/NEXT & FOCUS RESTORATION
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

    /* Initialize all enhancements */
    initGlobalMenu();
    initCourseToc();
    initCodeCopyButtons();
    initHardwareLightboxes();
    initBackToTop();

    /* Ensure TOC details are closed on load */
    const tocDetails = document.querySelectorAll('.toc-details');
    tocDetails.forEach(function (detail) {
        detail.open = false;
    });
})();