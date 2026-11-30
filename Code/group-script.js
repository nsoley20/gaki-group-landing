// =====================================================
// GAKI GROUP — script de page
// Odomètres · Portail GAKI Connect · Filiales en défilement horizontal
// Arc de l'Espoir · Heure de Dakar · Formulaire (mailto)
// (navbar, curseur, défilement, textes : Code/gaki-core.js)
// =====================================================
(function () {
    'use strict';

    const G = window.GAKI || {};
    const reduce = !!G.reduce;

    document.addEventListener('DOMContentLoaded', () => {
        const hasG = !!(window.gsap && window.ScrollTrigger);
        initOdometers();
        initPortal(hasG);
        initFiliales(hasG);
        initArc(hasG);
        initDakarClock();
        initForm();
    });

    /* ------------------------------------------------
       Odomètres — les chiffres roulent comme un compteur
    ------------------------------------------------ */
    function initOdometers() {
        document.querySelectorAll('.odo').forEach(el => {
            const value = el.dataset.odo;
            el.setAttribute('aria-label', value);
            el.textContent = '';
            const cols = [];
            value.split('').forEach(ch => {
                const col = document.createElement('span');
                col.className = 'odo-col';
                col.setAttribute('aria-hidden', 'true');
                for (let r = 0; r < 2; r++) for (let d = 0; d < 10; d++) {
                    const s = document.createElement('span'); s.textContent = d; col.appendChild(s);
                }
                col.dataset.d = ch;
                el.appendChild(col);
                cols.push(col);
            });
            const roll = () => cols.forEach((c, i) => {
                const d = parseInt(c.dataset.d, 10);
                c.style.transition = reduce ? 'none' : `transform ${1.8 + i * 0.35}s cubic-bezier(.2,.7,.1,1) ${i * 0.08}s`;
                c.style.transform = `translateY(-${10 + d}em)`;
            });
            if (reduce || !('IntersectionObserver' in window)) { roll(); return; }
            const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { roll(); io.disconnect(); } }, { threshold: 0.6 });
            io.observe(el);
        });
    }

    /* ------------------------------------------------
       Portail GAKI Connect — le cercle s'ouvre sur Dakar
    ------------------------------------------------ */
    function initPortal(hasG) {
        const win = document.getElementById('portalWindow');
        if (!win) return;
        const showAll = () => {
            win.style.setProperty('--r', '150%');
            win.querySelectorAll('.portal-content > *').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
        };
        if (!hasG || reduce) { showAll(); return; }
        const mm = gsap.matchMedia();
        mm.add('(min-width: 761px)', () => {
            const tl = gsap.timeline({
                scrollTrigger: { trigger: '.portal', start: 'top top', end: '+=150%', pin: true, scrub: 1 }
            });
            tl.fromTo(win, { '--r': '9%' }, { '--r': '150%', ease: 'power2.in', duration: 0.6 }, 0)
              .to('.portal-hint', { opacity: 0, duration: 0.12 }, 0)
              .to('.portal-content > *', { opacity: 1, y: 0, stagger: 0.05, duration: 0.25, ease: 'power2.out' }, 0.5)
              .to({}, { duration: 0.15 });
        });
        mm.add('(max-width: 760px)', showAll);
    }

    /* ------------------------------------------------
       Filiales — défilement horizontal + pétales
    ------------------------------------------------ */
    function initFiliales(hasG) {
        const pin = document.getElementById('filPin');
        const track = document.getElementById('filTrack');
        const petals = document.getElementById('filPetals');
        const nameEl = document.getElementById('filName');
        if (!pin || !track) return;
        const cards = Array.from(track.querySelectorAll('.fil-card'));
        const n = cards.length;

        // 7 pétales autour d'un cœur
        let petalEls = [];
        if (petals) {
            const NS = 'http://www.w3.org/2000/svg';
            for (let i = 0; i < n; i++) {
                const p = document.createElementNS(NS, 'path');
                p.setAttribute('d', 'M60 58 C51 44 51 22 60 8 C69 22 69 44 60 58 Z');
                p.setAttribute('transform', `rotate(${(i / n) * 360} 60 60)`);
                petals.appendChild(p);
                petalEls.push(p);
            }
            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', 6);
            petals.appendChild(c);
        }

        let current = -1;
        const setActive = i => {
            if (i === current) return;
            current = i;
            cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
            petalEls.forEach((p, k) => p.classList.toggle('is-on', k <= i));
            if (nameEl) nameEl.textContent = cards[i].querySelector('h3').textContent;
        };
        setActive(0);

        let st = null;
        G.resolveAnchor = id => {
            const k = cards.findIndex(c => '#' + c.id === id);
            if (k < 0 || !st) return null;
            return st.start + (k / (n - 1)) * (st.end - st.start);
        };

        if (!hasG || reduce) { cards.forEach(c => c.classList.add('is-active')); return; }

        const mm = gsap.matchMedia();
        mm.add('(min-width: 901px)', () => {
            const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const tween = gsap.to(track, {
                x: () => -dist(), ease: 'none',
                scrollTrigger: {
                    trigger: pin, start: 'top top', end: () => '+=' + dist(),
                    pin: true, scrub: 1, invalidateOnRefresh: true,
                    onUpdate: s => setActive(Math.round(s.progress * (n - 1)))
                }
            });
            st = tween.scrollTrigger;
            return () => { st = null; };
        });
        mm.add('(max-width: 900px)', () => {
            cards.forEach(c => c.classList.add('is-active'));
            return () => cards.forEach(c => c.classList.remove('is-active'));
        });
    }

    /* ------------------------------------------------
       Fondation — l'Arc de l'Espoir se trace au scroll
    ------------------------------------------------ */
    function initArc(hasG) {
        const stage = document.getElementById('arcStage');
        const line = document.getElementById('arcLine');
        if (!stage || !line) return;
        const pillars = Array.from(stage.querySelectorAll('.arc-pillar'));
        const lightAll = () => { line.style.setProperty('--arc', 0); pillars.forEach(p => p.classList.add('is-lit')); };
        if (!hasG || reduce) { lightAll(); return; }
        const mm = gsap.matchMedia();
        mm.add('(min-width: 901px)', () => {
            ScrollTrigger.create({
                trigger: stage, start: 'top 72%', end: 'bottom 62%', scrub: 0.6,
                onUpdate: s => {
                    line.style.setProperty('--arc', (1 - s.progress).toFixed(4));
                    pillars.forEach(p => p.classList.toggle('is-lit', s.progress >= parseFloat(p.dataset.at)));
                }
            });
        });
        mm.add('(max-width: 900px)', lightAll);
    }

    /* ------------------------------------------------
       Heure de Dakar (UTC+0) et état des bureaux
    ------------------------------------------------ */
    function initDakarClock() {
        const timeEl = document.getElementById('dakarTime');
        const status = document.getElementById('openStatus');
        const dot = document.getElementById('openDot');
        if (!timeEl) return;
        const tick = () => {
            const now = new Date();
            const h = now.getUTCHours(), m = now.getUTCMinutes(), day = now.getUTCDay();
            timeEl.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
            timeEl.setAttribute('datetime', now.toISOString());
            const t = h + m / 60;
            const open = (day >= 1 && day <= 5 && t >= 8 && t < 18) || (day === 6 && t >= 9 && t < 13);
            if (status) status.textContent = open ? '· Bureaux ouverts' : '· Bureaux fermés';
            if (dot) dot.classList.toggle('is-open', open);
            document.querySelectorAll('#hours li').forEach(li => {
                li.classList.toggle('is-today', li.dataset.days.split(',').map(Number).includes(day));
            });
        };
        tick();
        setInterval(tick, 20000);
    }

    /* ------------------------------------------------
       Formulaire de contact — mailto
    ------------------------------------------------ */
    function initForm() {
        if (!G.mailtoForm) return;
        G.mailtoForm(document.getElementById('contactForm'), {
            to: 'gakigroup@outlook.com',
            rules: [
                ['c-nom',     v => !!v,                'Indiquez votre nom et prénom.'],
                ['c-email',   v => !!v,                'Indiquez votre adresse email.'],
                ['c-email',   v => G.emailRE.test(v),  'L\'adresse email n\'est pas valide. Exemple : vous@exemple.sn'],
                ['c-message', v => !!v,                'Écrivez votre message.'],
                ['c-rgpd',    v => v === true,         'Cochez la case de consentement pour envoyer votre message.']
            ],
            subject: v => '[GAKI GROUP] ' + (v('c-sujet') || 'Message depuis le site') + ' – ' + v('c-nom'),
            body: v =>
                'NOM & PRÉNOM : ' + v('c-nom') + '\n' +
                'EMAIL        : ' + v('c-email') + '\n' +
                (v('c-sujet') ? 'SUJET        : ' + v('c-sujet') + '\n\n' : '\n') +
                'MESSAGE :\n' + v('c-message') + '\n\n---\nEnvoyé depuis le site GAKI GROUP',
            success: 'Votre messagerie s\'ouvre avec le message pré-rempli. Envoyez l\'email pour le transmettre : nous répondons sous 24 h.'
        });
    }
})();
