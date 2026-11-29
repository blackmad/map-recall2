"use strict";var CanalRecallBuildingTypes=(()=>{var Nt=Object.defineProperty;var gs=Object.getOwnPropertyDescriptor;var ys=Object.getOwnPropertyNames;var Ms=Object.prototype.hasOwnProperty;var ws=(e,t)=>{for(var n in t)Nt(e,n,{get:t[n],enumerable:!0})},xs=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of ys(t))!Ms.call(e,o)&&o!==n&&Nt(e,o,{get:()=>t[o],enumerable:!(r=gs(t,o))||r.enumerable});return e};var Ss=e=>xs(Nt({},"__esModule",{value:!0}),e);var ju={};ws(ju,{areaAnchor:()=>It,areaRadiusMetres:()=>hs,createBuildingTypes:()=>bs,farMassing:()=>Bn,groupByArea:()=>ms,instanceMatrix:()=>Pn,partitionByDistance:()=>Nn,suppressionIds:()=>Dn});var Rs=.7,ks=46,vs=null,As=()=>vs??=[ee["pantile-red"].hex,ee["pantile-dark"].hex,Te[0],Te[1],ee.gravel.hex,ee["bitumen-dark"].hex,ee["white-membrane"].hex];function _s(e,t){let n=globalThis,r=n[t]??(typeof URLSearchParams=="function"?new URLSearchParams(n.location?.search??"").get(e):null);return r===!0||r==="1"||r==="true"||r==="on"}var $s=null;var Wt=()=>$s??=_s("roofFamily","__canalRecallRoofFamily");var Cs=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]);function Fs(e,t=As(),n=ks){let r=A(e),o=null,a=n;for(let s of t){let i=Cs(r,A(s));i<=a&&(a=i,o=s)}return o}function Ht(e,t=Rs){let n=Fs(e);if(!n)return e;let r=A(e),o=A(n);return L([0,1,2].map(a=>r[a]+(o[a]-r[a])*t))}function Ls(e,t){let n=(e?/[?&]measuredSingleGain=([01])\b/.exec(e)?.[1]:void 0)??t??void 0;return n==="1"}var Gt;function Ut(){if(Gt!==void 0)return Gt;let e=globalThis;return Gt=Ls(e.location?.search??null,e.process?.env?.MEASURED_SINGLE_GAIN??null)}var Je=225;var jt={wallPull:.7,glassLift:.5,liftBrick:!0},Es={wallPull:.35,glassLift:.25,liftBrick:!1},Zu={photo:{cells:"photo",flatColour:!1,...jt,outline:!1,litWallGain:255/Je},procedural:{cells:"procedural",flatColour:!1,...jt,outline:!1,litWallGain:1},untextured:{cells:"procedural",flatColour:!0,...jt,outline:!1,litWallGain:1},storybook:{cells:"storybook",flatColour:!1,...Es,outline:!0,litWallGain:1,tone:{hueShift:-4,satMul:1.15,satAdd:0,keepDarkBelow:0,lightMul:1,lightAdd:.03,lightMax:.9}}};var Se=(e,t,n)=>Math.max(t,Math.min(n,e));function A(e){let t=/^#?([0-9a-f]{6})$/i.exec(e.trim());if(!t)throw Error(`Bad colour ${e}`);let n=parseInt(t[1],16);return[n>>16&255,n>>8&255,n&255]}var L=e=>"#"+e.map(t=>Math.round(Se(t,0,255)).toString(16).padStart(2,"0")).join("");function O([e,t,n]){let r=e/255,o=t/255,a=n/255,s=Math.max(r,o,a),i=Math.min(r,o,a),c=(s+i)/2;if(s===i)return[0,0,c];let l=s-i,d=c>.5?l/(2-s-i):l/(s+i);return[(s===r?(o-a)/l+(o<a?6:0):s===o?(a-r)/l+2:(r-o)/l+4)*60,d,c]}function j([e,t,n]){let r=(1-Math.abs(2*n-1))*t,o=r*(1-Math.abs(e/60%2-1)),a=n-r/2,[s,i,c]=e<60?[r,o,0]:e<120?[o,r,0]:e<180?[0,r,o]:e<240?[0,o,r]:e<300?[o,0,r]:[r,0,o];return[(s+a)*255,(i+a)*255,(c+a)*255]}var jn=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n];var Vt={canal:-1/0,c19:1860,school:1915,modern:1945};var Te=["#76808f","#606b79","#8c939c"],Ze={procedural:{tile:["#b5543a","#a8482f","#c0603f","#9c4a35"],slate:Te},untextured:{tile:["#b5543a","#a8482f","#c0603f","#9c4a35"],slate:Te},photo:{tile:["#b5543a","#a8482f","#c0603f","#9c4a35"],slate:Te},storybook:{tile:["#b9553a","#a94a33","#c46a45"],slate:["#556070","#4a5666","#657282"]}};var ee={gravel:{hex:"#9e9281",luma:[112,156],cell:"flat"},"bitumen-dark":{hex:"#56585e",luma:[62,96],cell:"flat"},"bitumen-light":{hex:"#a99b84",luma:[150,182],cell:"flat"},"white-membrane":{hex:"#d9d9d3",luma:[196,228],cell:"flat"},"pantile-red":{hex:"#b5543a",luma:[84,124],cell:"tile"},"pantile-dark":{hex:"#6a5248",luma:[64,98],cell:"tile"},slate:{hex:"#76808f",luma:[62,140],cell:"slate"},zinc:{hex:"#9aa1a6",luma:[138,176],cell:"slate"},sedum:{hex:"#7a8350",luma:[96,132],cell:"flat"},solar:{hex:"#2e3a52",luma:[44,70],cell:"flat"},terrace:{hex:"#a38d74",luma:[124,162],cell:"flat"},glass:{hex:"#8fa3ad",luma:[130,170],cell:"flat"}},mt={gravel:ee.gravel.hex,membrane:ee["white-membrane"].hex,bitumen:ee["bitumen-dark"].hex,pebble:ee["bitumen-light"].hex},Vn=[mt.gravel,mt.membrane,mt.bitumen,mt.pebble];var se={tile:Ze.photo.tile,slate:Ze.photo.slate,flat:Vn};var Xe={photo:{canal:["#7a3b2c","#7a3b2c","#6b3428","#8c4632","#9a5846","#b05a40","#4a2e26","#2e2a27","#3e4a40","#5d605a","#e4ddcd"],c19:["#b05a40","#b05a40","#bd6a45","#a24d38","#c58b5e","#d3b184","#e2d5ba","#e2d5ba","#d9c5a4","#9a5846"],school:["#8c4a38","#7a4535","#9a5240","#6e3d33","#a85a3c","#5e3a32","#b0603f"],modern:["#c9b79a","#b9ad9a","#a8a49c","#d3c6ad","#8f8a82","#bfb3a0","#9c7a62","#b05a40"]},storybook:{canal:["#b9583f","#9a4a38","#7a4a3c","#4a5048","#3f4a5a","#ead9b0","#c8664a"],c19:["#c8664a","#d98b5f","#e0b36a","#ead9b0","#d9b995","#c9a08c","#c8664a"],school:["#a8553f","#9a5a48","#b87a5c","#c8664a","#8a4e40"],modern:null}};var Ju={canal:{label:"canal-house centre (before 1860)",wall:Xe.photo.canal[0],roof:Ze.photo.tile[0]},c19:{label:"19th-century ring (1860-1914)",wall:Xe.photo.c19[0],roof:Ze.photo.tile[1]},school:{label:"Amsterdamse School (1915-1944)",wall:Xe.photo.school[0],roof:Ze.photo.slate[0]},modern:{label:"post-war and contemporary (1945+)",wall:Xe.photo.modern[0],roof:Vn[0]}};var zn=["brick","stucco","accent","stone","frame","door","glass","roofTile","slate","bitumen","paint"],zt={brick:"brick",accent:"brick",stucco:"stucco",stone:"stone",frame:"frame",door:"door",glass:"glass",roofTile:"tile",slate:"slate",bitumen:"flat",paint:"frame"},J={brick:3.36,stucco:2.4,accent:3.36,stone:1.28,frame:1,door:1,glass:1,roofTile:1.2,slate:1.2,bitumen:1.2,paint:1},fe=[.3,.6],Ts="#f1ede2",Os="#cfc8b8";function Is(e){let[t,n,r]=O(A(e)),o=Se(.12+r*.9,fe[0],fe[1]);return L(j([t,Se(n,.12,.5),o]))}function Ps(e){let[t,n,r]=O(A(e));return L(j([t,Se(n,0,.55),Se(r*1.06+.03,.4,.97)]))}function Ds(e){let t=A(e),[n,r,o]=O(t);return o>=.5?L(jn(t,A(Ts),.75)):L(j([n,r,Math.max(o,.16)]))}function Bs(e){let[t,n,r]=O(A(e));return L(jn(j([t,n,Math.max(r,.62)]),A(Os),.45))}function Ns(e){let[t,n,r]=O(A(e));return r>=.17?e.startsWith("#")?e.toLowerCase():"#"+e.toLowerCase():L(j([t,n<.15?0:n,.17]))}function Ws(e,t){let n=O(A(t))[2];if(e==="roofTile"){let[r,o]=O(A(t));return o<.2?se.slate[1]:L(j([r,Se(o*1.1,.35,.6),Se(.2+n*.85,.38,.5)]))}return e==="slate"?n<.27?se.slate[1]:n<.31?se.slate[0]:se.slate[2]:n<.4?se.flat[2]:se.flat[0]}var Oe="measured",Hs=.18,Yn=Je/255;function Gs(e){let[t,n,r]=O(A(e)),[o,a,s]=A(L(j([t,n,Math.max(r,Hs)]))),i=Ut()?1:Yn;return L([o,a,s].map(c=>Math.min(255,Math.round(c/i))))}var Re=32,ke=64,de=[157.19,92.83,69.17],Kn=240.95,qn=.16,Us=255/(de[0]+(Kn-de[0])*qn);function Yt(e,t){let n=t/(ke-1),r=n<.5?de[0]+(de[1]-de[0])*(n/.5):de[1]+(de[2]-de[1])*((n-.5)/.5),o=5-15*t/35,a=17-15*t/35,s=t<35&&e+.5>=o&&e+.5<a;return Math.min(255,Math.round((s?r+(Kn-r)*qn:r)*Us))}var js=(()=>{let e=0;for(let t=0;t<ke;t++)for(let n=0;n<Re;n++)e+=Yt(n,t);return e/(Re*ke)})(),Hn=.4;function Vs(e){let[t,n,r]=O(A(e)),a=(r>=Hn?A(e):j([t,n,Hn])).map(i=>i/(js/255)),s=Math.max(1,...a.map(i=>i/255));return L(a.map(i=>Math.min(255,Math.round(i/s))))}var zs=228/255;function Ys(e){let t=Ut()?1:zs;return L(A(e).map(n=>Math.min(255,Math.round(n/t))))}function Gn(e){return L(A(e))}function Un(e){return L(A(e))}var Ks=["brick","accent","glass","stone","bitumen","slate","roofTile"],Kt=(e,t)=>t===Oe&&Ks.includes(e);function ht(e,t,n){if(n===Oe&&(e==="brick"||e==="accent"))return Gs(t);if(n===Oe&&e==="glass")return Vs(t);if(n===Oe&&e==="stone")return Ys(t);if(n===Oe&&e==="bitumen")return Wt()?Ht(Gn(t)):Gn(t);if(n===Oe&&(e==="slate"||e==="roofTile"))return Wt()?Ht(Un(t)):Un(t);switch(e){case"brick":case"accent":return Is(t);case"stucco":return Ps(t);case"stone":return Bs(t);case"frame":return Ds(t);case"door":return Ns(t);case"glass":return"#ffffff";case"paint":return t.startsWith("#")?t.toLowerCase():"#"+t.toLowerCase();default:return Ws(e,t)}}var qt={asphalt:{base:[86,88,93]},cycle:{base:[150,66,58]},klinker:{base:[122,90,80],joint:"#4b3d38"},pavement:{base:[174,162,152],joint:"#7f756b"},kerb:"#cfcac0",paint:"#f2f0ea",rail:"#6c6e72",bollard:"#5a2a26"},Xn="#ffd21f",Zn="#ff8033",Jn="#b4682c";var Qn={land:{base:[168,158,142],joint:"#857b6d"},paving:{base:[184,174,158],joint:"#8f8577"},square:{base:[190,179,161],joint:"#958a7c"},klinker:{base:[158,124,114],joint:"#7a6660"},asphalt:[68,72,80],cycle:[156,76,66],gravel:[180,166,136],park:[96,140,70],wood:[70,112,58],parking:[102,102,105],kerb:"#aaa498",water:"#46707c",lawn:[110,154,74],bed:{soil:[98,80,60],leaf:[84,122,58]},shrub:{base:[56,92,46],leaf:[76,116,56]},bark:[118,84,58],sand:[212,194,150],parkGravel:[198,184,152],parkPath:[110,110,112],pond:"#46707c",bare:{base:[160,144,122],grit:[186,174,156]}};var Xs="highlight",Zs="__canalRecallHighlight",Js="highlightAccent",Qs="__canalRecallHighlightAccent",Qe={yellow:{keepMaterials:!1,outline:!1,rim:!1,desaturate:!1,ring:!1,beacon:!1,wash:!1,animated:!1},a:{keepMaterials:!0,outline:!0,rim:!1,desaturate:!1,ring:!0,beacon:!0,wash:!0,animated:!1},b:{keepMaterials:!0,outline:!1,rim:!0,desaturate:!1,ring:!0,beacon:!1,wash:!1,animated:!0},c:{keepMaterials:!0,outline:!1,rim:!1,desaturate:!0,ring:!0,beacon:!1,wash:!1,animated:!1}};var ea=60,me=.4,Ie=2,en=3.5,er=100,ta=300;var na=.75,Xt=.35,ra="__canalRecallHighlightBoost";function tr(){let e=Number(globalThis[ra]);return Number.isFinite(e)?Math.min(1,Math.max(0,e)):0}var Zt="__canalRecallHighlightExtent";function ar(){let e=globalThis;return e[Zt]instanceof Map?e[Zt]:e[Zt]=new Map}var oa=.3,sa=2.4,aa=.9,ia=2.2;var la=.28;function nr(e){if(typeof e!="string")return null;let t=e.trim().toLowerCase();return t==="a"||t==="outline"?"a":t==="b"||t==="rim"?"b":t==="c"||t==="desaturate"?"c":t==="yellow"||t==="0"||t==="off"||t==="old"?"yellow":t==="default"?Jt:null}var Jt="a";function Pe(e){try{let t=globalThis;if(e===void 0){let n=nr(t[Zs]);if(n)return n}return nr(new URLSearchParams(e??t.location?.search??"").get(Xs))??Jt}catch{return Jt}}function ir(e=Pe(),t){if(e==="yellow")return Xn;try{let n=globalThis,r=(t===void 0?n[Qs]:void 0)??new URLSearchParams(t??n.location?.search??"").get(Js);if(r==="hud")return Jn;if(typeof r=="string"&&/^#?[0-9a-f]{6}$/i.test(r))return r.startsWith("#")?r:`#${r}`}catch{}return Zn}function tn(e=Pe()){return Qe[e].keepMaterials?{HL_KEEP:""}:{}}var et=`
#ifdef HL_KEEP
#define HL_PAINT(h) false
#else
#define HL_PAINT(h) ((h) > 0.5 && (h) < 1.5)
#endif
#define HL_GHOST(h) ((h) > 2.5 && fract(dot(floor(gl_FragCoord.xy), vec2(0.569840296, 0.754877666))) >= ${la.toFixed(3)})
float hlState(float hidden) { return hidden > 3.5 ? 3.0 : (hidden > 2.5 ? 2.0 : (hidden > 1.5 ? 1.0 : 0.0)); }
vec3 hlDesat(vec3 c, float h) { return h > 1.5 && h < 2.5 ? mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), ${me.toFixed(2)}) : c; }`,ua=110540,ca=e=>111320*Math.cos(e*Math.PI/180);function da(e,t){let n=(e[1]+t[1])/2;return Math.hypot((e[0]-t[0])*ca(n),(e[1]-t[1])*ua)}var lr=(e,t,n=ea)=>!!e&&da(e,t)<=n;var rr=`
attribute float hidden;
uniform vec2 hlViewport;
uniform float hlWidthPx;
uniform float hlFarScale;
uniform vec3 hlCentre;
uniform float hlDepthPush;
uniform vec3 hlEye;
varying vec3 vHlPos;
varying vec3 vHlNormal;
void main() {
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
  n = mat3(instanceMatrix) * n;
#endif
  vHlPos = p.xyz;
  vHlNormal = n;
#ifdef HL_MERGED
  if (hidden < 1.5 || hidden > 2.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#endif
#ifdef HL_FEATURE
  // A batched tile (3DBAG detailed mode): only the highlighted feature's vertices.
  if (abs(HL_FEATURE - hlFeatureId) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#endif
  mat4 mvp = projectionMatrix * modelViewMatrix;
#ifdef HL_OUTLINE
  // Behind the building's own surface (metres along the view ray), so it shows only past the silhouette.
  vec3 away = p.xyz - hlEye;
  if (dot(away, away) > 1e-6) p.xyz += normalize(away) * hlDepthPush;
#endif
  vec4 clip = mvp * p;
#ifdef HL_OUTLINE
  // Screen-space push: along the projected normal and away from the building's projected centre (closes the
  // corners split normals leave open, and serves meshes without normals).
  vec2 dir = vec2(0.0);
  vec4 cn = mvp * vec4(n, 0.0);
  vec2 dn = (cn.xy * clip.w - clip.xy * cn.w) * hlViewport;
  if (dot(dn, dn) > 1e-12) dir += normalize(dn);
  vec4 c4 = vec4(hlCentre, 1.0);
#ifdef USE_INSTANCING
  c4 = instanceMatrix * c4;
#endif
  vec4 cc = mvp * c4;
  if (cc.w > 0.0 && clip.w > 0.0) {
    vec2 dr = (clip.xy / clip.w - cc.xy / cc.w) * hlViewport;
    if (dot(dr, dr) > 1e-6) dir += normalize(dr);
  }
  // Wider far away (outlineWidthPx): by the camera's distance to the building's centre, one width per outline.
  float far = clamp((length(c4.xyz - hlEye) - ${er.toFixed(1)}) / ${(ta-er).toFixed(1)}, 0.0, 1.0);
  float width = hlWidthPx * mix(1.0, hlFarScale, far);
  if (dot(dir, dir) > 1e-12) clip.xy += normalize(dir) * width * 2.0 / hlViewport * clip.w;
#endif
  gl_Position = clip;
}`,fa=`
uniform vec3 hlAccent;
uniform vec3 hlEye;
uniform float hlTime;
uniform float hlHasNormal;
uniform vec3 hlUp;
uniform float hlWash;
varying vec3 vHlPos;
varying vec3 vHlNormal;
void main() {
#if defined(HL_OUTLINE)
  gl_FragColor = vec4(hlAccent, 1.0);
#elif defined(HL_ROOF)
  // Roof wash: upward faces only (walls keep their own colours). Derived normals have no reliable sign: |up|.
  vec3 n = hlHasNormal > 0.5 ? normalize(vHlNormal) : normalize(cross(dFdx(vHlPos), dFdy(vHlPos)));
  float up = dot(n, hlUp);
  if (hlHasNormal < 0.5) up = abs(up);
  if (up < ${Xt.toFixed(2)} || hlWash <= 0.0) discard;
  gl_FragColor = vec4(hlAccent, hlWash * smoothstep(${Xt.toFixed(2)}, ${(Xt+.15).toFixed(2)}, up));
#else
  vec3 n = hlHasNormal > 0.5 ? normalize(vHlNormal) : normalize(cross(dFdx(vHlPos), dFdy(vHlPos)));
  vec3 v = normalize(hlEye - vHlPos);
  float f = pow(1.0 - abs(dot(n, v)), ${ia.toFixed(2)});
  float pulse = 0.775 + 0.225 * sin(hlTime * 6.2831853 / ${sa.toFixed(2)});
  gl_FragColor = vec4(hlAccent * f * ${aa.toFixed(2)} * pulse, 1.0);
#endif
}`,pt="canalRecallHighlightPass",ma="__canalRecallHighlightOutlinePx";function ha(){let e=globalThis[ma],t=e==null||e===""?NaN:Number(e);return Number.isFinite(t)&&t>=0?t:null}var pa=(e,t)=>{let[n,r,o]=A(t);return new e.Vector3(n/255,r/255,o/255)};function ba(e,t,n={}){let r={};n.merged&&(r.HL_MERGED=""),t==="outline"&&(r.HL_OUTLINE=""),t==="roof"&&(r.HL_ROOF="");let o=rr;if(n.feature){if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n.feature.attribute))throw new Error(`highlight: bad feature attribute ${n.feature.attribute}`);r.HL_FEATURE=n.feature.attribute,o=`attribute float ${n.feature.attribute};
uniform float hlFeatureId;
${rr}`}let a=new e.ShaderMaterial({defines:r,uniforms:{hlViewport:{value:new e.Vector2(1,1)},hlWidthPx:{value:Ie},hlFarScale:{value:en/Ie},hlCentre:{value:new e.Vector3},hlDepthPush:{value:oa},hlAccent:{value:pa(e,n.accent??ir())},hlEye:{value:new e.Vector3},hlTime:{value:0},hlHasNormal:{value:1},hlFeatureId:{value:n.feature?.id??0},hlUp:{value:new e.Vector3(0,0,1)},hlWash:{value:0}},vertexShader:o,fragmentShader:fa,side:t==="outline"?e.BackSide:e.FrontSide,transparent:!0,depthTest:!0,depthWrite:t==="outline",blending:t==="rim"?e.AdditiveBlending:e.NormalBlending,polygonOffset:t!=="outline",polygonOffsetFactor:-1,polygonOffsetUnits:t==="roof"?-4:-2});return a.name=`highlight/${t}${n.merged?"/merged":""}`,a.userData={[pt]:!0},a.defaultAttributeValues={hidden:[0],normal:[0,0,0]},a}function ga(e,t,n,r){let o=e.geometry?.boundingBox,a=t.elements;if(!o)return;let s=n.domElement,i=s?.clientWidth||r.x,c=s?.clientHeight||r.y,l=[],d=!1;for(let u=0;u<8;u++){let p=u&1?o.max.x:o.min.x,h=u&2?o.max.y:o.min.y,g=u&4?o.max.z:o.min.z,R=a[0]*p+a[4]*h+a[8]*g+a[12],M=a[1]*p+a[5]*h+a[9]*g+a[13],x=a[3]*p+a[7]*h+a[11]*g+a[15];if(!(x>1e-9)){d=!0;break}l.push((R/x+1)/2*i,(1-M/x)/2*c)}ar().set(e,{t:performance.now(),points:l,behind:d,width:i,height:c})}function ya(e){for(let t of e?.userData?.[pt]??[])e.remove(t),Sa(t.material),ar().delete(t);e?.userData&&delete e.userData[pt]}var Ma=4,Qt=new Map,ur=Symbol("highlightPassPool");function wa(e,t){return`${e}|${t.merged?1:0}|${t.feature?.attribute??""}|${t.accent??""}`}function xa(e,t,n={}){let r=wa(t,n),o=Qt.get(r)?.pop();if(o){let s=o.uniforms;return s.hlCentre.value.set(0,0,0),s.hlHasNormal.value=1,s.hlFeatureId.value=n.feature?.id??0,s.hlUp.value.set(0,0,1),s.hlWash.value=0,s.hlEye.value.set(0,0,0),s.hlTime.value=0,s.hlWidthPx.value=Ie,s.hlFarScale.value=en/Ie,o}let a=ba(e,t,n);return a.userData[ur]=r,a}function Sa(e){let t=e?.userData?.[ur];if(!t){e?.dispose?.();return}let n=Qt.get(t)??[];Qt.set(t,n),n.length<Ma&&!n.includes(e)?n.push(e):e.dispose()}function or(e){let t=e?.getAttribute?.("position")??e?.attributes?.position;return!t||!!t.array}function cr(e,t,n={}){ya(t);let r=Qe[n.style??Pe()],o=[...r.outline?["outline"]:[],...r.rim?["rim"]:[],...r.wash&&!n.feature?["roof"]:[]];if(!o.length||!t?.geometry)return[];let a=t.geometry,s=n.centre;if(!s){!a.boundingBox&&or(a)&&a.computeBoundingBox?.();let M=a.boundingBox?.getCenter(new e.Vector3)??a.boundingSphere?.center;s=M?[M.x,M.y,M.z]:[0,0,0]}let i=a.getAttribute?.("normal")?1:0,c=[],l=new e.Matrix4,d=new e.Vector4,u=new e.Vector2,p=new e.Matrix3,h=new e.Vector3,g=n.up??[0,0,1],R=!n.merged&&!n.feature&&!t.isInstancedMesh;R&&!a.boundingBox&&or(a)&&a.computeBoundingBox?.();for(let M of o){let x=xa(e,M,{merged:n.merged,feature:n.feature,accent:n.accent??ir(n.style)});x.uniforms.hlCentre.value.set(s[0],s[1],s[2]),x.uniforms.hlHasNormal.value=i;let b=t.isInstancedMesh?new e.InstancedMesh(a,x,t.count):new e.Mesh(a,x);t.isInstancedMesh&&(b.instanceMatrix=t.instanceMatrix),b.name=`${t.name||"mesh"}/highlight-${M}`,b.frustumCulled=!1,b.castShadow=b.receiveShadow=!1,b.renderOrder=(t.renderOrder??0)+1,b.raycast=()=>{},M==="roof"&&Object.defineProperty(b,"visible",{get:()=>t.visible&&tr()>.001,set:()=>{},configurable:!0}),b.onBeforeRender=($,Q,k)=>{t.isInstancedMesh&&(b.count=t.count),M!=="roof"&&(b.visible=t.visible);let E=x.uniforms;if(M==="roof"){p.setFromMatrix4(b.matrixWorld),h.setFromMatrixColumn(b.matrixWorld,0);let z=h.length()<.001?[0,0,1]:g;E.hlUp.value.set(z[0],z[1],z[2]).applyMatrix3(p.invert()).normalize(),E.hlWash.value=na*tr()}$.getDrawingBufferSize(u),E.hlViewport.value.copy(u);let te=$.domElement?.clientWidth||u.x,Z=ha();E.hlWidthPx.value=(Z??Ie)*(u.x/te),E.hlFarScale.value=Z==null?en/Ie:1,l.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse).multiply(b.matrixWorld),M==="outline"&&R&&ga(b,l,$,u),l.invert(),d.set(0,0,1,0).applyMatrix4(l),Math.abs(d.w)>1e-12&&E.hlEye.value.set(d.x/d.w,d.y/d.w,d.z/d.w),E.hlTime.value=performance.now()/1e3,x.uniformsNeedUpdate=!0},t.add(b),c.push(b)}return t.userData??={},t.userData[pt]=c,c}var sr=new WeakMap;function nn(e,t,n,r=Pe()){if(!t||n==="plain"||n==="highlight"&&Qe[r].keepMaterials)return t;let o=sr.get(t);o||sr.set(t,o=new Map);let a=`${n}|${r}`,s=o.get(a);if(s)return s;if(n==="highlight")s=new e.MeshLambertMaterial({color:16765471,emissive:7033856,side:t.side??e.FrontSide});else if(t.isShaderMaterial&&t.uniforms?.tint?.value?.isVector3)s=t.clone(),s.uniforms={...t.uniforms,tint:{value:Ra(t.uniforms.tint.value.clone())}};else if(t.isShaderMaterial&&t.uniforms?.hlDimAll)s=t.clone(),s.uniforms={...t.uniforms,hlDimAll:{value:1}};else if(t.isShaderMaterial)s=t.clone(),s.uniforms=t.uniforms,s.defines={...t.defines??{},HL_DIM_ALL:""};else{if(s=t.clone(),s.color){let i=s.color,c=.2126*i.r+.7152*i.g+.0722*i.b;i.setRGB(i.r+(c-i.r)*me,i.g+(c-i.g)*me,i.b+(c-i.b)*me)}if(s.map){let i=s.onBeforeCompile;s.onBeforeCompile=(c,l)=>{i?.call(s,c,l),c.fragmentShader=c.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), ${me.toFixed(2)});`)},s.customProgramCacheKey=()=>`${t.customProgramCacheKey?.()??""}|hl-dim`}}return s.name=`${t.name||"material"}/${n}`,s.userData={...t.userData??{},highlightVariantOf:t},o.set(a,s),s}function Ra(e){let t=.2126*e.x+.7152*e.y+.0722*e.z;return e.set(e.x+(t-e.x)*me,e.y+(t-e.y)*me,e.z+(t-e.z)*me)}var he={k:.2,minL:.34,maxL:.93,chroma:2.4,maxC:.12,hue:{pull:.5,toward:40,warm:[20,85],capAt:[45,70],capC:[.12,.06]},neutralC:[.015,.03],coolKeep:.35,darkL:[.38,.46],darkGain:.35,darkLift:[.3,.5],paleL:[.65,.72],paint:{c0:.01,c1:.018,l0:.45,l1:.6}};function ka(e,t){let{c0:n,c1:r,l0:o,l1:a}=he.paint,s=i=>Math.max(0,Math.min(1,i));return 1-(1-s((t-n)/(r-n)))*(1-s((e-o)/(a-o)))}var rn=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},va=e=>255*(e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055);function ae(e){let t=parseInt(e.slice(1),16),n=rn(t>>16&255),r=rn(t>>8&255),o=rn(t&255),a=Math.cbrt(.4122214708*n+.5363325363*r+.0514459929*o),s=Math.cbrt(.2119034982*n+.6806995451*r+.1073969566*o),i=Math.cbrt(.0883024619*n+.2817188376*r+.6299787005*o);return[.2104542553*a+.793617785*s-.0040720468*i,1.9779984951*a-2.428592205*s+.4505937099*i,.0259040371*a+.7827717662*s-.808675766*i]}function on([e,t,n]){let r=(e+.3963377774*t+.2158037573*n)**3,o=(e-.1055613458*t-.0638541728*n)**3,a=(e-.0894841775*t-1.291485548*n)**3;return[4.0767416621*r-3.3077115913*o+.2309699292*a,-1.2684380046*r+2.6097574011*o-.3413193965*a,-.0041960863*r-.7034186147*o+1.707614701*a]}var dr=e=>e.every(t=>t>=-1e-4&&t<=1+1e-4);function tt(e){let[t,n,r]=e,o=on([t,n,r]);if(!dr(o)){let a=0,s=1;for(let i=0;i<20;i++){let c=(a+s)/2;dr(on([t,n*c,r*c]))?a=c:s=c}n*=a,r*=a,o=on([t,n,r])}return"#"+o.map(a=>Math.round(Math.max(0,Math.min(255,va(Math.max(0,Math.min(1,a)))))).toString(16).padStart(2,"0")).join("")}function mr(e,t={}){let[n,r,o]=ae(e),a=Math.hypot(r,o),s=ka(n,a),i=he.k*s*Math.max(0,Math.min(1,(n-he.darkLift[0])/(he.darkLift[1]-he.darkLift[0]))),c=Math.min(he.maxL,Math.max(t.minL??he.minL,1-(1-n)*(1-i)));if(t.fromPixel===!1||a<1e-6)return tt([c,r,o]);let l=he,d=Math.atan2(o,r)*180/Math.PI;return d<l.hue.warm[0]||d>l.hue.warm[1]?tt([c,r*l.coolKeep,o*l.coolKeep]):tt([c,r,o])}var Aa=["white","grey","buff","orange","red","red-brown","brown","dark"],sn={white:"#e8e4da",grey:"#8a8d8f",buff:"#c4a574",orange:"#b8643c",red:"#9c4433","red-brown":"#8a4a3c",brown:"#6a4c3e",dark:"#2b2b2e"},_a=["brown","red-brown","red","orange","buff"];function fr(e,t=Aa){let[n,r,o]=ae(e),a=t[0],s=1/0;for(let i of t){let[c,l,d]=ae(sn[i]),u=Math.hypot(n-c,r-l,o-d);u<s&&(s=u,a=i)}return a}var $a=.05;function hr(e,t){let n=t.family??(t.brick?fr(e,_a):null);if(!n)return{hex:e,fromPixel:!0,family:null};let r=ae(e)[0]>ae(sn[n])[0]+$a,o=!!t.family&&fr(e)!==t.family;return r&&(t.brick||o)?{hex:sn[n],fromPixel:!1,family:n}:{hex:e,fromPixel:!0,family:n}}var Ca=!1;function Fa(e,t){let n=(e?/[?&]modelWallFloor=([01])\b/.exec(e)?.[1]:void 0)??t??void 0;return n==="1"?!0:n==="0"?!1:Ca}var an;function pr(){if(an!==void 0)return an;let e=globalThis;return an=Fa(e.location?.search??null,e.process?.env?.MODEL_WALL_FLOOR??null)}function br(e,t){let n=hr(t,{brick:!0}),r=ae(mr(n.hex,{fromPixel:n.fromPixel}))[0],[o,a,s]=ae(e);return o<=r+1e-4?e:tt([r,a*r/o,s*r/o])}var K={other:0,wall:1,roof:2,lid:3,trim:4,cornice:5,frontage:6,extrasStrip:7,extrasBox:8,extrasOther:9,shell:10},La=[{name:"other",id:K.other,rgb:[0,0,0]},{name:"wall",id:K.wall,rgb:[255,255,255]},{name:"roof",id:K.roof,rgb:[255,0,0]},{name:"lid",id:K.lid,rgb:[128,0,128]},{name:"trim-decal",id:K.trim,rgb:[0,255,0]},{name:"cornice",id:K.cornice,rgb:[0,0,255]},{name:"frontage",id:K.frontage,rgb:[255,255,0]},{name:"extras-strip",id:K.extrasStrip,rgb:[255,0,255]},{name:"extras-box",id:K.extrasBox,rgb:[0,255,255]},{name:"extras-other",id:K.extrasOther,rgb:[128,128,0]},{name:"shell",id:K.shell,rgb:[0,128,128]}],gr=1,Ea=2,Ta=4e-6;var Oa=(e,t)=>e*t/2;function Ia(e){let t=[e[1],e[5],e[9]],n=[e[3],e[7],e[11]],r=Math.hypot(n[0],n[1],n[2]);if(!(r>1e-12))return Math.hypot(t[0],t[1],t[2]);let o=(t[0]*n[0]+t[1]*n[1]+t[2]*n[2])/r;return Math.sqrt(Math.max(0,t[0]**2+t[1]**2+t[2]**2-o*o))/r}function wr(e){try{return typeof URLSearchParams=="function"?new URLSearchParams(globalThis.location?.search??"").get(e):null}catch{return null}}function Pa(){let t=globalThis.__canalRecallThinFade??wr("thinFade");return!(t===!1||t==="0"||t==="false"||t==="off")}function Da(){return(globalThis.__canalRecallThinDebug??wr("thinDebug"))==="owner"?"owner":null}var nt=e=>Number.isInteger(e)?e.toFixed(1):String(e),Ba=e=>`vec3(${e.map(t=>(t/255).toFixed(4)).join(", ")})`,Na=`
attribute vec2 thin;
varying float vThinM;
flat varying float vThinClass;
`,Wa=`
vThinM = thin.x * 0.01; vThinClass = thin.y;
#ifdef CITY_THIN_FADE
if (thin.y > ${nt(K.trim-.5)} && thin.y < ${nt(K.trim+.5)}) gl_Position.z -= ${Ta.toExponential()} * gl_Position.w;
#endif
`,Ha=`
uniform float thinFocalPx;
varying float vThinM;
flat varying float vThinClass;
vec3 thinOwnerColour(float c) {
${La.map(e=>`  if (c < ${nt(e.id+.5)}) return ${Ba(e.rgb)};`).join(`
`)}
  return vec3(0.5);
}
`,Ga=`
#ifdef CITY_THIN_FADE
if (vThinM > 0.0) {
  float thinPx = vThinM * thinFocalPx / max(vFacDist, 0.01);
  float thinCover = clamp((thinPx - ${nt(gr)}) / ${nt(Ea-gr)}, 0.0, 1.0);
  if (thinCover < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= thinCover) discard;
}
#endif
`,yr=`
#ifdef CITY_THIN_OWNER
gl_FragColor = vec4(thinOwnerColour(vThinClass), 1.0);
#endif
`,ln={value:1e3};function Ua(e){if(e?.getCurrentViewport){let t=e.getCurrentViewport(ja);if(t&&t.w>0)return t.w}return e?.getDrawingBufferSize?e.getDrawingBufferSize(Va).y:0}var ja={x:0,y:0,z:0,w:0,copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w,this}},Va={x:0,y:0,set(e,t){return this.x=e,this.y=t,this},floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}};function Mr(e,t,n){let r="void main() {",o=/vFacDist = length\([^;]*\);/,a="if (HL_GHOST(vHighlight)) discard;";if(!e.includes(r)||!o.test(e)||!t.includes(r)||!t.includes(a))return null;let s=e.replace(r,`${Na}${r}`).replace(o,c=>`${c}${Wa}`),i=t.replace(r,`${Ha}${r}`).replace(a,`${a}${Ga}`);if(n){if(!i.includes("#include <dithering_fragment>"))return null;i=i.replace("#include <dithering_fragment>",`#include <dithering_fragment>${yr}`)}else{let c=i.lastIndexOf("}");i=`${i.slice(0,c)}${yr}${i.slice(c)}`}return{vertex:s,fragment:i}}function xr(e,t,n={}){let r=n.fade??Pa(),o=n.debug===void 0?Da():n.debug;if(!r&&!o)return e;if(e.defines={...e.defines??{},...r?{CITY_THIN_FADE:""}:{},...o?{CITY_THIN_OWNER:""}:{}},e.defaultAttributeValues={...e.defaultAttributeValues??{},thin:[0,0]},t){let s=e.onBeforeCompile;e.onBeforeCompile=function(i,c){s?.call(this,i,c);let l=Mr(i.vertexShader,i.fragmentShader,!0);l&&(i.vertexShader=l.vertex,i.fragmentShader=l.fragment,i.uniforms.thinFocalPx=ln)}}else{let s=Mr(e.vertexShader,e.fragmentShader,!1);if(!s)return e;e.vertexShader=s.vertex,e.fragmentShader=s.fragment,e.uniforms={...e.uniforms,thinFocalPx:ln}}let a=e.onBeforeRender;return e.onBeforeRender=function(s,i,c,...l){a?.call(this,s,i,c,...l);let d=Ua(s),u=c?.projectionMatrix?.elements,p=u?Ia(u):NaN;d>0&&Number.isFinite(p)&&p>0&&(ln.value=Oa(p,d))},e.userData={...e.userData??{},thinFade:r,thinDebug:o},e}var Sr=e=>{let t=globalThis,n=new RegExp(`[?&]${e}=([^&]*)`).exec(t.location?.search??"");return n?decodeURIComponent(n[1]):null};function un(){let t=globalThis.__canalRecallDrawLimit??Sr("drawLimit");return t===!0||t==="1"||t==="true"||t==="on"?!0:!(t===!1||t==="0"||t==="false"||t==="off")}var za=e=>Number.isInteger(e)?`${e}.0`:`${e}`,Rr=`(fogNear * (1.0 + fract(fogFar) * ${za(8)}))`;var Ya=!0;function kr(){if(!un())return!1;let e=globalThis.__canalRecallLandmarkHaze??Sr("landmarkHaze");return e===!0||e==="1"||e==="true"||e==="on"?!0:e===!1||e==="0"||e==="false"||e==="off"?!1:Ya}var vr="DEPTH_FADE_LIMIT_ONLY";var Ka=.5,qa=.38,Ar=250,Xa=600,Za=.4;function _r(){let e=globalThis,t=typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("fadeStrength"):null,n=e.__canalRecallFadeStrength??t,r=n==null||n===""?NaN:Number(n);return Number.isFinite(r)?Math.max(0,Math.min(2,r)):1}var ve=e=>Number.isInteger(e)?`${e}.0`:`${e}`;var Ja=(e=_r())=>`#ifdef USE_FOG
	float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	float fadeLuma = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( fadeLuma ), fogFactor * ${ve(Ka*e)} );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor * ${ve(qa*e)} );
#endif`,dc=Ja(1),$r=`uniform vec3 fogColor;
	varying vec3 vFogEye;
	#define vFogDepth length( vFogEye )
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif`,fc=`#if defined( USE_FOG ) && ! defined( DEPTH_FADE_FOG_PARS )
	${$r}
#endif`,Cr=`
#if defined( USE_FOG ) && ! defined( DEPTH_FADE_FOG_PARS )
#define DEPTH_FADE_FOG_PARS
	${$r}
#endif
`,cn=(e,t=_r(),n=un())=>{let r=n?Rr:"fogFar";return`${ve(Math.min(1,t))} * smoothstep(max(${ve(Ar)}, fogNear), max(max(${ve(Xa)}, fogNear + (${r} - fogNear) * ${ve(Za)}), max(${ve(Ar)}, fogNear) + 1.0), ${e})`};var Qa="canalRecallDepthFadeOptOut";function Fr(e,t=kr()){t&&e.fog!==!1?e.defines={...e.defines??{},[vr]:""}:e.fog=!1,e.userData={...e.userData??{},[Qa]:!0}}var fn="inferred",ei=e=>O(A(e))[1]<.2,ti=e=>{let[t,n,r]=O(A(e));return(t<45||t>340)&&n>=.15&&r<.7},ni=e=>ei(e)?"slate":"roofTile",dn=e=>ti(e)?"brick":"stucco",ri=[{test:/glass|glaz|window|vitr|ruit|pane/,slot:"glass",confidence:"name",rule:"glazing name"},{test:/decal|sign|mural|logo|letter|clock|dial/,slot:"paint",confidence:"name",rule:"signage / decal"},{test:/door|deur|gate/,slot:"door",confidence:"name",rule:"door name"},{test:/frame|kozijn|louvre|louver|blind|shutter|rail|mullion|sash/,slot:"frame",confidence:"name",rule:"joinery name"},{test:/brick|baksteen|klinker|terracotta/,slot:"brick",confidence:"name",rule:"brick name"},{test:/slate|leien|lei$/,slot:"slate",confidence:"name",rule:"slate name"},{test:/bitumen|asphalt|tar$|felt|flatroof|flat-roof|gravel/,slot:"bitumen",confidence:"name",rule:"flat roof name"},{test:/roof|tile|pantile|dakpan|dak/,slot:ni,confidence:"name",rule:"roof name, grey \u2192 slate, else pantile"},{test:/sandstone|stone|steen|column|marble|granite|limestone|plinth/,slot:"stone",confidence:"name",rule:"stone name"},{test:/stucco|render|plaster|pleister|concrete|beton|slab/,slot:"stucco",confidence:"name",rule:"render / concrete name"},{test:/gold|gilt|bronze|copper|brass|zinc|metal|steel|iron|lead|alu/,slot:"paint",confidence:"name",rule:"metal name (flat colour)"},{test:/wall|facade|gevel/,slot:dn,confidence:"name",rule:"wall name, brick hue \u2192 brick, else stucco"},{test:/ochre|yellow|buff/,slot:dn,confidence:"colour-word",rule:"ochre: yellow brick (brick hue) or render"},{test:/pink|rose/,slot:"stucco",confidence:"colour-word",rule:"pink: painted render"},{test:/moss|grass|green|blue|orange|purple|paint|teal/,slot:"paint",confidence:"colour-word",rule:"coloured paint word"},{test:/white|cream|ivory/,slot:"stucco",confidence:"colour-word",rule:"white: stucco (could be white trim)"},{test:/dark|black|charcoal|anthracite/,slot:"frame",confidence:"colour-word",rule:"dark: painted joinery / ironwork (could be a dark wall)"},{test:/red/,slot:dn,confidence:"colour-word",rule:"red: brick hue \u2192 brick (could be red tile or paint)"},{test:/grey|gray/,slot:"stucco",confidence:"colour-word",rule:"grey: render (could be concrete or zinc)"}];function Lr(e){return String(e??"").toLowerCase().replace(/[-_.\s]*\d+$/,"").trim()}function oi(e){let[t,n,r]=O(A(e));return r<.22?{slot:"frame",rule:"very dark: joinery / ironwork"}:n>=.15&&(t<45||t>340)&&r<.62?{slot:"brick",rule:"brick hue"}:n<.2&&r>=.6?{slot:"stucco",rule:"pale neutral: render"}:n<.2&&r>=.22&&t>180&&t<260?{slot:"slate",rule:"blue-grey: slate"}:n<.25?{slot:"stone",rule:"neutral mid-tone: stone"}:{slot:"paint",rule:"saturated colour: paint"}}function Er(e,t){let n=t.toLowerCase(),r=Lr(e);for(let a of ri)if(a.test.test(r))return{slot:typeof a.slot=="function"?a.slot(n):a.slot,tint:n,confidence:a.confidence,rule:a.rule};let o=oi(n);return{slot:o.slot,tint:n,confidence:"colour",rule:`no material word in "${r||"unnamed"}"; ${o.rule}`}}var Tr=e=>/white|cream|ivory/.test(Lr(e)),mn=e=>typeof e=="string"&&zn.includes(e);var W=.045;var pn={ribs:{pitch:.5,min:.25,max:2,w:.09,out:.04},boards:{pitch:.4,min:.15,max:1.5,w:.05,out:.035},louvres:{pitch:.35,min:.2,max:1,w:.12,out:.12},panels:{pitch:1.2,min:.6,max:6,w:.05,out:.035}};var Yc={min:.15,max:pn.ribs.max};var bi={installGate:{groups:!0,core:!1,solidBody:!0,clusterWall:!1},houseLine:{groups:!0,core:!0,solidBody:!0,clusterWall:!0}},Id={...bi.installGate};var Wr={canal:["#6e5352","#8c7768","#977f73","#a79276","#b8a17a","#575245","#60564b","#62544d","#61584c","#655850","#655b50","#6a5454","#6f6058","#726359","#726459","#76615d","#77685d","#7a6c60","#826c66","#918174","#9a887f","#a89f8a","#6b6163","#dfdcd2"],c19:["#70564f","#6f5b52","#7a665c","#86695b","#886a5f","#857266","#8b746d","#9b887e","#a38e83","#ad9585","#61534a","#63564e","#685b52","#6f6057","#716259","#75665c","#7b6961","#7c6962","#7f6a64","#7f7664","#8e796f","#9c9181","#95787e","#dad8cf"],school:["#665247","#775744","#735d52","#786158","#8c5957","#896559","#856f63","#9d7f6d","#ad997f","#5c4f48","#61564c","#67564e","#6b5554","#6b5851","#6b5b50","#716057","#745e5b","#75655c","#78665f","#806d64","#89706b","#a19888","#614a4e","#a4a09f"],modern:["#715d53","#7c6459","#816b64","#8f7265","#9c8980","#ac9a86","#60594c","#635c4e","#6a5a50","#6c5a54","#6c5e55","#6e6256","#72675a","#776a5d","#7b6a61","#7f6f64","#807265","#886f6b","#8b7d6d","#958b79","#a29189","#695256","#a59b8d","#c8c5ba"]};var bn={"#4f4834":[215,215,215],"#463823":[216,215,215],"#5f5950":[215,215,215],"#a69873":[215,215,215],"#57423e":[215,215,215],"#473c3b":[215,215,215],"#5d5d5c":[214,215,215],"#7e573b":[215,215,215],"#705449":[215,215,215],"#7f8283":[215,214,215],"#796764":[215,215,215],"#5d534b":[215,215,215],"#7d6e52":[215,215,215],"#88735e":[215,215,215],"#88715f":[215,215,215],"#736352":[215,215,215],"#241d1c":[172,172,172],"#4b3f37":[215,215,215],"#615551":[215,215,215],"#595651":[214,215,214],"#423931":[215,215,215],"#7b6d6a":[215,214,216],"#382418":[215,215,215],"#866343":[215,215,215],"#6e6256":[215,215,215],"#625650":[205,205,205],"#252c24":[185,185,186],"#2d281b":[215,214,215],"#3b342b":[215,215,215],"#6f5c56":[215,215,215],"#393535":[215,215,215],"#786357":[215,215,215],"#383d43":[205,215,215],"#554e4a":[215,216,215],"#3d3432":[215,215,215],"#3d353c":[215,215,215],"#4e443f":[215,215,215],"#70574d":[207,207,207],"#d49662":[215,215,215],"#917b5c":[215,215,215],"#494341":[215,215,215],"#645f5f":[215,215,214],"#342a18":[215,215,215],"#825746":[215,216,215],"#99604e":[212,215,215],"#706868":[215,215,215],"#786b61":[215,215,214],"#5c5b57":[215,215,215],"#7a655b":[215,215,215],"#6f5b54":[215,215,215],"#4a3f3a":[215,214,215],"#614f44":[216,215,215],"#654e44":[215,215,215],"#6f5f53":[215,215,216],"#584d49":[215,215,215],"#d3c9b2":[215,215,215],"#544b46":[215,215,215],"#929289":[215,215,215],"#68584f":[215,215,216],"#574d47":[215,215,215],"#5e4e41":[215,215,215],"#6e605a":[215,215,215],"#605d5c":[215,215,215],"#8c7a6f":[215,215,215],"#4a3832":[165,165,166],"#81614f":[215,215,215],"#3d3533":[215,215,215],"#6d5351":[215,215,215],"#5c3d33":[214,214,215],"#906553":[215,215,215],"#65493d":[215,215,215],"#8e5f49":[215,215,215],"#8c6858":[215,215,215],"#8b5946":[215,215,215],"#665253":[209,209,209],"#3e3222":[215,215,215],"#000000":[197,198,197],"#7b081b":[215,215,215],"#383131":[215,215,215],"#3d3b37":[211,215,215],"#877d76":[214,215,215],"#191d0c":[215,214,213],"#bcab88":[215,215,215],"#656462":[215,215,215],"#3f3634":[174,174,175],"#463e3c":[197,197,198],"#453d3a":[177,177,176],"#1f1a1b":[156,156,157],"#615450":[214,215,215],"#5b4f4b":[215,215,215],"#574c4a":[215,215,215],"#413333":[215,215,215],"#7b5c53":[215,215,215],"#5f342b":[216,215,215],"#4e2422":[215,215,215],"#5b4b44":[209,209,209],"#493d32":[215,215,215],"#6a5048":[216,216,215],"#5e5855":[215,215,215],"#5e3f35":[215,215,215],"#68564f":[215,215,215],"#6b3e33":[215,214,215],"#5f3c30":[215,214,215],"#929191":[215,215,215],"#a2acb3":[215,215,215],"#8f7b65":[215,215,215],"#988e7d":[215,215,215],"#726d60":[215,215,215],"#584c45":[215,214,215],"#594643":[216,215,215],"#5e5750":[212,215,215],"#78645b":[215,215,215],"#484440":[215,215,215],"#73645e":[215,215,215],"#5c4f47":[215,215,215],"#3c3d39":[215,215,215],"#645451":[215,215,214],"#37333d":[179,179,178],"#a6856f":[215,215,215],"#574d4d":[205,205,205],"#393737":[215,215,215],"#6f4a3b":[215,214,215],"#ffa169":[212,215,215],"#576465":[216,215,216],"#71614a":[215,215,215],"#6c584f":[215,215,215],"#5b463e":[215,216,215],"#765e52":[214,215,215],"#4f4e4c":[215,215,215],"#544945":[215,215,215],"#504140":[194,195,194],"#51514f":[215,215,215],"#74665f":[215,215,215],"#735c59":[215,215,215],"#474d56":[215,215,215],"#7d6e5a":[215,215,215],"#514a43":[215,215,215],"#4e4e49":[215,215,215],"#745c51":[215,215,215],"#47403c":[215,215,215],"#4c3a37":[215,215,215],"#675d5a":[215,215,215],"#574e48":[215,215,215],"#686360":[215,215,215],"#4a413f":[215,215,215],"#423735":[215,215,215],"#756860":[215,215,215],"#5e5144":[215,215,215]};var Yd={street:{...qt,brick:qt.klinker},tones:Qn};var yi=["sunny","legacy"],Mi="sunny";function ge(e){let t=globalThis,r=/[?&]look=([\w-]+)/.exec(e??t.location?.search??"")?.[1]??t.__canalRecallLook;return yi.includes(r??"")?r:Mi}var Ne=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},wi=e=>255*(e<=.0031308?e*12.92:1.055*e**(1/2.4)-.055),Ae=e=>{let t=parseInt(e.replace("#",""),16);return[t>>16&255,t>>8&255,t&255]},gn=e=>"#"+e.map(t=>Math.round(Math.max(0,Math.min(255,t))).toString(16).padStart(2,"0")).join(""),xi=e=>.2126*e[0]+.7152*e[1]+.0722*e[2],Be=e=>xi(Ae(e).map(Ne)),Si=e=>.2126*e[0]+.7152*e[1]+.0722*e[2],gt={zenith:"#9ec3ed",horizon:"#a1c6e5"};function Ri(e){let t=e.sunElevationDeg*Math.PI/180,n=Be(e.sunColour)*e.sunIntensity/Math.PI,r=Be(e.skyColour)*e.skyIntensity/Math.PI,o=Be(e.groundColour)*e.skyIntensity/Math.PI,a=(r+o)/2;return{flat:n*Math.sin(t)+r,sunWall:n*Math.cos(t)+a,shadeWall:a}}var ki=.55;function vi(e="#ffe2bf",t="#aca497",n=ki){let r=40*Math.PI/180,o=c=>{let l=gn(Ae(gt.horizon).map(h=>h+(255-h)*c)),d=Be(e)*2.15/Math.PI*Math.cos(r),u=(Be(l)+Be(t))/2/Math.PI,p=n*d/(1-n)/u;return{sunColour:e,sunIntensity:2.15,skyColour:l,groundColour:t,skyIntensity:p,sunElevationDeg:40}},a=c=>{let l=o(c),d=Ae(l.sunColour).map(Ne),u=Ae(l.skyColour).map(Ne),p=[0,2].map(h=>d[h]*l.sunIntensity*Math.sin(r)+u[h]*l.skyIntensity);return p[0]/p[1]},s=0,i=1;for(let c=0;c<40;c++){let l=(s+i)/2;a(l)<1?s=l:i=l}return{...o(i),whiteMix:+i.toFixed(3)}}var De=vi(),Hr=1/Ri(De).sunWall,jr={sunColour:De.sunColour,sunIntensity:+(De.sunIntensity*Hr).toFixed(4),skyColour:De.skyColour,groundColour:De.groundColour,skyIntensity:+(De.skyIntensity*Hr).toFixed(4)},Gr=[.85,1.6],Ai=e=>typeof e=="string"?Ae(e):e;function yn(e){let t=e?Ne(219)/Ne(Si(Ai(e))):1.106;return Math.max(Gr[0],Math.min(Gr[1],t))}function _e(e,t){let n=Ae(e).map(o=>Ne(o)*t),r=Math.max(1,...n);return gn(n.map(o=>wi(o/r)))}function Ur(e,t=bn[e.toLowerCase()]){return _e(e,yn(t))}function Vr(e,t,n,r=ge(),o){return r!=="sunny"||n!=="measured"||e!=="brick"&&e!=="accent"?t:o?Ur(t,o):Ur(t)}var Qd=(()=>{let e=Object.keys(bn).map(Ae),t=n=>n.slice().sort((r,o)=>r-o)[n.length>>1];return gn([0,1,2].map(n=>t(e.map(r=>r[n]))))})();var _i=2,$i=.62;function Ci(e,t=_i){let n=_e(e,t);if(O(A(e))[2]>=$i)return n;let[r,o,a]=O(A(n));return a<=fe[1]?n:L(j([r,o,fe[1]]))}var Fi=e=>Object.fromEntries(Object.entries(e).map(([t,n])=>[t,n?n.map(r=>Ci(r)):null])),cf=Fi(Wr);var Li={anonymous:"This building has no name or date in the map data.",named:"The map data has no date for this building.",place:"A mapped place; the map data has no date for its building."},bf=new Set(Object.values(Li));var rt=["canal","c19","school","postwar","modern","tower"];var Ti=8;var jf=16+Math.log2(Ti);var D=256,Oi=["upper","ground","door","plain","shop"],Ii=2;var Kf=rt.length*Ii*Oi.length;var q=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16));var qf=q("#7d93a0"),Xf=q("#1f2a33");var Zf=q("#b8ad98"),Jf=q("#cfc6b4"),Qf=q("#ece8dd"),em=q("#e2d9c2"),tm=[q("#2c4a3d"),q("#3a2a22"),q("#1f3b57"),q("#5a2a24")],nm=[q("#2f4a3a"),q("#7a2f27"),q("#27384f")];var zr=.6;function yt(e,t,n){let r=Math.imul(e|0,374761393)^Math.imul(t|0,668265263)^Math.imul(n|0,2246822519);return r=Math.imul(r^r>>>13,1274126177),((r^r>>>16)>>>0)/4294967296}function Yr(e,t){let n=0;for(let o=0;o<e.length;o+=4)n+=e[o];let r=n/(e.length/4);for(let o=0;o<e.length;o+=4){let a=Math.round(Math.max(0,Math.min(255,r+(e[o]-r)*t)));e[o]=e[o+1]=e[o+2]=a}}function Kr(e){let t=new Uint8ClampedArray(D*D*4),n=(r,o,a,s,i)=>{let c=(o*D+r)*4,l=i??[a,a,a];t[c]=l[0],t[c+1]=l[1],t[c+2]=l[2],t[c+3]=s};if(e==="flat")for(let r=0;r<D;r++)for(let o=0;o<D;o++)n(o,r,Math.round((.9+(yt(o>>3,r>>3,3)-.5)*.08)*255),255);else if(e==="tile"){let a=D/8,s=D/5;for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=Math.floor(i/a),d=i%a/a,u=(c+l%2*s*.5)%D,p=Math.floor(u/s),h=u%s/s,R=.7+.22*Math.sin(h*Math.PI)-.28*Math.pow(Math.max(0,1-d*3.2),1.5)*0-.22*Math.max(0,(.18-d)/.18);R+=(yt(p,l,7)-.5)*.14,n(c,i,Math.round(Math.max(0,Math.min(1,R))*255),255)}Yr(t,zr)}else if(e==="slate"){let a=D/11,s=D/6;for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=Math.floor(i/a),d=i%a/a,u=(c+l%2*s*.5)%D,p=Math.floor(u/s),h=u%s/s,g=.82+(yt(p,l,11)-.5)*.16-.16*Math.max(0,(.16-d)/.16);(h<.025||d<.04)&&(g=g*.7),n(c,i,Math.round(Math.max(0,Math.min(1,g))*255),255)}Yr(t,zr)}else for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=c/D,d=i/D,u=l>.2-.06&&l<.8+.06&&d>.2-.06&&d<.82+.06,p=l>.2+.03&&l<.8-.03&&d>.2+.03&&d<.82-.03,h=Math.abs(l-.5)<.018||Math.abs(d-.5)<.018;if(p&&!h){let g=(d-.2)/.6199999999999999,R=[40+80*g*g,55+90*g*g,68+90*g*g];n(c,i,0,0,[R[0],R[1],R[2]])}else if(u)n(c,i,0,0,[236,232,221]);else{let g=.85+(yt(c>>3,i>>3,5)-.5)*.12;n(c,i,Math.round(g*255),255)}}return t}function qr(e,t){let r=e.createElement("canvas");r.width=r.height=336;let o=r.getContext("2d",{willReadFrequently:!0});if(t)for(let l=0;l<336;l+=112)for(let d=0;d<336;d+=112)o.drawImage(t,d,l,112,112);else{let l=7,d=()=>(l=l*16807%2147483647)/2147483647;for(let u=0,p=0;p<336;p+=14,u++)for(let h=-(u%2)*24;h<336;h+=48){let g=150+d()*50;o.fillStyle=`rgb(${g},${g*.92},${g*.86})`,o.fillRect(h,p,48,14)}}o.strokeStyle="rgba(235,223,205,0.18)",o.lineWidth=1.7;for(let l=0,d=6;d<336;d+=14,l++){o.beginPath(),o.moveTo(0,d),o.lineTo(336,d),o.stroke();for(let u=l%2*24;u<336;u+=48)o.beginPath(),o.moveTo(u,d),o.lineTo(u,d+14),o.stroke()}let a=o.getImageData(0,0,336,336),s=a.data,i=0;for(let l=0;l<s.length;l+=4)i+=(s[l]+s[l+1]+s[l+2])/3;i/=s.length/4;let c=i>0?Math.min(2.4,225/i):1;for(let l=0;l<s.length;l+=4){let d=(s[l]+s[l+1]+s[l+2])/3,u=Math.min(255,(d+(i-d)*.7)*c);s[l]=s[l+1]=s[l+2]=u,s[l+3]=255}return o.putImageData(a,0,0),r}function Xr(e){let t=e.createElement("canvas");t.width=64,t.height=128;let n=t.getContext("2d"),r=n.createLinearGradient(0,0,0,128);return r.addColorStop(0,"#8aa1b0"),r.addColorStop(.5,"#4d606c"),r.addColorStop(1,"#3c474e"),n.fillStyle=r,n.fillRect(0,0,64,128),n.fillStyle="rgba(235,242,248,0.16)",n.beginPath(),n.moveTo(10,0),n.lineTo(34,0),n.lineTo(4,70),n.lineTo(-20,70),n.closePath(),n.fill(),t}function Zr(e){let t=e.createElement("canvas");t.width=Re,t.height=ke;let n=t.getContext("2d"),r=n.createImageData(Re,ke);for(let o=0;o<ke;o++)for(let a=0;a<Re;a++){let s=(o*Re+a)*4,i=Yt(a,o);r.data[s]=r.data[s+1]=r.data[s+2]=i,r.data[s+3]=255}return n.putImageData(r,0,0),t}function Jr(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d");n.fillStyle="#ffffff",n.fillRect(0,0,128,128),n.fillStyle="rgba(0,0,0,0.10)";for(let r=0;r<128;r+=16)n.fillRect(r,0,1.5,128);return t}function Qr(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=23,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<128;s++){let i=(a()-.5)*3;for(let c=0;c<128;c++){let l=(s*128+c)*4,d=a()<.012?-14:0,u=243+(a()-.5)*8+i+d;r.data[l]=r.data[l+1]=r.data[l+2]=u,r.data[l+3]=255}}return n.putImageData(r,0,0),t}function eo(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=11,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<r.data.length;s+=4){let i=228+(a()-.5)*16;r.data[s]=r.data[s+1]=r.data[s+2]=i,r.data[s+3]=255}return n.putImageData(r,0,0),n.fillStyle="rgba(80,70,60,0.18)",n.fillRect(0,0,128,1.5),t}function Mt(e,t){let n=Kr(t),r=Math.round(Math.sqrt(n.length/4)),o=e.createElement("canvas");o.width=o.height=r;let a=o.getContext("2d"),s=a.createImageData(r,r);for(let i=0;i<n.length;i+=4)s.data[i]=n[i],s.data[i+1]=n[i+1],s.data[i+2]=n[i+2],s.data[i+3]=255;return a.putImageData(s,0,0),o}var Pi=238;function to(e,t){let r=e.createElement("canvas");r.width=r.height=336;let o=r.getContext("2d",{willReadFrequently:!0});if(t)for(let l=0;l<336;l+=112)for(let d=0;d<336;d+=112)o.drawImage(t,d,l,112,112);else{let l=13,d=()=>(l=l*16807%2147483647)/2147483647;for(let u=0,p=0;p<336;p+=14,u++)for(let h=-(u%2)*24;h<336;h+=48){let g=165+d()*30;o.fillStyle=`rgb(${g},${g*.93},${g*.88})`,o.fillRect(h,p,48,14)}}o.strokeStyle="rgba(245,240,230,0.26)",o.lineWidth=1.2;for(let l=0,d=6;d<336;d+=14,l++){o.beginPath(),o.moveTo(0,d),o.lineTo(336,d),o.stroke();for(let u=l%2*24;u<336;u+=48)o.beginPath(),o.moveTo(u,d),o.lineTo(u,d+14),o.stroke()}let a=o.getImageData(0,0,336,336),s=a.data,i=0;for(let l=0;l<s.length;l+=4)i+=(s[l]+s[l+1]+s[l+2])/3;i/=s.length/4;let c=i>0?Math.min(2.6,Pi/i):1;for(let l=0;l<s.length;l+=4){let d=(s[l]+s[l+1]+s[l+2])/3,u=Math.min(255,(d+(i-d)*.82)*c);s[l]=s[l+1]=s[l+2]=u,s[l+3]=255}return o.putImageData(a,0,0),r}function no(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=31,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<128;s++)for(let i=0;i<128;i++){let c=(s*128+i)*4,l=246+(a()-.5)*3;r.data[c]=r.data[c+1]=r.data[c+2]=l,r.data[c+3]=255}return n.putImageData(r,0,0),t}function ro(e){let t=e.createElement("canvas");t.width=t.height=4;let n=t.getContext("2d");return n.fillStyle="#fff",n.fillRect(0,0,4,4),t}var ye=e=>Number.isInteger(e)?e.toFixed(1):String(e);var $e={x0:.28,x1:.72,y0:.3,y1:.8,frame:.035},oo=`
void cityWindowGrid(vec2 m, inout vec3 c, inout vec2 mk) {
  vec2 cell = fract(m / vec2(${ye(3)}, ${ye(3.2)}));
  vec2 lo = vec2(${ye($e.x0)}, ${ye($e.y0)}), hi = vec2(${ye($e.x1)}, ${ye($e.y1)});
  vec2 aa = max(fwidth(cell), vec2(1e-4));
  vec2 inO = smoothstep(lo - aa, lo + aa, cell) * (1.0 - smoothstep(hi - aa, hi + aa, cell));
  vec2 lg = lo + ${ye($e.frame)}, hg = hi - ${ye($e.frame)};
  vec2 inG = smoothstep(lg - aa, lg + aa, cell) * (1.0 - smoothstep(hg - aa, hg + aa, cell));
  float outer = inO.x * inO.y, glass = inG.x * inG.y;
  // far away the cells shrink under a pixel: fade the grid to the wall rather than shimmer
  float fade = 1.0 - smoothstep(0.08, 0.2, max(aa.x, aa.y));
  vec3 win = mix(vec3(0.86, 0.85, 0.82), mix(vec3(0.17, 0.21, 0.25), vec3(0.33, 0.39, 0.44), cell.y), glass);
  float k = outer * fade;
  c = mix(c, win, k);
  mk.r *= 1.0 - k;
  mk.g *= 1.0 - k;
}`;var so={minFilter:"LinearMipmapLinear",magFilter:"Linear",generateMipmaps:!0};function Di(e,t){let n=t.coarse?128:256,r=e==="facadeCells"?Math.min(t.gpuMaxAnisotropy,t.coarse?4:16):4;return{...so,cellPx:n,anisotropy:r,tierScale:1}}function Bi(e,t){if(!t.enabled||t.coarse||t.tier!=="high")return Di(e,t);let n=Number.isFinite(t.gpuMaxAnisotropy)&&t.gpuMaxAnisotropy>=1?t.gpuMaxAnisotropy:1,r=Number(t.cellPx),o=Number.isInteger(r)&&r>256&&r<=512&&r%32===0?r:256,a=Number(t.facadeAnisotropy),s=e==="facadeCells"?Number.isFinite(a)&&a>=1?Math.min(a,16):4:16;return{...so,cellPx:o,anisotropy:Math.min(n,s),tierScale:o/256}}function Ni(){try{let e=globalThis,t=Number(e.__canalRecallTexAniso??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("texAniso"):null)??NaN);return Number.isFinite(t)&&t>=1?t:null}catch{return null}}function Wi(){try{let e=globalThis,t=e.__canalRecallTexturePolicy??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("texturePolicy"):null);return!(t===!1||t==="0"||t==="false"||t==="off")}catch{return!0}}function Hi(){try{let e=globalThis,t=Number(e.__canalRecallCellPx??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("cellPx"):null)??NaN);return Number.isFinite(t)&&t>0?t:null}catch{return null}}function Gi(){let e=globalThis.__canalPerf?.tier;return e==="low"||e==="mid"||e==="high"?e:null}function Ui(){return!!globalThis.matchMedia?.("(pointer: coarse)").matches}function ao(e,t){return Bi(e,{tier:Gi(),coarse:Ui(),gpuMaxAnisotropy:t,enabled:Wi(),cellPx:Hi(),facadeAnisotropy:Ni()})}var We=(e,t)=>`(${e}.g + 1.0 - ${t}.a)`;function ji(){let e=globalThis;return(e.__canalRecallMaskFormat??new URLSearchParams(e.location?.search??"").get("maskFormat"))==="rg"?"rg":"r8"}function io(e,t,n=ji()){let r=t.length>>1;if(e.length!==r*4)throw new Error(`packMask: ${e.length} colour bytes for ${r} mask texels`);if(n==="rg"){for(let a=0;a<r;a++)e[a*4+3]=255;return{colour:e,mask:t,channels:2}}let o=new Uint8Array(r);for(let a=0;a<r;a++)o[a]=t[a*2],e[a*4+3]=255-t[a*2+1];return{colour:e,mask:o,channels:1}}var Vi=70,zi=190,Yi=.5,lo=15,uo=40;var Mn="12.0";var co=[-1,-1];var fo=[-1,-1],mo=()=>[Vi,zi,Yi],wt=e=>Number.isInteger(e)?e.toFixed(1):String(e),ho=`
uniform vec2 roofLayers;
uniform vec3 roofTier;
vec3 roofTierColour(vec3 fine, vec2 uv, float layer, float dist) {
  if (roofLayers.x < 0.0 || layer < roofLayers.x - 0.5 || layer > roofLayers.y - 0.5) return fine;
  float mid = smoothstep(roofTier.x - ${wt(lo)}, roofTier.x + ${wt(lo)}, dist);
  if (mid <= 0.0) return fine;
  float far = smoothstep(roofTier.y - ${wt(uo)}, roofTier.y + ${wt(uo)}, dist);
  vec3 coarse = texture(cells, vec3(uv * roofTier.z, layer)).rgb;
  vec3 flatMean = textureLod(cells, vec3(uv, layer), ${Mn}).rgb;
  return mix(mix(fine, coarse, mid), flatMean, far);
}`;var Ki={threshold:20,taps:9,spread:1,grad:.85,sdf:1},qi=`
uniform vec4 cellTaps;
uniform float cellTapsSdf;
float cellTapW = 0.0;
float cellTapsWeight(float rho) { return cellTaps.y > 1.5 && cellTaps.x >= 0.0 ? smoothstep(cellTaps.x, max(1.25 * cellTaps.x, cellTaps.x + 1e-3), rho) : 0.0; }
void cellTapsSample(vec3 p, vec2 dx, vec2 dy, out vec4 cc, out vec2 mm) {
  cc = vec4(0.0); mm = vec2(0.0);
  float s = cellTaps.z;
  if (cellTaps.y > 6.5) {
    // 3 x 3 at -s, 0, s on both screen axes, tent weights 1/4 1/2 1/4.
    vec2 gx = dx * cellTaps.w, gy = dy * cellTaps.w;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      float w = (i == 0 ? 0.5 : 0.25) * (j == 0 ? 0.5 : 0.25);
      vec3 q = vec3(p.xy + (float(i) * s) * dx + (float(j) * s) * dy, p.z);
      cc += w * textureGrad(cells, q, gx, gy); mm += w * textureGrad(masks, q, gx, gy).rg;
    }
  } else if (cellTaps.y > 3.5) {
    // 2 x 2 at +-s/2 on both screen axes, equal weights (the tent of a two-tap row).
    vec2 gx = dx * cellTaps.w, gy = dy * cellTaps.w;
    for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
      vec3 q = vec3(p.xy + ((float(i) - 0.5) * s) * dx + ((float(j) - 0.5) * s) * dy, p.z);
      cc += 0.25 * textureGrad(cells, q, gx, gy); mm += 0.25 * textureGrad(masks, q, gx, gy).rg;
    }
  } else {
    // 2 taps at +-s/2 along the longer screen derivative; only that axis's gradient is scaled.
    bool alongX = dot(dx, dx) >= dot(dy, dy);
    vec2 ax = alongX ? dx : dy;
    vec2 gx = alongX ? dx * cellTaps.w : dx, gy = alongX ? dy : dy * cellTaps.w;
    for (int i = 0; i < 2; i++) {
      vec3 q = vec3(p.xy + ((float(i) - 0.5) * s) * ax, p.z);
      cc += 0.5 * textureGrad(cells, q, gx, gy); mm += 0.5 * textureGrad(masks, q, gx, gy).rg;
    }
  }
}`;function wn(e=Ki,t=1){let n=Number.isFinite(t)&&t>0?t:1;return{cellTaps:[e.threshold*n,e.taps,e.spread,e.grad],cellTapsSdf:e.sdf}}var po=`${Cr}
uniform vec2 cellTier;
#ifdef CELL_TIER_PROBE
// What the last cellTierSample saw (look/windowSdf.ts reads them: the ?cellDebug=rho view, the analytic windows' fade).
float cellRho = 0.0; float cellFarTier = 0.0; float cellFar = 0.0;
#endif
#ifdef CELL_TIER_ANISO
// The anisotropy-aware footprint (lane R3-D #233, off by default, ?cellTierAniso=1 adds the define): cellAniso is the anisotropy the
// cells texture was given (look/texturePolicy.ts); <= 0 falls back to the major-axis rule in the same program (A/B).
// cellAnisoRule = (flatten on the effective footprint 1/0, fade where the filter undersamples: 0 off, 1 on the |dFdx|/|dFdy|
// axes, 2 on the footprint ellipse's axes; fade band from, to).
uniform float cellAniso;
uniform vec4 cellAnisoRule;
#ifdef CELL_TIER_PROBE
float cellRhoEff = 0.0; float cellUnder = 0.0; float cellFarFlat = 0.0; float cellFarUnder = 0.0;
#endif
#endif
#ifdef CELL_LOD_BIAS
// ?cellLodBias=<b> (lane R3-B #231, look/cellMips.ts): a mip bias on the facade cell sample, the cheap sharpness A/B.
uniform float cellLodBias;
#endif
#ifdef CELL_TAPS
${qi}
#endif
void cellTierSample(vec3 p, float dist, out vec3 c, out vec2 m) {
#ifdef CELL_LOD_BIAS
  vec4 cc = texture(cells, p, cellLodBias); vec2 mm = texture(masks, p, cellLodBias).rg;
#else
  vec4 cc = texture(cells, p); vec2 mm = texture(masks, p).rg;
#endif
  c = cc.rgb; m = vec2(mm.r, ${We("mm","cc")});
  float far = 0.0;
#ifdef CELL_TIER_PROBE
  cellRho = max(length(dFdx(p.xy)), length(dFdy(p.xy))) * float(textureSize(cells, 0).x);
#endif
  if (cellTier.x >= 0.0) {
#ifdef CELL_TIER_ANISO
    // The footprint the anisotropic filter samples at (EXT_texture_filter_anisotropic: N = min(ceil(major / minor),
    // aniso) probes at level log2(major / N)), i.e. max(minor, major / aniso): flatten on that, not on the major axis, so
    // a grazing wall keeps the windows the filter can still draw. Where major / (aniso x max(minor, 1)) passes 1 the
    // probes no longer cover the footprint along the wall (minification stops at level 0 across it) and the grid
    // beats against the pixels: fade toward the mean there instead.
    float texels = float(textureSize(cells, 0).x);
    vec2 ja = dFdx(p.xy) * texels, jb = dFdy(p.xy) * texels;
    float lx = length(ja), ly = length(jb);
    float major = max(lx, ly), minor = min(lx, ly);
    float rhoEff = cellAniso > 0.0 && cellAnisoRule.x > 0.5 ? max(minor, major / cellAniso) : major;
    float under = 0.0;
    if (cellAniso > 0.0) {
      if (cellAnisoRule.y > 1.5) {
        // The footprint ellipse's own axes (the singular values of the uv Jacobian): on a wall receding diagonally
        // across the screen both derivatives are long and min(|dFdx|, |dFdy|) hides how thin the footprint is.
        float tr = dot(ja, ja) + dot(jb, jb), det = abs(ja.x * jb.y - ja.y * jb.x);
        float s1 = sqrt(0.5 * (tr + sqrt(max(tr * tr - 4.0 * det * det, 0.0))));
        under = s1 / (cellAniso * max(det / max(s1, 1e-6), 1.0));
      } else under = major / (cellAniso * max(minor, 1.0));
    }
    float farFlat = smoothstep(cellTier.x, cellTier.y, rhoEff);
    float farUnder = cellAniso > 0.0 && cellAnisoRule.y > 0.5 ? smoothstep(cellAnisoRule.z, cellAnisoRule.w, under) : 0.0;
    far = max(farFlat, farUnder);
#ifdef CELL_TIER_PROBE
    cellRhoEff = rhoEff; cellUnder = under; cellFarFlat = farFlat; cellFarUnder = farUnder;
#endif
#else
    float rho = max(length(dFdx(p.xy)), length(dFdy(p.xy))) * float(textureSize(cells, 0).x);
    far = smoothstep(cellTier.x, cellTier.y, rho);
#endif
  }
#ifdef CELL_TIER_PROBE
  cellFarTier = far;
#endif
#if defined( USE_FOG ) && ! defined( DEPTH_FADE_LIMIT_ONLY )
#if defined( FAR_WINDOWS ) && ! defined( CITY_WINDOW_SDF )
  // ?farWindows on a look with painted windows only (storybook, ?windowSdf=0): the cell keeps its windows until
  // the screen-footprint tier flattens them; faces with no UV footprint (far prisms, UV 0) still take the depth fade.
  float farWinUv = max(length(dFdx(p.xy)), length(dFdy(p.xy)));
  if (farWinUv <= 0.0) far = max(far, ${cn("dist")});
#else
  far = max(far, ${cn("dist")});
#endif
#endif
#ifdef CELL_TIER_PROBE
  cellFar = far;
#if defined( FAR_WINDOWS ) && defined( CITY_WINDOW_SDF )
  // ?farWindows (look/windowSdf.ts farWindowsEnabled): the analytic windows, which read cellFar, leave with the screen
  // footprint tier only, not with the depth fade's detail blend; faces with no UV footprint (far prisms) keep it.
  if (cellRho > 0.0) cellFar = cellFarTier;
#endif
#endif
#ifdef CELL_TAPS
  // The footprint prefilter (lane R4-D #246): above the threshold the one sample becomes several over the pixel (skipped
  // where the tier or the depth fade has made the texel wholly the mean colour).
  if (far < 1.0) {
    vec2 tdx = dFdx(p.xy), tdy = dFdy(p.xy);
    cellTapW = cellTapsWeight(max(length(tdx), length(tdy)) * float(textureSize(cells, 0).x));
    if (cellTapW > 0.0) {
      vec4 tc; vec2 tm; cellTapsSample(p, tdx, tdy, tc, tm);
      c = mix(c, tc.rgb, cellTapW); m = mix(m, vec2(tm.r, ${We("tm","tc")}), cellTapW);
    }
  }
#endif
  if (far <= 0.0) return;
  vec4 fc = textureLod(cells, p, ${Mn}); vec2 fm = textureLod(masks, p, ${Mn}).rg;
  c = mix(c, fc.rgb, far); m = mix(m, vec2(fm.r, ${We("fm","fc")}), far);
}`,Xi=[1,2];function xn(e,t=Xi){return{cellAniso:Number.isFinite(e)&&e>=1?e:1,cellAnisoRule:[1,1,t[0],t[1]]}}var Zi=.5,St={sunAzimuthDeg:215,sunElevationDeg:40,sunColour:"#ffe9cc",sunIntensity:2.15,skyColour:"#e3ebf6",groundColour:"#998a72",skyIntensity:1.75,shadows:!0,shadowMapSize:2048,shadowIntensity:1-Zi};var km={...St,...jr};function Ji(e,t){let n=e*Math.PI/180,r=t*Math.PI/180;return[Math.sin(n)*Math.cos(r),Math.cos(n)*Math.cos(r),Math.sin(r)]}var go=Ji(St.sunAzimuthDeg,St.sunElevationDeg),Rt=(()=>{let e=St.sunAzimuthDeg*Math.PI/180;return[Math.sin(e),Math.cos(e)]})(),xt=[Rt[0]*.6,Rt[1]*.6,.8],bo=.84;function yo(e){let t=e[0]*xt[0]+e[1]*xt[1]+e[2]*xt[2];return Math.max(.5,Math.min(1,.58+.42*Math.max(0,t)))}var Qi=yo([0,0,1]),ot=e=>Number.isInteger(e)?e.toFixed(1):String(+e.toFixed(6)),kt=`
  float shade;
  if (abs(n.z) < 0.5) { vec2 h = normalize(n.xy + vec2(1e-6, 0.0)); shade = ${ot(bo)} + ${ot(1-bo)} * (0.5 + 0.5 * dot(h, vec2(${ot(Rt[0])}, ${ot(Rt[1])}))); }
  else if (n.z < 0.0) shade = 0.5;
  else shade = clamp(0.58 + 0.42 * max(0.0, dot(n, vec3(${xt.map(ot).join(", ")}))), 0.5, 1.0);`;var Sn;function el(e,t){let n=e?/[?&]wallRule=(\w+)/.exec(e)?.[1]:void 0,r=n??t??"";return r==="1"||r==="on"||r==="true"}function tl(){if(Sn!==void 0)return Sn;let e=globalThis;return Sn=el(e.location?.search??null,e.process?.env?.WALL_RULE??null)}var nl=new Set(["#7a3e2c","#4e3027","#9a5236","#b39468","#6d6560","#2a2a2a","#e6e2d8","#d9ccaa","#9a9a94","#c8bb9c","#ece9e0","#e4dcc4","#26392f","#1e1e1e","#5a2224","#23303f","#7c7f7c","#4a3426","#7a5a3a","#9a5240","#7d7871","#ac624e"]);function rl(e,t){return t==="measured"?"measured":nl.has(e.toLowerCase())?"guessed":"measured"}function Mo(e,t,n){return!tl()||n==="measured"||e!=="brick"&&e!=="accent"?n:rl(t,n)==="measured"?"measured":n}var Rn={offset:.05,floor:.14,ceil:.6,paleL:.62,buff:{l:.5,s:.3,h:[35,65]},sat:[.12,.5],greyBelowS:.12,profileGain:.4};function ol(e){let[t,n,r]=O(A(e)),o=Rn.buff;return r<Rn.paleL&&!(r>=o.l&&n>=o.s&&t>=o.h[0]&&t<=o.h[1])}function wo(e){if(!ol(e))return null;let[t,n,r]=O(A(e)),o=Rn;return L(j([t,n<o.greyBelowS?n:Math.min(o.sat[1],Math.max(o.sat[0],n)),Math.min(o.ceil,Math.max(o.floor,r+o.offset))]))}var xo=[.4,2.5],sl=["brick","accent","stucco"];function al(e){let t=(e?.white?yn(e.white):1.106)*(e?.stripOverDrawn??1);return Math.max(xo[0],Math.min(xo[1],t))}var il=["brick","accent"];function So(e,t,n,r,o=ge()){return o!=="sunny"||r==="measured"?t:n?sl.includes(e)?_e(t,al(n)):t:il.includes(e)?_e(t,1.106):t}var B=[{name:"magnified (rho < 1)",rgb:[255,0,0]},{name:"rho 1-2",rgb:[255,255,0]},{name:"rho 2-4",rgb:[0,255,0]},{name:"rho 4-8",rgb:[0,255,255]},{name:"rho 8-16",rgb:[0,0,255]},{name:"rho 16-tier",rgb:[255,128,0]},{name:"tier far > 0",rgb:[255,0,255]},{name:"depth-fade far > 0 (tier 0)",rgb:[255,255,255]},{name:"under fade > 0",rgb:[128,0,255]},{name:"roof layer",rgb:[128,128,128]}];var Wm=B.length-1,ll=3;var ul=520,cl=ul.toFixed(1),dl=String(ll),N=e=>`vec3(${e.map(t=>(t/255).toFixed(4)).join(", ")})`,ko=`
