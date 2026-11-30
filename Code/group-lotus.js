// =====================================================
// GAKI GROUP — « Le Lotus »
// Poussière d'étoiles → lotus de lumière posé sur l'eau (Atlantique, Dakar)
// Bords des pétales cramoisis (comme le logo) · cœur ambre = le Groupe
// Défilement : vue du dessus → mandala, 7 pétales = 7 filiales
// =====================================================
import * as THREE from 'three';

const G = window.GAKI || { reduce: false, ready: Promise.resolve() };
const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const RINGS = [
    { n: 5, L: 0.62, W: 0.25, bud: 8,  open: 24, curl: 26, off: 0,             y: 0.06, per: 700  },
    { n: 7, L: 0.88, W: 0.31, bud: 12, open: 50, curl: 34, off: Math.PI / 7,  y: 0.04, per: 1150 },
    { n: 9, L: 1.02, W: 0.29, bud: 20, open: 74, curl: 40, off: Math.PI / 9,  y: 0.02, per: 900  }
];
const FILIALE_RING = 1;

/* Point sur un pétale — u : base→pointe, v : bord gauche→bord droit */
function petalPoint(u, v, theta, ring, tiltDeg, out) {
    const a0 = tiltDeg * DEG, k = ring.curl * DEG;
    const r = ring.L * (Math.cos(a0) - Math.cos(a0 + k * u)) / k;
    const y = ring.L * (Math.sin(a0 + k * u) - Math.sin(a0)) / k;
    const a = a0 + k * u;
    const w = ring.W * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85);
    const cup = 0.42 * w * v * v;
    const cx = Math.cos(theta), cz = Math.sin(theta);
    const nr = -Math.cos(a), ny = Math.sin(a);      // normale (vers l'intérieur / le haut)
    const rad = 0.07 + r + nr * cup;
    out.x = cx * rad - cz * (v * w);
    out.z = cz * rad + cx * (v * w);
    out.y = ring.y + y + ny * cup;
    return out;
}

