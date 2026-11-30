// =====================================================
// GAKI CONNECT — Globe 3D « Le signal atterrit »
// Afrique en points de lumière · réseau qui s'allume depuis Dakar
// GEO fixes · LEO en mouvement · faisceaux + paquets vers Dakar
// Défilement : plongée vers l'UEMOA, arcs vers les 7 autres villes
// =====================================================
import * as THREE from 'three';

const G = window.GAKI || { reduce: false, ready: Promise.resolve() };
const DEG = Math.PI / 180;

/* ---------- Géographie (contours simplifiés, lon/lat) ---------- */
const AFRICA = [
    [-5.9, 35.8], [-9.8, 31.5], [-9.6, 29.9], [-13.2, 27.6], [-16.0, 23.7], [-17.1, 20.9], [-16.0, 18.1],
    [-16.5, 16.0], [-17.5, 14.7], [-16.8, 13.4], [-16.7, 12.3], [-15.5, 11.0], [-13.7, 9.5], [-13.2, 8.4],
    [-11.4, 6.9], [-10.8, 6.3], [-7.5, 4.4], [-4.0, 5.2], [-2.0, 4.8], [0.5, 5.8], [1.2, 6.1], [2.4, 6.4],
    [3.4, 6.4], [5.6, 4.3], [8.5, 4.5], [9.7, 4.0], [9.8, 2.0], [9.4, 0.4], [8.8, -1.0], [11.8, -4.8],
    [12.3, -6.1], [13.2, -8.8], [12.5, -13.5], [11.8, -17.0], [14.5, -22.9], [15.2, -27.0], [16.5, -28.6],
    [18.4, -33.9], [20.0, -34.8], [25.6, -34.0], [28.0, -32.6], [31.0, -29.9], [32.6, -26.0], [35.5, -24.0],
    [35.0, -20.0], [40.5, -15.0], [40.5, -10.5], [39.3, -6.8], [39.7, -4.0], [42.5, -0.5], [45.3, 2.0],
    [49.0, 6.0], [51.3, 10.4], [49.0, 11.3], [44.0, 10.4], [43.2, 11.6], [41.7, 13.5], [39.5, 15.6],
    [37.2, 18.9], [35.6, 23.9], [33.6, 27.2], [32.6, 29.9], [32.3, 31.3], [29.9, 31.2], [25.2, 31.6],
    [20.0, 30.9], [19.6, 30.3], [15.3, 32.3], [11.1, 33.2], [10.2, 36.9], [8.6, 36.9], [3.0, 36.8],
    [-1.0, 35.7], [-2.9, 35.3]
];
const MADAGASCAR = [
    [49.3, -12.0], [50.5, -15.5], [49.7, -17.5], [47.2, -25.0], [45.1, -25.5], [43.7, -23.5],
    [44.0, -20.0], [44.5, -16.2], [47.0, -15.0]
];
const UEMOA = [
    [-17.5, 14.7], [-16.6, 16.5], [-12.2, 14.7], [-11.4, 15.4], [-5.5, 15.5], [-6.5, 24.9], [-4.8, 25.0],
    [1.2, 20.7], [4.2, 19.1], [5.8, 19.4], [12.0, 23.5], [14.2, 23.4], [15.9, 23.0], [15.5, 20.0],
    [15.7, 15.0], [13.6, 13.7], [10.0, 13.3], [7.0, 13.0], [4.1, 13.5], [3.6, 11.7], [2.7, 9.0],
    [2.7, 6.3], [1.6, 6.2], [-3.0, 5.0], [-7.5, 4.4], [-8.4, 7.6], [-8.2, 10.2], [-11.4, 12.4],
    [-13.7, 12.6], [-15.0, 10.9], [-16.7, 12.3], [-16.8, 13.4]
];
const DAKAR = [-17.45, 14.69];
const CITIES = [
    { name: 'Bissau',      ll: [-15.60, 11.86] },
    { name: 'Bamako',      ll: [-8.00, 12.65] },
    { name: 'Abidjan',     ll: [-4.01, 5.32] },
    { name: 'Ouagadougou', ll: [-1.52, 12.37] },
    { name: 'Lomé',        ll: [1.22, 6.13] },
    { name: 'Niamey',      ll: [2.11, 13.51] },
    { name: 'Cotonou',     ll: [2.42, 6.37] }
];

