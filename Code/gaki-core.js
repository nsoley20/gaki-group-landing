// =====================================================
// GAKI — moteur commun (GAKI Group + GAKI Connect)
// Défilement fluide · Navbar · Curseur · Rideau de transition
// Découpe de texte · Décodage · Révélations · Effet aimant
// =====================================================
(function () {
    'use strict';

    const html   = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine   = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let resolveReady;
    const G = window.GAKI = {
        reduce, fine, lenis: null,
        ready: new Promise(r => (resolveReady = r))
    };
    html.classList.add('js');

    /* ------------------------------------------------
       Défilement fluide (Lenis) synchronisé avec GSAP
    ------------------------------------------------ */
    function initScroll() {
        const hasGsap = !!(window.gsap && window.ScrollTrigger);
        if (hasGsap) gsap.registerPlugin(ScrollTrigger);

        if (!reduce && window.Lenis) {
            const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 });
            G.lenis = lenis;
            if (hasGsap) {
                lenis.on('scroll', ScrollTrigger.update);
                gsap.ticker.add(t => lenis.raf(t * 1000));
                gsap.ticker.lagSmoothing(0);
            } else {
                const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
                requestAnimationFrame(raf);
            }
        }
        if (hasGsap && document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => ScrollTrigger.refresh());
        }
    }

    G.headerOffset = () => {
        const nav = document.getElementById('navbar');
        const sub = document.querySelector('.subnav');
        return (nav ? nav.offsetHeight : 0) + (sub ? sub.offsetHeight : 0) + 8;
    };

    G.scrollTo = (target, opts = {}) => {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        if (!el) return;
        const offset = -(opts.offset != null ? opts.offset : G.headerOffset());
        if (G.lenis) {
            G.lenis.scrollTo(el, { offset, duration: opts.duration || 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
        } else {
            const top = el.getBoundingClientRect().top + window.scrollY + offset;
            window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
        }
    };

    G.scrollToY = (y, opts = {}) => {
        if (G.lenis) G.lenis.scrollTo(y, { duration: opts.duration || 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
        else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    };

    /* ------------------------------------------------
       Effets de texte liés au scroll (GSAP)
       [data-rise]        : les mots émergent (masque + flou)
       [data-scrub-words] : les mots s'éclairent au rythme du scroll
       [data-fill]        : le grand marquage se remplit de lumière
    ------------------------------------------------ */
    function initScrollFX() {
        const hasG = !!(window.gsap && window.ScrollTrigger);

        document.querySelectorAll('[data-rise]').forEach(el => {
            const words = G.splitWords(el);
            if (reduce || !hasG) return;
            gsap.set(words, { yPercent: 110, opacity: 0, filter: 'blur(8px)' });
            ScrollTrigger.create({
                trigger: el, start: 'top 85%', once: true,
                onEnter: () => gsap.to(words, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', stagger: 0.06 })
            });
        });

        document.querySelectorAll('[data-scrub-words]').forEach(el => {
            const words = G.splitWords(el);
            if (reduce || !hasG) return;
            gsap.fromTo(words, { opacity: 0.12 }, {
                opacity: 1, ease: 'none', stagger: 0.08,
                scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 42%', scrub: true }
            });
        });

        // [data-fit] : le texte occupe exactement la largeur disponible
        const fits = Array.from(document.querySelectorAll('[data-fit]'));
        const fit = () => fits.forEach(el => {
            const inner = el.firstElementChild || el;
            el.style.fontSize = '100px';
            inner.style.display = 'inline-block';
            const w = inner.getBoundingClientRect().width;
            if (w > 0) el.style.fontSize = Math.floor(100 * el.clientWidth / w * 0.995) + 'px';
        });
        if (fits.length) {
            fit();
            window.addEventListener('resize', fit);
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); if (hasG) ScrollTrigger.refresh(); });
        }

        document.querySelectorAll('[data-fill]').forEach(el => {
            if (reduce || !hasG) { el.style.setProperty('--fill', '100%'); return; }
            ScrollTrigger.create({
                trigger: el, start: 'top 95%', end: 'bottom 55%', scrub: true,
                onUpdate: s => el.style.setProperty('--fill', (s.progress * 100).toFixed(1) + '%')
            });
        });
    }

    function initAnchors() {
        document.addEventListener('click', e => {
            const a = e.target.closest('a[href^="#"]');
            if (!a) return;
            const id = a.getAttribute('href');
            if (id.length < 2) return;
            const el = document.querySelector(id);
            if (!el) return;
            e.preventDefault();
            const y = G.resolveAnchor ? G.resolveAnchor(id) : null;
            if (y != null) G.scrollToY(y);
            else G.scrollTo(el);
            history.replaceState(null, '', id);
        });
    }

    /* ------------------------------------------------
       Navbar
    ------------------------------------------------ */
    function initNavbar() {
        const navbar = document.getElementById('navbar');
        const toggle = document.getElementById('navToggle');
        const menu   = document.getElementById('navMenu');
        if (!navbar) return;

        const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        if (!toggle || !menu) return;
        const setOpen = open => {
            toggle.classList.toggle('open', open);
            menu.classList.toggle('open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
            if (G.lenis) open ? G.lenis.stop() : G.lenis.start();
        };
        toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
        menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    }

    /* ------------------------------------------------
       Curseur — "reticle" (Connect) ou "bloom" (Group)
    ------------------------------------------------ */
    function initCursor() {
        const mode = document.body.dataset.cursor;
        if (!mode || !fine || reduce) return;
        html.classList.add('has-cursor');

        const root = document.createElement('div');
        root.className = 'cursor is-hidden';
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML = '<div class="cursor-ring"></div><div class="cursor-dot"></div>';
        document.body.appendChild(root);
        const ring = root.firstElementChild, dot = root.lastElementChild;

        const LOCK = 'a, button, summary, [role="tab"], [data-magnetic], .lotus-label';
        let mx = -100, my = -100, rx = -100, ry = -100, target = null, rw = 36, rh = 36;

        window.addEventListener('pointermove', e => {
            mx = e.clientX; my = e.clientY;
            root.classList.remove('is-hidden');
            const t = e.target.closest ? e.target.closest(LOCK) : null;
            const field = e.target.closest && e.target.closest('input, textarea, select');
            root.style.opacity = field ? '0' : '';
            if (t !== target) {
                target = t;
                root.classList.toggle('is-locked', !!t);
            }
        }, { passive: true });
        document.addEventListener('pointerleave', () => root.classList.add('is-hidden'));
        window.addEventListener('blur', () => root.classList.add('is-hidden'));

        (function loop() {
            dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
            let tx = mx, ty = my, tw = 36, th = 36;
            if (target && mode === 'reticle' && target.isConnected) {
                const r = target.getBoundingClientRect();
                tx = r.left + r.width / 2; ty = r.top + r.height / 2;
                tw = r.width + 14; th = r.height + 14;
            }
            rx += (tx - rx) * 0.2; ry += (ty - ry) * 0.2;
            if (mode === 'reticle') {
                rw += (tw - rw) * 0.22; rh += (th - rh) * 0.22;
                ring.style.width = rw + 'px'; ring.style.height = rh + 'px';
                ring.style.margin = `${-rh / 2}px 0 0 ${-rw / 2}px`;
            }
            ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
            requestAnimationFrame(loop);
        })();
    }

    /* ------------------------------------------------
       Effet aimant sur [data-magnetic]
    ------------------------------------------------ */
    function initMagnetic() {
        if (!fine || reduce) return;
        document.querySelectorAll('[data-magnetic]').forEach(el => {
            const strength = parseFloat(el.dataset.magnetic) || 0.3;
            el.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)';
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);
                el.style.transition = 'transform .15s linear';
                el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
            });
            el.addEventListener('pointerleave', () => {
                el.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
                el.style.transform = '';
            });
        });
    }

    /* ------------------------------------------------
       Rideau de transition entre les deux pages
    ------------------------------------------------ */
    function initCurtain() {
        const c = document.createElement('div');
        c.className = 'curtain';
        c.setAttribute('aria-hidden', 'true');
        c.innerHTML = '<div class="curtain-inner"><span class="curtain-label"></span><span class="curtain-title"></span><span class="curtain-bar"></span></div>';
        document.body.appendChild(c);
        const inner = c.firstElementChild;
        const label = inner.children[0], title = inner.children[1];

        // Arrivée : le rideau se lève
        let stored = null;
        try { stored = JSON.parse(sessionStorage.getItem('gaki-curtain') || 'null'); sessionStorage.removeItem('gaki-curtain'); } catch (e) { /* stockage indisponible */ }

        if (stored && !reduce && c.animate) {
            label.textContent = stored.label || '';
            title.textContent = stored.title || '';
            c.style.clipPath = 'inset(0 0 0 0)';
            inner.style.opacity = '1';
            const lift = () => {
                inner.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
                const a = c.animate(
                    [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
                    { duration: 1000, delay: 150, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }
                );
                setTimeout(resolveReady, 550);
                a.onfinish = () => { c.style.clipPath = 'inset(100% 0 0 0)'; a.cancel(); };
            };
            document.readyState === 'complete' ? setTimeout(lift, 200) : window.addEventListener('load', () => setTimeout(lift, 120), { once: true });
        } else {
            resolveReady();
        }

        // Départ : le rideau tombe, puis navigation
        document.addEventListener('click', e => {
            const a = e.target.closest('a[data-transition]');
            if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            if (reduce || !c.animate) return;
            e.preventDefault();
            const data = { label: a.dataset.transitionLabel || 'Transmission', title: a.dataset.transition || '' };
            try { sessionStorage.setItem('gaki-curtain', JSON.stringify(data)); } catch (err) { /* ignore */ }
            label.textContent = data.label;
            title.textContent = data.title;
            c.classList.add('is-covering');
            inner.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 350, fill: 'forwards', easing: 'cubic-bezier(.2,.7,.2,1)' });
            c.animate(
                [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
                { duration: 800, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }
            );
            setTimeout(() => { window.location.href = a.href; }, 1150);
        });

        // Retour arrière (bfcache) : remettre le rideau en place
        window.addEventListener('pageshow', e => {
            if (!e.persisted) return;
            c.getAnimations().forEach(an => an.cancel());
            inner.getAnimations().forEach(an => an.cancel());
            c.classList.remove('is-covering');
            c.style.clipPath = 'inset(100% 0 0 0)';
            inner.style.opacity = '0';
        });
    }

    /* ------------------------------------------------
       Découpe en mots (conserve <em>, <br>, etc.)
    ------------------------------------------------ */
    G.splitWords = function (el) {
        if (!el) return [];
        if (!el.dataset.split) {
            (function walk(node) {
                Array.from(node.childNodes).forEach(n => {
                    if (n.nodeType === 3) {
                        const frag = document.createDocumentFragment();
                        n.textContent.split(/(\s+)/).forEach(p => {
                            if (!p) return;
                            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
                            const w = document.createElement('span'); w.className = 'w';
                            const i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
                            w.appendChild(i); frag.appendChild(w);
                        });
                        n.replaceWith(frag);
                    } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('beacon')) {
                        walk(n);
                    }
                });
            })(el);
            el.dataset.split = '1';
        }
        return Array.from(el.querySelectorAll('.wi'));
    };

    /* ------------------------------------------------
       Décodage (texte brouillé qui se stabilise)
    ------------------------------------------------ */
    const GLYPHS = '01<>/\\|=+*#%ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    G.decode = function (el, duration = 900) {
        if (!el || reduce) return;
        const nodes = [];
        (function collect(n) {
            n.childNodes.forEach(c => {
                if (c.nodeType === 3 && c.textContent.trim()) nodes.push({ node: c, text: c.textContent });
                else if (c.nodeType === 1) collect(c);
            });
        })(el);
        const start = performance.now();
        (function frame(now) {
            const p = Math.min((now - start) / duration, 1);
            nodes.forEach(({ node, text }) => {
                let out = '';
                for (let i = 0; i < text.length; i++) {
                    const ch = text[i];
                    if (ch === ' ' || p >= 1 || i / text.length < p * 1.15 - 0.15) out += ch;
                    else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
                }
                node.textContent = out;
            });
            if (p < 1) requestAnimationFrame(frame);
        })(start);
    };

    /* ------------------------------------------------
       Révélations au scroll
    ------------------------------------------------ */
    function initReveal() {
        const els = document.querySelectorAll('.reveal');
        const decodes = document.querySelectorAll('[data-decode]');
        if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-in')); return; }
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                e.target.classList.add('is-in');
                if (e.target.hasAttribute('data-decode')) G.decode(e.target, 800);
                io.unobserve(e.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        els.forEach(el => io.observe(el));
        decodes.forEach(el => io.observe(el));
    }

    /* ------------------------------------------------
       Formulaire mailto générique
       data-mailto-subject, champs [data-label], règles [data-rule]
    ------------------------------------------------ */
    G.mailtoForm = function (form, cfg) {
        if (!form) return;
        const btn = form.querySelector('button[type="submit"]');
        const btnText = btn && btn.querySelector('.btn-text');
        const msg = form.querySelector('.form-msg');
        const idle = btnText ? btnText.textContent : '';

        const show = (type, text) => { msg.className = 'form-msg ' + type; msg.textContent = text; msg.hidden = false; };
        form.querySelectorAll('input, select, textarea').forEach(el => {
            el.addEventListener('input', () => el.removeAttribute('aria-invalid'));
            el.addEventListener('change', () => el.removeAttribute('aria-invalid'));
        });

        form.addEventListener('submit', e => {
            e.preventDefault();
            msg.hidden = true;
            for (const [id, ok, text] of cfg.rules) {
                const field = document.getElementById(id);
                const value = field.type === 'checkbox' ? field.checked : field.value.trim();
                if (!ok(value)) {
                    field.setAttribute('aria-invalid', 'true');
                    field.focus();
                    show('error', text);
                    return;
                }
            }
            const v = id => document.getElementById(id).value.trim();
            if (btn) btn.disabled = true;
            if (btnText) btnText.textContent = 'Ouverture de votre messagerie…';
            setTimeout(() => {
                if (btn) btn.disabled = false;
                if (btnText) btnText.textContent = idle;
                window.location.href = 'mailto:' + cfg.to + '?subject=' + encodeURIComponent(cfg.subject(v)) + '&body=' + encodeURIComponent(cfg.body(v));
                show('success', cfg.success);
            }, 500);
        });
    };
    G.emailRE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    /* ------------------------------------------------
       Thème clair / sombre
       - suit l'appareil par défaut, mémorise le choix
       - bascule : un cercle de lumière part du bouton
       - émet « gaki:theme » pour les scènes 3D
    ------------------------------------------------ */
    const lightMQ = window.matchMedia('(prefers-color-scheme: light)');
    G.theme = () => html.dataset.theme || (lightMQ.matches ? 'light' : 'dark');

    function initTheme() {
        const btn = document.getElementById('themeToggle');
        const meta = document.querySelector('meta[name="theme-color"]');
        const sync = () => {
            const t = G.theme();
            if (btn) {
                btn.setAttribute('aria-label', t === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
                btn.setAttribute('aria-pressed', String(t === 'light'));
            }
            if (meta) meta.setAttribute('content', t === 'light' ? '#F6F2FB' : '#0C0817');
        };
        const emit = () => document.dispatchEvent(new CustomEvent('gaki:theme', { detail: G.theme() }));
        sync();
        lightMQ.addEventListener('change', () => { if (!html.dataset.theme) { sync(); emit(); } });
        if (!btn) return;

        btn.addEventListener('click', () => {
            const next = G.theme() === 'dark' ? 'light' : 'dark';
            const apply = () => {
                html.dataset.theme = next;
                try { localStorage.setItem('gaki-theme', next); } catch (e) { /* ignore */ }
                sync();
                emit();
            };
            if (!document.startViewTransition || reduce) { apply(); return; }
            const r = btn.getBoundingClientRect();
            const x = r.left + r.width / 2, y = r.top + r.height / 2;
            const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
            const vt = document.startViewTransition(async () => {
                apply();
                await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
            });
            vt.ready.then(() => {
                html.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
                    { duration: 1000, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' }
                );
            }).catch(() => {});
        });
    }

    /* ------------------------------------------------
       Démarrage
    ------------------------------------------------ */
    document.addEventListener('DOMContentLoaded', () => {
        initTheme();
        initScroll();
        initAnchors();
        initNavbar();
        initCursor();
        initMagnetic();
        initCurtain();
        initReveal();
        initScrollFX();
    });
})();
