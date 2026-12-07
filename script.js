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

    /* ----------------------------------------------------------------------
       6. INTERACTIVE HTML CODE PLAYGROUNDS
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

    function buildPreviewDocument(rawCode) {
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

        const styleTag = '<style data-g1-preview-base>\n' + baseCss + '\n</style>';

        if (/<!doctype\b|<html\b/i.test(rawCode)) {
            if (/<\/head>/i.test(rawCode)) {
                return rawCode.replace(/<\/head>/i, function (match) {
                    return styleTag + '\n' + match;
                });
            }
            if (/<body\b[^>]*>/i.test(rawCode)) {
                return rawCode.replace(/<body\b[^>]*>/i, function (match) {
                    return match + '\n' + styleTag;
                });
            }
            return styleTag + '\n' + rawCode;
        }

        return (
            '<!DOCTYPE html>\n' +
            '<html lang="en">\n' +
            '<head>\n' +
            '<meta charset="UTF-8" />\n' +
            '<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
            styleTag + '\n' +
            '</head>\n' +
            '<body>\n' +
            rawCode + '\n' +
            '</body>\n' +
            '</html>'
        );
    }

    function copyTextToClipboard(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            const temp = document.createElement('textarea');
            temp.value = text;
            temp.setAttribute('readonly', '');
            temp.style.position = 'fixed';
            temp.style.left = '-9999px';
            document.body.appendChild(temp);
            temp.select();
            try {
                const ok = document.execCommand('copy');
                document.body.removeChild(temp);
                if (ok) {
                    resolve();
                } else {
                    reject(new Error('Copy command failed'));
                }
            } catch (err) {
                document.body.removeChild(temp);
                reject(err);
            }
        });
    }

    function initCodePlaygrounds() {
        const playgrounds = Array.from(document.querySelectorAll('.code-playground'));
        if (!playgrounds.length) {
            return;
        }

        playgrounds.forEach(function (container, idx) {
            const textarea = container.querySelector('.playground-textarea');
            if (!textarea) {
                return;
            }

            const initialCode = textarea.value;
            const titleText = container.getAttribute('data-title') || ('HTML Example ' + (idx + 1));
            const noteText = container.getAttribute('data-note') || '';

            /* Header bar */
            const header = document.createElement('div');
            header.className = 'playground-header';

            const titleGroup = document.createElement('div');
            titleGroup.className = 'playground-title-group';

            const badge = document.createElement('span');
            badge.className = 'playground-badge';
            badge.textContent = 'Interactive HTML';

            const titleEl = document.createElement('span');
            titleEl.className = 'playground-title';
            titleEl.textContent = titleText;

            titleGroup.appendChild(badge);
            titleGroup.appendChild(titleEl);

            const actions = document.createElement('div');
            actions.className = 'playground-actions';

            const runBtn = document.createElement('button');
            runBtn.type = 'button';
            runBtn.className = 'pg-btn pg-btn-run';
            runBtn.textContent = 'Run';
            runBtn.setAttribute('aria-label', 'Run HTML code for ' + titleText);

            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.className = 'pg-btn pg-btn-reset';
            resetBtn.textContent = 'Reset';
            resetBtn.setAttribute('aria-label', 'Reset code for ' + titleText + ' to original example');

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'pg-btn pg-btn-copy';
            copyBtn.textContent = 'Copy Code';
            copyBtn.setAttribute('aria-label', 'Copy current code for ' + titleText);

            actions.appendChild(runBtn);
            actions.appendChild(resetBtn);
            actions.appendChild(copyBtn);

            header.appendChild(titleGroup);
            header.appendChild(actions);

            /* Workspace */
            const workspace = document.createElement('div');
            workspace.className = 'playground-workspace';

            /* Editor pane */
            const editorPane = document.createElement('div');
            editorPane.className = 'playground-pane playground-editor-pane';

            const editorBar = document.createElement('div');
            editorBar.className = 'playground-pane-bar';

            const editorLabel = document.createElement('span');
            editorLabel.className = 'playground-pane-label';
            editorLabel.textContent = 'HTML Editor';

            const kbdHint = document.createElement('span');
            kbdHint.className = 'playground-kbd-hint';
            kbdHint.textContent = 'Tab: indent \u00b7 Esc: exit \u00b7 Ctrl+Enter: run';

            editorBar.appendChild(editorLabel);
            editorBar.appendChild(kbdHint);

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

            textarea.setAttribute('spellcheck', 'false');
            textarea.setAttribute('autocomplete', 'off');
            textarea.setAttribute('autocapitalize', 'off');
            if (!textarea.getAttribute('aria-label')) {
                textarea.setAttribute('aria-label', 'HTML code editor for ' + titleText);
            }

            /* Preview pane */
            const previewPane = document.createElement('div');
            previewPane.className = 'playground-pane playground-preview-pane';

            const previewBar = document.createElement('div');
            previewBar.className = 'playground-pane-bar';

            const previewLabel = document.createElement('span');
            previewLabel.className = 'playground-pane-label';
            previewLabel.textContent = 'Live Browser Preview';

            const statusBadge = document.createElement('span');
            statusBadge.className = 'playground-status';
            statusBadge.setAttribute('aria-live', 'polite');
            statusBadge.textContent = 'Rendered';

            previewBar.appendChild(previewLabel);
            previewBar.appendChild(statusBadge);

            const previewWrap = document.createElement('div');
            previewWrap.className = 'playground-preview-wrap';

            const previewFrame = document.createElement('iframe');
            previewFrame.className = 'playground-preview-frame';
            /* Least-privilege sandbox: allow form controls/submission inside isolated opaque frame without scripts, parent access, popups, or top navigation */
            previewFrame.setAttribute('sandbox', 'allow-forms');
            previewFrame.setAttribute('title', 'Live browser preview for ' + titleText);

            previewWrap.appendChild(previewFrame);
            previewPane.appendChild(previewBar);
            previewPane.appendChild(previewWrap);

            /* Footer */
            const footer = document.createElement('div');
            footer.className = 'playground-footer';

            if (noteText) {
                const noteEl = document.createElement('p');
                noteEl.className = 'playground-note';
                noteEl.textContent = noteText;
                footer.appendChild(noteEl);
            }

            const disclaimer = document.createElement('p');
            disclaimer.className = 'playground-disclaimer';
            disclaimer.textContent =
                'Live browser rendering of your current code in an isolated sandbox (scripts disabled). Browsers forgive many syntax errors, so visual output does not guarantee valid HTML.';
            footer.appendChild(disclaimer);

            /* Assemble DOM cleanly without detaching textarea unnecessarily */
            container.insertBefore(header, textarea);
            container.insertBefore(workspace, textarea);
            container.appendChild(footer);

            codeStage.appendChild(highlightPre);
            codeStage.appendChild(textarea);

            editorShell.appendChild(gutter);
            editorShell.appendChild(codeStage);

            editorPane.appendChild(editorBar);
            editorPane.appendChild(editorShell);

            workspace.appendChild(editorPane);
            workspace.appendChild(previewPane);

            let debounceTimer = null;
            let statusResetTimer = null;

            function syncEditorVisuals() {
                const value = textarea.value;
                const lineCount = value.split('\n').length;
                const lines = [];
                for (let n = 1; n <= lineCount; n += 1) {
                    lines.push(String(n));
                }
                gutter.textContent = lines.join('\n');
                renderHighlightedHtml(highlightCode, value);
                highlightPre.scrollTop = textarea.scrollTop;
                highlightPre.scrollLeft = textarea.scrollLeft;
                gutter.scrollTop = textarea.scrollTop;
            }

            function renderPreview(statusLabel) {
                previewFrame.srcdoc = buildPreviewDocument(textarea.value);
                statusBadge.classList.remove('is-pending');
                statusBadge.classList.add('is-updated');
                statusBadge.textContent = statusLabel || 'Updated';

                window.clearTimeout(statusResetTimer);
                statusResetTimer = window.setTimeout(function () {
                    statusBadge.classList.remove('is-updated');
                }, 1400);
            }

            textarea.addEventListener('input', function () {
                syncEditorVisuals();
                statusBadge.classList.remove('is-updated');
                statusBadge.classList.add('is-pending');
                statusBadge.textContent = 'Updating...';

                window.clearTimeout(debounceTimer);
                debounceTimer = window.setTimeout(function () {
                    renderPreview('Auto-updated');
                }, 350);
            });

            textarea.addEventListener('scroll', function () {
                highlightPre.scrollTop = textarea.scrollTop;
                highlightPre.scrollLeft = textarea.scrollLeft;
                gutter.scrollTop = textarea.scrollTop;
            });

            textarea.addEventListener('keydown', function (event) {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                    event.preventDefault();
                    window.clearTimeout(debounceTimer);
                    renderPreview('Updated (Run)');
                    announce('Preview updated from current code.');
                    return;
                }

                if (event.key === 'Escape') {
                    event.preventDefault();
                    runBtn.focus();
                    return;
                }

                if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
                    event.preventDefault();
                    const start = textarea.selectionStart;
                    const end = textarea.selectionEnd;
                    const value = textarea.value;

                    if (event.shiftKey) {
                        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                        if (value.slice(lineStart, lineStart + 2) === '  ') {
                            textarea.value = value.slice(0, lineStart) + value.slice(lineStart + 2);
                            const nextStart = Math.max(lineStart, start - 2);
                            const nextEnd = Math.max(lineStart, end - 2);
                            textarea.setSelectionRange(nextStart, nextEnd);
                        }
                    } else {
                        textarea.value = value.slice(0, start) + '  ' + value.slice(end);
                        textarea.setSelectionRange(start + 2, start + 2);
                    }

                    syncEditorVisuals();
                    statusBadge.classList.remove('is-updated');
                    statusBadge.classList.add('is-pending');
                    statusBadge.textContent = 'Updating...';
                    window.clearTimeout(debounceTimer);
                    debounceTimer = window.setTimeout(function () {
                        renderPreview('Auto-updated');
                    }, 350);
                }
            });

            runBtn.addEventListener('click', function () {
                window.clearTimeout(debounceTimer);
                renderPreview('Updated (Run)');
                announce('Preview updated from current code.');
            });

            resetBtn.addEventListener('click', function () {
                window.clearTimeout(debounceTimer);
                textarea.value = initialCode;
                syncEditorVisuals();
                renderPreview('Reset to original');
                announce('Code reset to original example.');
            });

            copyBtn.addEventListener('click', function () {
                copyTextToClipboard(textarea.value).then(
                    function () {
                        copyBtn.textContent = 'Copied!';
                        copyBtn.classList.add('is-copied');
                        announce('Current code copied to clipboard.');
                        window.setTimeout(function () {
                            copyBtn.textContent = 'Copy Code';
                            copyBtn.classList.remove('is-copied');
                        }, 1800);
                    },
                    function () {
                        copyBtn.textContent = 'Copy failed';
                        announce('Could not copy code automatically.');
                        window.setTimeout(function () {
                            copyBtn.textContent = 'Copy Code';
                        }, 1800);
                    }
                );
            });

            syncEditorVisuals();
            renderPreview('Rendered');
        });
    }

    /* Initialize all enhancements */
    initGlobalMenu();
    initCourseToc();
    initCodeCopyButtons();
    initCodePlaygrounds();
    initHardwareLightboxes();
    initBackToTop();

    /* Ensure TOC details are closed on load */
    const tocDetails = document.querySelectorAll('.toc-details');
    tocDetails.forEach(function (detail) {
        detail.open = false;
    });
})();