export function initLotus() {
    const hero    = document.getElementById('top');
    const canvas  = document.getElementById('lotusCanvas');
    const labelsC = document.getElementById('lotusLabels');
    const caption = document.querySelector('.hero-caption');
    if (!hero || !canvas) return;

    const reduce = !!G.reduce;
    let mobile = window.innerWidth < 760;

    const state = { form: 0, open: 0, spread: 0, p: 0, ps: 0, active: -1 };
    runIntro();

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
        hero.classList.add('no-webgl');
        return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 100);
    const target = new THREE.Vector3(0, 0.3, 0);

    /* ---------- Particules du lotus ---------- */
    const scale = mobile ? 0.5 : 1;
    const P = { start: [], bud: [], open: [], delay: [], size: [], color: [], petal: [], radial: [] };
    const tmp = { x: 0, y: 0, z: 0 };
    const VIOLET = [0.29, 0.17, 0.50], LAV = [0.82, 0.74, 1.0], CRIMSON = [0.94, 0.20, 0.27], AMBER = [1.0, 0.71, 0.28];

    RINGS.forEach((ring, ri) => {
        for (let i = 0; i < ring.n; i++) {
            const theta = ring.off + (i / ring.n) * Math.PI * 2;
            const count = Math.round(ring.per * scale);
            for (let k = 0; k < count; k++) {
                const edge = Math.random() < 0.24;
                const u = Math.pow(Math.random(), 0.85);
                const v = edge ? (Math.random() < 0.5 ? -1 : 1) : (Math.random() * 2 - 1);
                petalPoint(u, v, theta, ring, ring.bud, tmp); P.bud.push(tmp.x, tmp.y, tmp.z);
                petalPoint(u, v, theta, ring, ring.open, tmp); P.open.push(tmp.x, tmp.y, tmp.z);
                pushStart();
                P.delay.push(Math.random() * 0.45 + ri * 0.08 + u * 0.12);
                P.size.push(edge ? 2.4 : 1.6 + Math.random() * 1.4);
                const g = Math.pow(u, 1.3);
                const c = edge ? CRIMSON : [lerp(VIOLET[0], LAV[0], g), lerp(VIOLET[1], LAV[1], g), lerp(VIOLET[2], LAV[2], g)];
                P.color.push(c[0], c[1], c[2]);
                P.petal.push(ri === FILIALE_RING ? i : -1);
                P.radial.push(Math.cos(theta), Math.sin(theta));
            }
        }
    });
    // Cœur (le Groupe) : dôme de graines ambre + étamines
    const coreCount = Math.round(900 * scale);
    for (let k = 0; k < coreCount; k++) {
        const stamen = k % 3 === 0;
        const a = Math.random() * Math.PI * 2;
        let x, y, z;
        if (stamen) {
            const r = 0.12 + Math.random() * 0.14;
            x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.08 + (r - 0.12) * 0.9 + Math.random() * 0.05;
        } else {
            const r = Math.sqrt(Math.random()) * 0.13;
            x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.2 - r * r * 2.2;
        }
        P.bud.push(x * 0.7, y * 0.9, z * 0.7);
        P.open.push(x, y, z);
        pushStart();
        P.delay.push(0.5 + Math.random() * 0.3);
        P.size.push(stamen ? 1.6 : 2.6);
        P.color.push(AMBER[0], AMBER[1] * (stamen ? 0.85 : 1), AMBER[2]);
        P.petal.push(-2);
        P.radial.push(0, 0);
    }
    function pushStart() {
        const R = 2.2 + Math.random() * 4.5, a = Math.random() * Math.PI * 2;
        P.start.push(Math.cos(a) * R, 0.4 + (Math.random() - 0.3) * 3.2, Math.sin(a) * R);
    }

    const lotusGeo = new THREE.BufferGeometry();
    lotusGeo.setAttribute('position', new THREE.Float32BufferAttribute(P.open, 3));
    lotusGeo.setAttribute('aStart', new THREE.Float32BufferAttribute(P.start, 3));
    lotusGeo.setAttribute('aBud', new THREE.Float32BufferAttribute(P.bud, 3));
    lotusGeo.setAttribute('aDelay', new THREE.Float32BufferAttribute(P.delay, 1));
    lotusGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(P.size, 1));
    lotusGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(P.color, 3));
    lotusGeo.setAttribute('aPetal', new THREE.Float32BufferAttribute(P.petal, 1));
    lotusGeo.setAttribute('aRadial', new THREE.Float32BufferAttribute(P.radial, 2));

    const lotusUniforms = () => ({
        uForm: { value: 0 }, uOpen: { value: 0 }, uSpread: { value: 0 }, uTime: { value: 0 },
        uActive: { value: -1 }, uPx: { value: dpr }, uMirror: { value: 0 }, uAlpha: { value: 1 }, uLight: { value: 0 }
    });
    const lotusVS = `
        attribute vec3 aStart; attribute vec3 aBud; attribute float aDelay; attribute float aSize;
        attribute vec3 aColor; attribute float aPetal; attribute vec2 aRadial;
        uniform float uForm, uOpen, uSpread, uTime, uActive, uPx, uMirror;
        varying vec3 vColor; varying float vGlow;
        void main(){
            float f = clamp((uForm - aDelay) / 0.55, 0.0, 1.0);
            f = f * f * (3.0 - 2.0 * f);
            vec3 target = mix(aBud, position, uOpen);
            float isFil = step(-0.5, aPetal);
            float active = isFil * (1.0 - step(0.5, abs(aPetal - uActive)));
            target.xz += aRadial * (uSpread * 0.32 * isFil + active * 0.07);
            target.y += active * 0.05 + isFil * uSpread * 0.04;
            vec3 p = mix(aStart, target, f);
            float sw = (1.0 - f) * 4.0;
            p.xz = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * p.xz;
            p.y += sin(uTime * 0.9 + aDelay * 23.0) * 0.008 * f;
            p += (1.0 - f) * vec3(sin(uTime + aDelay * 40.0), cos(uTime * 0.7 + aDelay * 30.0), 0.0) * 0.08;
            if (uMirror > 0.5) {
                p.y = -p.y;
                p.x += sin(p.z * 8.0 + uTime * 1.4) * 0.025;
            }
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vGlow = active;
            vColor = aColor * (1.0 + active * 1.2) + vec3(0.25, 0.1, 0.05) * active;
            float twinkle = 0.8 + 0.4 * sin(uTime * 2.0 + aDelay * 60.0) * (1.0 - f);
            gl_PointSize = (-mv.z < 0.4) ? 0.0 : min(aSize * uPx * twinkle * (1.0 + active * 0.6) * (5.0 / -mv.z), 14.0 * uPx);
            gl_Position = projectionMatrix * mv;
        }`;
    const lotusFS = `
        uniform float uAlpha; uniform float uLight;
        varying vec3 vColor; varying float vGlow;
        void main(){
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.0, d);
            float isCrimson = step(0.85, vColor.r) * step(vColor.g, 0.4);
            float isAmber = step(0.85, vColor.r) * step(0.5, vColor.g) * step(vColor.b, 0.45);
            float lum = clamp((vColor.b - 0.5) / 0.5, 0.0, 1.0);
            vec3 lc = mix(vec3(0.22, 0.11, 0.42), vec3(0.62, 0.42, 0.88), lum);
            lc = mix(lc, vec3(0.76, 0.15, 0.21), isCrimson);
            lc = mix(lc, vec3(0.72, 0.42, 0.0), isAmber);
            lc = mix(lc, vec3(0.76, 0.15, 0.21), vGlow * 0.5);
            gl_FragColor = vec4(mix(vColor, lc, uLight), a * mix(0.55, 0.62, uLight) * uAlpha);
        }`;
    const lotusMat = new THREE.ShaderMaterial({
        uniforms: lotusUniforms(), vertexShader: lotusVS, fragmentShader: lotusFS,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mirrorMat = lotusMat.clone();
    mirrorMat.uniforms = lotusUniforms();
    mirrorMat.uniforms.uMirror.value = 1;
    mirrorMat.uniforms.uAlpha.value = 0.16;
    const lotus = new THREE.Points(lotusGeo, lotusMat);
    const mirror = new THREE.Points(lotusGeo, mirrorMat);
    scene.add(lotus, mirror);

    /* ---------- L'eau ---------- */
    const GRID = mobile ? 100 : 170, EXT = 5.2;
    const grid = new Float32Array(GRID * GRID * 2);
    for (let i = 0, k = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
        grid[k++] = (i / (GRID - 1) - 0.5) * 2 * EXT + (Math.random() - 0.5) * 0.02;
        grid[k++] = (j / (GRID - 1) - 0.5) * 2 * EXT + (Math.random() - 0.5) * 0.02;
    }
    const waterGeo = new THREE.BufferGeometry();
    waterGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GRID * GRID * 3), 3));
    waterGeo.setAttribute('aGrid', new THREE.BufferAttribute(grid, 2));
    const ripples = [new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0)];
    const waterMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPx: { value: dpr }, uRip: { value: ripples }, uShow: { value: 0 }, uLight: { value: 0 } },
        vertexShader: `
            attribute vec2 aGrid;
            uniform float uTime, uPx, uShow; uniform vec4 uRip[5];
            varying float vA; varying float vH;
            void main(){
                vec3 p = vec3(aGrid.x, 0.0, aGrid.y);
                float d0 = length(p.xz);
                float h = sin(p.x * 2.6 + uTime * 0.7) * 0.014 + sin(p.z * 3.4 - uTime * 0.55) * 0.011 + sin((p.x + p.z) * 7.0 + uTime * 1.2) * 0.004;
                h += sin(d0 * 13.0 - uTime * 1.5) * 0.010 * exp(-d0 * 0.9);
                for (int i = 0; i < 5; i++) {
                    float age = uTime - uRip[i].z;
                    float dd = length(p.xz - uRip[i].xy);
                    float front = age * 1.25;
                    h += uRip[i].w * exp(-age * 0.85) * exp(-pow((dd - front) * 5.0, 2.0)) * 0.09 * step(0.0, age);
                }
                p.y = h;
                vH = h;
                vA = smoothstep(EXT_F, 0.9, d0) * uShow;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_PointSize = (-mv.z < 0.3) ? 0.0 : min(uPx * (1.4 + h * 30.0) * (5.0 / -mv.z), 8.0 * uPx);
                gl_Position = projectionMatrix * mv;
            }`.replace('EXT_F', (EXT * 0.95).toFixed(2)),
        fragmentShader: `
            uniform float uLight;
            varying float vA; varying float vH;
            void main(){
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                vec3 col = mix(vec3(0.42, 0.33, 0.72), vec3(1.0, 0.82, 0.9), clamp(vH * 14.0, 0.0, 1.0));
                col = mix(col, mix(vec3(0.36, 0.24, 0.62), vec3(0.78, 0.22, 0.36), clamp(vH * 14.0, 0.0, 1.0)), uLight);
                gl_FragColor = vec4(col, smoothstep(0.5, 0.1, d) * vA * (0.32 + clamp(vH * 10.0, 0.0, 0.6)));
            }`
    });
    const water = new THREE.Points(waterGeo, waterMat);
    water.frustumCulled = false;
    scene.add(water);

    /* ---------- Thème clair / sombre ---------- */
    let lightMode = false;
    function applyTheme() {
        lightMode = (G.theme ? G.theme() : 'dark') === 'light';
        [lotusMat, mirrorMat, waterMat].forEach(m => {
            m.uniforms.uLight.value = lightMode ? 1 : 0;
            m.blending = lightMode ? THREE.NormalBlending : THREE.AdditiveBlending;
            m.needsUpdate = true;
        });
    }
    applyTheme();
    document.addEventListener('gaki:theme', () => { applyTheme(); if (reduce) requestAnimationFrame(frame); });

    /* ---------- Étiquettes des 7 filiales ---------- */
    const labels = labelsC ? Array.from(labelsC.querySelectorAll('.lotus-label')) : [];
    labels.forEach((el, i) => {
        el.addEventListener('pointerenter', () => { state.active = i; });
        el.addEventListener('pointerleave', () => { state.active = -1; });
        el.addEventListener('focus', () => { state.active = i; });
        el.addEventListener('blur', () => { state.active = -1; });
    });
    const ringF = RINGS[FILIALE_RING];
    const tipVec = new THREE.Vector3();
    function tipPosition(i) {
        const theta = ringF.off + (i / ringF.n) * Math.PI * 2;
        const tilt = lerp(ringF.bud, ringF.open, state.open);
        petalPoint(1, 0, theta, ringF, tilt, tmp);
        tipVec.set(tmp.x + Math.cos(theta) * state.spread * 0.36, tmp.y + 0.05, tmp.z + Math.sin(theta) * state.spread * 0.36);
        return tipVec;
    }

    /* ---------- Mise en page ---------- */
    let W = 1, H = 1;
    function layout() {
        W = hero.clientWidth; H = hero.clientHeight;
        mobile = W < 760;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
    }
    layout();
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(hero);
    else window.addEventListener('resize', layout);

    /* ---------- Pointeur : parallaxe + ondes sur l'eau ---------- */
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    let rip = 0, lastRip = 0, pmx = 0, pmy = 0, mx = 0, my = 0, t = 0;
    function addRipple(clientX, clientY, amp) {
        const r = canvas.getBoundingClientRect();
        ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, hit) && hit.length() < EXT) {
            ripples[rip].set(hit.x, hit.z, t, amp);
            rip = (rip + 1) % ripples.length;
        }
    }
    if (!reduce) {
        hero.addEventListener('pointermove', e => {
            pmx = (e.clientX / window.innerWidth) * 2 - 1;
            pmy = (e.clientY / window.innerHeight) * 2 - 1;
            if (t - lastRip > 0.28) { lastRip = t; addRipple(e.clientX, e.clientY, 0.35); }
        }, { passive: true });
        hero.addEventListener('pointerdown', e => {
            if (e.target.closest('a, button')) return;
            addRipple(e.clientX, e.clientY, 1.1);
        });
    }

    /* ---------- Défilement : le lotus devient mandala ---------- */
    if (window.gsap && window.ScrollTrigger && !reduce) {
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: hero, start: 'top top',
                end: () => '+=' + Math.round(window.innerHeight * (mobile ? 1.1 : 1.7)),
                pin: true, scrub: 1, invalidateOnRefresh: true, refreshPriority: 10,
                onUpdate: s => { state.p = s.progress; }
            }
        });
        tl.to('.hero-inner', { y: -90, opacity: 0, ease: 'none', duration: 0.22 }, 0.02)
          .to('.hero-hint', { opacity: 0, duration: 0.08 }, 0)
          .to(caption, { opacity: 1, ease: 'none', duration: 0.15 }, 0.62)
          .to({}, { duration: 0.2 });
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
    } else {
        state.p = reduce ? 1 : 0;
        if (caption && reduce) { caption.style.opacity = 1; caption.style.transform = 'none'; }
    }

    /* ---------- Rendu ---------- */
    let running = true, last = 0;
    const pos = new THREE.Vector3();
    function frame(now) {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        if (!reduce) t += dt;
        state.ps += (state.p - state.ps) * (reduce ? 1 : 0.1);
        const p = state.ps;
        mx += (pmx - mx) * 0.04; my += (pmy - my) * 0.04;

        // caméra : de côté → au-dessus
        const top = smooth(0.05, 0.7, p);
        const elev = lerp(mobile ? 22 : 16, 88, top) * DEG;
        const az = (-90 + mx * 8 + t * 1.2 * (1 - top)) * DEG;
        const dist = lerp(mobile ? 5.8 : 4.6, mobile ? 7.4 : 6.2, top);
        target.set(0, lerp(0.3, 0.0, top), 0);
        camera.position.set(
            target.x + Math.cos(elev) * Math.cos(az) * dist,
            target.y + Math.sin(elev) * dist - my * 0.15 * (1 - top),
            target.z + Math.cos(elev) * Math.sin(az) * dist
        );
        camera.lookAt(target);
        const offX = mobile ? 0 : lerp(-W * 0.2, -W * 0.17, top);
        const offY = mobile ? lerp(-H * 0.2, -H * 0.08, top) : 0;
        camera.setViewOffset(W, H, offX, offY, W, H);

        // états
        state.spread = smooth(0.3, 0.72, p);
        const open = Math.max(state.open, smooth(0.15, 0.6, p));
        [lotusMat, mirrorMat].forEach(m => {
            m.uniforms.uForm.value = state.form;
            m.uniforms.uOpen.value = open;
            m.uniforms.uSpread.value = state.spread;
            m.uniforms.uTime.value = t;
            m.uniforms.uActive.value = state.active;
        });
        mirrorMat.uniforms.uAlpha.value = (lightMode ? 0.22 : 0.16) * (1 - top * 0.8);
        waterMat.uniforms.uTime.value = t;
        waterMat.uniforms.uShow.value = clamp01(state.form * 1.4);

        renderer.render(scene, camera);

        // étiquettes
        const labelShow = smooth(0.55, 0.75, p);
        if (labelsC) labelsC.style.pointerEvents = labelShow > 0.6 ? 'auto' : 'none';
        labels.forEach((el, i) => {
            pos.copy(tipPosition(i)).project(camera);
            const x = (pos.x * 0.5 + 0.5) * W, y = (-pos.y * 0.5 + 0.5) * H;
            el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
            el.style.opacity = labelShow;
            el.tabIndex = labelShow > 0.6 ? 0 : -1;
        });

        if (running && !reduce) requestAnimationFrame(frame);
    }

    if ('IntersectionObserver' in window && !reduce) {
        new IntersectionObserver(([e]) => {
            const was = running;
            running = e.isIntersecting;
            if (running && !was) { last = 0; requestAnimationFrame(frame); }
        }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) running = false;
        else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
    });
    requestAnimationFrame(frame);
    if (reduce) window.addEventListener('resize', () => requestAnimationFrame(frame));

    /* ---------- Séquence d'entrée ---------- */
    function runIntro() {
        const title = document.querySelector('.hero-title');
        const words = G.splitWords ? G.splitWords(title) : [];
        const fadeEls = ['.hero-kicker', '.hero-lede', '.hero-actions', '.hero-hint'].map(s => document.querySelector(s)).filter(Boolean);
        if (reduce || !window.gsap) {
            Object.assign(state, { form: 1, open: 1 });
            return;
        }
        gsap.set(words, { yPercent: 120, rotate: 3 });
        gsap.set(fadeEls, { opacity: 0, y: 22 });
        G.ready.then(() => {
            gsap.timeline()
                .to(state, { form: 1, duration: 3.6, ease: 'power2.inOut' }, 0)
                .to(state, { open: 0.72, duration: 2.6, ease: 'power3.out' }, 1.9)
                .to(words, { yPercent: 0, rotate: 0, duration: 1.4, ease: 'expo.out', stagger: 0.08 }, 0.9)
                .to(fadeEls, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, 1.5);
        });
    }
}

initLotus();
