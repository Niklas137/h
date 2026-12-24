// Suite: Innenraum und Balkon nach Fotos des Vereins von einer Event Suite (eisbaeren.de, Tickets, Event Suite, Oktober 2026).
// Von der Suite 334, die der Verein einzeln verkauft, liegt kein Foto vor. Ihre Einrichtung kann abweichen.
// Einrichtung, Farben und Aufteilung nach den Fotos, Maße geschätzt. Bilder und Schilder selbst gezeichnet.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { zufall } from '../arena-plan.js';
import { SCHRIFT, SCHRIFT2, Sammler, leinwand, dazu } from './grund.js';

export const SUITE = { x: 7.61, y: 11.05, z: 41.2, halb: 2.58 }; // Mitte der Achse, Fußboden der vorderen Balkonreihe
const HB = 2.58, VORN = -1.7, HINTEN = 4, B = .3, DECKE = 3; // halbe Breite, Glasfront, Rückwand, Fußboden, Decke (örtlich)
const FARBE = 0, PARKETT = 1, HOLZ = 2, STEIN = 3, LEDER = 4, TEPPICH = 5, FLIESE = 6, METALL = 7, MILCH = 8, LAMPE = 9;

function material(u, { karte = null, boden = null } = {}) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uRausch: u.uRausch, uKarte: { value: karte }, uBoden: { value: boden } }, defines: karte ? { KARTE: 1 } : {},
    vertexShader: `attribute vec3 color; attribute vec2 stoff; varying vec3 vC,vL,vN,vW; varying vec2 vS,vU; void main(){ vC=color; vS=stoff; vL=position; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
      #ifdef KARTE
      vU=uv;
      #endif
      gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uRausch,uKarte,uBoden; varying vec3 vC,vL,vN,vW; varying vec2 vS,vU;
      const vec3 MI=vec3(${-HB.toFixed(2)},${B.toFixed(2)},${VORN.toFixed(2)}),MA=vec3(${HB.toFixed(2)},${DECKE.toFixed(2)},${HINTEN.toFixed(2)});
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float linie(vec3 a,vec3 b,vec3 p,vec3 n){ vec3 e=b-a; float t=clamp(dot(p-a,e)/dot(e,e),0.,1.); vec3 l=a+e*t-p; float d=length(l); return max(dot(n,l/d)*.88+.12,0.)/(d*d*.50+d*.35+.26); }
      vec3 umgebung(vec3 p,vec3 r){ vec3 t=max((MA-p)/r,(MI-p)/r); vec3 h=p+r*min(min(t.x,t.y),t.z);
        if(h.y>2.96){ float s=smoothstep(.26,.10,abs(abs(h.x)-2.2))*step(-1.4,h.z); return vec3(.50,.47,.42)+vec3(2.6,2.15,1.5)*s; }
        if(h.z<-1.66) return mix(vec3(.02,.028,.045),vec3(.42,.50,.62),smoothstep(1.5,.9,h.y)*.8+smoothstep(.05,0.,abs(h.y-1.86))*.5);
        if(h.y<.33) return vec3(.10,.065,.04); return vec3(.40,.38,.345)*(.55+.45*smoothstep(.3,2.6,h.y)); }
      void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW),p=vL; if(dot(n,v)<0.) n=-n; vec3 a=vC; float st=floor(vS.x+.5),gl=0.,ra=.5; float nah=exp(-length(cameraPosition-vW)*.12);
        #ifdef KARTE
        vec4 k=texture2D(uKarte,vU); a*=k.rgb; gl=.05; ra=.12;
        #endif
        vec2 q=abs(n.y)>.6?p.xz:(abs(n.x)>abs(n.z)?p.zy:p.xy);
        if(st<.5&&n.y<.9){ a*=1.+.03*(texture2D(uRausch,q*.9).r-.5); }
        if(st==1.){ float r0=floor(p.x/.068),v0=hash(vec2(r0,3.)),l=(p.z+v0*1.1)/.62,b=floor(l),h=hash(vec2(r0,b)); a*=mix(vec3(.74,.67,.60),vec3(1.16,1.13,1.06),h); float g=texture2D(uRausch,vec2(p.z*.55+h*7.,p.x*5.5+h*3.)).r; a*=.72+.56*g; vec2 f=vec2(fract(p.x/.068),fract(l)),w=vec2(fwidth(p.x)/.068,fwidth(l))+vec2(.02,.004); float fu=min(smoothstep(0.,w.x,min(f.x,1.-f.x)),smoothstep(0.,w.y,min(f.y,1.-f.y))); a*=mix(1.,.45+.55*fu,clamp(1.4-w.x*2.,0.,1.)); gl=.32; ra=.16; }
        else if(st==2.){ float ax=vS.y; vec2 g=ax<.5?vec2(p.x,p.y*1.7+p.z):ax<1.5?vec2(p.y,p.x+p.z*1.3):vec2(p.z,p.x*1.3+p.y); float t=texture2D(uRausch,vec2(g.x*.32,g.y*3.4)).r,t2=texture2D(uRausch,vec2(g.x*.11+.4,g.y*.9)).g; a*=.55+.62*t+.38*t2; gl=.22; ra=.22; }
        else if(st==3.){ float t=texture2D(uRausch,q*3.1).r,t2=texture2D(uRausch,q*.6).g,t3=texture2D(uRausch,q*9.).r; a*=.62+.38*t+.28*t2+.22*t3; gl=.35; ra=.10; }
        else if(st==4.){ float t=texture2D(uRausch,q*.55).g-.5,t3=texture2D(uRausch,q*.31+.3).g-.5,t4=texture2D(uRausch,q*5.1).r-.5; n=normalize(n+vec3(t,t3*.6,t3-t)*.16+vec3(t4,0.,-t4)*.05*nah); a*=1.+t4*.25*nah; gl=.50; ra=.30; }
        else if(st==5.){ float t=texture2D(uRausch,q*6.3).r,t2=texture2D(uRausch,q*1.1).g; a*=.55+.7*t+.35*t2; }
        else if(st==6.){ vec2 k=p.xz/.305,f=fract(k),w=fwidth(k)+.012; float h=hash(floor(k)); a*=(.86+.2*h)*(.86+.28*texture2D(uRausch,p.xz*1.7).r); float fu=min(smoothstep(0.,w.x,min(f.x,1.-f.x)),smoothstep(0.,w.y,min(f.y,1.-f.y))); a*=.5+.5*fu; gl=.30; ra=.10; }
        else if(st==7.){ gl=.75; ra=.14; }
        else if(st==8.){ gl=.45; ra=.06; }
        float ao=1.; vec3 u0=p-MI,u1=MA-p; bool drin=p.z>${(VORN - .02).toFixed(2)};
        if(drin){ ao*=1.-.42*exp(-max(u0.x,0.)/.26)*(1.-max(n.x,0.)); ao*=1.-.42*exp(-max(u1.x,0.)/.26)*(1.-max(-n.x,0.)); ao*=1.-.5*exp(-max(u0.y,0.)/.24)*(1.-max(n.y,0.)); ao*=1.-.30*exp(-max(u1.y,0.)/.2)*(1.-max(-n.y,0.)); ao*=1.-.42*exp(-max(u1.z,0.)/.26)*(1.-max(-n.z,0.));
          if(n.y>.7&&p.y<${(B + .06).toFixed(2)}) ao*=texture2D(uBoden,vec2((p.x+2.7)/5.4,1.-(p.z+1.8)/5.9)).r; }
        // Lichtvouten links und rechts, Leuchte unter den Oberschränken, Käfiglampe, kühles Licht aus der Halle
        vec3 l=vec3(0.); if(drin){ l+=vec3(1.,.83,.60)*(linie(vec3(-2.25,2.9,-1.2),vec3(-2.25,2.9,3.6),p,n)+linie(vec3(2.25,2.9,-1.2),vec3(2.25,2.9,3.6),p,n))*.80;
          l+=vec3(1.,.80,.56)*linie(vec3(-1.5,1.70,3.62),vec3(.9,1.70,3.62),p,n)*.085*step(p.y,1.76); vec3 c=vec3(2.36,1.92,2.15)-p; float d=length(c); l+=vec3(1.,.66,.34)*max(dot(n,c/d)*.8+.2,0.)/(d*d*2.2+.06)*.10;
          l+=vec3(.55,.66,.85)*max(dot(n,vec3(0.,-.1,-1.))*.6+.4,0.)*.32*exp(-(p.z+1.7)*.55); l+=vec3(.60,.545,.48)*(n.y<-.5?1.05:.88+.12*n.y); }
        else { vec3 c=vec3(p.x*.4,-11.,-34.)-p; l=vec3(.72,.82,1.)*max(dot(n,normalize(c))*.75+.25,0.)*.55+vec3(1.,.80,.56)*max(n.z*.6+.4,0.)*.42*exp((p.z+1.7)*.55)+vec3(.05,.055,.075); }
        vec3 c=a*l*ao; if(st==9.) c=a;
        else if(gl>0.){ vec3 r=reflect(-v,n); float f=.04+.96*pow(1.-max(dot(n,v),0.),5.); f=mix(f,.62,step(6.5,st)*step(st,7.5)); vec3 e=drin?umgebung(p,normalize(r+vec3(0.,.02,0.))):mix(vec3(.02,.025,.04),vec3(.75,.85,1.),smoothstep(-.15,-.45,r.y)*step(r.z,0.)); c+=mix(vec3(1.),a*2.,step(6.5,st)*step(st,7.5))*e*f*gl*mix(1.,.5,ra)*ao*1.6; }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}

/** Bilder und Schilder: Fernsehturm im Abendlicht, Speisetafel, drei Wandbilder, Fluchtweg, Türschild */
const tafeln = () => leinwand(1024, 1024, (x) => {
  const r = zufall('tafeln'), F = (a, b, w, h, m) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); m(w, h); x.restore(); };
  F(0, 0, 560, 1024, (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); [[0, '#2f5c92'], [.3, '#5f8bb8'], [.52, '#a9b3c0'], [.64, '#e8b48a'], [.72, '#ef9354'], [.78, '#8c5a4d'], [1, '#2a2a35']].forEach(([a, c]) => g.addColorStop(a, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const a = r() * w, b = h * (.18 + r() * .5), q = 60 + r() * 170; const s = x.createRadialGradient(a, b, 0, a, b, q); s.addColorStop(0, `rgba(${b > h * .5 ? '255,190,140' : '235,240,248'},.16)`); s.addColorStop(1, 'rgba(255,220,190,0)'); x.fillStyle = s; x.save(); x.translate(0, b * .7); x.scale(1, .3); x.fillRect(a - q, b - q, 2 * q, 2 * q); x.restore(); }
    for (const [a, b, c, d, k] of [[180, 0, 300, 520, 16], [0, 250, 330, 40, 9], [360, 330, 560, 300, 6]]) { x.strokeStyle = 'rgba(245,240,236,.32)'; x.lineWidth = k; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    for (let k = 0; k < 4; k++) { const y0 = h * (.765 + k * .055); for (let i = 0; i < 60; i++) { const b = 10 + r() * 34, a = r() * w, q = 10 + r() * (22 + k * 16); x.fillStyle = ['#7d6660', '#5b4d50', '#3b363f', '#22222b'][k]; x.fillRect(a, y0 - q, b, h); if (r() < .7) for (let j = 0; j < 5; j++) { x.fillStyle = `rgba(255,${190 + r() * 50},130,${.25 + r() * .6})`; x.fillRect(a + r() * b, y0 - q + 4 + r() * 60, 2.2, 2.2); } } }
    const tx = 285; x.fillStyle = '#c9b9ae'; x.beginPath(); x.moveTo(tx - 5, h * .33); x.lineTo(tx + 5, h * .33); x.lineTo(tx + 17, h * .84); x.lineTo(tx - 17, h * .84); x.fill(); const s = x.createLinearGradient(tx - 17, 0, tx + 17, 0); s.addColorStop(0, 'rgba(255,170,110,.55)'); s.addColorStop(.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(30,40,70,.55)'); x.fillStyle = s; x.beginPath(); x.moveTo(tx - 5, h * .33); x.lineTo(tx + 5, h * .33); x.lineTo(tx + 17, h * .84); x.lineTo(tx - 17, h * .84); x.fill();
    const k = x.createRadialGradient(tx - 10, h * .33 - 8, 2, tx, h * .33, 34); k.addColorStop(0, '#f4e2d2'); k.addColorStop(.5, '#a9a3a6'); k.addColorStop(1, '#4b5264'); x.fillStyle = k; x.beginPath(); x.arc(tx, h * .33, 31, 0, 7); x.fill(); x.fillStyle = 'rgba(40,44,60,.55)'; x.fillRect(tx - 31, h * .33 - 2, 62, 7); x.fillStyle = '#d8cdc6'; x.fillRect(tx - 6, h * .265, 12, 36); for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#e9e4e0' : '#c23a34'; const b = 9 - i; x.fillRect(tx - b / 2, h * (.24 - i * .024), b, h * .026); } });
  F(570, 0, 450, 560, (w, h) => { x.fillStyle = '#17191c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${r() * .03})`; x.fillRect(r() * w, r() * h, 60 * r(), 14 * r()); } x.fillStyle = '#eef0ee'; x.textAlign = 'left'; x.font = `700 46px ${SCHRIFT}`; x.fillText('HEUTE FÜR EUCH', 34, 70); x.fillStyle = '#c9ccc8'; x.fillRect(34, 86, 380, 3); x.font = `500 27px ${SCHRIFT2}`; ['Currywurst, Pommes', 'Berliner Buletten', 'Gemüsecurry', 'Käse, Brot, Oliven', 'Obst, Kuchen'].forEach((t, i) => { x.fillText(t, 34, 142 + i * 54); }); x.font = `600 27px ${SCHRIFT}`; x.fillStyle = '#e0a9b6'; x.fillText('BIER, WEIN, SOFTDRINKS, KAFFEE', 34, 452); x.fillStyle = '#9ba09c'; x.fillText('BEZAHLUNG IN DER SUITE', 34, 496); });
  for (const [i, c] of [[0, ['#dfe6ec', '#7d1a33', '#1b2d66']], [1, ['#c9d3dc', '#22314f', '#9aa7b5']], [2, ['#ece8e1', '#3c4048', '#7d1a33']]]) F(570 + i * 152, 570, 146, 200, (w, h) => { x.fillStyle = c[0]; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c[1]); g.addColorStop(.55, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = c[2]; for (let k = 0; k < 5; k++) { x.globalAlpha = .7; x.beginPath(); x.ellipse(20 + r() * 110, 120 + r() * 60, 6 + r() * 7, 14 + r() * 12, r() - .5, 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = 'rgba(190,60,80,.7)'; x.lineWidth = 3; x.beginPath(); x.ellipse(75, 165, 58, 20, 0, 0, 7); x.stroke(); });
  F(570, 780, 220, 110, (w, h) => { x.fillStyle = '#12a05a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2fff7'; x.fillRect(142, 18, 56, 74); x.fillStyle = '#12a05a'; x.fillRect(150, 26, 40, 66); x.strokeStyle = '#f2fff7'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(74, 44); x.lineTo(96, 62); x.lineTo(84, 88); x.moveTo(96, 62); x.lineTo(118, 78); x.moveTo(72, 46); x.lineTo(56, 60); x.moveTo(80, 42); x.lineTo(110, 48); x.stroke(); x.fillStyle = '#f2fff7'; x.beginPath(); x.arc(84, 26, 10, 0, 7); x.fill(); x.beginPath(); x.moveTo(14, 55); x.lineTo(40, 36); x.lineTo(40, 74); x.fill(); });
  F(800, 780, 220, 110, (w, h) => { x.fillStyle = '#101216'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f5f6'; x.textAlign = 'center'; x.font = `500 38px ${SCHRIFT2}`; x.fillText('Suite 334', w / 2, 68); });
});
const TF = { turm: [0, 0, 560, 1024], tafel: [570, 0, 450, 560], b0: [570, 570, 146, 200], b1: [722, 570, 146, 200], b2: [874, 570, 146, 200], weg: [570, 780, 220, 110], schild: [800, 780, 220, 110] };
const uvF = (n) => { const [a, b, w, h] = TF[n].map((v) => v / 1024); return [[a, 1 - b - h], [a + w, 1 - b - h], [a + w, 1 - b], [a, 1 - b]]; };

export function baueSuite(u) {
  const g = new THREE.Group(), s = new Sammler({ stoff: 2 }), t = new Sammler({ stoff: 2, uv: 2 }), r = zufall('suite');
  const st = (n, f, k = 1, achse = 0) => s.wert('stoff', n, achse).farbe(f, k);
  const m4 = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  const rund = (x, y, z, w, h, d, rad = .03, ry = 0, rx = 0) => dazu(s, new RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2.05, h / 2.05, d / 2.05)), m4(x, y, z, ry, rx));
  const zyl = (x, y, z, r0, r1, h, seg = 20, ry = 0, rx = 0) => dazu(s, new THREE.CylinderGeometry(r1, r0, h, seg), m4(x, y, z, ry, rx));
  const bild = (n, a, b, c, d, nn) => t.wert('stoff', 0, 0).farbe('#ffffff').zu(a, b, c, d, nn, { uv: uvF(n) });
  const schatten = []; const fuss = (x, z, w, d, k = .6, w2 = .12) => schatten.push([x, z, w, d, k, w2]);

  /* Hülle */
  st(PARKETT, '#bd8c55').quader(-HB, B - .06, VORN, HB, B, 2.75, { ohne: 'uvhrl' }); st(FLIESE, '#c9ad82').quader(-HB, B - .06, 2.75, HB, B, HINTEN, { ohne: 'uvhrl' }); st(FARBE, '#8d8a84').quader(-HB, B - .002, 2.74, HB, B + .004, 2.765, { ohne: 'u' });
  st(TEPPICH, '#4a4a4e').quader(-1.72, B, -.72, 1.3, B + .012, 2.05, { ohne: 'u' }); fuss(-.21, .665, 3.02, 2.77, .12, .05);
  st(FARBE, '#eceae5'); s.zu([-HB, B, HINTEN], [HB, B, HINTEN], [HB, DECKE, HINTEN], [-HB, DECKE, HINTEN], [0, 0, -1]); s.zu([HB, B, VORN], [HB, B, HINTEN], [HB, DECKE, HINTEN], [HB, DECKE, VORN], [-1, 0, 0]);
  // weiße raumhohe Paneele mit Fugen links, dunkler Pfeiler mit Bild
  st(FARBE, '#e9ebee'); for (const [a, b] of [[VORN, -.55], [-.55, .62], [2.12, 3.06], [3.06, 3.4]]) s.quader(-HB - .02, B + .06, a + .005, -HB + .03, DECKE - .02, b - .005, { ohne: 'l' }); st(FARBE, '#26282c').quader(-HB - .03, B, VORN, -HB + .012, DECKE, HINTEN, { ohne: 'l' });
  st(FARBE, '#2b2c30').quader(-HB, B, .62, -HB + .16, DECKE, 2.12, { ohne: 'l' }); st(METALL, '#50535a').quader(-HB + .16, B + .74, .86, -HB + .185, B + 2.44, 1.88, { ohne: 'l' }); bild('turm', [-HB + .188, B + .76, 1.86], [-HB + .188, B + .76, .88], [-HB + .188, B + 2.42, .88], [-HB + .188, B + 2.42, 1.86], [1, 0, 0]);
  st(FARBE, '#303338').quader(-HB, B, 3.4, -1.68, DECKE, HINTEN, { ohne: 'l' }); st(FARBE, '#15161a').quader(-2.135, B + .1, 3.396, -2.125, DECKE - .1, 3.4).quader(-HB, B + 2.1, 3.396, -1.68, B + 2.11, 3.4); st(METALL, '#b9bdc2').quader(-2.19, B + 1.0, 3.365, -2.175, B + 1.3, 3.38).quader(-2.085, B + 1.0, 3.365, -2.07, B + 1.3, 3.38); // dunkler Schrank neben der Küche
  /* Decke: weiß, seitlich warme Vouten, kleine Strahler */
  st(FARBE, '#f3f1ec').quader(-1.95, DECKE - .1, VORN, 1.95, DECKE, HINTEN, { ohne: 'ohv' }); s.zu([-HB, DECKE, VORN], [HB, DECKE, VORN], [HB, DECKE, HINTEN], [-HB, DECKE, HINTEN], [0, -1, 0]);
  st(LAMPE, '#ffd9a2', 2.1); for (const k of [-1, 1]) s.quader(k * 2.02 - .035, DECKE - .06, -1.3, k * 2.02 + .035, DECKE - .02, 3.7, { ohne: '' }); for (const [x, z] of [[-1.1, -.9], [.9, -.9], [-1.1, .7], [.9, .7], [-1.1, 2.4], [.9, 2.4]]) { st(FARBE, '#1a1b1e').quader(x - .07, DECKE - .106, z - .07, x + .07, DECKE - .1, z + .07); st(LAMPE, '#fff0d2', 3).quader(x - .035, DECKE - .109, z - .035, x + .035, DECKE - .104, z + .035); }
  st(FARBE, '#d9d9d6'); zyl(-.1, DECKE - .13, .1, .055, .07, .05); st(METALL, '#b9bcc0').quader(-.6, DECKE - .104, 1.5, .2, DECKE - .098, 1.62);

  /* Küchenzeile: Nussbaum, Steinplatte, Oberschränke mit Milchglas */
  const kx0 = -1.6, kx1 = 1; st(HOLZ, '#74482f', 1, 0); const nT = 4, bT = (kx1 - kx0) / nT; for (let i = 0; i < nT; i++) { const a = kx0 + i * bT; st(HOLZ, '#794b31', .92 + r() * .16, 0).quader(a + .004, B + .1, 3.4, a + bT - .004, B + .84, 3.43, { ao: .8 }); st(METALL, '#c9ccd0').quader(a + .1, B + .74, 3.365, a + bT - .1, B + .755, 3.38); for (const e of [.13, bT - .13]) s.quader(a + e - .006, B + .74, 3.37, a + e + .006, B + .755, 3.4); }
  st(HOLZ, '#663f29', 1, 1).quader(kx0 - .03, B, 3.42, kx0, B + .86, HINTEN).quader(kx1, B, 3.42, kx1 + .03, B + .86, HINTEN); st(FARBE, '#1c1a19').quader(kx0, B, 3.46, kx1, B + .1, 3.6); st(FARBE, '#2a2320').quader(kx0, B + .1, 3.43, kx1, B + .86, 3.46);
  st(STEIN, '#a39c92').quader(kx0 - .05, B + .86, 3.36, kx1 + .05, B + .9, HINTEN).quader(kx0 - .05, B + .9, HINTEN - .025, kx1 + .05, B + 1.02, HINTEN); fuss(-.3, 3.72, 2.7, .62, .75, .1);
  st(METALL, '#aeb2b6').quader(.12, B + .9, 3.52, .62, B + .904, 3.86); st(FARBE, '#3a3d41').quader(.16, B + .9035, 3.55, .58, B + .906, 3.83); st(METALL, '#dfe2e5'); zyl(.37, B + 1.03, 3.89, .014, .014, .26, 12); s.balken([.37, B + 1.16, 3.89], [.37, B + 1.2, 3.72], .02); s.balken([.37, B + 1.2, 3.72], [.37, B + 1.13, 3.7], .018);
  for (let i = 0; i < nT; i++) { const a = kx0 + i * bT, y0 = B + 1.45, y1 = B + 2.3, z = 3.65; st(HOLZ, '#7d4e33', .95 + r() * .1, 1); s.quader(a + .003, y0, z - .022, a + .075, y1, z).quader(a + bT - .075, y0, z - .022, a + bT - .003, y1, z); st(HOLZ, '#7d4e33', 1, 0).quader(a + .075, y0, z - .022, a + bT - .075, y0 + .075, z).quader(a + .075, y1 - .075, z - .022, a + bT - .075, y1, z); st(MILCH, '#9fb0b4', .95).quader(a + .075, y0 + .075, z - .012, a + bT - .075, y1 - .075, z - .006); st(METALL, '#c9ccd0').quader(a + (i % 2 ? .03 : bT - .045), y0 + .1, z - .04, a + (i % 2 ? .045 : bT - .03), y0 + .3, z - .028); }
  st(HOLZ, '#663f29', 1, 0).quader(kx0 - .03, B + 1.43, 3.65, kx1 + .03, B + 1.45, HINTEN).quader(kx0 - .03, B + 2.3, 3.63, kx1 + .03, B + 2.33, HINTEN); st(HOLZ, '#663f29', 1, 1).quader(kx0 - .03, B + 1.43, 3.65, kx0, B + 2.33, HINTEN).quader(kx1, B + 1.43, 3.65, kx1 + .03, B + 2.33, HINTEN); st(LAMPE, '#ffe3b5', 2.4).quader(kx0 + .1, B + 1.418, 3.74, kx1 - .1, B + 1.43, 3.77);
  // auf der Platte: Kaffeemaschine, Gläser, Flaschen
  st(METALL, '#33363b'); rund(-1.3, B + 1.08, 3.74, .26, .34, .3, .03); st(METALL, '#c3c7cb').quader(-1.4, B + 1.02, 3.57, -1.2, B + 1.06, 3.6); st(FARBE, '#e9e7e2'); for (let i = 0; i < 4; i++) zyl(-1.02 + (i % 2) * .09, B + .94, 3.62 + (i >> 1) * .1, .025, .036, .075, 14); for (const [x, f] of [[-.62, '#2c4a2c'], [-.52, '#4a1720'], [-.42, '#c9c08a']]) { st(LEDER, f, 1.4); zyl(x, B + 1.0, 3.84, .036, .036, .2, 14); zyl(x, B + 1.15, 3.84, .03, .013, .1, 14); }

  /* Tür mit Fluchtwegschild, Türschild */
  st(HOLZ, '#4a2a1b', 1, 1).quader(1.36, B, HINTEN - .05, 2.32, B + 2.14, HINTEN - .01); st(HOLZ, '#3c2115', 1, 1).quader(1.28, B, HINTEN - .07, 1.36, B + 2.22, HINTEN).quader(2.32, B, HINTEN - .07, 2.4, B + 2.22, HINTEN); st(HOLZ, '#3c2115', 1, 0).quader(1.28, B + 2.14, HINTEN - .07, 2.4, B + 2.22, HINTEN); st(METALL, '#c9ccd0').quader(1.43, B + 1.02, HINTEN - .1, 1.56, B + 1.04, HINTEN - .08).quader(1.43, B + 1.0, HINTEN - .1, 1.45, B + 1.05, HINTEN - .05);
  t.wert('stoff', LAMPE, 0).farbe('#ffffff', 1.5).zu([2.05, B + 2.34, HINTEN - .06], [1.63, B + 2.34, HINTEN - .06], [1.63, B + 2.55, HINTEN - .06], [2.05, B + 2.55, HINTEN - .06], [0, 0, -1], { uv: uvF('weg') }); st(FARBE, '#d7dad8').quader(1.62, B + 2.33, HINTEN - .055, 2.06, B + 2.56, HINTEN); st(HOLZ, '#a8743f', 1, 0); for (let i = 0; i < 9; i++) s.quader(HB - .03, B + 1.28 + i * .062, 3.06, HB, B + 1.32 + i * .062, 3.86, { ohne: 'r' }); bild('schild', [HB - .034, B + 1.4, 3.2], [HB - .034, B + 1.4, 3.72], [HB - .034, B + 1.68, 3.72], [HB - .034, B + 1.68, 3.2], [-1, 0, 0]);

  /* Rechte Wand: Speisetafel, Bilder, Käfiglampe, Anrichte mit Tellern */
  st(FARBE, '#15161a').quader(HB - .03, B + 1.22, -.95, HB, B + 2.32, -.05, { ohne: 'r' }); bild('tafel', [HB - .034, B + 1.25, -.92], [HB - .034, B + 1.25, -.08], [HB - .034, B + 2.29, -.08], [HB - .034, B + 2.29, -.92], [-1, 0, 0]);
  [['b0', .32, 1.62, .4, .55], ['b1', .92, 1.38, .32, .44], ['b2', 1.44, 1.7, .36, .49]].forEach(([n, z, y, w, h]) => { st(FARBE, '#17181b').quader(HB - .025, B + y, z, HB, B + y + h, z + w, { ohne: 'r' }); bild(n, [HB - .028, B + y + .025, z + .025], [HB - .028, B + y + .025, z + w - .025], [HB - .028, B + y + h - .025, z + w - .025], [HB - .028, B + y + h - .025, z + .025], [-1, 0, 0]); });
  { const c = [2.36, B + 1.62, 2.15]; st(METALL, '#1f2124'); s.balken([HB, B + 1.86, 2.15], [2.36, B + 1.86, 2.15], .016).balken([2.36, B + 1.86, 2.15], [2.36, B + 1.76, 2.15], .012); rund(HB - .012, B + 1.86, 2.15, .02, .11, .11, .01); const E = [[0, .13, 0], ...[0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3) * .12, 0, Math.sin(i * Math.PI / 3) * .12]), [0, -.12, 0]].map((e) => [c[0] + e[0], c[1] + e[1], c[2] + e[2]]); for (let i = 1; i <= 6; i++) { s.balken(E[0], E[i], .006).balken(E[i], E[i % 6 + 1], .006).balken(E[i], E[7], .006); } st(LAMPE, '#ffb45e', 5); dazu(s, new THREE.SphereGeometry(.032, 14, 10), m4(...c)); }
  { const a = HB - .56, z0 = -1.1, z1 = 1.95; st(HOLZ, '#74482f', 1, 2).quader(a, B + .08, z0, HB, B + .84, z1, { ohne: 'r', ao: .8 }); st(FARBE, '#1c1a19').quader(a + .05, B, z0 + .04, HB, B + .08, z1 - .04); for (let i = 1; i < 5; i++) { const z = z0 + i * (z1 - z0) / 5; st(FARBE, '#2a1a12').quader(a - .002, B + .1, z - .003, a, B + .83, z + .003); } for (let i = 0; i < 5; i++) { const z = z0 + (i + .5) * (z1 - z0) / 5; st(METALL, '#c9ccd0').quader(a - .034, B + .74, z - .17, a - .02, B + .754, z + .17); } st(STEIN, '#a8a096').quader(a - .03, B + .84, z0 - .03, HB, B + .88, z1 + .03, { ohne: 'r' }); fuss(HB - .28, (z0 + z1) / 2, .6, z1 - z0, .75, .1);
    const oben = B + .88; for (const [x, z, n, q] of [[2.42, -.86, 22, .135], [2.42, -.54, 16, .135], [2.22, -.7, 12, .105]]) for (let i = 0; i < n; i++) { st(FARBE, i % 2 ? '#f1efe9' : '#dcd9d2'); zyl(x + (r() - .5) * .006, oben + .008 + i * .0115, z + (r() - .5) * .006, q * .62, q, .011, 26); }
    st(FARBE, '#4a4d52'); s.balken([2.25, oben + .01, -.16], [2.31, oben + .29, -.16], .22, .012); st(FARBE, '#f3f1ec'); for (let i = 0; i < 4; i++) rund(2.2 + (i % 2) * .16, oben + .02 + (i >> 1) * .03, .16, .12, .03, .2, .012); st(METALL, '#d5d8db'); for (let i = 0; i < 9; i++) s.balken([2.16 + i * .035, oben + .012, .36], [2.17 + i * .034, oben + .012, .56], .009);
    // Warmhalter, Schalen, Gläser
    for (const z of [.86, 1.24]) { st(METALL, '#bfc3c7'); rund(2.38, oben + .1, z, .34, .13, .3, .05); st(FARBE, '#1b1c1f'); rund(2.38, oben + .175, z, .1, .02, .03, .008); } st(FARBE, '#e9e6df'); zyl(2.36, oben + .035, 1.68, .07, .15, .07, 26); for (const [a, b, c, f] of [[-.06, .075, -.04, '#a8322c'], [.05, .078, -.05, '#7f9a3a'], [0, .08, .06, '#b5402f'], [.075, .07, .045, '#c98a2e'], [-.075, .07, .05, '#8aa23e'], [0, .125, 0, '#a8322c']]) { st(LEDER, f, 1.1); dazu(s, new THREE.SphereGeometry(.043, 16, 12), m4(2.36 + a, oben + b, 1.68 + c)); } }

  /* Hochtisch mit sechs Barhockern */
  { const cx = -.25, cz = .62, L = 2.3, W = .62, y = B + 1.08; st(HOLZ, '#c98f4b', 1.05, 2); rund(cx, y, cz, W, .045, L, .008); st(METALL, '#3a3d42'); for (const a of [-1, 1]) for (const b of [-1, 1]) s.quader(cx + a * (W / 2 - .05) - .02, B, cz + b * (L / 2 - .06) - .02, cx + a * (W / 2 - .05) + .02, y - .022, cz + b * (L / 2 - .06) + .02); for (const a of [-1, 1]) s.balken([cx + a * (W / 2 - .05), y - .05, cz - L / 2 + .06], [cx + a * (W / 2 - .05), y - .05, cz + L / 2 - .06], .035).balken([cx + a * (W / 2 - .05), B + .16, cz - L / 2 + .06], [cx + a * (W / 2 - .05), B + .16, cz + L / 2 - .06], .03); for (const b of [-1, 1]) s.balken([cx - W / 2 + .05, y - .05, cz + b * (L / 2 - .06)], [cx + W / 2 - .05, y - .05, cz + b * (L / 2 - .06)], .035).balken([cx - W / 2 + .05, B + .16, cz + b * (L / 2 - .06)], [cx + W / 2 - .05, B + .16, cz + b * (L / 2 - .06)], .03); fuss(cx, cz, W, L, .3, .3);
    const hocker = (x, z, ry) => { const p = (a, b, c) => { const q = Math.cos(ry), k = Math.sin(ry); return [x + a * q + c * k, B + b, z - a * k + c * q]; }; st(LEDER, '#17191d'); rund(...p(0, .77, 0), .44, .11, .43, .035, ry); rund(...p(0, 1.0, .2), .44, .36, .075, .03, ry, -.09); st(METALL, '#3a3d42'); for (const a of [-1, 1]) for (const c of [-1, 1]) s.balken(p(a * .19, 0, c * .18), p(a * .19, .72, c * .18), .026); for (const h of [.24, .7]) { s.balken(p(-.19, h, -.18), p(.19, h, -.18), .024).balken(p(-.19, h, .18), p(.19, h, .18), .024).balken(p(-.19, h, -.18), p(-.19, h, .18), .024).balken(p(.19, h, -.18), p(.19, h, .18), .024); } fuss(x, z, .46, .46, .5, .1); };
    for (let i = 0; i < 3; i++) { hocker(cx + .56, cz - .72 + i * .72, Math.PI / 2 + (r() - .5) * .24); hocker(cx - .56, cz - .72 + i * .72, -Math.PI / 2 + (r() - .5) * .24); }
    for (const [a, b] of [[-.14, -.62], [.13, -.33], [-.1, .52]]) { st(MILCH, '#d8942b', 1.25); zyl(cx + a, y + .083, cz + b, .026, .033, .12, 20); st(FARBE, '#f6efdf'); zyl(cx + a, y + .152, cz + b, .033, .034, .02, 20); st(FARBE, '#d9dcdc'); zyl(cx + a, y + .025, cz + b, .045, .045, .004, 20); } st(FARBE, '#1d1f22'); s.balken([cx, y + .024, cz + .06], [cx + .02, y + .2, cz + .06], .11, .01); }

  /* Ledersofa mit Holzwürfel */
  { const x = -HB + .47, z = -.56, L = 1.98; st(LEDER, '#141619'); rund(x - .36, B + .4, z, .16, .72, L, .04); for (const b of [-1, 1]) rund(x + .02, B + .34, z + b * (L / 2 - .07), .84, .6, .14, .035); rund(x + .02, B + .2, z, .8, .2, L - .26, .03); st(LEDER, '#191b1f'); for (let i = 0; i < 3; i++) { const w = (L - .3) / 3, c = z - (L - .3) / 2 + (i + .5) * w; rund(x + .07, B + .37, c, .68, .16, w - .012, .05); rund(x - .235, B + .58, c, .16, .36, w - .012, .05, 0, 0); } st(METALL, '#8d9094'); for (const a of [-.3, .36]) for (const b of [-1, 1]) s.quader(x + a - .02, B, z + b * (L / 2 - .1) - .02, x + a + .02, B + .1, z + b * (L / 2 - .1) + .02); fuss(x, z, .86, L, .8, .12);
    st(HOLZ, '#8a5532', 1, 0); rund(-1.28, B + .22, -1.16, .46, .44, .46, .006); fuss(-1.28, -1.16, .48, .48, .7, .09); st(FARBE, '#eceae4'); rund(-1.3, B + .447, -1.2, .16, .012, .22, .004); }

  /* Glasfront mit Metallrahmen, ein Flügel offen */
  st(METALL, '#8b9096'); s.quader(-HB, DECKE - .14, VORN - .06, HB, DECKE - .02, VORN + .06).quader(-HB, B - .01, VORN - .06, HB, B + .02, VORN + .06); const FL = [-HB + .03, -1.32, 0, 1.32, HB - .03]; for (const x of FL) s.quader(x - .028, B, VORN - .04, x + .028, DECKE - .1, VORN + .04); for (const [a, b, z] of [[0, 1.32, -.05]]) s.quader(a, B + .02, VORN + z - .02, b, B + .08, VORN + z + .02); st(METALL, '#c9ccd0').quader(1.24, B + .95, VORN + .04, 1.26, B + 1.25, VORN + .07);
  const gs = new Sammler(); gs.farbe('#ffffff'); for (const [a, b] of [[FL[0], FL[1]], [FL[2], FL[3]], [FL[3], FL[4]]]) gs.zu([a, B + .02, VORN], [b, B + .02, VORN], [b, DECKE - .14, VORN], [a, DECKE - .14, VORN], [0, 0, 1]);
  const glas = gs.netz(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 vL,vW; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', // schwache Spiegelung der Lichtvouten
    fragmentShader: `varying vec3 vL,vW; void main(){ vec3 v=normalize(cameraPosition-vW),r=reflect(-v,vec3(0.,0.,v.z>0.?1.:-1.)); float f=.035+.5*pow(1.-abs(v.z),5.); vec3 c=vec3(.10,.085,.065); if(v.z>0.&&r.y>.01){ vec3 h=vL+r*((2.94-vL.y)/r.y); c+=vec3(1.8,1.35,.85)*smoothstep(.22,.05,abs(abs(h.x)-2.02))*step(h.z,3.7)*step(abs(h.x),2.7); } gl_FragColor=vec4(c*f,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); glas.renderOrder = 5; g.add(glas);

  /* Balkon: zwei Reihen schwarze Ledersessel, runde Tische, dunkle Brüstung mit Holzauflage und Edelstahlrohr */
  st(TEPPICH, '#24262b').quader(-HB, -.02, -4.0, HB, .006, -3.0, { ohne: 'ulr' }); st(TEPPICH, '#24262b').quader(-HB, 0, -3.0, HB, B, VORN, { ohne: 'ulrv', ao: .5 }); st(METALL, '#a9adb2').quader(-HB, B - .01, -3.004, HB, B + .003, -2.97);
  st(FARBE, '#3a3e46').quader(-HB, 0, -4.06, HB, .52, -4.0); st(HOLZ, '#8a5834', 1, 0).quader(-HB, .52, -4.16, HB, .555, -3.93); st(METALL, '#c9cdd1'); s.rohr([-HB, .86, -4.1], [HB, .86, -4.1], .021, 14); for (let i = 0; i <= 4; i++) { const x = -HB + .04 + i * (HB * 2 - .08) / 4; s.balken([x, .55, -4.1], [x, .85, -4.1], .024); }
  const sessel = (x, y, z) => { st(LEDER, '#121417'); rund(x, y + .42, z, .5, .14, .5, .05); rund(x, y + .76, z + .25, .5, .62, .12, .05, 0, .16); rund(x, y + .98, z + .31, .42, .16, .1, .045, 0, .16); for (const k of [-1, 1]) { rund(x + k * .3, y + .58, z + .02, .1, .07, .46, .03); st(METALL, '#24272c').quader(x + k * .3 - .025, y, z - .02, x + k * .3 + .025, y + .55, z + .1); st(LEDER, '#121417'); } st(METALL, '#24272c').quader(x - .2, y + .3, z - .18, x + .2, y + .36, z + .2); };
  const tisch = (x, y, z) => { st(HOLZ, '#8a5834', 1, 0); zyl(x, y + .62, z, .13, .13, .025, 26); st(METALL, '#9ea2a7'); zyl(x, y + .3, z, .018, .018, .62, 10); zyl(x, y + .008, z, .1, .1, .014, 18); };
  for (const [z, y] of [[-3.42, 0], [-2.42, B]]) { for (const x of [-2.2, -1.46, -.37, .37, 1.46, 2.2]) sessel(x, y, z); for (const x of [-.915, .915]) tisch(x, y, z); }
  // Seitenwände und Decke des Balkons, von vorn gesehen
  for (const k of [-1, 1]) st(FARBE, '#8d9096').quader(k * HB - .03, 0, -4.0, k * HB + .03, DECKE + .1, VORN, { ao: .7 }); st(FARBE, '#4a4d54').quader(-HB, DECKE, -4.05, HB, DECKE + .05, VORN); st(LAMPE, '#ffd9a2', 1.6); for (const x of [-1.7, 0, 1.7]) s.quader(x - .05, DECKE - .012, -2.6, x + .05, DECKE, -2.5);
  // Außenhaut der Suite, damit nichts von der Halle hereinragt
  st(FARBE, '#1b1d21').quader(-HB - .05, -.02, HINTEN + .02, HB + .05, DECKE + .1, HINTEN + .07).quader(-HB - .05, DECKE + .02, VORN, HB + .05, DECKE + .06, HINTEN + .05);

  const boden = leinwand(256, 280, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); const kx = w / 5.4, kz = h / 5.9; for (const [a, b, c, d, k, weich] of schatten) for (let i = 6; i >= 0; i--) { const q = weich * i / 6; x.fillStyle = `rgba(0,0,0,${1 - Math.pow(1 - k, 1 / 7)})`; x.beginPath(); x.roundRect((a - c / 2 - q + 2.7) * kx, (b - d / 2 - q + 1.8) * kz, (c + 2 * q) * kx, (d + 2 * q) * kz, q * kx + 1); x.fill(); } }, { srgb: false });
  g.add(s.netz(material(u, { boden })), t.netz(material(u, { karte: tafeln(), boden })));
  return g;
}
