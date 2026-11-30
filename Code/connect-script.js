// =====================================================
// GAKI CONNECT — script de page
// Ouverture « acquisition du signal » · Horloge UTC · Sous-nav
// Onglets solutions · Halo des cartes · Formulaire B2B (mailto)
// (navbar, curseur, défilement, révélations : Code/gaki-core.js)
// =====================================================
(function () {
    'use strict';

    const G = window.GAKI || {};
    const reduce = !!G.reduce;

    /* ------------------------------------------------
       Ouverture — une fois par session, jamais après le rideau
    ------------------------------------------------ */
    let viaCurtain = false, seen = false;
    try {
        viaCurtain = !!sessionStorage.getItem('gaki-curtain');
        seen = !!sessionStorage.getItem('gaki-boot');
        sessionStorage.setItem('gaki-boot', '1');
    } catch (e) { /* stockage indisponible */ }

    G.bootDone = new Promise(resolve => {
        const boot = document.getElementById('boot');
        if (!boot || reduce || viaCurtain || seen) { resolve(); return; }

        const LINES = [
            ['Acquisition du signal', 'OK'],
            ['Liaison GEO · haute capacité', 'VERROUILLÉE'],
            ['Liaison LEO · basse latence', 'VERROUILLÉE'],
            ['Bande L · tous temps', 'VERROUILLÉE'],
            ['Landing local', 'DAKAR 14°40′N 17°26′W']
        ];
        const list = document.getElementById('bootLines');
        const meter = document.getElementById('bootMeter');
        const skip = document.getElementById('bootSkip');
        boot.hidden = false;
        document.documentElement.classList.add('is-booting');

        let done = false;
        const timers = [];
        const finish = () => {
            if (done) return;
            done = true;
            timers.forEach(clearTimeout);
            boot.animate(
                [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
                { duration: 900, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }
            ).onfinish = () => { boot.hidden = true; };
            document.documentElement.classList.remove('is-booting');
            setTimeout(resolve, 380);
        };

        LINES.forEach(([label, status], i) => {
            timers.push(setTimeout(() => {
                const li = document.createElement('li');
                if (i === LINES.length - 1) li.className = 'is-final';
                li.innerHTML = '<span>&gt; ' + label + '</span><span class="ok">' + status + '</span>';
                list.appendChild(li);
                if (G.decode) G.decode(li.lastElementChild, 380);
                meter.style.transition = 'transform .35s cubic-bezier(.2,.7,.2,1)';
                meter.style.transform = 'scaleX(' + (i + 1) / LINES.length + ')';
            }, 180 + i * 300));
        });
        timers.push(setTimeout(finish, 180 + LINES.length * 300 + 450));
        skip.addEventListener('click', finish);
        window.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') finish(); }, { once: true });
    });

    document.addEventListener('DOMContentLoaded', () => {
        initClock();
        initSubnav();
        initSolutions();
        initGlow();
        initAltimeter();
        initSignal();
        initForm();
    });

    /* ------------------------------------------------
       Horloge UTC (HUD)
    ------------------------------------------------ */
    function initClock() {
        const el = document.getElementById('utcClock');
        if (!el) return;
        const tick = () => {
            const iso = new Date().toISOString();
            el.textContent = iso.slice(11, 19);
            el.setAttribute('datetime', iso);
        };
        tick();
        setInterval(tick, 1000);
    }

    /* ------------------------------------------------
       Sous-nav — section active
    ------------------------------------------------ */
    function initSubnav() {
        const links = Array.from(document.querySelectorAll('.subnav-link'));
        if (!links.length || !('IntersectionObserver' in window)) return;
        const track = document.querySelector('.subnav-track');
        const setActive = id => {
            links.forEach(l => {
                const on = l.dataset.section === id;
                l.classList.toggle('active', on);
                if (on) {
                    l.setAttribute('aria-current', 'location');
                    if (track && track.scrollWidth > track.clientWidth) {
                        track.scrollTo({ left: l.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
                    }
                } else {
                    l.removeAttribute('aria-current');
                }
            });
        };
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
        }, { rootMargin: '-40% 0px -55% 0px' });
        links.forEach(l => {
            const sec = document.getElementById(l.dataset.section);
            if (sec) io.observe(sec);
        });
    }

    /* ------------------------------------------------
       Onglets solutions (ARIA tabs)
    ------------------------------------------------ */
    function initSolutions() {
        const tabs = Array.from(document.querySelectorAll('.sol-tab'));
        const diagram = document.getElementById('solDiagram');
        if (!tabs.length) return;
        const LAYERS = ['leo', 'geo', 'l', 'sea', 'ground'];

        function select(tab, focus) {
            tabs.forEach(t => {
                const on = t === tab;
                t.setAttribute('aria-selected', String(on));
                t.tabIndex = on ? 0 : -1;
                const panel = document.getElementById(t.getAttribute('aria-controls'));
                if (panel) panel.hidden = !on;
            });
            if (diagram) {
                const show = (tab.dataset.layers || '').split(/\s+/);
                LAYERS.forEach(l => diagram.classList.toggle('show-' + l, show.includes(l)));
            }
            if (focus) tab.focus();
        }

        // Défilement : les 4 solutions défilent pendant que le bloc reste figé (grand écran)
        let st = null;
        const sol = document.querySelector('.sol');
        const prog = document.getElementById('solProg');
        if (window.gsap && window.ScrollTrigger && !reduce && sol) {
            gsap.matchMedia().add('(min-width: 1001px)', () => {
                let cur = 0;
                st = ScrollTrigger.create({
                    trigger: sol,
                    start: () => 'top ' + (G.headerOffset ? G.headerOffset() + 16 : 140),
                    end: () => '+=' + Math.round(window.innerHeight * 1.8),
                    pin: true, invalidateOnRefresh: true,
                    onToggle: s => sol.classList.toggle('is-pinned', s.isActive),
                    onUpdate: s => {
                        if (prog) prog.style.transform = 'scaleX(' + s.progress.toFixed(3) + ')';
                        tabs.forEach((t, k) => t.style.setProperty('--tp', Math.min(1, Math.max(0, s.progress * tabs.length - k)).toFixed(3)));
                        const i = Math.min(tabs.length - 1, Math.floor(s.progress * tabs.length));
                        if (i !== cur) { cur = i; select(tabs[i], false); }
                    }
                });
                return () => { st = null; sol.classList.remove('is-pinned'); };
            });
        }

        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => {
                select(tab, false);
                if (st && G.scrollToY && window.scrollY > st.start - 300 && window.scrollY < st.end + 300) {
                    G.scrollToY(st.start + ((i + 0.5) / tabs.length) * (st.end - st.start), { duration: 1 });
                }
            });
            tab.addEventListener('keydown', e => {
                let next = null;
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
                if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
                if (e.key === 'Home') next = tabs[0];
                if (e.key === 'End') next = tabs[tabs.length - 1];
                if (next) { e.preventDefault(); select(next, true); }
            });
        });
    }

    /* ------------------------------------------------
       Halo qui suit le pointeur sur les cartes
    ------------------------------------------------ */
    function initGlow() {
        document.querySelectorAll('.distinct-list li').forEach(li => {
            li.addEventListener('pointermove', e => {
                const r = li.getBoundingClientRect();
                li.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                li.style.setProperty('--my', (e.clientY - r.top) + 'px');
            });
        });

        if (reduce || !G.fine) return;
        // Partenaires : inclinaison 3D
        document.querySelectorAll('.partner').forEach(card => {
            card.addEventListener('pointermove', e => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                card.style.transition = 'transform .1s linear, border-color .4s';
                card.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translateZ(0)`;
            });
            card.addEventListener('pointerleave', () => {
                card.style.transition = 'transform .8s cubic-bezier(.2,.7,.2,1), border-color .4s';
                card.style.transform = '';
            });
        });
        // Garanties : l'étiquette se redécode au survol
        document.querySelectorAll('.guard').forEach(g => {
            const tag = g.querySelector('.tag');
            g.addEventListener('pointerenter', () => G.decode && G.decode(tag, 500));
        });
    }

    /* ------------------------------------------------
       Altimètre — de l'orbite GEO (35 786 km) au sol de Dakar
    ------------------------------------------------ */
    function initAltimeter() {
        const alt = document.getElementById('alt');
        if (!alt) return;
        const fill = document.getElementById('altFill'), sat = document.getElementById('altSat');
        const val = document.getElementById('altVal'), zone = document.getElementById('altZone');
        const track = alt.querySelector('.alt-track');
        let ticking = false;
        const update = () => {
            ticking = false;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
            const km = 35786 * Math.pow(1 - p, 5);
            val.textContent = km >= 1 ? Math.round(km).toLocaleString('fr-FR') : '0';
            zone.textContent = km >= 20000 ? 'Orbite GEO' : km >= 2000 ? 'Descente' : km >= 160 ? 'Orbite LEO' : km >= 1 ? 'Atmosphère' : 'Sol · Dakar';
            fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
            sat.style.transform = 'translateY(' + (p * track.offsetHeight).toFixed(1) + 'px)';
            sat.classList.toggle('is-landed', p > 0.995);
            alt.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.5);
        };
        window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        window.addEventListener('resize', update);
        update();
    }

    /* ------------------------------------------------
       Qualité du signal — se renforce à chaque champ requis rempli
    ------------------------------------------------ */
    function initSignal() {
        const wrap = document.querySelector('.signal');
        if (!wrap) return;
        const bars = wrap.querySelectorAll('.signal-bars i');
        const text = document.getElementById('signalText');
        const emailRE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const checks = [
            () => document.getElementById('cf-name').value.trim(),
            () => document.getElementById('cf-org').value.trim(),
            () => emailRE.test(document.getElementById('cf-email').value.trim()),
            () => document.getElementById('cf-sector').value,
            () => document.getElementById('cf-need').value.trim()
        ];
        const LABELS = ['en attente', 'faible', 'faible', 'en acquisition', 'en acquisition', 'verrouillé'];
        const update = () => {
            const n = checks.filter(c => c()).length;
            bars.forEach((b, i) => b.classList.toggle('on', i < n));
            wrap.classList.toggle('is-locked', n === checks.length);
            text.textContent = LABELS[n];
        };
        document.getElementById('b2bForm').addEventListener('input', update);
        document.getElementById('b2bForm').addEventListener('change', update);
        update();
    }

    /* ------------------------------------------------
       Formulaire B2B — mailto
    ------------------------------------------------ */
    function initForm() {
        const form    = document.getElementById('b2bForm');
        const btn     = document.getElementById('b2bSubmitBtn');
        const btnText = document.getElementById('b2bBtnText');
        const msg     = document.getElementById('b2bFormMsg');
        if (!form || !btn || !btnText || !msg) return;

        const val = id => document.getElementById(id).value.trim();
        const emailRE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const RULES = [
            ['cf-name',   v => !!v,             'Indiquez votre nom et prénom.'],
            ['cf-org',    v => !!v,             'Indiquez votre organisation.'],
            ['cf-email',  v => !!v,             'Indiquez votre adresse email professionnelle.'],
            ['cf-email',  v => emailRE.test(v), 'L\'adresse email n\'est pas valide. Exemple : nom@institution.sn'],
            ['cf-sector', v => !!v,             'Sélectionnez votre secteur d\'activité.'],
            ['cf-need',   v => !!v,             'Décrivez votre besoin en connectivité.']
        ];
        const showMsg = (type, text) => { msg.className = 'form-msg ' + type; msg.textContent = text; msg.hidden = false; };

        form.querySelectorAll('input, select, textarea').forEach(el => {
            el.addEventListener('input', () => el.removeAttribute('aria-invalid'));
        });

        form.addEventListener('submit', e => {
            e.preventDefault();
            msg.hidden = true;
            form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
            for (const [id, ok, text] of RULES) {
                if (!ok(val(id))) {
                    const field = document.getElementById(id);
                    field.setAttribute('aria-invalid', 'true');
                    field.focus();
                    showMsg('error', text);
                    return;
                }
            }
            const name = val('cf-name'), org = val('cf-org'), email = val('cf-email');
            const phone = val('cf-phone'), sector = val('cf-sector'), need = val('cf-need');
            const subject = encodeURIComponent('[GAKI Connect] Demande d\'étude technique – ' + org);
            const body = encodeURIComponent(
                'NOM & PRÉNOM : ' + name + '\n' +
                'ORGANISATION : ' + org + '\n' +
                'EMAIL        : ' + email + '\n' +
                (phone ? 'TÉLÉPHONE    : ' + phone + '\n' : '') +
                'SECTEUR      : ' + sector + '\n\n' +
                'BESOIN EN CONNECTIVITÉ :\n' + need + '\n\n' +
                '---\nDemande envoyée depuis la page GAKI Connect'
            );
            btn.disabled = true;
            btnText.textContent = 'Ouverture de votre messagerie…';
            setTimeout(() => {
                btn.disabled = false;
                btnText.textContent = 'Envoyer ma demande';
                window.location.href = 'mailto:gakigroup@outlook.com?subject=' + subject + '&body=' + body;
                showMsg('success', 'Votre messagerie s\'ouvre avec la demande pré-remplie. Envoyez l\'email pour la transmettre : notre équipe répond sous 48 h.');
            }, 500);
        });
    }
})();