function ll2v(lon, lat, r = 1) {
    const phi = (90 - lat) * DEG, th = (lon + 180) * DEG;
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}
function inPoly(x, y, poly) {
    let ins = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = t => t * t * (3 - 2 * t);

/* ---------- Couleurs ---------- */
const PAL = {
    dark:  { orbit: '#A98BFF', crimson: '#F0525C', amber: '#FFB547', white: '#EEEAF6' },
    light: { orbit: '#6B44A8', crimson: '#C12735', amber: '#A35F00', white: '#2D1B50' }
};
const uLight = { value: 0 };
const COL = {
    orbit:   new THREE.Color('#A98BFF'),
    crimson: new THREE.Color('#F0525C'),
    amber:   new THREE.Color('#FFB547'),
    white:   new THREE.Color('#EEEAF6')
};

export function initGlobe() {
    const hero    = document.getElementById('top');
    const canvas  = document.getElementById('globeCanvas');
    const labels  = document.getElementById('globeLabels');
    const leader  = document.getElementById('leader');
    const beacon  = document.getElementById('beacon');
    const caption = document.querySelector('.hero-caption');
    if (!hero || !canvas) return;

    const reduce = !!G.reduce;
    let mobile = window.innerWidth < 760;

    /* ---------- Intro du titre (avec ou sans WebGL) ---------- */
    const intro = { reveal: 0, sats: 0, beams: 0, dakar: 0, leader: 0 };
    const S = { p: reduce ? 0 : 0, ps: 0 };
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

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 6);

    const world = new THREE.Group();
    const globe = new THREE.Group();
    world.add(globe);
    scene.add(world);

    const dakN = ll2v(DAKAR[0], DAKAR[1]).normalize();
    const dakS = dakN.clone().multiplyScalar(1.004);
    const azDak = Math.atan2(dakN.x, dakN.z);

    /* ---------- Corps du globe ---------- */
    const bodyMat = new THREE.ShaderMaterial({ uniforms: { uLight },
        vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main(){
                vN = normalize(normalMatrix * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vV = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `uniform float uLight;

            varying vec3 vN; varying vec3 vV;
            void main(){
                float f = 1.0 - max(dot(vN, vV), 0.0);
                vec3 base = vec3(0.050, 0.032, 0.095);
                float l = max(dot(vN, normalize(vec3(-0.55, 0.55, 0.6))), 0.0);
                vec3 col = base + vec3(0.10, 0.06, 0.20) * l * 0.7 + vec3(0.66, 0.55, 1.0) * pow(f, 3.2) * 0.45;
                vec3 lcol = vec3(0.925, 0.905, 0.965) - vec3(0.05, 0.07, 0.03) * (1.0 - l) + vec3(0.42, 0.27, 0.66) * pow(f, 3.0) * 0.4;
                gl_FragColor = vec4(mix(col, lcol, uLight), 1.0);
            }`
    });
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), bodyMat));

    const atmoMat = new THREE.ShaderMaterial({ uniforms: { uLight },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main(){
                vN = normalize(normalMatrix * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vV = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `uniform float uLight;

            varying vec3 vN; varying vec3 vV;
            void main(){
                float f = 1.0 - max(dot(vN, vV), 0.0);
                float a = pow(f, 5.0) * 1.1;
                vec3 c = mix(vec3(0.66, 0.55, 1.0), vec3(0.42, 0.27, 0.66), uLight);
                gl_FragColor = uLight > 0.5 ? vec4(c, a * 0.45) : vec4(c * a, a);
            }`
    });
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(1.07, 96, 96), atmoMat));

    /* ---------- Graticule ---------- */
    let gratMat;
    {
        const pts = [];
        for (let lat = -60; lat <= 60; lat += 20) {
            for (let lon = -180; lon < 180; lon += 4) {
                pts.push(ll2v(lon, lat, 1.001), ll2v(lon + 4, lat, 1.001));
            }
        }
        for (let lon = -180; lon < 180; lon += 20) {
            for (let lat = -88; lat < 88; lat += 4) {
                pts.push(ll2v(lon, lat, 1.001), ll2v(lon, lat + 4, 1.001));
            }
        }
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        gratMat = new THREE.LineBasicMaterial({ color: 0xA98BFF, transparent: true, opacity: 0.06, depthWrite: false });
        globe.add(new THREE.LineSegments(g, gratMat));
    }

    /* ---------- Afrique en points ---------- */
    const landMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uLight, uReveal: { value: 0 }, uTime: { value: 0 }, uSize: { value: 2.1 * dpr } },
        vertexShader: `
            attribute float aKind; attribute float aDist; attribute float aRand;
            uniform float uReveal; uniform float uTime; uniform float uSize;
            varying float vKind; varying float vA; varying float vFront; varying float vWave;
            void main(){
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vec3 n = normalize(normalMatrix * position);
                vFront = smoothstep(-0.05, 0.3, dot(n, normalize(-mv.xyz)));
                float front = uReveal - aDist;
                vA = smoothstep(0.0, 0.10, front);
                vWave = exp(-pow(front * 12.0, 2.0));
                vKind = aKind;
                float twinkle = 0.85 + 0.3 * sin(uTime * 1.7 + aRand * 40.0) * aKind;
                float s = uSize * mix(1.0, 1.35, aKind) * (1.0 + vWave * 2.2) * (0.8 + 0.35 * aRand) * twinkle;
                gl_PointSize = min(s * (6.0 / -mv.z), 18.0 * uSize);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `uniform float uLight;

            varying float vKind; varying float vA; varying float vFront; varying float vWave;
            void main(){
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                float a = smoothstep(0.5, 0.12, d) * vA * vFront;
                vec3 col = mix(vec3(0.66, 0.55, 1.0), vec3(0.94, 0.32, 0.36), vKind);
                col = mix(col, vec3(1.0, 0.86, 0.62), vWave * 0.85);
                vec3 lc = mix(vec3(0.40, 0.26, 0.66), vec3(0.76, 0.15, 0.21), vKind);
                lc = mix(lc, vec3(0.70, 0.40, 0.0), vWave * 0.85);
                col = mix(col, lc, uLight);
                gl_FragColor = vec4(col, a * mix(0.6, 1.0, vKind) * mix(1.0, 1.3, uLight));
            }`
    });
    {
        const N = mobile ? 90000 : 170000;
        const golden = Math.PI * (3 - Math.sqrt(5));
        const pos = [], kind = [], dist = [], rnd = [];
        for (let i = 0; i < N; i++) {
            const y = 1 - (i / (N - 1)) * 2;
            const lat = Math.asin(y) / DEG;
            if (lat < -36 || lat > 38) continue;
            const r = Math.sqrt(1 - y * y), th = golden * i;
            const x = Math.cos(th) * r, z = Math.sin(th) * r;
            let lon = Math.atan2(z, -x) / DEG - 180;
            if (lon < -180) lon += 360;
            if (lon < -18.5 || lon > 52) continue;
            if (!inPoly(lon, lat, AFRICA) && !inPoly(lon, lat, MADAGASCAR)) continue;
            pos.push(x * 1.003, y * 1.003, z * 1.003);
            kind.push(inPoly(lon, lat, UEMOA) ? 1 : 0);
            dist.push(Math.acos(Math.max(-1, Math.min(1, x * dakN.x + y * dakN.y + z * dakN.z))));
            rnd.push(Math.random());
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
        g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
        g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
        globe.add(new THREE.Points(g, landMat));
    }

    /* ---------- Marqueurs (Dakar + villes) ---------- */
    const markerMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
        uniforms: { uLight, uTime: { value: 0 }, uPx: { value: dpr } },
        vertexShader: `
            attribute float aShow; attribute float aBig;
            uniform float uPx;
            varying float vShow; varying float vBig;
            void main(){
                vShow = aShow; vBig = aBig;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = mix(26.0, 90.0, aBig) * uPx * (6.0 / -mv.z);
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: `uniform float uLight;

            uniform float uTime;
            varying float vShow; varying float vBig;
            void main(){
                float d = length(gl_PointCoord - 0.5) * 2.0;
                if (d > 1.0) discard;
                float core = smoothstep(mix(0.34, 0.13, vBig), mix(0.18, 0.06, vBig), d);
                float sp = mix(0.6, 0.42, vBig);
                float t1 = fract(uTime * sp), t2 = fract(uTime * sp + 0.5);
                float ring = smoothstep(0.035, 0.0, abs(d - t1)) * (1.0 - t1) + smoothstep(0.035, 0.0, abs(d - t2)) * (1.0 - t2);
                float glow = exp(-d * 4.5) * 0.55;
                vec3 col = mix(mix(vec3(1.0, 0.71, 0.28), vec3(0.64, 0.37, 0.0), uLight), mix(vec3(0.94, 0.32, 0.36), vec3(0.76, 0.15, 0.21), uLight), vBig);
                gl_FragColor = vec4(col * (1.0 + core * 0.6), (core + ring * 0.85 + glow) * vShow);
            }`
    });
    const markerGeo = new THREE.BufferGeometry();
    {
        const p = [dakS.x, dakS.y, dakS.z], show = [0], big = [1];
        CITIES.forEach(c => { const v = ll2v(c.ll[0], c.ll[1], 1.004); p.push(v.x, v.y, v.z); show.push(0); big.push(0); });
        markerGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        markerGeo.setAttribute('aShow', new THREE.Float32BufferAttribute(show, 1));
        markerGeo.setAttribute('aBig', new THREE.Float32BufferAttribute(big, 1));
    }
    const markers = new THREE.Points(markerGeo, markerMat);
    markers.renderOrder = 10;
    globe.add(markers);

    /* ---------- Arcs Dakar → villes UEMOA ---------- */
    const arcs = CITIES.map(c => {
        const b = ll2v(c.ll[0], c.ll[1], 1.004);
        const ang = dakS.angleTo(b);
        const mid = dakS.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(1.02 + ang * 0.55);
        const pts = new THREE.QuadraticBezierCurve3(dakS, mid, b).getPoints(90);
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        g.setAttribute('aT', new THREE.Float32BufferAttribute(pts.map((_, i) => i / (pts.length - 1)), 1));
        const m = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: { uLight, uProg: { value: 0 } },
            vertexShader: `attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `uniform float uLight;

                uniform float uProg; varying float vT;
                void main(){
                    float vis = step(vT, uProg);
                    float head = exp(-pow((uProg - vT) * 16.0, 2.0)) * step(uProg, 0.999);
                    vec3 col = mix(mix(vec3(0.94, 0.32, 0.36), vec3(0.76, 0.15, 0.21), uLight), mix(vec3(1.0, 0.75, 0.35), vec3(0.64, 0.37, 0.0), uLight), head);
                    gl_FragColor = vec4(col, vis * (0.6 + head));
                }`
        });
        const line = new THREE.Line(g, m);
        globe.add(line);
        return { mat: m, prog: 0, pos: b };
    });

    /* ---------- Orbites & satellites ---------- */
    const LEO_R = 1.2, GEO_R = 2.05;
    const planes = [
        { inc: 53, raan: -30, phase: 0.0 },
        { inc: 72, raan: 45, phase: 0.6 },
        { inc: 97, raan: 110, phase: 1.3 }
    ].map(o => {
        const e1 = new THREE.Vector3(Math.cos(o.raan * DEG), 0, -Math.sin(o.raan * DEG));
        const up = new THREE.Vector3(0, 1, 0);
        const perp = new THREE.Vector3().crossVectors(up, e1).normalize();
        const e2 = perp.multiplyScalar(Math.cos(o.inc * DEG)).add(up.clone().multiplyScalar(Math.sin(o.inc * DEG))).normalize();
        const ring = [];
        for (let i = 0; i <= 160; i++) {
            const u = (i / 160) * Math.PI * 2;
            ring.push(e1.clone().multiplyScalar(Math.cos(u) * LEO_R).add(e2.clone().multiplyScalar(Math.sin(u) * LEO_R)));
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ring),
            new THREE.LineBasicMaterial({ color: 0xA98BFF, transparent: true, opacity: 0, depthWrite: false }));
        globe.add(line);
        return { ...o, e1, e2, line };
    });
    const LEO_PER = 8;
    const geoSats = [
        { ll: -15, kind: 'ka' }, { ll: 25, kind: 'l' }, { ll: -45, kind: 'ka' }
    ].map(s => ({ ...s, pos: ll2v(s.ll, 0, GEO_R) }));
    {
        const ring = [];
        for (let i = 0; i <= 240; i++) ring.push(ll2v(-180 + (i / 240) * 360, 0, GEO_R));
        const g = new THREE.BufferGeometry().setFromPoints(ring);
        const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0xA98BFF, transparent: true, opacity: 0, dashSize: 0.02, gapSize: 0.05, depthWrite: false }));
        l.computeLineDistances();
        l.userData.geo = true;
        globe.add(l);
        planes.push({ line: l, isGeo: true });
    }

    const SAT_COUNT = planes.filter(p => !p.isGeo).length * LEO_PER + geoSats.length;
    const satGeo = new THREE.BufferGeometry();
    const satPos = new Float32Array(SAT_COUNT * 3);
    const satCol = new Float32Array(SAT_COUNT * 3);
    const satSize = new Float32Array(SAT_COUNT);
    satGeo.setAttribute('position', new THREE.BufferAttribute(satPos, 3));
    satGeo.setAttribute('aColor', new THREE.BufferAttribute(satCol, 3));
    satGeo.setAttribute('aSize', new THREE.BufferAttribute(satSize, 1));
    const satMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uLight, uShow: { value: 0 }, uPx: { value: dpr } },
        vertexShader: `
            attribute vec3 aColor; attribute float aSize; uniform float uPx; varying vec3 vC;
            void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx * (6.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uLight;

            uniform float uShow; varying vec3 vC;
            void main(){
                vec2 c = gl_PointCoord - 0.5;
                float d = length(c);
                float core = smoothstep(0.16, 0.05, d);
                float wing = smoothstep(0.06, 0.0, abs(c.y)) * step(abs(c.x), 0.46) * 0.8;
                float glow = exp(-d * 9.0) * 0.6;
                float a = max(core, wing) + glow;
                if (a < 0.01) discard;
                gl_FragColor = vec4(vC, a * uShow);
            }`
    });
    const sats = new THREE.Points(satGeo, satMat);
    globe.add(sats);

    /* ---------- Faisceaux ---------- */
    const MAX_BEAMS = 8;
    const beamPos = new Float32Array(MAX_BEAMS * 6);
    const beamCol = new Float32Array(MAX_BEAMS * 6);
    const beamA   = new Float32Array(MAX_BEAMS * 2);
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3));
    beamGeo.setAttribute('aColor', new THREE.BufferAttribute(beamCol, 3));
    beamGeo.setAttribute('aAlpha', new THREE.BufferAttribute(beamA, 1));
    const beamMat = new THREE.ShaderMaterial({ uniforms: { uLight },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 aColor; attribute float aAlpha; varying vec3 vC; varying float vA;
            void main(){ vC = aColor; vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uLight;
varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA); }`
    });
    globe.add(new THREE.LineSegments(beamGeo, beamMat));

    /* ---------- Paquets de données ---------- */
    const MAX_PK = 140;
    const pkPos = new Float32Array(MAX_PK * 3);
    const pkA   = new Float32Array(MAX_PK);
    const pkGeo = new THREE.BufferGeometry();
    pkGeo.setAttribute('position', new THREE.BufferAttribute(pkPos, 3));
    pkGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pkA, 1));
    const pkMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uLight, uPx: { value: dpr } },
        vertexShader: `attribute float aAlpha; uniform float uPx; varying float vA;
            void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = 9.0 * uPx * (6.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uLight;
varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = exp(-d * 9.0) * 1.4; gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.3), vec3(0.64, 0.37, 0.0), uLight), min(1.0, a * vA)); }`
    });
    globe.add(new THREE.Points(pkGeo, pkMat));
    const packets = [];

    /* ---------- Thème clair / sombre ---------- */
    const additive = [atmoMat, markerMat, satMat, beamMat, pkMat].concat(arcs.map(a => a.mat));
    function applyTheme() {
        const light = (G.theme ? G.theme() : 'dark') === 'light';
        uLight.value = light ? 1 : 0;
        const pal = light ? PAL.light : PAL.dark;
        Object.keys(pal).forEach(k => COL[k].set(pal[k]));
        additive.forEach(m => { m.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending; m.needsUpdate = true; });
        if (gratMat) { gratMat.color.set(pal.orbit); gratMat.opacity = light ? 0.12 : 0.06; }
        planes.forEach(pl => pl.line.material.color.set(pal.orbit));
    }
    applyTheme();
    document.addEventListener('gaki:theme', () => { applyTheme(); if (reduce) requestAnimationFrame(frame); });

    /* ---------- Étiquettes HTML ---------- */
    const labelEls = [];
    if (labels) {
        const mk = (text, cls) => { const s = document.createElement('span'); s.className = 'g-lbl ' + (cls || ''); s.textContent = text; labels.appendChild(s); return s; };
        labelEls.push({ el: mk('Dakar · hub souverain', 'g-lbl-hub'), pos: dakS, arc: -1 });
        CITIES.forEach((c, i) => labelEls.push({ el: mk(c.name), pos: arcs[i].pos, arc: i }));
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

    /* ---------- Parallaxe pointeur ---------- */
    let mx = 0, my = 0, tmx = 0, tmy = 0;
    if (!reduce) {
        window.addEventListener('pointermove', e => {
            tmx = (e.clientX / window.innerWidth) * 2 - 1;
            tmy = (e.clientY / window.innerHeight) * 2 - 1;
        }, { passive: true });
    }

    /* ---------- Défilement : plongée vers l'UEMOA ---------- */
    if (window.gsap && window.ScrollTrigger && !reduce) {
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: hero, start: 'top top',
                end: () => '+=' + Math.round(window.innerHeight * (mobile ? 0.9 : 1.4)),
                pin: true, scrub: 1, invalidateOnRefresh: true, refreshPriority: 10,
                onUpdate: s => { S.p = s.progress; }
            }
        });
        tl.to('.hero-inner', { y: -80, opacity: 0, ease: 'none', duration: 0.32 }, 0.02)
          .to(caption, { opacity: 1, y: 0, ease: 'none', duration: 0.2 }, 0.5)
          .to({}, { duration: 0.28 });
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
    } else if (caption) {
        caption.style.opacity = '1';
        caption.style.transform = 'none';
    }
    if (reduce) S.p = 0.95;

    /* ---------- Boucle de rendu ---------- */
    let running = true, last = 0, t = 0, spawn = 0;
    const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3(), camPos = new THREE.Vector3();
    const markerShow = markerGeo.getAttribute('aShow');

    function satPosition(idx, time, out) {
        const pi = Math.floor(idx / LEO_PER), k = idx % LEO_PER;
        const pl = planes[pi];
        const u = pl.phase + (k / LEO_PER) * Math.PI * 2 + time * 0.16 * (pi % 2 ? -1 : 1);
        return out.copy(pl.e1).multiplyScalar(Math.cos(u) * LEO_R).addScaledVector(pl.e2, Math.sin(u) * LEO_R);
    }

    function frame(now) {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        if (!reduce) t += dt;

        S.ps += (S.p - S.ps) * (reduce ? 1 : 0.12);
        const p = S.ps, pe = ease(p);
        mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;

        // orientation : Dakar tourné vers le titre, puis recentré
        const yaw  = lerp(mobile ? -8 : -26, mobile ? -2 : -6, pe) + mx * 4;
        const elev = lerp(mobile ? 22 : 26, 10, pe) - my * 3;
        globe.rotation.set((DAKAR[1] - elev) * DEG, yaw * DEG - azDak, 0);

        // cadrage
        if (mobile) {
            world.position.set(0, lerp(-1.2, -0.25, pe), 0);
            camera.position.z = lerp(7.4, 4.4, pe);
        } else {
            world.position.set(lerp(1.35, 0.55, pe), lerp(-0.12, 0.05, pe), 0);
            camera.position.z = lerp(6.0, 3.5, pe);
        }
        world.updateMatrixWorld();

        landMat.uniforms.uReveal.value = intro.reveal;
        landMat.uniforms.uTime.value = t;
        markerMat.uniforms.uTime.value = t;
        satMat.uniforms.uShow.value = intro.sats;
        planes.forEach(pl => { pl.line.material.opacity = (pl.isGeo ? 0.32 : 0.13) * intro.sats * (uLight.value ? 1.6 : 1); });

        // satellites
        const leoCount = SAT_COUNT - geoSats.length;
        const cands = [];
        for (let i = 0; i < leoCount; i++) {
            satPosition(i, t, tmpV);
            satPos.set([tmpV.x, tmpV.y, tmpV.z], i * 3);
            satCol.set([COL.white.r, COL.white.g, COL.white.b], i * 3);
            satSize[i] = 11;
            const e = tmpW.copy(tmpV).sub(dakS).normalize().dot(dakN);
            if (e > 0.15) cands.push({ i, e, pos: tmpV.clone(), col: COL.orbit, w: clamp01((e - 0.15) / 0.45) });
        }
        geoSats.forEach((s, j) => {
            const i = leoCount + j;
            satPos.set([s.pos.x, s.pos.y, s.pos.z], i * 3);
            const c = s.kind === 'l' ? COL.amber : COL.white;
            satCol.set([c.r, c.g, c.b], i * 3);
            satSize[i] = 17;
        });
        satGeo.attributes.position.needsUpdate = true;
        satGeo.attributes.aColor.needsUpdate = true;
        satGeo.attributes.aSize.needsUpdate = true;

        // faisceaux : GEO + 3 meilleurs LEO
        cands.sort((a, b) => b.e - a.e);
        const beams = geoSats
            .filter(s => tmpW.copy(s.pos).sub(dakS).normalize().dot(dakN) > 0.05)
            .map(s => ({ pos: s.pos, col: s.kind === 'l' ? COL.amber : COL.orbit, w: 0.75, key: 'g' + s.ll }))
            .concat(cands.slice(0, 3).map(c => ({ pos: c.pos, col: c.col, w: c.w, key: 'l' + c.i })));

        beamA.fill(0);
        beams.slice(0, MAX_BEAMS).forEach((b, k) => {
            beamPos.set([b.pos.x, b.pos.y, b.pos.z, dakS.x, dakS.y, dakS.z], k * 6);
            beamCol.set([b.col.r, b.col.g, b.col.b, COL.crimson.r, COL.crimson.g, COL.crimson.b], k * 6);
            beamA[k * 2] = 0.35 * b.w * intro.beams;
            beamA[k * 2 + 1] = 0.7 * b.w * intro.beams;
        });
        beamGeo.attributes.position.needsUpdate = true;
        beamGeo.attributes.aColor.needsUpdate = true;
        beamGeo.attributes.aAlpha.needsUpdate = true;

        // paquets : descendent vers Dakar
        if (!reduce && intro.beams > 0.5) {
            spawn += dt;
            while (spawn > 0.07 && packets.length < MAX_PK) {
                spawn -= 0.07;
                const tot = beams.reduce((a, b) => a + b.w, 0);
                let r = Math.random() * tot, pick = beams[0];
                for (const b of beams) { r -= b.w; if (r <= 0) { pick = b; break; } }
                if (pick) packets.push({ key: pick.key, k: 0, v: 0.35 + Math.random() * 0.45 });
            }
        }
        const byKey = {};
        beams.forEach(b => { byKey[b.key] = b; });
        pkA.fill(0);
        for (let i = packets.length - 1; i >= 0; i--) {
            const pk = packets[i];
            const b = byKey[pk.key];
            pk.k += dt * pk.v;
            if (!b || pk.k >= 1) { packets.splice(i, 1); continue; }
        }
        packets.forEach((pk, i) => {
            const b = byKey[pk.key];
            tmpV.copy(b.pos).lerp(dakS, pk.k);
            pkPos.set([tmpV.x, tmpV.y, tmpV.z], i * 3);
            pkA[i] = Math.sin(pk.k * Math.PI) * 0.9 + 0.1;
        });
        pkGeo.attributes.position.needsUpdate = true;
        pkGeo.attributes.aAlpha.needsUpdate = true;

        // arcs vers les villes (au défilement)
        arcs.forEach((a, i) => {
            const target = clamp01((p - 0.28 - i * 0.05) / 0.2);
            a.prog += (target - a.prog) * 0.2;
            a.mat.uniforms.uProg.value = a.prog;
            markerShow.array[i + 1] = clamp01((a.prog - 0.9) * 10);
        });
        markerShow.array[0] = intro.dakar;
        markerShow.needsUpdate = true;

        renderer.render(scene, camera);

        // étiquettes + trait de repère
        camera.getWorldPosition(camPos);
        let dakScreen = null;
        labelEls.forEach(L => {
            tmpW.copy(L.pos).applyMatrix4(globe.matrixWorld);
            const facing = tmpV.copy(tmpW).sub(world.position).normalize().dot(tmpV.clone().copy(camPos).sub(tmpW).normalize()) > 0.1;
            const sp = tmpW.clone().project(camera);
            const x = (sp.x * 0.5 + 0.5) * W, y = (-sp.y * 0.5 + 0.5) * H;
            if (L.arc < 0) dakScreen = { x, y };
            const show = L.arc < 0 ? clamp01((p - 0.22) * 6) * intro.dakar : clamp01((arcs[L.arc].prog - 0.85) * 7);
            L.el.style.opacity = facing ? show : 0;
            L.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });

        if (leader && beacon && dakScreen) {
            const hr = hero.getBoundingClientRect();
            const br = beacon.getBoundingClientRect();
            const bx = br.left - hr.left + br.width / 2 + 10, by = br.top - hr.top + br.height / 2;
            const dx = dakScreen.x - 9, dy = dakScreen.y;
            const kx = bx + Math.max(24, (dx - bx) * 0.45);
            leader.querySelector('path').setAttribute('d', `M${bx},${by} L${kx},${by} L${dx},${dy}`);
            leader.querySelector('circle').setAttribute('cx', dx + 9);
            leader.querySelector('circle').setAttribute('cy', dy);
            const vis = mobile ? 0 : intro.leader * (1 - clamp01(p * 3.2));
            leader.style.opacity = vis;
            leader.style.setProperty('--draw', 1 - intro.leader);
        }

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

    if (reduce) {
        Object.assign(intro, { reveal: 3.3, sats: 1, beams: 1, dakar: 1, leader: 1 });
        arcs.forEach(a => { a.prog = 1; });
        const redraw = () => requestAnimationFrame(frame);
        redraw();
        window.addEventListener('resize', redraw);
    } else {
        requestAnimationFrame(frame);
    }

    /* ---------- Séquence d'entrée ---------- */
    function runIntro() {
        const title = document.querySelector('.hero-title');
        const words = G.splitWords ? G.splitWords(title) : [];
        const fadeEls = ['.hero-kicker', '.hero-lede', '.hero-actions', '.hud'].map(s => document.querySelector(s)).filter(Boolean);
        const hasG = !!window.gsap;

        if (reduce || !hasG) {
            Object.assign(intro, { reveal: 3.3, sats: 1, beams: 1, dakar: 1, leader: 1 });
            beacon && beacon.classList.add('is-lit');
            return;
        }
        gsap.set(words, { yPercent: 115, rotate: 4 });
        gsap.set(fadeEls, { opacity: 0, y: 22 });

        Promise.all([G.ready, G.bootDone || Promise.resolve()]).then(() => {
            const tl = gsap.timeline();
            tl.to(words, { yPercent: 0, rotate: 0, duration: 1.3, ease: 'expo.out', stagger: 0.07 }, 0)
              .to(fadeEls[0], { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', onStart: () => G.decode && G.decode(fadeEls[0], 900) }, 0.1)
              .to(fadeEls.slice(1), { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, 0.55)
              .to(intro, { dakar: 1, duration: 0.6, ease: 'power2.out' }, 0.3)
              .add(() => beacon && beacon.classList.add('is-lit'), 0.95)
              .to(intro, { reveal: 3.3, duration: 3.2, ease: 'power2.inOut' }, 0.35)
              .to(intro, { sats: 1, duration: 1.6, ease: 'power2.out' }, 1.0)
              .to(intro, { beams: 1, duration: 1.0, ease: 'power2.out' }, 1.7)
              .to(intro, { leader: 1, duration: 1.2, ease: 'power3.inOut' }, 1.5);
        });
    }
}

initGlobe();