#ifdef CELL_DEBUG_RHO
vec3 cellDebugColour(float layer) {
  if (roofLayers.x >= 0.0 && layer > roofLayers.x - 0.5 && layer < roofLayers.y - 0.5) return ${N(B[9].rgb)};
#if defined(CELL_TIER_ANISO) && defined(CELL_DEBUG_UNDER)
  if (cellFarFlat > 0.001) return ${N(B[6].rgb)};
  if (cellFarTier <= 0.001 && cellFar > 0.001) return ${N(B[7].rgb)};
  if (cellUnder < 0.5) return ${N(B[0].rgb)};
  if (cellUnder < 0.75) return ${N(B[1].rgb)};
  if (cellUnder < 1.0) return ${N(B[2].rgb)};
  if (cellUnder < 1.5) return ${N(B[3].rgb)};
  if (cellUnder < 2.0) return ${N(B[4].rgb)};
  return ${N(B[5].rgb)};
#else
#ifdef CELL_TIER_ANISO
  if (cellFarFlat > 0.001) return ${N(B[6].rgb)};
  if (cellFarUnder > 0.001) return ${N(B[8].rgb)};
#else
  if (cellFarTier > 0.001) return ${N(B[6].rgb)};
#endif
  if (cellFar > 0.001) return ${N(B[7].rgb)};
  if (cellRho < 1.0) return ${N(B[0].rgb)};
  if (cellRho < 2.0) return ${N(B[1].rgb)};
  if (cellRho < 4.0) return ${N(B[2].rgb)};
  if (cellRho < 8.0) return ${N(B[3].rgb)};
  if (cellRho < 16.0) return ${N(B[4].rgb)};
  return ${N(B[5].rgb)};
#endif
}
#endif`;function st(e){try{return typeof URLSearchParams=="function"?new URLSearchParams(globalThis.location?.search??"").get(e):null}catch{return null}}var fl=1.25,Ro=[2.5,5],ml={footprint:1,fadePx:[2,4],frameMinPx:0,barPx:[0,0],tent:!0};function hl(){let t=globalThis.__canalRecallWindowSdfBand??st("windowSdfBand");return!(t===!1||t==="0"||t==="false"||t==="off")}var vt=(e,t)=>{if(e==null)return null;let n=e.split(",").map(Number);return n.length===t&&n.every(r=>Number.isFinite(r)&&r>=0)?n:null};function pl(){let e=ml,t=vt(st("windowSdfFoot"),1)?.[0]??e.footprint,n=vt(st("windowSdfFade"),2)??e.fadePx,r=vt(st("windowSdfFrameMin"),1)?.[0]??e.frameMinPx,o=vt(st("windowSdfBar"),2)??e.barPx;return{band:[hl()?1:0,t,n[0],n[1]],shape:[r,o[0],o[1],e.tent?1:0]}}var kn=null;function vo(){let e=`${globalThis.location?.search??""}|${String(globalThis.__canalRecallWindowSdfBand)}`;kn?.key!==e&&(kn={key:e,v:pl()});let t=kn.v;return{windowSdfBand:{value:[...t.band]},windowSdfShape:{value:[...t.shape]}}}var ie=["#6f8796","#2f4350","#1d2a33"],At=e=>N([parseInt(e.slice(1,3),16),parseInt(e.slice(3,5),16),parseInt(e.slice(5,7),16)]),Ao=`
#ifdef CITY_WINDOW_SDF
uniform highp sampler2D windowTable;
// 1 in the game; the A/B probes set 0 to draw the painted cell in the same page and pose (tests/e2e/crisp-textures).
uniform float windowSdfMix;
// Band-limited windows (lane R3-B #231): [on, footprint, fade from px, fade to px], [frame min px, bar fade from px, to px, tent].
// x = 0 is round two's shader exactly (?windowSdfBand=0).
uniform vec4 windowSdfBand;
uniform vec4 windowSdfShape;
// Coverage of [a, b] by a pixel of width fw centred at x (exact for a box pixel; thin bars give their area). Band mode
// with windowSdfShape.w = 1: a tent reaching fw either side instead (a partition of unity at the pixel pitch, so a thin bar's
// summed coverage and its peak stay the same at every sub-pixel phase).
float wsTentCdf(float u) { u = clamp(u, -1.0, 1.0); return u < 0.0 ? 0.5 * (1.0 + u) * (1.0 + u) : 1.0 - 0.5 * (1.0 - u) * (1.0 - u); }
float wsCover(float x, float a, float b, float fw) {
  if (windowSdfBand.x > 0.5 && windowSdfShape.w > 0.5) return max(wsTentCdf((b - x) / fw) - wsTentCdf((a - x) / fw), 0.0);
  return clamp((min(b, x + 0.5 * fw) - max(a, x - 0.5 * fw)) / fw, 0.0, 1.0);
}
// Coverage of the opening [x0, x1] x [y0, top(x)] in canvas px (y up); shape 1 segmental, 2 arch.
float wsOpening(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float shape, float rise) {
  float cx = wsCover(p.x, x0, x1, fw.x);
  if (shape > 1.5) {
    float r = 0.5 * (x1 - x0), cy = y1 - r;
    float below = wsCover(p.y, y0, cy, fw.y);
    float d = length(p - vec2(x0 + r, cy)) - r, fwr = max(0.5 * (fw.x + fw.y), 1e-4);
    float above = p.y > cy ? clamp(0.5 - d / fwr, 0.0, 1.0) : 0.0;
    return max(cx * below, above * wsCover(p.y, cy, y1, fw.y));
  }
  float top = y1;
  if (shape > 0.5) { float s = clamp((p.x - x0) / max(x1 - x0, 1e-4), 0.0, 1.0); top = y1 - rise + 4.0 * rise * s * (1.0 - s); }
  return cx * wsCover(p.y, y0, top, fw.y);
}
float wsBarH(vec2 p, vec2 fw, float x0, float x1, float yc, float hw) { return wsCover(p.x, x0, x1, fw.x) * wsCover(p.y, yc - hw, yc + hw, fw.y); }
float wsBarV(vec2 p, vec2 fw, float y0, float y1, float xc, float hw) { return wsCover(p.y, y0, y1, fw.y) * wsCover(p.x, xc - hw, xc + hw, fw.x); }
// Band mode: a bar's weight as its width on screen (2 hw / fw across it) falls through the bar fade, and its area share
// of the span it crosses (what the glass takes over as it fades).
float wsBarFade(float hw, float fwAcross) { return windowSdfShape.z <= 0.0 ? 1.0 : smoothstep(windowSdfShape.y, windowSdfShape.z, 2.0 * hw / max(fwAcross, 1e-4)); }
void windowSdf(vec2 uv, float layer, float weight, inout vec3 c, inout vec2 m) {
  weight *= windowSdfMix;
  if (weight <= 0.0) return;
  int row = int(layer + 0.5);
  vec4 head = texelFetch(windowTable, ivec2(0, row), 0);
  int count = int(head.x + 0.5);
  if (count <= 0) return;
  bool band = windowSdfBand.x > 0.5;
  vec2 cell = vec2(${cl}, head.y);
  vec2 p = fract(uv) * cell;
  // The pixel's footprint from the continuous uv (fract jumps at the cell seam), in canvas px per framebuffer px.
  vec2 fpx = max(fwidth(uv * cell), vec2(1e-3));
  vec2 fw = fpx * (band ? windowSdfBand.y : ${fl.toFixed(2)});
#ifdef CELL_TAPS
  // The footprint prefilter's taps (roofTier.ts, lane R4-D #246) widen the edge box with the wall under the windows.
  fw *= mix(1.0, cellTapsSdf, cellTapW);
#endif
  vec2 fade = band ? windowSdfBand.zw : vec2(${Ro[0].toFixed(1)}, ${Ro[1].toFixed(1)});
  for (int i = 0; i < ${dl}; i++) {
    if (i >= count) break;
    vec4 r = texelFetch(windowTable, ivec2(1 + 4 * i, row), 0) * vec4(cell.x, cell.x, cell.y, cell.y);
    // Windows never overlap in x: skip any whose opening (plus a footprint) does not hold this pixel.
    if (p.x < r.x - fw.x || p.x > r.y + fw.x || p.y < r.z - fw.y || p.y > r.w + fw.y) continue;
    vec4 t1 = texelFetch(windowTable, ivec2(2 + 4 * i, row), 0);
    vec4 frame = texelFetch(windowTable, ivec2(3 + 4 * i, row), 0);
    vec4 t3 = texelFetch(windowTable, ivec2(4 + 4 * i, row), 0);
    float shape = t1.x, muntin = t1.y, ix = t1.z * cell.x, iy = t1.w * cell.y, rise = t3.x * cell.y, lift = t3.y;
    // Small windows go back to the painted (mip-filtered) cell: a box-filtered grid of 2-4 px openings beats against
    // the pixel grid as the camera moves (S3 still pan, DPR 2 and the phone), where the trilinear texel does not.
    // Band mode measures the opening in true pixels (the footprint widens the box, not the size test).
    vec2 fs = band ? fpx : fw;
    float sizePx = min((r.y - r.x) / fs.x, (r.w - r.z) / fs.y);
    float wk = weight * smoothstep(fade.x, fade.y, sizePx);
    if (wk <= 0.0) continue;
    float outer = wsOpening(p, fw, r.x, r.y, r.z, r.w, shape, rise);
    if (outer <= 0.0) continue;
    // Band mode: the frame ring at least frameMinPx wide on screen (widened into the glass, the outline stays), drawn
    // at the contrast k that keeps its integrated tone: true ring area over the drawn ring's.
    float k = 1.0, ixd = ix, iyd = iy;
    if (band) {
      ixd = min(max(ix, windowSdfShape.x * fpx.x), 0.35 * (r.y - r.x));
      iyd = min(max(iy, windowSdfShape.x * fpx.y), 0.35 * (r.w - r.z));
      float W = r.y - r.x, H = r.w - r.z;
      float trueRing = W * H - max(W - 2.0 * ix, 0.0) * max(H - 2.0 * iy, 0.0);
      float drawnRing = W * H - max(W - 2.0 * ixd, 0.0) * max(H - 2.0 * iyd, 0.0);
      k = drawnRing > 0.0 ? clamp(trueRing / drawnRing, 0.0, 1.0) : 1.0;
    }
    float px0 = r.x + ixd, px1 = r.y - ixd, py0 = r.z + iyd, py1 = r.w - iyd;
    float paneRise = shape > 0.5 && shape < 1.5 ? rise : 0.0;
    float pane = wsOpening(p, fw, px0, px1, py0, py1, shape, paneRise);
    // Muntins, the painter's bars (bayTextures.ts windowAt), positioned on the opening's height h from its top. In band
    // mode each bar fades out by its width on screen and its lost area goes into the glass mean (barMean).
    float h = r.w - r.z, top = r.w, xm = 0.5 * (r.x + r.y), bars = 0.0, barMean = 0.0;
    float bh = 1.0, bv = 1.0;
    float hp = max(py1 - py0, 1e-3), wp = max(px1 - px0, 1e-3);
    if (muntin > 0.5 && muntin < 1.5) {
      if (band) { bh = wsBarFade(2.0, fpx.y); barMean = (1.0 - bh) * 4.0 / hp; }
      bars = bh * wsBarH(p, fw, px0, px1, top - 0.29 * h, 2.0);
    } else if (muntin < 2.5 && muntin > 1.5) {
      if (band) { bh = wsBarFade(2.0, fpx.y); bv = wsBarFade(2.0, fpx.x); barMean = (1.0 - bh) * 4.0 / hp + (1.0 - bv) * 4.0 / wp; }
      bars = max(bh * wsBarH(p, fw, px0, px1, top - 0.27 * h, 2.0), bv * wsBarV(p, fw, py0, py1, xm, 2.0));
    } else if (muntin < 3.5 && muntin > 2.5) {
      if (band) { bh = wsBarFade(4.0, fpx.y); bv = wsBarFade(4.0, fpx.x); barMean = (1.0 - bh) * 8.0 / hp + (1.0 - bv) * 8.0 / wp; }
      bars = max(bh * wsBarH(p, fw, px0, px1, top - 0.42 * h - 4.0, 4.0), bv * wsBarV(p, fw, py0, py1, xm, 4.0));
    } else if (muntin < 4.5 && muntin > 3.5) {
      float bh3 = 1.0, bh15 = 1.0, bv15 = 1.0;
      if (band) { bh3 = wsBarFade(3.0, fpx.y); bh15 = wsBarFade(1.5, fpx.y); bv15 = wsBarFade(1.5, fpx.x); barMean = ((1.0 - bh3) * 6.0 + (1.0 - bh15) * 6.0) / hp + (1.0 - bv15) * 6.0 / wp; }
      bars = max(bh3 * wsBarH(p, fw, px0, px1, top - 0.5 * h, 3.0), bh15 * max(wsBarH(p, fw, px0, px1, top - 0.25 * h, 1.5), wsBarH(p, fw, px0, px1, top - 0.75 * h, 1.5)));
      float third = (px1 - px0) / 3.0;
      bars = max(bars, bv15 * max(wsBarV(p, fw, py0, py1, px0 + third, 1.5), wsBarV(p, fw, py0, py1, px0 + 2.0 * third, 1.5)));
    } else if (muntin > 4.5) {
      if (band) { bv = wsBarFade(3.0, fpx.x); barMean = (1.0 - bv) * 18.0 / wp; }
      float quarter = (px1 - px0) / 4.0;
      bars = bv * max(wsBarV(p, fw, py0, py1, px0 + quarter, 3.0), max(wsBarV(p, fw, py0, py1, px0 + 2.0 * quarter, 3.0), wsBarV(p, fw, py0, py1, px0 + 3.0 * quarter, 3.0)));
    }
    float glass = pane * (1.0 - bars);
    // The glazing gradient down the opening, then the atlas's calm lift of dark texels (paintLookAtlas.ts).
    float g = clamp((top - p.y) / max(h, 1e-3), 0.0, 1.0);
    vec3 gc = g < 0.55 ? mix(${At(ie[0])}, ${At(ie[1])}, g / 0.55) : mix(${At(ie[1])}, ${At(ie[2])}, (g - 0.55) / 0.45);
    float lum = (gc.r + gc.g + gc.b) / 3.0;
    if (lum < ${(90/255).toFixed(5)}) gc += (vec3(${(150/255).toFixed(5)}) - gc) * lift * (1.0 - lum / ${(90/255).toFixed(5)});
    if (band) {
      // The glass takes the faded bars' mean; the drawn ring is frame over that glass at contrast k.
      vec3 gm = mix(gc, frame.rgb, clamp(barMean, 0.0, 1.0));
      float mf = frame.a * clamp(barMean, 0.0, 1.0);
      c = mix(c, mix(gm, frame.rgb, k), outer * wk); m = mix(m, vec2(0.0, mix(mf, frame.a, k)), outer * wk);
      c = mix(c, mix(gm, frame.rgb, bars), pane * wk); m = mix(m, vec2(0.0, mix(mf, frame.a, bars)), pane * wk);
      continue;
    }
    c = mix(c, frame.rgb, outer * wk); m = mix(m, vec2(0.0, frame.a), outer * wk);
    c = mix(c, gc, glass * wk); m = mix(m, vec2(0.0), glass * wk);
  }
}
#endif`;var yl=["default","osm","3dbag","ahn","pdok-ortho","vision-judge","bag","monument-text","streetlevel-measured","reviewed"],ph=new Map(yl.map((e,t)=>[e,t]));var I=["reviewed","default"],Mh={plotWidthM:["bag","3dbag","streetlevel-measured",...I],depthM:["bag","3dbag",...I],eavesHeightM:["ahn","3dbag","streetlevel-measured",...I],ridgeHeightM:["ahn","3dbag","streetlevel-measured",...I],ridgeSagM:["ahn","streetlevel-measured",...I],storeys:["3dbag","osm","monument-text","streetlevel-measured",...I],storeyHeights:["streetlevel-measured",...I],hasSouterrain:["osm","monument-text","streetlevel-measured",...I],hasBelEtage:["osm","monument-text","streetlevel-measured",...I],gable:["monument-text","streetlevel-measured",...I],gableOrnament:["monument-text","streetlevel-measured",...I],corniceType:["monument-text","streetlevel-measured",...I],dressings:["monument-text","streetlevel-measured",...I],windowType:["monument-text","streetlevel-measured",...I],puiType:["monument-text","streetlevel-measured",...I],hoistBeam:["monument-text","streetlevel-measured",...I],bays:["monument-text","streetlevel-measured",...I],bayOffsetsM:["streetlevel-measured",...I],doorPositionM:["streetlevel-measured",...I],hoistBeamOffsetM:["streetlevel-measured",...I],leanDeg:["streetlevel-measured",...I],brick:["streetlevel-measured",...I]};var jh=Object.freeze({shell:"3",roof:"11",frontage:"4",opening:"20",glazedBay:"1",facadeDetail:"11",ornament:"2",dormer:"8",nativeAperture:"1",cornice:"6",crown:"5",entrance:"9",hoist:"1"});var Ap={jamb:.32,out:2*W,entH:.42,maxTympanumH:1.4};var Sl=.012,_p=W-Sl,$p=2*W;var Cp={postW:.14,postOut:3*W,railH:.12,railOut:2*W,maxSegM:9};var Rl={postW:.1,postOut:3*W,railH:.1,railOut:2*W,maxSegM:9};var Fp={back:W,out:2*W,minH:.15},Lp={...Rl,postOut:4*W,railOut:3*W};var kl={from:.15,to:.92,joint:.06,back:W,out:2*W,minW:.4};var Ep={post:.24,postOut:4*W,sillH:.12,sillOut:.15,headGap:.06,maxSegM:9};var Tp={bayOut:.45,flushOut:2*W,post:.18,slabH:.18,transomH:.1,slabOverhang:.18,maxSegM:9,postOut:2*W,slabOut:4*W};var vn={horizontalBars:[.25,.5,.75],horizontalBarWidthsM:[.03,.06,.03],mullionWidthM:.03},wg={sash:{verticalBars:[.5],horizontalBars:[.55]},"two-light":{verticalBars:[.5],horizontalBars:[.8]},"sash-small-panes":{verticalBars:[1/3,2/3],horizontalBars:[.25,.5,.75]},cross:{verticalBars:[.5],horizontalBars:[.36]},plain:{},arched:{verticalBars:[.5],horizontalBars:[.55]},shop:{},ladder:{horizontalBars:[.2,.4,.6,.8]},"sash-6-over-6":{verticalBars:[1/3,2/3],...vn},"sash-8-over-8":{verticalBars:[.25,.5,.75],...vn},"sash-4-over-4":{verticalBars:[.5],...vn},"sash-1-over-1":{horizontalBars:[.5],horizontalBarWidthsM:[.06]},"sash-9-over-9":{verticalBars:[1/3,2/3],horizontalBars:[1/6,1/3,.5,2/3,5/6],horizontalBarWidthsM:[.03,.03,.06,.03,.03],mullionWidthM:.03},"six-pane":{verticalBars:[.5],horizontalBars:[1/3,2/3],mullionWidthM:.045},"t-window":{horizontalBars:[.76],horizontalBarWidthsM:[.07],diagonalBars:[[[.5,.05],[.5,.73]]]},"small-over-one":{verticalBars:[.5],horizontalBars:[.62,.81],horizontalBarWidthsM:[.06,.03],mullionWidthM:.045,diagonalBars:[[[1/3,.65],[1/3,.95]],[[2/3,.65],[2/3,.95]]]},"cross-transom":{verticalBars:[.5],horizontalBars:[.6],horizontalBarWidthsM:[.07],diagonalBars:[[[.25,.05],[.25,.95]],[[.75,.05],[.75,.95]],[[.05,.3],[.95,.3]],[[.05,.8],[.95,.8]]]},"casement-toplight":{verticalBars:[.5],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05},"casement-transom":{horizontalBars:[.8],horizontalBarWidthsM:[.05]},"casement-gridded-toplight":{verticalBars:[.5],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05,diagonalBars:[[[.25,.81],[.25,.95]],[[.75,.81],[.75,.95]]]},"casement-triple":{verticalBars:[.27,.73],mullionWidthM:.05},"casement-toplight-double":{verticalBars:[.25,.5,.75],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05},"casement-gridded-toplight-double":{verticalBars:[.25,.5,.75],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05,diagonalBars:[.125,.375,.625,.875].map(e=>[[e,.81],[e,.95]])},"casement-pair":{verticalBars:[.5],mullionWidthM:.05},"casement-small-panes":{verticalBars:[.25,.5,.75],horizontalBars:[.36,.8],horizontalBarWidthsM:[.03,.05],mullionWidthM:.05},"casement-sidelights-toplight":{verticalBars:[.14,.86],horizontalBars:[.86],horizontalBarWidthsM:[.035],mullionWidthM:.035}};var Fo=["spout","neck","raised-neck","bell","step","point","cornice","flat","shouldered"];var Lo=["slate","black-tile","red-tile","bitumen","zinc","copper"];var An=64;var uy=[...Lo,"flat-bitumen","unknown"];var Eo={canal:2.5,c19:2.2,school:1.6,postwar:1.8,modern:2.1,tower:1.5},m=(e,t,n,r,o)=>({name:e,kind:t,byte:n,...r!==void 0?{bit:r,width:o}:{}}),_n=[m("wall","rgb",0),m("wallMaterial","bits",3,0,4),m("wallSrc","bits",3,4,2),m("lifted","bits",3,6,1),m("frame","rgb",4),m("frameSrc","bits",7,0,2),m("glassTone","bits",7,2,3),m("style","bits",7,5,3),m("wallHcm","u16",8),m("plinthDm","u8",10),m("seed","u8",11),m("roof","rgb",12),m("roofMaterial","bits",15,0,4),m("roofSrc","bits",15,4,2),m("lid","bits",15,6,1),m("storeys","u8",16),m("groundDm","u8",17),m("upperDm","u8",18),m("atticDm","u8",19),m("baysGround","u8",20),m("baysUpper","u8",21),m("baysAttic","u8",22),m("doorBay","u8",23),m("windowKind","u8",24),m("windowHead","bits",25,0,3),m("archRing","bits",25,3,2),m("keystone","bits",25,5,1),m("tympanum","bits",25,6,2),m("windowShare","u8",26),m("windowHeightQ","u8",27),m("cornice","bits",28,0,3),m("corniceDepthDm","bits",28,3,3),m("hoist","bits",28,6,1),m("shutters","bits",28,7,1),m("basement","bits",29,0,2),m("souterrain","bits",29,2,1),m("stoop","bits",29,3,1),m("balconies","bits",29,4,1),m("bayWindow","bits",29,5,1),m("tallGround","bits",29,6,1),m("dormers","bits",29,7,1),m("statedMask","u8",30),m("mirrored","bits",31,0,1),m("shareQ","bits",31,1,7),m("accent","rgb",32),m("bands","bits",35,0,3),m("bandLines","bits",35,3,3),m("sills","bits",35,6,1),m("quoins","bits",35,7,1),m("spekSpacing","u8",36),m("spekCourses","u8",37),m("surround","bits",38,0,3),m("archRingColour","bits",38,3,2),m("quoinsKind","bits",38,5,2),m("bandSillCm","u8",39),m("bandHeadCm","u8",40),m("bandTransomAt","u8",41),m("band","rgb",42),m("bandsSrc","bits",45,0,2),m("surroundSrc","bits",45,2,2),m("keystoneSrc","bits",45,4,2),m("quoinsSrc","bits",45,6,2),m("windowRevealCm","u8",46),m("doorRevealCm","u8",47),m("groundKind","bits",48,0,4),m("groundSrc","bits",48,4,2),m("awning","bits",48,6,1),m("stallriserOn","bits",48,7,1),m("entrance","bits",49,0,3),m("glazing","bits",49,3,2),m("stallriser","bits",49,5,2),m("fasciaOn","bits",49,7,1),m("fascia","rgb",50),m("shopPaint","rgb",53),m("displayWindows","u8",56),m("fasciaHeightDm","u8",57),m("stallriserDm","u8",58),m("shopStoreys2","bits",59,0,1),m("souterrainUnderStoop","bits",59,1,1),m("ribbonStorey1","bits",59,2,1),m("door","rgb",60)],cy=new Map(_n.map(e=>[e.name,e]));var S=e=>Number.isInteger(e)?e.toFixed(1):String(e),$t=e=>`vec3(${[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(5)).join(", ")})`;function Al(){let e=t=>`((frT${t>>4}[${t>>2&3}] >> ${(t&3)*8}u) & 255u)`;return _n.map(t=>t.kind==="rgb"?`vec3 fr_${t.name}() { return vec3(float(${e(t.byte)}), float(${e(t.byte+1)}), float(${e(t.byte+2)})) / 255.0; }`:t.kind==="u16"?`float fr_${t.name}() { return float(${e(t.byte)} | (${e(t.byte+1)} << 8u)); }`:t.kind==="u8"?`float fr_${t.name}() { return float(${e(t.byte)}); }`:`float fr_${t.name}() { return float((${e(t.byte)} >> ${t.bit}u) & ${(1<<t.width)-1}u); }`).join(`
`)}var _l=`float frPitch(float style) { ${rt.map((e,t)=>`if (style < ${S(t+.5)}) return ${S(Eo[e])};`).join(" ")} return 2.0; }`,$l=1;var le=.0625,Ge=.22,Ue=.012,Do=1.35,Cl=.14,To=Ue/le+Ue/Ge-Ue/le*(Ue/Ge),Fl=To*Do+(1-To),Oo=[1,0,.35,0,0,0,0],Ll=.6,$n=.125,Io=.22,Po=[.55,.7],El=.5,Ce=[[1,2,0,0,0],[3,4,0,0,0],[2,2,0,0,0],[1,1,0,0,0],[2,1,0,0,0],[1,1,0,0,0],[2,1,0,0,0],[1,5,0,0,0],[3,4,0,0,0],[4,4,0,0,0],[3,6,0,0,0],[2,3,0,0,0],[2,1,1,1,.3],[1,1,4,1,.3],[2,1,2,1,.3],[2,1,1,1,.25],[2,1,2,1,.25],[2,1,4,2,.3],[3,1,3,1,.25],[2,1,2,1,.25],[2,1,6,2,.3],[2,1,0,0,0],[2,4,0,0,0],[3,1,1,1,.25]],Ct=.04,Tl=.45,Ft=[0,.25,.4,.55,.5],Ol=e=>e.map(t=>`vec4(${t.map(S).join(", ")})`).join(", "),Il=`
const vec4 FR_PANES[${Ce.length}] = vec4[${Ce.length}](${Ol(Ce.map(e=>e.slice(0,4)))});
const float FR_PANE_TOP[${Ce.length}] = float[${Ce.length}](${Ce.map(e=>S(e[4])).join(", ")});
// Bars dividing [a, b] into n parts (n - 1 bars of FR_BAR), box-filtered; their area share once a part is under a pixel.
float frBars(float x, float a, float b, float n, float fw) {
  if (n < 1.5) return 0.0;
  float part = (b - a) / n, t = (x - a) / part, d = abs(t - floor(t + 0.5)) * part;
  if (t < 0.5 || t > n - 0.5) return 0.0;
  float c = clamp(0.5 + (${S(Ct/2)} - d) / fw, 0.0, 1.0);
  return mix(c, ${S(Ct)} / part, smoothstep(0.5 * part, part, fw));
}
// Glazing bars of a window kind over the pane [x0, x1] x [y0, y1]; a transom bar under the toplight.
float frGlazing(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float kind) {
  int k = int(clamp(kind, 0.0, ${S(Ce.length-1)}) + 0.5);
  vec4 g = FR_PANES[k]; float top = FR_PANE_TOP[k];
  float split = top > 0.0 ? y1 - (y1 - y0) * top : y1;
  float c;
  if (p.y < split) c = max(frBars(p.x, x0, x1, g.x, fw.x), frBars(p.y, y0, split, g.y, fw.y));
  else c = max(frBars(p.x, x0, x1, g.z, fw.x), frBars(p.y, split, y1, g.w, fw.y));
  if (top > 0.0) c = max(c, frCover(p.y, split - ${S(Ct/2)}, split + ${S(Ct/2)}, fw.y));
  return c;
}
// The reveal's shadow on the glass: a strip along the head and the left jamb as deep as the reveal (sun from the upper left).
float frReveal(vec2 p, vec2 fw, float x0, float y1, float depth) {
  return max(frCover(p.x, x0, x0 + depth, fw.x), frCover(p.y, y1 - depth, y1, fw.y)) * ${S(Tl)};
}
float frHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Brick coursing, mean 1 over the wall; it fades to its mean as a course falls under about two pixels. Brick patches
// (two bricks x two courses) carry the brick's texture further out (FR_MOTTLE, S6c).
float frBrick(vec2 w, vec2 fw, float material, float contrast) {
  float amp = material < 0.5 ? ${S(Oo[0])} : (material > 1.5 && material < 2.5 ? ${S(Oo[2])} : 0.0);
  if (amp <= 0.0) return 1.0;
  float prow = floor(w.y / ${S($n)}), pcol = floor((w.x + mod(prow, 2.0) * ${S(.5*Io)}) / ${S(Io)});
  float brickPatch = 1.0 + amp * contrast * ${S(Ll)} * (frHash(vec2(prow * 7.0 + 3.0, pcol * 3.0 + 11.0)) - 0.5)
    * (1.0 - smoothstep(${S(.3*$n)}, ${S(.5*$n)}, max(fw.x, fw.y)));
  amp *= contrast * (1.0 - smoothstep(${S(.25*le)}, ${S(.6*le)}, max(fw.x, fw.y)));
  if (amp <= 0.0) return brickPatch;
  float row = floor(w.y / ${S(le)}), yy = w.y - row * ${S(le)};
  float x = w.x + mod(row, 2.0) * ${S(.5*Ge)}, col = floor(x / ${S(Ge)}), xx = x - col * ${S(Ge)};
  float joint = max(1.0 - frCover(yy, ${S(Ue)}, ${S(le)}, fw.y), 1.0 - frCover(xx, ${S(Ue)}, ${S(Ge)}, fw.x));
  float tone = 1.0 + (frHash(vec2(row, col)) - 0.5) * ${S(Cl)};
  return brickPatch * (1.0 + amp * (mix(tone, ${S(Do)}, joint) / ${S(Fl)} - 1.0));
}
// Speklagen: spekCourses stone courses every spekSpacing + spekCourses courses, averaged when under a pixel.
float frSpek(float y, vec2 fw) {
  float s = fr_spekSpacing(), n = fr_spekCourses();
  if (s < 0.5 || n < 0.5) return 0.0;
  float per = (s + n) * ${S(le)}, h = n * ${S(le)};
  return mix(frCover(mod(y, per), 0.0, h, fw.y), h / per, smoothstep(0.5 * per, per, fw.y));
}
// Band lines of a storey: bandLines (sill 1, transom 2, head 4) when stated, else by the band kind.
float frBandLines(float sv, float sh, float y0, float y1, float storey, vec2 fw) {
  float b = fr_bands();
  if (b < 0.5 || (b > 4.5 && b < 5.5)) return 0.0;
  float l = fr_bandLines();
  // Unstated lines: a storey band (storey, both, courses, painted) is the string course at each upper floor.
  bool floorLine = l < 0.5 && (b < 1.5 || (b > 2.5 && b < 4.5) || b > 5.5);
  bool sill = l > 0.5 && mod(l, 2.0) > 0.5;
  bool transom = l > 0.5 && mod(floor(l / 2.0), 2.0) > 0.5;
  bool head = l > 0.5 ? l > 3.5 : (b > 1.5 && b < 4.5);
  float hs = fr_bandSillCm() * 0.01, hh = fr_bandHeadCm() * 0.01, c = 0.0;
  if (sill && storey > 0.5) c = max(c, frCover(sv, y0 - hs, y0, fw.y));
  if (floorLine && storey > 0.5) c = max(c, frCover(sv, 0.0, hs, fw.y));
  if (head) c = max(c, frCover(sv, y1, y1 + hh, fw.y));
  if (transom) { float t = y0 + (y1 - y0) * fr_bandTransomAt() / 255.0; c = max(c, frCover(sv, t - 0.04, t + 0.04, fw.y)); }
  return c;
}
// The window's stone (WINDOW_SURROUNDS: 1 stone-lintel, 2 full-frame, 3 keystone, 4 sill, 5 eared-keystone; sills, keystone).
float frSurround(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float head, float rise) {
  float s = fr_surround(), c = 0.0;
  if (s > 0.5 && s < 1.5) c = max(c, frCover(p.x, x0 - 0.08, x1 + 0.08, fw.x) * frCover(p.y, y1, y1 + 0.16, fw.y));
  if ((s > 1.5 && s < 2.5) || s > 4.5) c = max(c, frOpening(p, fw, x0 - 0.09, x1 + 0.09, y0 - 0.09, y1 + 0.09, head, rise) - frOpening(p, fw, x0, x1, y0, y1, head, rise));
  if (fr_sills() > 0.5 || (s > 3.5 && s < 4.5)) c = max(c, frCover(p.x, x0 - 0.06, x1 + 0.06, fw.x) * frCover(p.y, y0 - 0.08, y0, fw.y));
  if (fr_keystone() > 0.5 || (s > 2.5 && s < 3.5) || s > 4.5) { float xc = 0.5 * (x0 + x1); c = max(c, frCover(p.x, xc - 0.09, xc + 0.09, fw.x) * frCover(p.y, y1 - 0.02, y1 + 0.2, fw.y)); }
  return c;
}
// The eaves cornice band: CORNICES height under the wall top, a shadow line under it.
float frCornice(float y, vec2 fw) {
  int k = int(fr_cornice() + 0.5);
  float h = k == 1 ? ${S(Ft[1])} : k == 2 ? ${S(Ft[2])} : k == 3 ? ${S(Ft[3])} : k == 4 ? ${S(Ft[4])} : 0.0;
  if (h <= 0.0) return 0.0;
  float top = fr_wallHcm() * 0.01;
  return frCover(y, top - h, top, fw.y);
}
// Quoins: stones 0.25 m high at both ends of a front, alternately 0.45 and 0.3 m deep into the wall.
float frQuoin(vec2 w, float len, vec2 fw) {
  float k = floor(w.y / 0.25), d = mod(k, 2.0) < 0.5 ? 0.45 : 0.3;
  float joint = frCover(w.y - k * 0.25, 0.015, 0.25, fw.y);
  return max(frCover(w.x, 0.0, d, fw.x), frCover(w.x, len - d, len, fw.x)) * joint;
}
`,Bo=`
attribute vec3 wall;
attribute float rec;
attribute float wallKind;
uniform float wallUnit;
varying vec3 vWall;
flat varying float vRec;
flat varying float vWallKind;
`,No=`
vWall = wall * wallUnit; vRec = rec; vWallKind = wallKind;
`,Wo=`
precision highp usampler2D;
uniform usampler2D facadeRecords;
uniform float recBase;
uniform vec4 facadeKnobs;
varying vec3 vWall;
flat varying float vRec;
flat varying float vWallKind;
uvec4 frT0, frT1, frT2, frT3;
void frFetch(float rec) {
  int r = int(rec + 0.5);
  ivec2 at = ivec2((r % ${An}) * 4, int(recBase + 0.5) + r / ${An});
  frT0 = texelFetch(facadeRecords, at, 0); frT1 = texelFetch(facadeRecords, at + ivec2(1, 0), 0);
  frT2 = texelFetch(facadeRecords, at + ivec2(2, 0), 0); frT3 = texelFetch(facadeRecords, at + ivec2(3, 0), 0);
}
${Al()}
${_l}
// Coverage of [a, b] by a box pixel of width fw centred at x (windowSdf.ts wsCover, box mode).
float frCover(float x, float a, float b, float fw) { return clamp((min(b, x + 0.5 * fw) - max(a, x - 0.5 * fw)) / fw, 0.0, 1.0); }
// Coverage of an opening [x0, x1] x [y0, top(x)]; head 1 segmental (rise), 2 round.
float frOpening(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float head, float rise) {
  float cx = frCover(p.x, x0, x1, fw.x);
  if (head > 1.5 && head < 2.5) {
    float r = 0.5 * (x1 - x0), cy = y1 - r;
    float below = frCover(p.y, y0, cy, fw.y);
    float d = length(p - vec2(x0 + r, cy)) - r, fwr = max(0.5 * (fw.x + fw.y), 1e-4);
    float above = p.y > cy ? clamp(0.5 - d / fwr, 0.0, 1.0) : 0.0;
    return max(cx * below, above * frCover(p.y, cy, y1, fw.y));
  }
  float top = y1;
  if (head > 0.5 && head < 1.5) { float s = clamp((p.x - x0) / max(x1 - x0, 1e-4), 0.0, 1.0); top = y1 - rise + 4.0 * rise * s * (1.0 - s); }
  return cx * frCover(p.y, y0, top, fw.y);
}
vec3 frGlass(float g) {
  return g < 0.55 ? mix(${$t(ie[0])}, ${$t(ie[1])}, g / 0.55) : mix(${$t(ie[1])}, ${$t(ie[2])}, (g - 0.55) / 0.45);
}
${Il}
vec3 facadeRecordColour(out vec2 m) {
  frFetch(vRec);
  vec2 w = vWall.xy;
  vec2 fw = max(fwidth(w), vec2(1e-4));
  float kind = vWallKind - 8.0 * step(7.5, vWallKind);
  bool front = kind < 0.5;
  m = vec2(1.0, 0.0);
  if (kind > 6.5) { m = vec2(0.0); return fr_roof(); }
  // The wall: the record colour at the atlas wall's mean (lookParity), brick coursing around it, speklagen over it.
  vec3 wl = pow(fr_wall(), vec3(2.2));
  float paleK = mix(1.0, ${S(El)}, smoothstep(${S(Po[0])}, ${S(Po[1])}, pow(dot(wl, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 3.0)));
  vec3 wallC = fr_wall() * ${S($l)} * frBrick(w, fw, fr_wallMaterial(), facadeKnobs.x * paleK);
  float spek = frSpek(w.y, fw);
  vec3 bandC = fr_band();
  wallC = mix(wallC, bandC, spek); m.r = 1.0 - spek;
  if (kind > 2.5 && kind < 5.5 || kind > 5.5) return wallC;      // party wall, exposed strip, chamfer, crown field: blank
  float plinth = fr_plinthDm() * 0.1, groundH = max(fr_groundDm() * 0.1, 0.5), upperH = max(fr_upperDm() * 0.1, 0.5);
  float atticH = fr_atticDm() * 0.1, storeys = max(fr_storeys(), 1.0);
  float v = w.y - plinth;
  if (v < 0.0 || w.y > fr_wallHcm() * 0.01) return wallC;          // plinth band; the crown above the eaves
  // The eaves cornice as a band under the wall top (S6b; the projecting ledge is S7's crown instance).
  float corn = front ? frCornice(w.y, fw) : 0.0;
  if (corn > 0.0) { wallC = mix(wallC, fr_accent(), corn); m.r *= 1.0 - corn; if (corn > 0.999) return wallC; }
  float storey, sv, sh;
  if (v < groundH) { storey = 0.0; sh = groundH; sv = v; }
  else {
    float u = (v - groundH) / upperH; storey = 1.0 + floor(u); sh = upperH; sv = (u - floor(u)) * upperH;
    if (atticH > 0.0 && storey >= storeys - 1.0) { storey = storeys - 1.0; sh = atticH; sv = v - groundH - (storeys - 2.0) * upperH; }
  }
  if (storey > storeys - 0.5) return wallC;
  float len = max(vWall.z, 1e-3), pitch = frPitch(fr_style());
  float bays = front ? (storey < 0.5 ? fr_baysGround() : (atticH > 0.0 && storey > storeys - 1.5 && fr_baysAttic() > 0.0 ? fr_baysAttic() : fr_baysUpper())) : 0.0;
  if (bays < 0.5) bays = max(1.0, floor(len / pitch + 0.5));
  float bw = len / bays, bay = floor(w.x / bw), bx = w.x - bay * bw;
  vec3 accentC = fr_accent();
  // Quoins: alternating stones at both ends of a front (stated only).
  if (front && fr_quoins() > 0.5) { float q = frQuoin(w, len, fw); wallC = mix(wallC, accentC, q); m.r *= 1.0 - q; }
  // The door: a front's ground storey, in doorBay (254: the bay nearest the centre; 255 none).
  float doorBay = fr_doorBay(), door = doorBay > 253.5 && doorBay < 254.5 ? floor((bays - 1.0) * 0.5) : doorBay;
  vec2 p = vec2(bx, sv);
  // A shop ground storey (groundKind shop / pui-glazed): stallriser, display glass and fascia across the front (S6b
  // generic; F2 replaces this with the measured pui).
  float gk = fr_groundKind();
  if (front && storey < 0.5 && (abs(gk - 1.0) < 0.5 || abs(gk - 6.0) < 0.5) && !(abs(bay - door) < 0.5 && doorBay < 254.5)) {
    float riser = fr_stallriserOn() > 0.5 || gk < 1.5 ? fr_stallriserDm() * 0.1 : 0.0, fascia = fr_fasciaOn() > 0.5 || gk < 1.5 ? max(fr_fasciaHeightDm() * 0.1, 0.3) : 0.0;
    float top = sh - fascia;
    float fasc = frCover(sv, top, sh, fw.y), glass = frOpening(p, fw, 0.08, bw - 0.08, riser, top - 0.08, 0.0, 0.0);
    vec3 c = mix(wallC, fr_shopPaint(), max(fasc, frCover(sv, 0.0, riser, fw.y)));
    c = mix(c, fr_fascia(), fasc);
    c = mix(c, frGlass(clamp((top - sv) / max(top - riser, 0.1), 0.0, 1.0)), glass);
    m = vec2(m.r * (1.0 - max(glass, max(fasc, frCover(sv, 0.0, riser, fw.y)))), 0.0);
    return c;
  }
  float share = fr_windowShare() / 255.0, winH = fr_windowHeightQ() / 255.0;
  vec3 frame = fr_frame();
  if (front && storey < 0.5 && abs(bay - door) < 0.5 && doorBay < 254.5) {
    float dw = min(1.2, bw * 0.7), x0 = 0.5 * (bw - dw), dh = min(sh * 0.85, 2.6);
    float o = frOpening(p, fw, x0, x0 + dw, 0.0, dh, 0.0, 0.0), leaf = frOpening(p, fw, x0 + 0.06, x0 + dw - 0.06, 0.0, dh - 0.06, 0.0, 0.0);
    vec3 c = mix(wallC, frame, o); c = mix(c, fr_door(), leaf);
    m = vec2(m.r * (1.0 - o), 0.0);
    return c;
  }
  // One window per bay, centred: width share x bay, height winH x storey, its top under the storey's head line.
  float ww = clamp(share, 0.15, 0.9) * bw, wh = clamp(winH, 0.2, 0.92) * sh;
  float x0 = 0.5 * (bw - ww), y0 = max(0.25, (sh - wh) * 0.55), y1 = min(sh - 0.1, y0 + wh);
  float head = fr_windowHead(), rise = head > 0.5 && head < 1.5 ? min(0.1 * ww, 0.15) : 0.0;
  if (head > 1.5 && head < 2.5) y1 = max(y1, y0 + 0.5 * ww + 0.2);
  float hd = head > 2.5 ? 0.0 : head;
  // Storey bands at the sill / head lines, then the window's own stone: lintel, frame, sill, keystone.
  float bnd = frBandLines(sv, sh, y0, y1, storey, fw);
  float acc = max(bnd, frSurround(p, fw, x0, x0 + ww, y0, y1, hd, rise));
  wallC = mix(wallC, bnd > 0.0 ? bandC : accentC, acc); m.r *= 1.0 - acc;
  float outer = frOpening(p, fw, x0, x0 + ww, y0, y1, hd, rise);
  if (outer <= 0.0) return wallC;
  float fr = min(0.07, 0.12 * ww);
  float pane = frOpening(p, fw, x0 + fr, x0 + ww - fr, y0 + fr, y1 - fr, hd, rise);
  float g = clamp((y1 - p.y) / max(y1 - y0, 1e-3), 0.0, 1.0);
  vec3 c = mix(wallC, frame, outer);
  vec3 glassC = frGlass(g) * (1.0 - frReveal(p, fw, x0 + fr, y1 - fr, fr_windowRevealCm() * 0.01 * facadeKnobs.y));
  glassC = mix(glassC, frame, frGlazing(p, fw, x0 + fr, x0 + ww - fr, y0 + fr, y1 - fr, fr_windowKind()));
  c = mix(c, glassC, pane);
  m = vec2(m.r * (1.0 - outer), 0.0);
  return c;
}
`;var Ay=[...Fo,"cornice-ledge"];var Dl=["STRS","FOOT","ATTR","STYL","ROOF","GRP ","HIDE","SHEL","SHL1","FREC","CROW"],Oy=Dl.slice(0,7);var Ky=2**-17;var Bl=["kind","index","dup","xyCode","dx","dy","quadZ","quadH","quadU","quadDu","quadV","quadDv","z","u","v","layer","shade","colourSame","colour","bids"],qy=[...Bl,"thinCm","thinClass"];var Ho=.02;var Nl="glassReflect";function Go(e){try{let t=globalThis;if(e===void 0&&typeof t.__canalRecallGlassReflect=="boolean")return t.__canalRecallGlassReflect;let n=e??t.location?.search;return n!==void 0?new URLSearchParams(n).get(Nl)!=="0":t.process?.env?.GLASS_REFLECT!=="0"}catch{return!0}}var Cn="glassFinish",Wl=["reflective"],Uo=e=>typeof e=="string"&&Wl.includes(e),X={f0:.6,metalness:.2,roughness:.12,skyline:.14,street:-.2,glintPeak:3,clouds:.55},je={zenith:gt.zenith,horizon:gt.horizon,facades:"#69635c",street:"#8f887c",sun:"#fff4e2",cloud:"#e9edf0"},Hl=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},Ve=e=>[1,3,5].map(t=>Hl(parseInt(e.slice(t,t+2),16))),ze={zenith:Ve(je.zenith),horizon:Ve(je.horizon),facades:Ve(je.facades),street:Ve(je.street),sun:Ve(je.sun),cloud:Ve(je.cloud)},Gl=e=>.03+.5*e,Ul=e=>2/Math.max(e*e,.001);var Y=e=>Number.isInteger(e)?e.toFixed(1):String(+e.toFixed(6)),Fe=e=>`vec3(${e.map(Y).join(", ")})`,jo=`
vec3 cityGlassEnv(vec3 r) {
  float w = ${Y(Gl(X.roughness))};
  float up = smoothstep(${Y(X.skyline)}, 1.0, r.z);
  float skyK = smoothstep(${Y(X.skyline)} - w, ${Y(X.skyline)} + w, r.z);
  float lowK = smoothstep(${Y(X.street)} - w, ${Y(X.skyline)}, r.z);
  float ck = 3.0 / (max(r.z, 0.0) + 0.3);
  vec2 cp = r.xy * ck;
  float cc = smoothstep(0.45, 0.85, 0.5 + 0.25 * (sin(cp.x * 1.7 + sin(cp.y * 2.3)) + sin(cp.y * 1.3 + sin(cp.x * 2.9 + 1.0))));
  vec3 s = mix(mix(${Fe(ze.horizon)}, ${Fe(ze.zenith)}, up), ${Fe(ze.cloud)}, ${Y(X.clouds)} * (skyK > 0.0 ? cc : 0.0));
  vec3 b = mix(${Fe(ze.street)}, ${Fe(ze.facades)}, lowK);
  return mix(b, s, skyK);
}
vec3 cityGlassReflect(vec3 n, vec3 v, vec3 albedo, out vec3 keep) {
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 r = 2.0 * nv * n - v;
  vec3 sunDir = ${Fe(go)};
  float glint = dot(n, sunDir) > 0.0 ? ${Y(X.glintPeak)} * pow(max(dot(r, sunDir), 0.0), ${Y(Ul(X.roughness))}) : 0.0;
  vec3 f0 = mix(vec3(${Y(X.f0)}), albedo, ${Y(X.metalness)});
  vec3 F = f0 + (max(vec3(${Y(1-X.roughness)}), f0) - f0) * pow(1.0 - nv, 5.0);
  keep = (1.0 - F) * ${Y(1-X.metalness)};
  return F * (cityGlassEnv(r) + glint * ${Fe(ze.sun)});
}`;var jl={legacy:.9,sunny:1},Vl=(e=ge())=>jl[e],ue=Vl(),at=255/Je,zl=255/228,Yl=255/243,Kl=255/246,Et=[{cell:"brick",tileM:J.brick,clampUv:!1,litGain:at*ue,skyTint:!1},{cell:"stucco",tileM:J.stucco,clampUv:!1,litGain:Yl*ue,skyTint:!1},{cell:"stone",tileM:J.stone,clampUv:!1,litGain:zl*ue,skyTint:!1},{cell:"white",tileM:1,clampUv:!1,litGain:1,skyTint:!1},{cell:"door",tileM:J.door,clampUv:!1,litGain:1,skyTint:!1},{cell:"glass",tileM:J.glass,clampUv:!0,litGain:1,skyTint:!0},{cell:"tile",tileM:J.roofTile,clampUv:!1,litGain:at*ue,skyTint:!1},{cell:"slate",tileM:J.slate,clampUv:!1,litGain:at*ue,skyTint:!1},{cell:"flat",tileM:J.bitumen,clampUv:!1,litGain:at*ue,skyTint:!1},{cell:"brick20",tileM:J.brick,clampUv:!1,litGain:at*ue,skyTint:!1},{cell:"whiteStucco",tileM:J.stucco,clampUv:!1,litGain:Kl*ue,skyTint:!1},{cell:"glassTint",tileM:J.glass,clampUv:!0,litGain:1,skyTint:!0}],Lt=Et.length,it=Object.fromEntries(Et.map((e,t)=>[e.cell,t])),Ln=64,ql=Vt.school;function Tn(e,t={}){let n=Zl(e,t);return t.windowGrid&&Xl.has(zt[e])?n+Ln:n}var Xl=new Set(["brick","stucco","stone"]);function Zl(e,t){let n=zt[e],r=t.source==="measured";return n==="glass"&&r?it.glassTint:n==="brick"&&!r&&typeof t.year=="number"&&t.year>=ql?it.brick20:n==="stucco"&&t.white?it.whiteStucco:n==="frame"?it.white:it[n]}function Jl(){return Et.map(e=>[1/e.tileM,e.clampUv?1:0,e.litGain,e.skyTint?1:0])}var Ql=.38,eu=.8,tu=.27,nu=.97,ru=.75,ou=.5,su=.12,au=(e,t)=>(e<45||e>340)&&t>=.2;function qo(e,t,n,r=ge(),o,a=!1,s=!1){if(s&&(e==="brick"||e==="accent")&&!Kt(e,n)&&pr())return br(qo(e,t,n,r,o,a),t);if(Kt(e,n))return ht(e,Vr(e,t,n,r,o),n);let i=A(t),[c,l,d]=O(i);if(e==="slate"&&au(c,l))return ht("roofTile",t);if((e==="brick"||e==="accent")&&a){let u=wo(t);if(u)return u}return(e==="brick"||e==="accent")&&l<su?L(j([c,l,Math.min(fe[1],Math.max(fe[0],.12+d*.9))])):e==="slate"&&d>Ql?L(j([c,Math.min(l,.12),Math.min(.72,d/eu)])):e==="slate"?d<tu?se.slate[1]:se.slate[0]:e==="frame"&&d>=.5&&d<ru?L(i):e==="stone"&&d<ou?L(i):ht(e,t)}function Xo(e,t,n,r=ge(),o,a,s=!1,i=!1){let c=qo(e,t,n,r,o,s,i),[l,d,u]=A(So(e,c,a??null,n,r));return[l,d,u,255]}function iu(e,t,n){switch(t){case"brick":return qr(e,n);case"brick20":return to(e,n);case"stucco":return Qr(e);case"whiteStucco":return no(e);case"stone":return eo(e);case"white":case"frame":return ro(e);case"door":return Jr(e);case"glass":return Xr(e);case"glassTint":return Zr(e);case"tile":return Mt(e,"tile");case"slate":return Mt(e,"slate");case"flat":return Mt(e,"flat")}}function lu(e,t,n){let r=n*n,o=new Uint8Array(r*4*Lt),a=new Uint8Array(r*2*Lt),s=e.createElement("canvas");s.width=s.height=n;let i=s.getContext("2d",{willReadFrequently:!0});return i.imageSmoothingQuality="high",Et.forEach((c,l)=>{i.clearRect(0,0,n,n),i.drawImage(iu(e,c.cell,t),0,0,n,n);let d=i.getImageData(0,0,n,n).data;for(let u=0;u<n;u++)for(let p=0;p<n;p++){let h=((n-1-u)*n+p)*4,g=l*r+u*n+p;o[g*4]=d[h],o[g*4+1]=d[h+1],o[g*4+2]=d[h+2],o[g*4+3]=255,a[g*2]=255,a[g*2+1]=0}}),{colour:o,mask:a}}async function uu(e=document){let t=new Image;t.src=new URL("materials/ambientcg/Bricks057/colour.jpg",e.baseURI).href;try{return await t.decode(),t}catch{return null}}var On=e=>`${e.lit?"lit":"unlit"}|${e.kind}|${e.kind==="slot"?e.uv??"uv":"-"}|${e.highlight?"hl":e.dim?"dim":"-"}|${e.side??0}${e.noFade?"|nofade":""}${e.swap?"|swap":""}${e.cellDebug?`|dbg-${e.cellDebug}`:""}${e.windows?"|wsdf2":""}${e.farWindows&&e.kind==="chunk"?"|fwin":""}${e.lodBias?"|lodb":""}${e.aniso?"|aniso":""}${e.taps?"|taps":""}${Ot(e)?"|frec":""}${Tt(e)?"|grefl":""}`,Tt=e=>!!e.reflect&&e.lit&&e.kind==="slot",Ot=e=>!!e.records&&e.lit&&e.kind==="chunk";function cu(e){let t={CITY_SLOT_COUNT:String(Lt)};return e.kind==="slot"&&(t.CITY_SLOT=""),e.swap&&(t.CITY_SWAP=""),e.cellDebug&&e.kind==="chunk"&&(t.CELL_TIER_PROBE="",t.CELL_DEBUG_RHO="",e.cellDebug==="under"&&(t.CELL_DEBUG_UNDER="")),e.windows&&e.kind==="chunk"&&(t.CELL_TIER_PROBE="",t.CITY_WINDOW_SDF=""),e.farWindows&&e.kind==="chunk"&&(t.FAR_WINDOWS=""),e.lodBias&&e.kind==="chunk"&&(t.CELL_LOD_BIAS=""),e.aniso&&e.kind==="chunk"&&(t.CELL_TIER_ANISO=""),e.taps&&e.kind==="chunk"&&(t.CELL_TAPS=""),Ot(e)&&(t.CITY_FACADE_RECORD=""),Tt(e)&&(t.CITY_GLASS_REFLECT=""),e.lit?(t.CITY_VARIANT_UNIFORMS="",{...t,...tn()}):(e.kind==="slot"&&e.uv==="box"&&(t.CITY_BOX_UV=""),e.highlight?t.CITY_HIGHLIGHT="":e.dim&&(t.CITY_DIM=""),{...t,...tn()})}function Vo(e){return{cityForce:{value:e.highlight?1:e.dim?2:0},cityBoxUv:{value:e.kind==="slot"&&e.uv==="box"?1:0}}}var du=e=>e.lit?`city-look-v4|lit|${e.kind}${e.swap?"|swap":""}${e.cellDebug?`|dbg-${e.cellDebug}`:""}${e.windows?"|wsdf2":""}${e.farWindows&&e.kind==="chunk"?"|fwin":""}${e.lodBias?"|lodb":""}${e.aniso?"|aniso":""}${e.taps?"|taps":""}${Ot(e)?"|frec":""}${Tt(e)?"|grefl":""}`:`city-look-v3|${On({...e,side:0})}`,fu="vec3(1.0, 0.824, 0.122)",zo="vec3(1.0, 0.637, 0.0137)",Yo="vec3(0.035, 0.05, 0.07)",mu=`else {
  vec3 cityGN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec3 cityGV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
  vec3 cityGKeep;
  totalEmissiveRadiance += cityGlassReflect(cityGN, cityGV, diffuseColor.rgb, cityGKeep) * vSlot.w;
  diffuseColor.rgb *= mix(vec3(1.0), cityGKeep, vSlot.w);
}`,hu=1,pu=.2,bu=.75,gu=1.8,Ye=e=>Number.isInteger(e)?e.toFixed(1):String(e),Zo=`
float cityGrain(vec3 cell) {
  float g = clamp(dot(cell, vec3(0.299, 0.587, 0.114)) / ${Ye(Je/255)}, 0.45, 1.1);
  return mix(1.0, g, ${Ye(bu)});
}`,Jo=32,Qo=`
#ifdef CITY_SWAP
attribute float swapSlot;
uniform vec4 citySwapUnder[${Jo/4}];
uniform float cityUnder;
flat varying float vCityUnder;
#endif`,es=`
#ifdef CITY_SWAP
int citySw = int(swapSlot + 0.5) - 1;
vCityUnder = citySw >= 0 ? citySwapUnder[citySw / 4][citySw % 4] : cityUnder;
#endif`,yu=[.5,.59],ts=`
#define BOX_PANE_UV vec2(${yu.map(e=>e.toFixed(2)).join(", ")})
attribute float layer;
attribute vec4 tint;
attribute vec4 accent;
attribute float hidden;
uniform float slotBase;
uniform vec4 slotParams[CITY_SLOT_COUNT];
varying vec2 vFacUv;
flat varying float vLayer;
flat varying vec4 vSlot;
flat varying float vGrid;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_VARIANT_UNIFORMS
uniform float cityForce;
uniform float cityBoxUv;
#endif
${Qo}
${et}`,ns=`
${es}
vTint = tint.rgb; vAccent = accent.rgb;
vHighlight = hlState(hidden);
#ifdef CITY_VARIANT_UNIFORMS
if (cityForce > 0.5) vHighlight = cityForce;
#endif
#ifdef CITY_HIGHLIGHT
vHighlight = 1.0;
#endif
#ifdef CITY_DIM
vHighlight = 2.0;
#endif
vGrid = 0.0;
#ifdef CITY_SLOT
  // WINDOW_GRID_LAYER_FLAG on the slot ordinal: a blank wall painted with the shader window grid (cityWindowGrid).
  vGrid = step(${Ln-.5}, layer);
  int cityS = int(clamp(layer - ${Ln}.0 * vGrid + 0.5, 0.0, float(CITY_SLOT_COUNT - 1)));
  vSlot = slotParams[cityS];
  vLayer = slotBase + float(cityS);
  #if defined(CITY_VARIANT_UNIFORMS)
  if (cityBoxUv > 0.5) {
    vec3 cityN = abs(normal);
    vec3 cityQ = position * length(modelMatrix[0].xyz);
    vec2 cityUv = cityN.y > max(cityN.x, cityN.z) ? cityQ.xz : (cityN.x > cityN.z ? cityQ.zy : cityQ.xy);
    // A pane cell (glass: 0..1 per pane) has no pane to span on box-projected UVs: one flat mid-pane sample, not a
    // gradient repeating every metre inside each modelled window (BOX_PANE_UV).
    vFacUv = vSlot.y > 0.5 ? BOX_PANE_UV : cityUv * vSlot.x;
    vSlot.y = 0.0;
  } else {
    vFacUv = vSlot.y > 0.5 ? uv : uv * vSlot.x;
  }
  #elif defined(CITY_BOX_UV)
    vec3 cityN = abs(normal);
    vec3 cityQ = position * length(modelMatrix[0].xyz);
    vec2 cityUv = cityN.y > max(cityN.x, cityN.z) ? cityQ.xz : (cityN.x > cityN.z ? cityQ.zy : cityQ.xy);
    // A pane cell (glass: 0..1 per pane) has no pane to span on box-projected UVs: one flat mid-pane sample, not a
    // gradient repeating every metre inside each modelled window (BOX_PANE_UV).
    vFacUv = vSlot.y > 0.5 ? BOX_PANE_UV : cityUv * vSlot.x;
    vSlot.y = 0.0;
  #else
    vFacUv = vSlot.y > 0.5 ? uv : uv * vSlot.x;
  #endif
#else
  vSlot = vec4(1.0, 0.0, 1.0, 0.0);
  vLayer = layer;
  vFacUv = uv;
#endif`,rs=`
vFacDist = length((modelViewMatrix * vec4(position, 1.0)).xyz);
if (hidden > 0.5 && hidden < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,os=`
precision highp sampler2DArray;
uniform sampler2DArray cells;
uniform sampler2DArray masks;
uniform float flatColour;
uniform float cityFade;
uniform float wallGain;
${ho}
${po}
${ko}
${Ao}
${oo}
varying vec2 vFacUv;
flat varying float vLayer;
flat varying vec4 vSlot;
flat varying float vGrid;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_SWAP
flat varying float vCityUnder;
#endif
${Zo}
${et}`,ss=`
if (HL_GHOST(vHighlight)) discard;
#ifdef CITY_SWAP
float cityHash = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296)));
if (cityFade < 1.0 && cityHash >= cityFade) discard;
// The complement of a replacement dissolving in over (or out from) this mesh: where it draws, this one does not.
if (cityHash < vCityUnder) discard;
#else
if (cityFade < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= cityFade) discard;
#endif`,as=`
vec2 cityUv = vSlot.y > 0.5 ? clamp(vFacUv, 0.0, 1.0) : vFacUv;
vec3 cityP = vec3(cityUv, vLayer);
vec3 cityC; vec2 cityM;
#ifdef CITY_SLOT
vec4 cityCC = texture(cells, cityP); vec2 cityMM = texture(masks, cityP).rg;
cityC = cityCC.rgb; cityM = vec2(cityMM.r, ${We("cityMM","cityCC")});
if (vGrid > 0.5) cityWindowGrid(vFacUv / vSlot.x, cityC, cityM);
#else
cellTierSample(cityP, vFacDist, cityC, cityM);
#ifdef CITY_WINDOW_SDF
windowSdf(cityUv, vLayer, 1.0 - cellFar, cityC, cityM);
#endif
cityC = roofTierColour(cityC, cityUv, vLayer, vFacDist);
#endif
float cityG = cityGrain(cityC);
cityC *= mix(vec3(1.0), vTint, cityM.r) * mix(vec3(1.0), vAccent, cityM.g);`,Mu=`
uniform mat3 enuFromWorld;
${ts}
varying float vShade;
void main() {
${ns}
#ifdef USE_INSTANCING
  mat4 cityModel = modelMatrix * instanceMatrix;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
#else
  mat4 cityModel = modelMatrix;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
#ifdef CITY_SLOT
  // The city's fixed light (threeBuildingMesh.ts wallShade and the roof formula), from the ENU normal.
  vec3 n = normalize(enuFromWorld * (mat3(cityModel) * normal));
${kt}
  vShade = shade;
#else
  vShade = tint.a;
#endif
${rs}
}`,wu=`
precision highp float;
${os}
varying float vShade;
void main() {
${ss}
${as}
  if (HL_PAINT(vHighlight)) {
    float hlShade = clamp(1.0 - (1.0 - vShade) * ${Ye(gu)}, 0.6, 1.0);
    gl_FragColor = vec4(${fu} * (flatColour > 0.5 ? 1.0 : cityG) * hlShade, 1.0);
    return;
  }
  if (flatColour > 0.5) cityC = vTint;
  cityC = hlDesat(cityC, vHighlight);
  gl_FragColor = vec4(cityC * vShade, 1.0);
#ifdef CELL_DEBUG_RHO
  gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif
}`,xu=`
attribute float hidden;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_VARIANT_UNIFORMS
uniform float cityForce;
uniform float cityBoxUv;
#endif
${Qo}
${et}
${Bo}`,Su=`
${es}
vHighlight = hlState(hidden);
#ifdef CITY_VARIANT_UNIFORMS
if (cityForce > 0.5) vHighlight = cityForce;
#endif
${No}`,Ru=`
uniform float flatColour;
uniform float cityFade;
uniform float wallGain;
${Wo}
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_SWAP
flat varying float vCityUnder;
#endif
${Zo}
${et}`,ku=`
vec3 cityC; vec2 cityM;
cityC = facadeRecordColour(cityM);
float cityG = cityGrain(cityC);`,vu=(e=null)=>({facadeRecords:{value:e},recBase:{value:0},facadeKnobs:{value:[1,1,1,0]},wallUnit:{value:Ho}});function Au(e,t={}){return{cells:t.cells??{value:null},masks:t.masks??{value:null},slotBase:t.slotBase??{value:0},slotParams:t.slotParams??{value:Jl().map(n=>new e.Vector4(...n))},flatColour:t.flatColour??{value:0},cityFade:t.cityFade??{value:1},wallGain:t.wallGain??{value:1},roofLayers:t.roofLayers??{value:fo},roofTier:t.roofTier??{value:mo()},cellTier:t.cellTier??{value:co},enuFromWorld:t.enuFromWorld??{value:new e.Matrix3},citySwapUnder:t.citySwapUnder??{value:new Float32Array(Jo)},cityUnder:t.cityUnder??{value:0},windowTable:t.windowTable??{value:null},windowSdfMix:t.windowSdfMix??{value:1},cellLodBias:t.cellLodBias??{value:0},cellAniso:t.cellAniso??{value:xn(16).cellAniso},cellAnisoRule:t.cellAnisoRule??{value:xn(16).cellAnisoRule},cellTaps:t.cellTaps??{value:wn().cellTaps},cellTapsSdf:t.cellTapsSdf??{value:wn().cellTapsSdf},...vo(),...t.windowSdfBand?{windowSdfBand:t.windowSdfBand}:{},...t.windowSdfShape?{windowSdfShape:t.windowSdfShape}:{}}}var _u={accent:[1,1,1,1],hidden:[0],color:[1,1,1],uv:[0,0],uv1:[0,0],swapSlot:[0]},En="recipeLookShared";function $u(e,t,n){let r=cu(t),o=t.side??e.FrontSide,a,s;if(!t.lit)a=new e.ShaderMaterial({uniforms:n,defines:r,vertexShader:Mu,fragmentShader:wu,side:o});else{a=new e.MeshLambertMaterial({side:o,flatShading:t.kind==="chunk"}),a.defines={...a.defines??{},...r};let i=Ot(t),c=i?{...Vo(t),...vu()}:Vo(t);i&&(s=c);let l=i?xu:ts,d=i?Su:ns,u=Tt(t),p=(i?Ru:os)+(u?jo:""),h=i?ku:as;a.onBeforeCompile=R=>{for(let M of Object.keys(n))R.uniforms[M]=n[M];Object.assign(R.uniforms,c),R.vertexShader=R.vertexShader.replace("#include <common>",`#include <common>${l}`).replace("#include <begin_vertex>",`#include <begin_vertex>${d}`).replace("#include <project_vertex>",`#include <project_vertex>${rs}`),R.fragmentShader=R.fragmentShader.replace("#include <common>",`#include <common>${p}
float cityLuma;`).replace("#include <dithering_fragment>",`#include <dithering_fragment>
#ifdef CELL_DEBUG_RHO
gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${ss}`).replace("#include <map_fragment>",`${h}
#ifdef CITY_SLOT
cityC *= vSlot.z;
#else
cityC *= mix(1.0, wallGain * ${Ye(ue)}, cityM.r);
#endif
if (flatColour > 0.5) cityC = ${i?"fr_wall()":"vTint"};
cityLuma = dot(cityC, vec3(0.299, 0.587, 0.114));
diffuseColor.rgb *= HL_PAINT(vHighlight) ? ${zo} * ${Ye(hu)} * pow(flatColour > 0.5 ? 1.0 : cityG, 2.2) : pow(hlDesat(cityC, vHighlight), vec3(2.2));`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
if (HL_PAINT(vHighlight)) totalEmissiveRadiance += ${zo} * ${Ye(pu)};
#ifdef CITY_SLOT
${u?mu:`else totalEmissiveRadiance += ${Yo} * vSlot.w;`}
#else
// Bay glazing (dark, untinted texels): the same constant sky tint as landmark glass, never a hotspot.
else totalEmissiveRadiance += ${Yo} * (1.0 - smoothstep(0.06, 0.2, cityLuma)) * (1.0 - cityM.r);
#endif`)};let g=du(t);a.customProgramCacheKey=()=>g,a.uniforms=n}return a.defaultAttributeValues={..._u},a.name=`city-look/${On(t)}`,a.userData={cityLook:!0,cityVariant:{...t},[En]:!0},s&&(a.userData.facadeRecordUniforms=s),t.noFade&&Fr(a),t.kind==="chunk"?xr(a,!!t.lit):a}function Cu(e){return e?e.isMeshBasicMaterial||e.userData?.unlit?"unlit (decal / emissive sign)":e.transparent||(e.opacity??1)<1?"transparent":e.vertexColors?"vertex colours":e.map?"own texture":null:"no material"}function Fu(e,t,n=Go()){let r=e?.userData??{};if(n&&Uo(r[Cn])&&mn(r.materialSlot)&&typeof r.tint=="string"){let s=r.materialSlot==="glass"&&r.tintSource==="measured";return{slot:"glass",tint:r.tint,inferred:r.materialSlotSource===fn,...s?{source:"measured"}:{},glassFinish:r[Cn]}}if(mn(r.materialSlot)&&typeof r.tint=="string"){let s=Mo(r.materialSlot,r.tint,r.tintSource==="measured"?"measured":void 0)==="measured";return{slot:r.materialSlot,tint:r.tint,inferred:r.materialSlotSource===fn,...s?{source:"measured"}:{},...s&&typeof r.tintWhitePoint=="string"?{white:r.tintWhitePoint}:{},...r.windowGrid===!0?{windowGrid:!0}:{}}}if(!t||Cu(e)||!e.color)return null;let o="#"+e.color.getHexString(),a=Er(e.name,o);return{slot:a.slot,tint:a.tint,inferred:!0}}function Ko(e,t,n,r,o={}){let a=t.getAttribute("position")?.count??0,s=Tn(n,o),i=Xo(n,r,o.source,void 0,o.whitePoint,o.exposure,!1,!0),c=t.getAttribute("layer"),l=t.getAttribute("tint");if(c&&l)return c.getX(0)===s&&Math.round(l.getX(0)*255)===i[0]&&Math.round(l.getY(0)*255)===i[1]&&Math.round(l.getZ(0)*255)===i[2];t.setAttribute("layer",new e.BufferAttribute(new Uint8Array(a).fill(s),1,!1));let d=new Uint8Array(a*4);for(let u=0;u<a;u++)d.set(i,u*4);return t.setAttribute("tint",new e.BufferAttribute(d,4,!0)),!0}function Lu(e,t,n,r,o,a={}){let s=r.getAttribute("normal"),i=r.getAttribute("layer"),c=r.getAttribute("tint");if(!s||!i||!c)return 0;let[l,d,u]=Xo("bitumen",o,a.source);t.updateWorldMatrix(!0,!0);let p=new e.Matrix4().copy(t.matrixWorld).invert().multiply(n.matrixWorld),h=new e.Matrix3().getNormalMatrix(p),g=new e.Vector3,R=Tn("bitumen",a),M=0;for(let x=0;x<s.count;x++)g.set(s.getX(x),s.getY(x),s.getZ(x)).applyMatrix3(h).normalize(),!(g.y<nu)&&(i.setX(x,R),c.setXYZW(x,l/255,d/255,u/255,1),M++);return M&&(i.needsUpdate=!0,c.needsUpdate=!0),M}var Eu="__canalRecallCityLookShared";function is(e,t={}){let n=globalThis,r=n[Eu]??=new Map,o=r.get(e);return o||r.set(e,o=Tu(e,t)),o}function Tu(e,t={}){let n=t.document??globalThis.document,r=t.size??(globalThis.matchMedia?.("(pointer: coarse)").matches?128:256),o=Au(e),a=new Map,s=null,i=!1,c=(u,p)=>{let h=new e.DataArrayTexture(u,r,r,Lt);return h.format=p,h.type=e.UnsignedByteType,h.wrapS=h.wrapT=e.RepeatWrapping,h.minFilter=e.LinearMipmapLinearFilter,h.magFilter=e.LinearFilter,h.generateMipmaps=!0,h.anisotropy=t.anisotropy??ao("slotCells",16).anisotropy,h.unpackAlignment=1,h.needsUpdate=!0,h.userData={bytes:u.byteLength,[En]:!0},h},l=(async()=>{if(!n)return;let u=t.brick!==void 0?t.brick:await uu(n),{colour:p,mask:h}=lu(n,u,r),g=io(p,h);s={colour:c(g.colour,e.RGBAFormat),mask:c(g.mask,g.channels===1?e.RedFormat:e.RGFormat)},i||(o.cells.value=s.colour,o.masks.value=s.mask,o.slotBase.value=0)})(),d=u=>{let p=On(u),h=a.get(p);return h||a.set(p,h=$u(e,u,o)),h};return{uniforms:o,ready:l,material:d,dress(u,{lit:p,infer:h=!1,year:g=null,wallExposure:R=null}){let M=0;return u.traverse(x=>{if(!x.isMesh||Array.isArray(x.material)||x.material?.userData?.cityLook)return;let b=Fu(x.material,h);if(!b)return;let $=x.geometry;if(!$?.getAttribute("position"))return;let Q=!!$.getAttribute("uv");!Q&&!$.getAttribute("normal")&&$.computeVertexNormals();let k={year:g,white:b.inferred&&Tr(x.material.name),source:b.source,...b.white?{whitePoint:b.white}:{},...R?{exposure:R}:{},...b.windowGrid?{windowGrid:!0}:{}};Ko(e,$,b.slot,b.tint,k)||($=x.geometry=$.clone(),$.deleteAttribute("layer"),$.deleteAttribute("tint"),Ko(e,$,b.slot,b.tint,k)),b.inferred&&b.slot==="slate"&&!b.source&&Lu(e,u,x,$,b.tint,k);let E=x.material;x.material=d({lit:p,kind:"slot",uv:Q?"uv":"box",side:E.side,...b.glassFinish==="reflective"&&p?{reflect:!0}:{}}),x.userData.citySlot={slot:b.slot,tint:b.tint,...b.source?{source:b.source}:{},...b.glassFinish?{glassFinish:b.glassFinish}:{},inferred:b.inferred,from:E.name,layer:Tn(b.slot,k)},E.userData?.[En]||E.dispose(),M++}),M},highlighted(u,p){let h=u?.userData?.cityVariant;return h?d({...h,highlight:p,dim:!1}):u},dimmed(u,p){let h=u?.userData?.cityVariant;return h?d({...h,highlight:!1,dim:p}):u},bindAtlas(u){i=!!u,u?(o.cells.value=u.colour,o.masks.value=u.mask,o.slotBase.value=u.slotBase):s&&(o.cells.value=s.colour,o.masks.value=s.mask,o.slotBase.value=0)},textureBytes(){return s&&!i?Math.round((s.colour.userData.bytes+s.mask.userData.bytes)*4/3):0}}}var Ou=2*Math.PI*6378137;function ls(e,t){return[(180+e)/360,(180-180/Math.PI*Math.log(Math.tan(Math.PI/4+t*Math.PI/360)))/360]}var Iu=e=>1/Ou/Math.cos(e*Math.PI/180);function In(e,t){let[n,r]=ls(e[0],e[1]),[o,a]=ls(t[0],t[1]),s=Iu(e[1]);return[(o-n)/s,(a-r)/s]}function It(e){let t=e.map(r=>r.anchor[0]),n=e.map(r=>r.anchor[1]);return[(Math.min(...t)+Math.max(...t))/2,(Math.min(...n)+Math.max(...n))/2]}var Pu=e=>Math.PI-(180+e)*Math.PI/180;function Pn(e,t){let[n,r]=In(t,e.anchor),o=Pu(e.northOffsetDegrees),a=Math.cos(o),s=Math.sin(o),[i,c,l]=e.scale;return[a*i,0,-s*i,0,0,c,0,0,s*l,0,a*l,0,n,e.groundAltitudeMetres,r,1]}function ms(e){let t=new Map;for(let n of e)t.set(n.area??"default",[...t.get(n.area??"default")??[],n]);return t}function hs(e){let t=It(e);return Math.max(50,...e.map(n=>Math.hypot(...In(t,n.anchor))))+30}var Du=e=>`NL.IMBAG.Pand.${e}`;function Dn(e){return[...new Set(e.flatMap(t=>[t.pand,...t.alsoSuppress??[]].map(Du)))].sort()}function Bn(e){let t=e.L0/2,n=e.W0/2,r=e.E0,o={positions:[],normals:[],uvs:[],index:[]},a={positions:[],normals:[],uvs:[],index:[]},s=(u,p,h,g,R,M,x)=>{let b=u.positions.length/3;for(let $ of[p,h,g,R])u.positions.push(...$),u.normals.push(...M),u.uvs.push(...x($));u.index.push(b,b+1,b+2,b,b+2,b+3)},i=u=>[u[0],u[1]],c=u=>[u[2],u[1]],l=u=>[u[0],u[2]];s(o,[-t,0,n],[t,0,n],[t,r,n],[-t,r,n],[0,0,1],i),s(o,[t,0,-n],[-t,0,-n],[-t,r,-n],[t,r,-n],[0,0,-1],i),s(o,[t,0,n],[t,0,-n],[t,r,-n],[t,r,n],[1,0,0],c),s(o,[-t,0,-n],[-t,0,n],[-t,r,n],[-t,r,-n],[-1,0,0],c);let d=e.R0!==void 0&&e.R0>r+.3?e.R0:void 0;if(d===void 0)s(a,[-t,r,n],[t,r,n],[t,r,-n],[-t,r,-n],[0,1,0],l);else{let u=d-r,p=Math.hypot(n,u),h=u/p,g=n/p;s(a,[-t,r,n],[t,r,n],[t,d,0],[-t,d,0],[0,g,h],l),s(a,[t,r,-n],[-t,r,-n],[-t,d,0],[t,d,0],[0,g,-h],l);let R=(M,x,b)=>{let $=o.positions.length/3,Q=b?[[M,r,-n],[M,r,n],[M,d,0]]:[[M,r,n],[M,r,-n],[M,d,0]];for(let k of Q)o.positions.push(...k),o.normals.push(x,0,0),o.uvs.push(...c(k));o.index.push($,$+1,$+2)};R(t,1,!1),R(-t,-1,!0)}return{walls:o,roof:a}}function Bu(e,t=ps){return e?Math.max(t,Math.round(3*Math.max(e.L0,e.E0))):t}function Nn(e,t,n,r,o,a=20){let s=new Set(o?.near),i=new Set(o?.far),c=[],l=[];return e.forEach((d,u)=>{let p=Math.hypot(d.x-t.x,d.z-t.z),h=typeof n=="number"?n:n[u],g=s.has(u)?h+a:h-(i.has(u)?a:0),R=s.has(u)||i.has(u)?r+a:r;p<=g?c.push(u):p<=R&&l.push(u)}),{near:c,far:l,culled:e.length-c.length-l.length}}var ps=140,Nu=700;function Wu(e){let t=e.reduce((s,i)=>s+i.positions.length/3,0),n=e.reduce((s,i)=>s+(i.index?i.index.length:i.positions.length/3),0),r={positions:new Float32Array(t*3),normals:new Float32Array(t*3),uvs:new Float32Array(t*2),textures:new Float32Array(t),tints:new Float32Array(t*3),index:new Uint32Array(n)},o=0,a=0;for(let s of e){let i=s.matrix,c=s.positions.length/3,l=i[0],d=i[4],u=i[8],p=i[1],h=i[5],g=i[9],R=i[2],M=i[6],x=i[10],b=[h*x-g*M,g*R-p*x,p*M-h*R,u*M-d*x,l*x-u*R,d*R-l*M,d*g-u*h,u*p-l*g,l*h-d*p],$=l*b[0]+d*b[1]+u*b[2]<0;for(let k=0;k<c;k++){let E=s.positions[k*3],te=s.positions[k*3+1],Z=s.positions[k*3+2],z=(o+k)*3;r.positions[z]=i[0]*E+i[4]*te+i[8]*Z+i[12],r.positions[z+1]=i[1]*E+i[5]*te+i[9]*Z+i[13],r.positions[z+2]=i[2]*E+i[6]*te+i[10]*Z+i[14];let Me=s.normals[k*3],Ke=s.normals[k*3+1],ce=s.normals[k*3+2],we=b[0]*Me+b[1]*Ke+b[2]*ce,Le=b[3]*Me+b[4]*Ke+b[5]*ce,ut=b[6]*Me+b[7]*Ke+b[8]*ce,ne=(Math.hypot(we,Le,ut)||1)*($?-1:1);r.normals[z]=we/ne,r.normals[z+1]=Le/ne,r.normals[z+2]=ut/ne,r.uvs[(o+k)*2]=s.uvs[k*2]*s.uvScale,r.uvs[(o+k)*2+1]=s.uvs[k*2+1]*s.uvScale,r.textures[o+k]=s.texture,r.tints[z]=s.tint[0],r.tints[z+1]=s.tint[1],r.tints[z+2]=s.tint[2]}let Q=s.index?s.index.length:c;for(let k=0;k<Q;k+=3){let E=s.index?s.index[k]:k,te=s.index?s.index[k+1]:k+1,Z=s.index?s.index[k+2]:k+2;r.index[a++]=o+E,r.index[a++]=o+($?Z:te),r.index[a++]=o+($?te:Z)}o+=c}return r}function Hu(e){let t=Math.max(1,e),n=Array.from({length:t},(r,o)=>o===t-1?`c = texture2D(t${o}, vUv).rgb;`:`if (vTex < ${o}.5) c = texture2D(t${o}, vUv).rgb; else`).join(`
  `);return{vertexShader:`
uniform mat3 enuFromWorld;
attribute float aTex;
attribute vec3 aTint;
varying vec2 vUv;
varying float vShade;
varying float vTex;
varying vec3 vTint;
void main() {
  vUv = uv;
  vTex = aTex;
  vTint = aTint;
  vec3 n = normalize(enuFromWorld * (mat3(modelMatrix * instanceMatrix) * normal));
${kt}
  vShade = shade;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,fragmentShader:`
${Array.from({length:t},(r,o)=>`uniform sampler2D t${o};`).join(`
`)}
uniform float hlDimAll;
varying vec2 vUv;
varying float vShade;
varying float vTex;
varying vec3 vTint;
void main() {
  vec3 c;
  ${n}
  c *= vTint;
#ifdef HL_DIM_ALL
  c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.4);
#else
  if (hlDimAll > 0.5) c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.4);
#endif
  gl_FragColor = vec4(c * vShade, 1.0);
}`}}var lt=10;function Gu(e){let t=Math.max(1,e),n=Array.from({length:t},(r,o)=>o===t-1?`btC = texture2D(btT${o}, vBtUv);`:`if (vBtTex < ${o}.5) btC = texture2D(btT${o}, vBtUv); else`).join(`
  `);return{declarations:`${Array.from({length:t},(r,o)=>`uniform sampler2D btT${o};`).join(`
`)}
varying float vBtTex;
varying vec3 vBtTint;
varying vec2 vBtUv;`,sample:`vec4 btC;
  ${n}
  diffuseColor *= vec4(btC.rgb * vBtTint, btC.a);
#undef USE_MAP
#include <map_fragment>`}}var us=new WeakMap;function Uu(e,t,n){let r=us.get(e.MeshLambertMaterial);r||(r=class extends e.MeshLambertMaterial{btTextures=[];constructor(a){super(a),this.onBeforeCompile=function(s){let{declarations:i,sample:c}=Gu(lt);for(let l=0;l<lt;l++)s.uniforms[`btT${l}`]={value:this.btTextures[l]??this.btTextures[0]??null};s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
attribute float btTex;
attribute vec3 btTint;
varying float vBtTex;
varying vec3 vBtTint;
varying vec2 vBtUv;`).replace("#include <uv_vertex>",`#include <uv_vertex>
  vBtUv = uv; vBtTex = btTex; vBtTint = btTint;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
${i}`).replace("#include <map_fragment>",c)},this.customProgramCacheKey=function(){return`building-types/lit-merged/${lt}`}}copy(a){return super.copy(a),this.btTextures=[...a.btTextures??[]],this.onBeforeCompile=a.onBeforeCompile,this.customProgramCacheKey=a.customProgramCacheKey,this}},us.set(e.MeshLambertMaterial,r));let o=new r({map:t[0],side:n});return o.btTextures=[...t],o.name="building-types/lit-merged",o.userData={recipeLookShared:!0,litMerged:!0},o}function cs(e,t,n){if(!t?.isShaderMaterial)return t;let r=n.get(t);if(!r){let o=String(t.vertexShader).replace("mat3(modelMatrix) * normal","mat3(modelMatrix * instanceMatrix) * normal").replace("modelViewMatrix * vec4(position, 1.0)","modelViewMatrix * instanceMatrix * vec4(position, 1.0)");if(o===t.vertexShader)throw new Error("recipe look vertex shader changed: instancing patch no longer applies");r=new e.ShaderMaterial({uniforms:t.uniforms,vertexShader:o,fragmentShader:t.fragmentShader,side:t.side}),r.name=`${t.name}/instanced`,r.userData={...t.userData},n.set(t,r)}return r}var ds=new Set(["brick","stucco","stone"]),fs=new Set(["roofTile","slate","bitumen"]);async function bs(e,t){let{THREE:n}=e,r=e.nearMetres??ps,o=e.cullMetres??Nu;if(!t.length)throw new Error("no building-type instances");let a=It(t),s=new n.Group;s.name="building-types";let i=t.map(f=>new n.Matrix4().fromArray(Pn(f,a))),c=i.map(f=>({x:f.elements[12],z:f.elements[14]})),l=Math.max(50,...c.map(f=>Math.hypot(f.x,f.z)))+30,d=new Map,u=new Map;t.forEach((f,y)=>u.set(f.unit,[...u.get(f.unit)??[],y]));let p=[],h=[],g=[],R=t.map(()=>r),M=[],x=f=>!!(f?.isShaderMaterial&&f.uniforms?.map?.value&&f.uniforms.tint?.value&&f.uniforms.uvScale&&f.uniforms.enuFromWorld),b=f=>!!f?.userData?.cityLook,$=f=>!!(f?.isMeshLambertMaterial&&f.userData?.recipeLookShared&&!f.userData?.litMerged&&f.map&&f.color&&Math.abs(f.map.repeat.x-f.map.repeat.y)<1e-9&&!f.map.offset.x&&!f.map.offset.y&&!f.map.rotation),Q=!0,k=f=>x(f)||b(f)||Q&&$(f);for(let[f,y]of u){let w=await e.loadUnit(f);w.updateMatrixWorld(!0);let _;w.traverse(C=>{C.userData?.nominal&&(_=C.userData.nominal)});let v=[];w.traverse(C=>{C.isMesh&&v.push(C)});for(let C of v)x(C.material)&&!M.includes(C.material.uniforms.map.value)&&M.push(C.material.uniforms.map.value),$(C.material)&&!M.includes(C.material.map)&&M.push(C.material.map);if(g.push({unit:f,indices:y,meshes:v,nominal:_}),e.nearMetres===void 0)for(let C of y)R[C]=Bu(_,r)}Q=M.length<=lt,!Q&&g.some(f=>f.meshes.some(y=>$(y.material)))&&console.warn(`building types: ${M.length} textures, over ${lt}; lit units keep one draw per material`);let E=new Map,te=f=>{if(b(f))return f;if($(f)){let w=E.get(`lit|${f.side}`);return w||(w=Uu(n,M,f.side),E.set(`lit|${f.side}`,w)),w}let y=E.get(f.side);if(!y){let w={enuFromWorld:f.uniforms.enuFromWorld,hlDimAll:{value:0}};M.forEach((_,v)=>{w[`t${v}`]={value:_}}),y=new n.ShaderMaterial({uniforms:w,...Hu(M.length),side:f.side}),y.name="building-types/merged",y.userData={recipeLookShared:!0},E.set(f.side,y)}return y},Z=(f,y,w)=>{if(b(f.material)){let v=f.geometry.getAttribute("layer"),C=f.geometry.getAttribute("tint");return{...y,matrix:w,uvScale:1,texture:v.getX(0),tint:[C.getX(0),C.getY(0),C.getZ(0)]}}if($(f.material)){let v=f.material.color;return{...y,matrix:w,uvScale:f.material.map.repeat.x,texture:M.indexOf(f.material.map),tint:[v.r,v.g,v.b]}}let _=f.material.uniforms.tint.value;return{...y,matrix:w,uvScale:f.material.uniforms.uvScale.value,texture:M.indexOf(f.material.uniforms.map.value),tint:[_.x,_.y,_.z]}},z=(f,y="recipe")=>{let w=new n.BufferGeometry;return w.setAttribute("position",new n.BufferAttribute(f.positions,3)),w.setAttribute("normal",new n.BufferAttribute(f.normals,3)),w.setAttribute("uv",new n.BufferAttribute(f.uvs,2)),w.setAttribute(y==="city"?"layer":y==="lit"?"btTex":"aTex",new n.BufferAttribute(f.textures,1)),w.setAttribute(y==="city"?"tint":y==="lit"?"btTint":"aTint",new n.BufferAttribute(f.tints,3)),w.setIndex(new n.BufferAttribute(f.index,1)),h.push(w),w},Me=(f,y)=>{let w=[];for(let _=0;_<f.count;_++)w.push(f.getX(_)),y>1&&w.push(f.getY(_)),y>2&&w.push(f.getZ(_));return w},Ke=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let{unit:f,indices:y,meshes:w,nominal:_}of g){let v=new Map,C=new Map,F=new Map;for(let T of w){let P=T.geometry;if(!k(T.material)){let re=new n.InstancedMesh(P,cs(n,T.material,d),y.length);re.name=`${f}/near/${T.name}`,re.userData.layer="near",p.push({mesh:re,indices:y,local:T.matrixWorld.clone(),far:!1,triangles:(P.index?.count??P.attributes.position.count)/3}),s.add(re);continue}let G=T.material.side;F.set(G,T.material),v.set(G,[...v.get(G)??[],Z(T,{positions:Me(P.attributes.position,3),normals:Me(P.attributes.normal,3),uvs:Me(P.attributes.uv,2),index:P.index?.array},T.matrixWorld.elements)])}if(_){let T=V=>b(V.material)?V.userData?.citySlot?.slot:V.material?.userData?.materialSlot,P=V=>w.filter(H=>k(H.material)&&V.has(T(H))).sort((H,xe)=>xe.geometry.attributes.position.count-H.geometry.attributes.position.count)[0],G=P(ds),re=P(fs),U=Bn(_);if(!G){let V=dt=>w.filter(oe=>dt.has(oe.material?.userData?.materialSlot)).sort((oe,Bt)=>Bt.geometry.attributes.position.count-oe.geometry.attributes.position.count)[0],H=V(ds),xe=V(fs)??H;for(let[dt,oe,Bt]of[[H,U.walls,"walls"],[xe,U.roof,"roof"]]){if(!dt||!oe.index.length)continue;let Ee=new n.BufferGeometry;Ee.setAttribute("position",new n.Float32BufferAttribute(oe.positions,3)),Ee.setAttribute("normal",new n.Float32BufferAttribute(oe.normals,3)),Ee.setAttribute("uv",new n.Float32BufferAttribute(oe.uvs,2)),Ee.setIndex(oe.index),h.push(Ee);let ft=new n.InstancedMesh(Ee,cs(n,dt.material,d),y.length);ft.name=`${f}/far/${Bt}`,ft.userData.layer="far",p.push({mesh:ft,indices:y,local:new n.Matrix4,far:!0,triangles:oe.index.length/3}),s.add(ft)}}for(let[V,H]of[[G,U.walls],[re,U.roof]]){if(!V||!H.index.length)continue;let xe=V.material.side;F.set(xe,V.material),C.set(xe,[...C.get(xe)??[],Z(V,{positions:H.positions,normals:H.normals,uvs:H.uvs,index:H.index},Ke)])}}for(let[T,P]of[[v,!1],[C,!0]])for(let[G,re]of T){let U=F.get(G),V=Wu(re),H=new n.InstancedMesh(z(V,b(U)?"city":$(U)?"lit":"recipe"),te(U),y.length);H.name=`${f}/${P?"far":"near"}/merged-${G}`,H.userData.layer=P?"far":"near",p.push({mesh:H,indices:y,local:new n.Matrix4,far:P,triangles:V.index.length/3}),s.add(H)}}let ce,we=null,Le=new n.Matrix4,ut=new n.Matrix4().makeScale(0,0,0),ne=new Map,qe=[],Wn={near:0,far:0,culled:0},Pt=f=>{ce=f;let y=new Set(f.near),w=new Set(f.far),_=0;for(let v of p){let C=v.indices.map((F,T)=>({global:F,k:T})).filter(({global:F})=>(v.far?w:y).has(F));C.forEach(({global:F},T)=>{Le.multiplyMatrices(i[F],v.local),v.mesh.setMatrixAt(T,ne.has(F)?ut:Le)}),v.mesh.userData.slotToGlobal=C.map(F=>F.global),v.mesh.count=C.length,v.mesh.instanceMatrix.needsUpdate=!0,v.mesh.visible=C.length>0,C.length&&(v.mesh.computeBoundingSphere(),v.mesh.computeBoundingBox(),_++)}Wn={near:f.near.length,far:f.far.length,culled:f.culled};for(let v of qe)v.mesh.visible=(v.layer.far?w:y).has(v.global)},Dt=(f=!1)=>{let y=e.getCentre();if(!y)return;let[w,_]=In(a,[y.lng,y.lat]),v={x:w,z:_};!f&&we&&Math.hypot(v.x-we.x,v.z-we.z)<10||(we=v,Pt(Nn(c,v,R,o,ce)))};Pt({near:[],far:c.map((f,y)=>y),culled:0}),Dt(!0);let ct=new n.Mesh(new n.BufferGeometry,new n.MeshBasicMaterial);return ct.name="building-types/driver",ct.frustumCulled=!1,ct.onBeforeRender=()=>Dt(),s.add(ct),{anchor:a,group:s,suppress:Dn(t),radiusMetres:l,update:Dt,setHighlighted(f,y){let w=Pe(),_=Qe[w],v=new Set([...f].map(F=>String(F).replace(/^NL\.IMBAG\.Pand\./,"")));for(let F of qe)s.remove(F.mesh),F.mesh.dispose?.();qe=[],ne.clear(),t.forEach((F,T)=>{v.has(F.pand)?ne.set(T,"highlight"):_.desaturate&&y&&lr(y.lngLat,F.anchor)&&ne.set(T,"dim")});let C=is(n);for(let[F,T]of ne)for(let P of p){if(!P.indices.includes(F))continue;let G=P.mesh.material,re=T==="highlight"?_.keepMaterials?G:b(G)?C.highlighted(G,!0):nn(n,G,"highlight",w):b(G)?C.dimmed(G,!0):nn(n,G,"dim",w),U=new n.InstancedMesh(P.mesh.geometry,re,1);U.setMatrixAt(0,Le.multiplyMatrices(i[F],P.local)),U.name=`${P.mesh.name}/${T}`,U.userData.slotToGlobal=[F],U.computeBoundingSphere(),U.computeBoundingBox(),T==="highlight"&&cr(n,U,{style:w,up:[0,1,0]}),s.add(U),qe.push({global:F,layer:P,mesh:U})}return ce&&Pt(ce),[...ne.values()].filter(F=>F==="highlight").length},pandForHit(f,y){let w=f?.userData?.slotToGlobal;return y===void 0||!w?null:t[w[y]]?.pand??null},stats(){let f=p.filter(_=>_.mesh.visible&&_.mesh.count>0).length,y=0,w=0;for(let _ of p)_.mesh.visible&&(_.far?w+=_.triangles*_.mesh.count:y+=_.triangles*_.mesh.count);return{instances:t.length,...Wn,units:u.size,drawCalls:f,nearTriangles:y,farTriangles:w}},dispose(){for(let f of qe)f.mesh.dispose?.();for(let f of p)f.mesh.dispose?.();for(let f of h)f.dispose();for(let f of E.values())f.dispose()}}}return Ss(ju);})();
