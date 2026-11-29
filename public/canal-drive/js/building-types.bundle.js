"use strict";var CanalRecallBuildingTypes=(()=>{var Bt=Object.defineProperty;var ps=Object.getOwnPropertyDescriptor;var bs=Object.getOwnPropertyNames;var gs=Object.prototype.hasOwnProperty;var ys=(e,t)=>{for(var n in t)Bt(e,n,{get:t[n],enumerable:!0})},Ms=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let o of bs(t))!gs.call(e,o)&&o!==n&&Bt(e,o,{get:()=>t[o],enumerable:!(r=ps(t,o))||r.enumerable});return e};var ws=e=>Ms(Bt({},"__esModule",{value:!0}),e);var Hu={};ys(Hu,{areaAnchor:()=>It,areaRadiusMetres:()=>ms,createBuildingTypes:()=>hs,farMassing:()=>Pn,groupByArea:()=>ds,instanceMatrix:()=>In,partitionByDistance:()=>Dn,suppressionIds:()=>On});var xs=.7,Ss=46,Rs=null,ks=()=>Rs??=[Q["pantile-red"].hex,Q["pantile-dark"].hex,dt[0],dt[1],Q.gravel.hex,Q["bitumen-dark"].hex,Q["white-membrane"].hex];function vs(e,t){let n=globalThis,r=n[t]??(typeof URLSearchParams=="function"?new URLSearchParams(n.location?.search??"").get(e):null);return r===!0||r==="1"||r==="true"||r==="on"}var As=null;var Nt=()=>As??=vs("roofFamily","__canalRecallRoofFamily");var $s=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]);function _s(e,t=ks(),n=Ss){let r=A(e),o=null,a=n;for(let s of t){let i=$s(r,A(s));i<=a&&(a=i,o=s)}return o}function Wt(e,t=xs){let n=_s(e);if(!n)return e;let r=A(e),o=A(n);return E([0,1,2].map(a=>r[a]+(o[a]-r[a])*t))}function Cs(e,t){let n=(e?/[?&]measuredSingleGain=([01])\b/.exec(e)?.[1]:void 0)??t??void 0;return n==="1"}var Ht;function Gt(){if(Ht!==void 0)return Ht;let e=globalThis;return Ht=Cs(e.location?.search??null,e.process?.env?.MEASURED_SINGLE_GAIN??null)}var Xe=225,qu={photo:{wallPull:.7,glassLift:.5,liftBrick:!0,litWallGain:255/Xe}},xe=(e,t,n)=>Math.max(t,Math.min(n,e));function A(e){let t=/^#?([0-9a-f]{6})$/i.exec(e.trim());if(!t)throw Error(`Bad colour ${e}`);let n=parseInt(t[1],16);return[n>>16&255,n>>8&255,n&255]}var E=e=>"#"+e.map(t=>Math.round(xe(t,0,255)).toString(16).padStart(2,"0")).join("");function I([e,t,n]){let r=e/255,o=t/255,a=n/255,s=Math.max(r,o,a),i=Math.min(r,o,a),c=(s+i)/2;if(s===i)return[0,0,c];let l=s-i,d=c>.5?l/(2-s-i):l/(s+i);return[(s===r?(o-a)/l+(o<a?6:0):s===o?(a-r)/l+2:(r-o)/l+4)*60,d,c]}function U([e,t,n]){let r=(1-Math.abs(2*n-1))*t,o=r*(1-Math.abs(e/60%2-1)),a=n-r/2,[s,i,c]=e<60?[r,o,0]:e<120?[o,r,0]:e<180?[0,r,o]:e<240?[0,o,r]:e<300?[o,0,r]:[r,0,o];return[(s+a)*255,(i+a)*255,(c+a)*255]}var Gn=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n];var jt={canal:-1/0,c19:1860,school:1915,modern:1945};var dt=["#76808f","#606b79","#8c939c"],Ke={photo:{tile:["#b5543a","#a8482f","#c0603f","#9c4a35"],slate:dt}};var Q={gravel:{hex:"#9e9281",luma:[112,156],cell:"flat"},"bitumen-dark":{hex:"#56585e",luma:[62,96],cell:"flat"},"bitumen-light":{hex:"#a99b84",luma:[150,182],cell:"flat"},"white-membrane":{hex:"#d9d9d3",luma:[196,228],cell:"flat"},"pantile-red":{hex:"#b5543a",luma:[84,124],cell:"tile"},"pantile-dark":{hex:"#6a5248",luma:[64,98],cell:"tile"},slate:{hex:"#76808f",luma:[62,140],cell:"slate"},zinc:{hex:"#9aa1a6",luma:[138,176],cell:"slate"},sedum:{hex:"#7a8350",luma:[96,132],cell:"flat"},solar:{hex:"#2e3a52",luma:[44,70],cell:"flat"},terrace:{hex:"#a38d74",luma:[124,162],cell:"flat"},glass:{hex:"#8fa3ad",luma:[130,170],cell:"flat"}},mt={gravel:Q.gravel.hex,membrane:Q["white-membrane"].hex,bitumen:Q["bitumen-dark"].hex,pebble:Q["bitumen-light"].hex},jn=[mt.gravel,mt.membrane,mt.bitumen,mt.pebble];var oe={tile:Ke.photo.tile,slate:Ke.photo.slate,flat:jn};var qe={photo:{canal:["#7a3b2c","#7a3b2c","#6b3428","#8c4632","#9a5846","#b05a40","#4a2e26","#2e2a27","#3e4a40","#5d605a","#e4ddcd"],c19:["#b05a40","#b05a40","#bd6a45","#a24d38","#c58b5e","#d3b184","#e2d5ba","#e2d5ba","#d9c5a4","#9a5846"],school:["#8c4a38","#7a4535","#9a5240","#6e3d33","#a85a3c","#5e3a32","#b0603f"],modern:["#c9b79a","#b9ad9a","#a8a49c","#d3c6ad","#8f8a82","#bfb3a0","#9c7a62","#b05a40"]}};var Ku={canal:{label:"canal-house centre (before 1860)",wall:qe.photo.canal[0],roof:Ke.photo.tile[0]},c19:{label:"19th-century ring (1860-1914)",wall:qe.photo.c19[0],roof:Ke.photo.tile[1]},school:{label:"Amsterdamse School (1915-1944)",wall:qe.photo.school[0],roof:Ke.photo.slate[0]},modern:{label:"post-war and contemporary (1945+)",wall:qe.photo.modern[0],roof:jn[0]}};var Un=["brick","stucco","accent","stone","frame","door","glass","roofTile","slate","bitumen","paint"],Ut={brick:"brick",accent:"brick",stucco:"stucco",stone:"stone",frame:"frame",door:"door",glass:"glass",roofTile:"tile",slate:"slate",bitumen:"flat",paint:"frame"},Z={brick:3.36,stucco:2.4,accent:3.36,stone:1.28,frame:1,door:1,glass:1,roofTile:1.2,slate:1.2,bitumen:1.2,paint:1},de=[.3,.6],Fs="#f1ede2",Es="#cfc8b8";function Ls(e){let[t,n,r]=I(A(e)),o=xe(.12+r*.9,de[0],de[1]);return E(U([t,xe(n,.12,.5),o]))}function Ts(e){let[t,n,r]=I(A(e));return E(U([t,xe(n,0,.55),xe(r*1.06+.03,.4,.97)]))}function Is(e){let t=A(e),[n,r,o]=I(t);return o>=.5?E(Gn(t,A(Fs),.75)):E(U([n,r,Math.max(o,.16)]))}function Os(e){let[t,n,r]=I(A(e));return E(Gn(U([t,n,Math.max(r,.62)]),A(Es),.45))}function Ps(e){let[t,n,r]=I(A(e));return r>=.17?e.startsWith("#")?e.toLowerCase():"#"+e.toLowerCase():E(U([t,n<.15?0:n,.17]))}function Ds(e,t){let n=I(A(t))[2];if(e==="roofTile"){let[r,o]=I(A(t));return o<.2?oe.slate[1]:E(U([r,xe(o*1.1,.35,.6),xe(.2+n*.85,.38,.5)]))}return e==="slate"?n<.27?oe.slate[1]:n<.31?oe.slate[0]:oe.slate[2]:n<.4?oe.flat[2]:oe.flat[0]}var Le="measured",Bs=.18,Vn=Xe/255;function Ns(e){let[t,n,r]=I(A(e)),[o,a,s]=A(E(U([t,n,Math.max(r,Bs)]))),i=Gt()?1:Vn;return E([o,a,s].map(c=>Math.min(255,Math.round(c/i))))}var Se=32,Re=64,ce=[157.19,92.83,69.17],zn=240.95,Yn=.16,Ws=255/(ce[0]+(zn-ce[0])*Yn);function Vt(e,t){let n=t/(Re-1),r=n<.5?ce[0]+(ce[1]-ce[0])*(n/.5):ce[1]+(ce[2]-ce[1])*((n-.5)/.5),o=5-15*t/35,a=17-15*t/35,s=t<35&&e+.5>=o&&e+.5<a;return Math.min(255,Math.round((s?r+(zn-r)*Yn:r)*Ws))}var Hs=(()=>{let e=0;for(let t=0;t<Re;t++)for(let n=0;n<Se;n++)e+=Vt(n,t);return e/(Se*Re)})(),Nn=.4;function Gs(e){let[t,n,r]=I(A(e)),a=(r>=Nn?A(e):U([t,n,Nn])).map(i=>i/(Hs/255)),s=Math.max(1,...a.map(i=>i/255));return E(a.map(i=>Math.min(255,Math.round(i/s))))}var js=228/255;function Us(e){let t=Gt()?1:js;return E(A(e).map(n=>Math.min(255,Math.round(n/t))))}function Wn(e){return E(A(e))}function Hn(e){return E(A(e))}var Vs=["brick","accent","glass","stone","bitumen","slate","roofTile"],zt=(e,t)=>t===Le&&Vs.includes(e);function ft(e,t,n){if(n===Le&&(e==="brick"||e==="accent"))return Ns(t);if(n===Le&&e==="glass")return Gs(t);if(n===Le&&e==="stone")return Us(t);if(n===Le&&e==="bitumen")return Nt()?Wt(Wn(t)):Wn(t);if(n===Le&&(e==="slate"||e==="roofTile"))return Nt()?Wt(Hn(t)):Hn(t);switch(e){case"brick":case"accent":return Ls(t);case"stucco":return Ts(t);case"stone":return Os(t);case"frame":return Is(t);case"door":return Ps(t);case"glass":return"#ffffff";case"paint":return t.startsWith("#")?t.toLowerCase():"#"+t.toLowerCase();default:return Ds(e,t)}}var Yt={asphalt:{base:[86,88,93]},cycle:{base:[150,66,58]},klinker:{base:[122,90,80],joint:"#4b3d38"},pavement:{base:[174,162,152],joint:"#7f756b"},kerb:"#cfcac0",paint:"#f2f0ea",rail:"#6c6e72",bollard:"#5a2a26"},qn="#ffd21f",Kn="#ff8033",Xn="#b4682c";var Zn={land:{base:[168,158,142],joint:"#857b6d"},paving:{base:[184,174,158],joint:"#8f8577"},square:{base:[190,179,161],joint:"#958a7c"},klinker:{base:[158,124,114],joint:"#7a6660"},asphalt:[68,72,80],cycle:[156,76,66],gravel:[180,166,136],park:[96,140,70],wood:[70,112,58],parking:[102,102,105],kerb:"#aaa498",water:"#46707c",lawn:[110,154,74],bed:{soil:[98,80,60],leaf:[84,122,58]},shrub:{base:[56,92,46],leaf:[76,116,56]},bark:[118,84,58],sand:[212,194,150],parkGravel:[198,184,152],parkPath:[110,110,112],pond:"#46707c",bare:{base:[160,144,122],grit:[186,174,156]}};var Ys="highlight",qs="__canalRecallHighlight",Ks="highlightAccent",Xs="__canalRecallHighlightAccent",Ze={yellow:{keepMaterials:!1,outline:!1,rim:!1,desaturate:!1,ring:!1,beacon:!1,wash:!1,animated:!1},a:{keepMaterials:!0,outline:!0,rim:!1,desaturate:!1,ring:!0,beacon:!0,wash:!0,animated:!1},b:{keepMaterials:!0,outline:!1,rim:!0,desaturate:!1,ring:!0,beacon:!1,wash:!1,animated:!0},c:{keepMaterials:!0,outline:!1,rim:!1,desaturate:!0,ring:!0,beacon:!1,wash:!1,animated:!1}};var Zs=60,me=.4,Te=2,Jt=3.5,Jn=100,Js=300;var Qs=.75,qt=.35,ea="__canalRecallHighlightBoost";function Qn(){let e=Number(globalThis[ea]);return Number.isFinite(e)?Math.min(1,Math.max(0,e)):0}var Kt="__canalRecallHighlightExtent";function or(){let e=globalThis;return e[Kt]instanceof Map?e[Kt]:e[Kt]=new Map}var ta=.3,na=2.4,ra=.9,oa=2.2;var sa=.28;function er(e){if(typeof e!="string")return null;let t=e.trim().toLowerCase();return t==="a"||t==="outline"?"a":t==="b"||t==="rim"?"b":t==="c"||t==="desaturate"?"c":t==="yellow"||t==="0"||t==="off"||t==="old"?"yellow":t==="default"?Xt:null}var Xt="a";function Ie(e){try{let t=globalThis;if(e===void 0){let n=er(t[qs]);if(n)return n}return er(new URLSearchParams(e??t.location?.search??"").get(Ys))??Xt}catch{return Xt}}function sr(e=Ie(),t){if(e==="yellow")return qn;try{let n=globalThis,r=(t===void 0?n[Xs]:void 0)??new URLSearchParams(t??n.location?.search??"").get(Ks);if(r==="hud")return Xn;if(typeof r=="string"&&/^#?[0-9a-f]{6}$/i.test(r))return r.startsWith("#")?r:`#${r}`}catch{}return Kn}function Qt(e=Ie()){return Ze[e].keepMaterials?{HL_KEEP:""}:{}}var Je=`
#ifdef HL_KEEP
#define HL_PAINT(h) false
#else
#define HL_PAINT(h) ((h) > 0.5 && (h) < 1.5)
#endif
#define HL_GHOST(h) ((h) > 2.5 && fract(dot(floor(gl_FragCoord.xy), vec2(0.569840296, 0.754877666))) >= ${sa.toFixed(3)})
float hlState(float hidden) { return hidden > 3.5 ? 3.0 : (hidden > 2.5 ? 2.0 : (hidden > 1.5 ? 1.0 : 0.0)); }
vec3 hlDesat(vec3 c, float h) { return h > 1.5 && h < 2.5 ? mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), ${me.toFixed(2)}) : c; }`,aa=110540,ia=e=>111320*Math.cos(e*Math.PI/180);function la(e,t){let n=(e[1]+t[1])/2;return Math.hypot((e[0]-t[0])*ia(n),(e[1]-t[1])*aa)}var ar=(e,t,n=Zs)=>!!e&&la(e,t)<=n;var tr=`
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
  float far = clamp((length(c4.xyz - hlEye) - ${Jn.toFixed(1)}) / ${(Js-Jn).toFixed(1)}, 0.0, 1.0);
  float width = hlWidthPx * mix(1.0, hlFarScale, far);
  if (dot(dir, dir) > 1e-12) clip.xy += normalize(dir) * width * 2.0 / hlViewport * clip.w;
#endif
  gl_Position = clip;
}`,ua=`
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
  if (up < ${qt.toFixed(2)} || hlWash <= 0.0) discard;
  gl_FragColor = vec4(hlAccent, hlWash * smoothstep(${qt.toFixed(2)}, ${(qt+.15).toFixed(2)}, up));
#else
  vec3 n = hlHasNormal > 0.5 ? normalize(vHlNormal) : normalize(cross(dFdx(vHlPos), dFdy(vHlPos)));
  vec3 v = normalize(hlEye - vHlPos);
  float f = pow(1.0 - abs(dot(n, v)), ${oa.toFixed(2)});
  float pulse = 0.775 + 0.225 * sin(hlTime * 6.2831853 / ${na.toFixed(2)});
  gl_FragColor = vec4(hlAccent * f * ${ra.toFixed(2)} * pulse, 1.0);
#endif
}`,ht="canalRecallHighlightPass",ca="__canalRecallHighlightOutlinePx";function da(){let e=globalThis[ca],t=e==null||e===""?NaN:Number(e);return Number.isFinite(t)&&t>=0?t:null}var ma=(e,t)=>{let[n,r,o]=A(t);return new e.Vector3(n/255,r/255,o/255)};function fa(e,t,n={}){let r={};n.merged&&(r.HL_MERGED=""),t==="outline"&&(r.HL_OUTLINE=""),t==="roof"&&(r.HL_ROOF="");let o=tr;if(n.feature){if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n.feature.attribute))throw new Error(`highlight: bad feature attribute ${n.feature.attribute}`);r.HL_FEATURE=n.feature.attribute,o=`attribute float ${n.feature.attribute};
uniform float hlFeatureId;
${tr}`}let a=new e.ShaderMaterial({defines:r,uniforms:{hlViewport:{value:new e.Vector2(1,1)},hlWidthPx:{value:Te},hlFarScale:{value:Jt/Te},hlCentre:{value:new e.Vector3},hlDepthPush:{value:ta},hlAccent:{value:ma(e,n.accent??sr())},hlEye:{value:new e.Vector3},hlTime:{value:0},hlHasNormal:{value:1},hlFeatureId:{value:n.feature?.id??0},hlUp:{value:new e.Vector3(0,0,1)},hlWash:{value:0}},vertexShader:o,fragmentShader:ua,side:t==="outline"?e.BackSide:e.FrontSide,transparent:!0,depthTest:!0,depthWrite:t==="outline",blending:t==="rim"?e.AdditiveBlending:e.NormalBlending,polygonOffset:t!=="outline",polygonOffsetFactor:-1,polygonOffsetUnits:t==="roof"?-4:-2});return a.name=`highlight/${t}${n.merged?"/merged":""}`,a.userData={[ht]:!0},a.defaultAttributeValues={hidden:[0],normal:[0,0,0]},a}function ha(e,t,n,r){let o=e.geometry?.boundingBox,a=t.elements;if(!o)return;let s=n.domElement,i=s?.clientWidth||r.x,c=s?.clientHeight||r.y,l=[],d=!1;for(let u=0;u<8;u++){let p=u&1?o.max.x:o.min.x,h=u&2?o.max.y:o.min.y,g=u&4?o.max.z:o.min.z,R=a[0]*p+a[4]*h+a[8]*g+a[12],M=a[1]*p+a[5]*h+a[9]*g+a[13],x=a[3]*p+a[7]*h+a[11]*g+a[15];if(!(x>1e-9)){d=!0;break}l.push((R/x+1)/2*i,(1-M/x)/2*c)}or().set(e,{t:performance.now(),points:l,behind:d,width:i,height:c})}function pa(e){for(let t of e?.userData?.[ht]??[])e.remove(t),Ma(t.material),or().delete(t);e?.userData&&delete e.userData[ht]}var ba=4,Zt=new Map,ir=Symbol("highlightPassPool");function ga(e,t){return`${e}|${t.merged?1:0}|${t.feature?.attribute??""}|${t.accent??""}`}function ya(e,t,n={}){let r=ga(t,n),o=Zt.get(r)?.pop();if(o){let s=o.uniforms;return s.hlCentre.value.set(0,0,0),s.hlHasNormal.value=1,s.hlFeatureId.value=n.feature?.id??0,s.hlUp.value.set(0,0,1),s.hlWash.value=0,s.hlEye.value.set(0,0,0),s.hlTime.value=0,s.hlWidthPx.value=Te,s.hlFarScale.value=Jt/Te,o}let a=fa(e,t,n);return a.userData[ir]=r,a}function Ma(e){let t=e?.userData?.[ir];if(!t){e?.dispose?.();return}let n=Zt.get(t)??[];Zt.set(t,n),n.length<ba&&!n.includes(e)?n.push(e):e.dispose()}function nr(e){let t=e?.getAttribute?.("position")??e?.attributes?.position;return!t||!!t.array}function lr(e,t,n={}){pa(t);let r=Ze[n.style??Ie()],o=[...r.outline?["outline"]:[],...r.rim?["rim"]:[],...r.wash&&!n.feature?["roof"]:[]];if(!o.length||!t?.geometry)return[];let a=t.geometry,s=n.centre;if(!s){!a.boundingBox&&nr(a)&&a.computeBoundingBox?.();let M=a.boundingBox?.getCenter(new e.Vector3)??a.boundingSphere?.center;s=M?[M.x,M.y,M.z]:[0,0,0]}let i=a.getAttribute?.("normal")?1:0,c=[],l=new e.Matrix4,d=new e.Vector4,u=new e.Vector2,p=new e.Matrix3,h=new e.Vector3,g=n.up??[0,0,1],R=!n.merged&&!n.feature&&!t.isInstancedMesh;R&&!a.boundingBox&&nr(a)&&a.computeBoundingBox?.();for(let M of o){let x=ya(e,M,{merged:n.merged,feature:n.feature,accent:n.accent??sr(n.style)});x.uniforms.hlCentre.value.set(s[0],s[1],s[2]),x.uniforms.hlHasNormal.value=i;let b=t.isInstancedMesh?new e.InstancedMesh(a,x,t.count):new e.Mesh(a,x);t.isInstancedMesh&&(b.instanceMatrix=t.instanceMatrix),b.name=`${t.name||"mesh"}/highlight-${M}`,b.frustumCulled=!1,b.castShadow=b.receiveShadow=!1,b.renderOrder=(t.renderOrder??0)+1,b.raycast=()=>{},M==="roof"&&Object.defineProperty(b,"visible",{get:()=>t.visible&&Qn()>.001,set:()=>{},configurable:!0}),b.onBeforeRender=(_,J,k)=>{t.isInstancedMesh&&(b.count=t.count),M!=="roof"&&(b.visible=t.visible);let L=x.uniforms;if(M==="roof"){p.setFromMatrix4(b.matrixWorld),h.setFromMatrixColumn(b.matrixWorld,0);let z=h.length()<.001?[0,0,1]:g;L.hlUp.value.set(z[0],z[1],z[2]).applyMatrix3(p.invert()).normalize(),L.hlWash.value=Qs*Qn()}_.getDrawingBufferSize(u),L.hlViewport.value.copy(u);let ee=_.domElement?.clientWidth||u.x,X=da();L.hlWidthPx.value=(X??Te)*(u.x/ee),L.hlFarScale.value=X==null?Jt/Te:1,l.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse).multiply(b.matrixWorld),M==="outline"&&R&&ha(b,l,_,u),l.invert(),d.set(0,0,1,0).applyMatrix4(l),Math.abs(d.w)>1e-12&&L.hlEye.value.set(d.x/d.w,d.y/d.w,d.z/d.w),L.hlTime.value=performance.now()/1e3,x.uniformsNeedUpdate=!0},t.add(b),c.push(b)}return t.userData??={},t.userData[ht]=c,c}var rr=new WeakMap;function en(e,t,n,r=Ie()){if(!t||n==="plain"||n==="highlight"&&Ze[r].keepMaterials)return t;let o=rr.get(t);o||rr.set(t,o=new Map);let a=`${n}|${r}`,s=o.get(a);if(s)return s;if(n==="highlight")s=new e.MeshLambertMaterial({color:16765471,emissive:7033856,side:t.side??e.FrontSide});else if(t.isShaderMaterial&&t.uniforms?.tint?.value?.isVector3)s=t.clone(),s.uniforms={...t.uniforms,tint:{value:wa(t.uniforms.tint.value.clone())}};else if(t.isShaderMaterial&&t.uniforms?.hlDimAll)s=t.clone(),s.uniforms={...t.uniforms,hlDimAll:{value:1}};else if(t.isShaderMaterial)s=t.clone(),s.uniforms=t.uniforms,s.defines={...t.defines??{},HL_DIM_ALL:""};else{if(s=t.clone(),s.color){let i=s.color,c=.2126*i.r+.7152*i.g+.0722*i.b;i.setRGB(i.r+(c-i.r)*me,i.g+(c-i.g)*me,i.b+(c-i.b)*me)}if(s.map){let i=s.onBeforeCompile;s.onBeforeCompile=(c,l)=>{i?.call(s,c,l),c.fragmentShader=c.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), ${me.toFixed(2)});`)},s.customProgramCacheKey=()=>`${t.customProgramCacheKey?.()??""}|hl-dim`}}return s.name=`${t.name||"material"}/${n}`,s.userData={...t.userData??{},highlightVariantOf:t},o.set(a,s),s}function wa(e){let t=.2126*e.x+.7152*e.y+.0722*e.z;return e.set(e.x+(t-e.x)*me,e.y+(t-e.y)*me,e.z+(t-e.z)*me)}var fe={k:.2,minL:.34,maxL:.93,chroma:2.4,maxC:.12,hue:{pull:.5,toward:40,warm:[20,85],capAt:[45,70],capC:[.12,.06]},neutralC:[.015,.03],coolKeep:.35,darkL:[.38,.46],darkGain:.35,darkLift:[.3,.5],paleL:[.65,.72],paint:{c0:.01,c1:.018,l0:.45,l1:.6}};function xa(e,t){let{c0:n,c1:r,l0:o,l1:a}=fe.paint,s=i=>Math.max(0,Math.min(1,i));return 1-(1-s((t-n)/(r-n)))*(1-s((e-o)/(a-o)))}var tn=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},Sa=e=>255*(e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055);function se(e){let t=parseInt(e.slice(1),16),n=tn(t>>16&255),r=tn(t>>8&255),o=tn(t&255),a=Math.cbrt(.4122214708*n+.5363325363*r+.0514459929*o),s=Math.cbrt(.2119034982*n+.6806995451*r+.1073969566*o),i=Math.cbrt(.0883024619*n+.2817188376*r+.6299787005*o);return[.2104542553*a+.793617785*s-.0040720468*i,1.9779984951*a-2.428592205*s+.4505937099*i,.0259040371*a+.7827717662*s-.808675766*i]}function nn([e,t,n]){let r=(e+.3963377774*t+.2158037573*n)**3,o=(e-.1055613458*t-.0638541728*n)**3,a=(e-.0894841775*t-1.291485548*n)**3;return[4.0767416621*r-3.3077115913*o+.2309699292*a,-1.2684380046*r+2.6097574011*o-.3413193965*a,-.0041960863*r-.7034186147*o+1.707614701*a]}var ur=e=>e.every(t=>t>=-1e-4&&t<=1+1e-4);function Qe(e){let[t,n,r]=e,o=nn([t,n,r]);if(!ur(o)){let a=0,s=1;for(let i=0;i<20;i++){let c=(a+s)/2;ur(nn([t,n*c,r*c]))?a=c:s=c}n*=a,r*=a,o=nn([t,n,r])}return"#"+o.map(a=>Math.round(Math.max(0,Math.min(255,Sa(Math.max(0,Math.min(1,a)))))).toString(16).padStart(2,"0")).join("")}function dr(e,t={}){let[n,r,o]=se(e),a=Math.hypot(r,o),s=xa(n,a),i=fe.k*s*Math.max(0,Math.min(1,(n-fe.darkLift[0])/(fe.darkLift[1]-fe.darkLift[0]))),c=Math.min(fe.maxL,Math.max(t.minL??fe.minL,1-(1-n)*(1-i)));if(t.fromPixel===!1||a<1e-6)return Qe([c,r,o]);let l=fe,d=Math.atan2(o,r)*180/Math.PI;return d<l.hue.warm[0]||d>l.hue.warm[1]?Qe([c,r*l.coolKeep,o*l.coolKeep]):Qe([c,r,o])}var Ra=["white","grey","buff","orange","red","red-brown","brown","dark"],rn={white:"#e8e4da",grey:"#8a8d8f",buff:"#c4a574",orange:"#b8643c",red:"#9c4433","red-brown":"#8a4a3c",brown:"#6a4c3e",dark:"#2b2b2e"},ka=["brown","red-brown","red","orange","buff"];function cr(e,t=Ra){let[n,r,o]=se(e),a=t[0],s=1/0;for(let i of t){let[c,l,d]=se(rn[i]),u=Math.hypot(n-c,r-l,o-d);u<s&&(s=u,a=i)}return a}var va=.05;function mr(e,t){let n=t.family??(t.brick?cr(e,ka):null);if(!n)return{hex:e,fromPixel:!0,family:null};let r=se(e)[0]>se(rn[n])[0]+va,o=!!t.family&&cr(e)!==t.family;return r&&(t.brick||o)?{hex:rn[n],fromPixel:!1,family:n}:{hex:e,fromPixel:!0,family:n}}var Aa=!1;function $a(e,t){let n=(e?/[?&]modelWallFloor=([01])\b/.exec(e)?.[1]:void 0)??t??void 0;return n==="1"?!0:n==="0"?!1:Aa}var on;function fr(){if(on!==void 0)return on;let e=globalThis;return on=$a(e.location?.search??null,e.process?.env?.MODEL_WALL_FLOOR??null)}function hr(e,t){let n=mr(t,{brick:!0}),r=se(dr(n.hex,{fromPixel:n.fromPixel}))[0],[o,a,s]=se(e);return o<=r+1e-4?e:Qe([r,a*r/o,s*r/o])}var q={other:0,wall:1,roof:2,lid:3,trim:4,cornice:5,frontage:6,extrasStrip:7,extrasBox:8,extrasOther:9,shell:10},_a=[{name:"other",id:q.other,rgb:[0,0,0]},{name:"wall",id:q.wall,rgb:[255,255,255]},{name:"roof",id:q.roof,rgb:[255,0,0]},{name:"lid",id:q.lid,rgb:[128,0,128]},{name:"trim-decal",id:q.trim,rgb:[0,255,0]},{name:"cornice",id:q.cornice,rgb:[0,0,255]},{name:"frontage",id:q.frontage,rgb:[255,255,0]},{name:"extras-strip",id:q.extrasStrip,rgb:[255,0,255]},{name:"extras-box",id:q.extrasBox,rgb:[0,255,255]},{name:"extras-other",id:q.extrasOther,rgb:[128,128,0]},{name:"shell",id:q.shell,rgb:[0,128,128]}],pr=1,Ca=2,Fa=4e-6;var Ea=(e,t)=>e*t/2;function La(e){let t=[e[1],e[5],e[9]],n=[e[3],e[7],e[11]],r=Math.hypot(n[0],n[1],n[2]);if(!(r>1e-12))return Math.hypot(t[0],t[1],t[2]);let o=(t[0]*n[0]+t[1]*n[1]+t[2]*n[2])/r;return Math.sqrt(Math.max(0,t[0]**2+t[1]**2+t[2]**2-o*o))/r}function yr(e){try{return typeof URLSearchParams=="function"?new URLSearchParams(globalThis.location?.search??"").get(e):null}catch{return null}}function Ta(){let t=globalThis.__canalRecallThinFade??yr("thinFade");return!(t===!1||t==="0"||t==="false"||t==="off")}function Ia(){return(globalThis.__canalRecallThinDebug??yr("thinDebug"))==="owner"?"owner":null}var et=e=>Number.isInteger(e)?e.toFixed(1):String(e),Oa=e=>`vec3(${e.map(t=>(t/255).toFixed(4)).join(", ")})`,Pa=`
attribute vec2 thin;
varying float vThinM;
flat varying float vThinClass;
`,Da=`
vThinM = thin.x * 0.01; vThinClass = thin.y;
#ifdef CITY_THIN_FADE
if (thin.y > ${et(q.trim-.5)} && thin.y < ${et(q.trim+.5)}) gl_Position.z -= ${Fa.toExponential()} * gl_Position.w;
#endif
`,Ba=`
uniform float thinFocalPx;
varying float vThinM;
flat varying float vThinClass;
vec3 thinOwnerColour(float c) {
${_a.map(e=>`  if (c < ${et(e.id+.5)}) return ${Oa(e.rgb)};`).join(`
`)}
  return vec3(0.5);
}
`,Na=`
#ifdef CITY_THIN_FADE
if (vThinM > 0.0) {
  float thinPx = vThinM * thinFocalPx / max(vFacDist, 0.01);
  float thinCover = clamp((thinPx - ${et(pr)}) / ${et(Ca-pr)}, 0.0, 1.0);
  if (thinCover < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= thinCover) discard;
}
#endif
`,br=`
#ifdef CITY_THIN_OWNER
gl_FragColor = vec4(thinOwnerColour(vThinClass), 1.0);
#endif
`,sn={value:1e3};function Wa(e){if(e?.getCurrentViewport){let t=e.getCurrentViewport(Ha);if(t&&t.w>0)return t.w}return e?.getDrawingBufferSize?e.getDrawingBufferSize(Ga).y:0}var Ha={x:0,y:0,z:0,w:0,copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w,this}},Ga={x:0,y:0,set(e,t){return this.x=e,this.y=t,this},floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}};function gr(e,t,n){let r="void main() {",o=/vFacDist = length\([^;]*\);/,a="if (HL_GHOST(vHighlight)) discard;";if(!e.includes(r)||!o.test(e)||!t.includes(r)||!t.includes(a))return null;let s=e.replace(r,`${Pa}${r}`).replace(o,c=>`${c}${Da}`),i=t.replace(r,`${Ba}${r}`).replace(a,`${a}${Na}`);if(n){if(!i.includes("#include <dithering_fragment>"))return null;i=i.replace("#include <dithering_fragment>",`#include <dithering_fragment>${br}`)}else{let c=i.lastIndexOf("}");i=`${i.slice(0,c)}${br}${i.slice(c)}`}return{vertex:s,fragment:i}}function Mr(e,t,n={}){let r=n.fade??Ta(),o=n.debug===void 0?Ia():n.debug;if(!r&&!o)return e;if(e.defines={...e.defines??{},...r?{CITY_THIN_FADE:""}:{},...o?{CITY_THIN_OWNER:""}:{}},e.defaultAttributeValues={...e.defaultAttributeValues??{},thin:[0,0]},t){let s=e.onBeforeCompile;e.onBeforeCompile=function(i,c){s?.call(this,i,c);let l=gr(i.vertexShader,i.fragmentShader,!0);l&&(i.vertexShader=l.vertex,i.fragmentShader=l.fragment,i.uniforms.thinFocalPx=sn)}}else{let s=gr(e.vertexShader,e.fragmentShader,!1);if(!s)return e;e.vertexShader=s.vertex,e.fragmentShader=s.fragment,e.uniforms={...e.uniforms,thinFocalPx:sn}}let a=e.onBeforeRender;return e.onBeforeRender=function(s,i,c,...l){a?.call(this,s,i,c,...l);let d=Wa(s),u=c?.projectionMatrix?.elements,p=u?La(u):NaN;d>0&&Number.isFinite(p)&&p>0&&(sn.value=Ea(p,d))},e.userData={...e.userData??{},thinFade:r,thinDebug:o},e}var wr=e=>{let t=globalThis,n=new RegExp(`[?&]${e}=([^&]*)`).exec(t.location?.search??"");return n?decodeURIComponent(n[1]):null};function an(){let t=globalThis.__canalRecallDrawLimit??wr("drawLimit");return t===!0||t==="1"||t==="true"||t==="on"?!0:!(t===!1||t==="0"||t==="false"||t==="off")}var ja=e=>Number.isInteger(e)?`${e}.0`:`${e}`,xr=`(fogNear * (1.0 + fract(fogFar) * ${ja(8)}))`;var Ua=!0;function Sr(){if(!an())return!1;let e=globalThis.__canalRecallLandmarkHaze??wr("landmarkHaze");return e===!0||e==="1"||e==="true"||e==="on"?!0:e===!1||e==="0"||e==="false"||e==="off"?!1:Ua}var Rr="DEPTH_FADE_LIMIT_ONLY";var Va=.5,za=.38,kr=250,Ya=600,qa=.4;function vr(){let e=globalThis,t=typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("fadeStrength"):null,n=e.__canalRecallFadeStrength??t,r=n==null||n===""?NaN:Number(n);return Number.isFinite(r)?Math.max(0,Math.min(2,r)):1}var ke=e=>Number.isInteger(e)?`${e}.0`:`${e}`;var Ka=(e=vr())=>`#ifdef USE_FOG
	float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	float fadeLuma = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( fadeLuma ), fogFactor * ${ke(Va*e)} );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor * ${ke(za*e)} );
#endif`,lc=Ka(1),Ar=`uniform vec3 fogColor;
	varying vec3 vFogEye;
	#define vFogDepth length( vFogEye )
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif`,uc=`#if defined( USE_FOG ) && ! defined( DEPTH_FADE_FOG_PARS )
	${Ar}
#endif`,$r=`
#if defined( USE_FOG ) && ! defined( DEPTH_FADE_FOG_PARS )
#define DEPTH_FADE_FOG_PARS
	${Ar}
#endif
`,ln=(e,t=vr(),n=an())=>{let r=n?xr:"fogFar";return`${ke(Math.min(1,t))} * smoothstep(max(${ke(kr)}, fogNear), max(max(${ke(Ya)}, fogNear + (${r} - fogNear) * ${ke(qa)}), max(${ke(kr)}, fogNear) + 1.0), ${e})`};var Xa="canalRecallDepthFadeOptOut";function _r(e,t=Sr()){t&&e.fog!==!1?e.defines={...e.defines??{},[Rr]:""}:e.fog=!1,e.userData={...e.userData??{},[Xa]:!0}}var cn="inferred",Za=e=>I(A(e))[1]<.2,Ja=e=>{let[t,n,r]=I(A(e));return(t<45||t>340)&&n>=.15&&r<.7},Qa=e=>Za(e)?"slate":"roofTile",un=e=>Ja(e)?"brick":"stucco",ei=[{test:/glass|glaz|window|vitr|ruit|pane/,slot:"glass",confidence:"name",rule:"glazing name"},{test:/decal|sign|mural|logo|letter|clock|dial/,slot:"paint",confidence:"name",rule:"signage / decal"},{test:/door|deur|gate/,slot:"door",confidence:"name",rule:"door name"},{test:/frame|kozijn|louvre|louver|blind|shutter|rail|mullion|sash/,slot:"frame",confidence:"name",rule:"joinery name"},{test:/brick|baksteen|klinker|terracotta/,slot:"brick",confidence:"name",rule:"brick name"},{test:/slate|leien|lei$/,slot:"slate",confidence:"name",rule:"slate name"},{test:/bitumen|asphalt|tar$|felt|flatroof|flat-roof|gravel/,slot:"bitumen",confidence:"name",rule:"flat roof name"},{test:/roof|tile|pantile|dakpan|dak/,slot:Qa,confidence:"name",rule:"roof name, grey \u2192 slate, else pantile"},{test:/sandstone|stone|steen|column|marble|granite|limestone|plinth/,slot:"stone",confidence:"name",rule:"stone name"},{test:/stucco|render|plaster|pleister|concrete|beton|slab/,slot:"stucco",confidence:"name",rule:"render / concrete name"},{test:/gold|gilt|bronze|copper|brass|zinc|metal|steel|iron|lead|alu/,slot:"paint",confidence:"name",rule:"metal name (flat colour)"},{test:/wall|facade|gevel/,slot:un,confidence:"name",rule:"wall name, brick hue \u2192 brick, else stucco"},{test:/ochre|yellow|buff/,slot:un,confidence:"colour-word",rule:"ochre: yellow brick (brick hue) or render"},{test:/pink|rose/,slot:"stucco",confidence:"colour-word",rule:"pink: painted render"},{test:/moss|grass|green|blue|orange|purple|paint|teal/,slot:"paint",confidence:"colour-word",rule:"coloured paint word"},{test:/white|cream|ivory/,slot:"stucco",confidence:"colour-word",rule:"white: stucco (could be white trim)"},{test:/dark|black|charcoal|anthracite/,slot:"frame",confidence:"colour-word",rule:"dark: painted joinery / ironwork (could be a dark wall)"},{test:/red/,slot:un,confidence:"colour-word",rule:"red: brick hue \u2192 brick (could be red tile or paint)"},{test:/grey|gray/,slot:"stucco",confidence:"colour-word",rule:"grey: render (could be concrete or zinc)"}];function Cr(e){return String(e??"").toLowerCase().replace(/[-_.\s]*\d+$/,"").trim()}function ti(e){let[t,n,r]=I(A(e));return r<.22?{slot:"frame",rule:"very dark: joinery / ironwork"}:n>=.15&&(t<45||t>340)&&r<.62?{slot:"brick",rule:"brick hue"}:n<.2&&r>=.6?{slot:"stucco",rule:"pale neutral: render"}:n<.2&&r>=.22&&t>180&&t<260?{slot:"slate",rule:"blue-grey: slate"}:n<.25?{slot:"stone",rule:"neutral mid-tone: stone"}:{slot:"paint",rule:"saturated colour: paint"}}function Fr(e,t){let n=t.toLowerCase(),r=Cr(e);for(let a of ei)if(a.test.test(r))return{slot:typeof a.slot=="function"?a.slot(n):a.slot,tint:n,confidence:a.confidence,rule:a.rule};let o=ti(n);return{slot:o.slot,tint:n,confidence:"colour",rule:`no material word in "${r||"unnamed"}"; ${o.rule}`}}var Er=e=>/white|cream|ivory/.test(Cr(e)),dn=e=>typeof e=="string"&&Un.includes(e);var W=.045;var fn={ribs:{pitch:.5,min:.25,max:2,w:.09,out:.04},boards:{pitch:.4,min:.15,max:1.5,w:.05,out:.035},louvres:{pitch:.35,min:.2,max:1,w:.12,out:.12},panels:{pitch:1.2,min:.6,max:6,w:.05,out:.035}};var Uc={min:.15,max:fn.ribs.max};var fi={installGate:{groups:!0,core:!1,solidBody:!0,clusterWall:!1},houseLine:{groups:!0,core:!0,solidBody:!0,clusterWall:!0}},Ld={...fi.installGate};var Br={canal:["#6e5352","#8c7768","#977f73","#a79276","#b8a17a","#575245","#60564b","#62544d","#61584c","#655850","#655b50","#6a5454","#6f6058","#726359","#726459","#76615d","#77685d","#7a6c60","#826c66","#918174","#9a887f","#a89f8a","#6b6163","#dfdcd2"],c19:["#70564f","#6f5b52","#7a665c","#86695b","#886a5f","#857266","#8b746d","#9b887e","#a38e83","#ad9585","#61534a","#63564e","#685b52","#6f6057","#716259","#75665c","#7b6961","#7c6962","#7f6a64","#7f7664","#8e796f","#9c9181","#95787e","#dad8cf"],school:["#665247","#775744","#735d52","#786158","#8c5957","#896559","#856f63","#9d7f6d","#ad997f","#5c4f48","#61564c","#67564e","#6b5554","#6b5851","#6b5b50","#716057","#745e5b","#75655c","#78665f","#806d64","#89706b","#a19888","#614a4e","#a4a09f"],modern:["#715d53","#7c6459","#816b64","#8f7265","#9c8980","#ac9a86","#60594c","#635c4e","#6a5a50","#6c5a54","#6c5e55","#6e6256","#72675a","#776a5d","#7b6a61","#7f6f64","#807265","#886f6b","#8b7d6d","#958b79","#a29189","#695256","#a59b8d","#c8c5ba"]};var hn={"#4f4834":[215,215,215],"#463823":[216,215,215],"#5f5950":[215,215,215],"#a69873":[215,215,215],"#57423e":[215,215,215],"#473c3b":[215,215,215],"#5d5d5c":[214,215,215],"#7e573b":[215,215,215],"#705449":[215,215,215],"#7f8283":[215,214,215],"#796764":[215,215,215],"#5d534b":[215,215,215],"#7d6e52":[215,215,215],"#88735e":[215,215,215],"#88715f":[215,215,215],"#736352":[215,215,215],"#241d1c":[172,172,172],"#4b3f37":[215,215,215],"#615551":[215,215,215],"#595651":[214,215,214],"#423931":[215,215,215],"#7b6d6a":[215,214,216],"#382418":[215,215,215],"#866343":[215,215,215],"#6e6256":[215,215,215],"#625650":[205,205,205],"#252c24":[185,185,186],"#2d281b":[215,214,215],"#3b342b":[215,215,215],"#6f5c56":[215,215,215],"#393535":[215,215,215],"#786357":[215,215,215],"#383d43":[205,215,215],"#554e4a":[215,216,215],"#3d3432":[215,215,215],"#3d353c":[215,215,215],"#4e443f":[215,215,215],"#70574d":[207,207,207],"#d49662":[215,215,215],"#917b5c":[215,215,215],"#494341":[215,215,215],"#645f5f":[215,215,214],"#342a18":[215,215,215],"#825746":[215,216,215],"#99604e":[212,215,215],"#706868":[215,215,215],"#786b61":[215,215,214],"#5c5b57":[215,215,215],"#7a655b":[215,215,215],"#6f5b54":[215,215,215],"#4a3f3a":[215,214,215],"#614f44":[216,215,215],"#654e44":[215,215,215],"#6f5f53":[215,215,216],"#584d49":[215,215,215],"#d3c9b2":[215,215,215],"#544b46":[215,215,215],"#929289":[215,215,215],"#68584f":[215,215,216],"#574d47":[215,215,215],"#5e4e41":[215,215,215],"#6e605a":[215,215,215],"#605d5c":[215,215,215],"#8c7a6f":[215,215,215],"#4a3832":[165,165,166],"#81614f":[215,215,215],"#3d3533":[215,215,215],"#6d5351":[215,215,215],"#5c3d33":[214,214,215],"#906553":[215,215,215],"#65493d":[215,215,215],"#8e5f49":[215,215,215],"#8c6858":[215,215,215],"#8b5946":[215,215,215],"#665253":[209,209,209],"#3e3222":[215,215,215],"#000000":[197,198,197],"#7b081b":[215,215,215],"#383131":[215,215,215],"#3d3b37":[211,215,215],"#877d76":[214,215,215],"#191d0c":[215,214,213],"#bcab88":[215,215,215],"#656462":[215,215,215],"#3f3634":[174,174,175],"#463e3c":[197,197,198],"#453d3a":[177,177,176],"#1f1a1b":[156,156,157],"#615450":[214,215,215],"#5b4f4b":[215,215,215],"#574c4a":[215,215,215],"#413333":[215,215,215],"#7b5c53":[215,215,215],"#5f342b":[216,215,215],"#4e2422":[215,215,215],"#5b4b44":[209,209,209],"#493d32":[215,215,215],"#6a5048":[216,216,215],"#5e5855":[215,215,215],"#5e3f35":[215,215,215],"#68564f":[215,215,215],"#6b3e33":[215,214,215],"#5f3c30":[215,214,215],"#929191":[215,215,215],"#a2acb3":[215,215,215],"#8f7b65":[215,215,215],"#988e7d":[215,215,215],"#726d60":[215,215,215],"#584c45":[215,214,215],"#594643":[216,215,215],"#5e5750":[212,215,215],"#78645b":[215,215,215],"#484440":[215,215,215],"#73645e":[215,215,215],"#5c4f47":[215,215,215],"#3c3d39":[215,215,215],"#645451":[215,215,214],"#37333d":[179,179,178],"#a6856f":[215,215,215],"#574d4d":[205,205,205],"#393737":[215,215,215],"#6f4a3b":[215,214,215],"#ffa169":[212,215,215],"#576465":[216,215,216],"#71614a":[215,215,215],"#6c584f":[215,215,215],"#5b463e":[215,216,215],"#765e52":[214,215,215],"#4f4e4c":[215,215,215],"#544945":[215,215,215],"#504140":[194,195,194],"#51514f":[215,215,215],"#74665f":[215,215,215],"#735c59":[215,215,215],"#474d56":[215,215,215],"#7d6e5a":[215,215,215],"#514a43":[215,215,215],"#4e4e49":[215,215,215],"#745c51":[215,215,215],"#47403c":[215,215,215],"#4c3a37":[215,215,215],"#675d5a":[215,215,215],"#574e48":[215,215,215],"#686360":[215,215,215],"#4a413f":[215,215,215],"#423735":[215,215,215],"#756860":[215,215,215],"#5e5144":[215,215,215]};var Ud={street:{...Yt,brick:Yt.klinker},tones:Zn};var pi=["sunny","legacy"],bi="sunny";function be(e){let t=globalThis,r=/[?&]look=([\w-]+)/.exec(e??t.location?.search??"")?.[1]??t.__canalRecallLook;return pi.includes(r??"")?r:bi}var De=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},gi=e=>255*(e<=.0031308?e*12.92:1.055*e**(1/2.4)-.055),ve=e=>{let t=parseInt(e.replace("#",""),16);return[t>>16&255,t>>8&255,t&255]},pn=e=>"#"+e.map(t=>Math.round(Math.max(0,Math.min(255,t))).toString(16).padStart(2,"0")).join(""),yi=e=>.2126*e[0]+.7152*e[1]+.0722*e[2],Pe=e=>yi(ve(e).map(De)),Mi=e=>.2126*e[0]+.7152*e[1]+.0722*e[2],bt={zenith:"#9ec3ed",horizon:"#a1c6e5"};function wi(e){let t=e.sunElevationDeg*Math.PI/180,n=Pe(e.sunColour)*e.sunIntensity/Math.PI,r=Pe(e.skyColour)*e.skyIntensity/Math.PI,o=Pe(e.groundColour)*e.skyIntensity/Math.PI,a=(r+o)/2;return{flat:n*Math.sin(t)+r,sunWall:n*Math.cos(t)+a,shadeWall:a}}var xi=.55;function Si(e="#ffe2bf",t="#aca497",n=xi){let r=40*Math.PI/180,o=c=>{let l=pn(ve(bt.horizon).map(h=>h+(255-h)*c)),d=Pe(e)*2.15/Math.PI*Math.cos(r),u=(Pe(l)+Pe(t))/2/Math.PI,p=n*d/(1-n)/u;return{sunColour:e,sunIntensity:2.15,skyColour:l,groundColour:t,skyIntensity:p,sunElevationDeg:40}},a=c=>{let l=o(c),d=ve(l.sunColour).map(De),u=ve(l.skyColour).map(De),p=[0,2].map(h=>d[h]*l.sunIntensity*Math.sin(r)+u[h]*l.skyIntensity);return p[0]/p[1]},s=0,i=1;for(let c=0;c<40;c++){let l=(s+i)/2;a(l)<1?s=l:i=l}return{...o(i),whiteMix:+i.toFixed(3)}}var Oe=Si(),Nr=1/wi(Oe).sunWall,Gr={sunColour:Oe.sunColour,sunIntensity:+(Oe.sunIntensity*Nr).toFixed(4),skyColour:Oe.skyColour,groundColour:Oe.groundColour,skyIntensity:+(Oe.skyIntensity*Nr).toFixed(4)},Wr=[.85,1.6],Ri=e=>typeof e=="string"?ve(e):e;function bn(e){let t=e?De(219)/De(Mi(Ri(e))):1.106;return Math.max(Wr[0],Math.min(Wr[1],t))}function Ae(e,t){let n=ve(e).map(o=>De(o)*t),r=Math.max(1,...n);return pn(n.map(o=>gi(o/r)))}function Hr(e,t=hn[e.toLowerCase()]){return Ae(e,bn(t))}function jr(e,t,n,r=be(),o){return r!=="sunny"||n!=="measured"||e!=="brick"&&e!=="accent"?t:o?Hr(t,o):Hr(t)}var Xd=(()=>{let e=Object.keys(hn).map(ve),t=n=>n.slice().sort((r,o)=>r-o)[n.length>>1];return pn([0,1,2].map(n=>t(e.map(r=>r[n]))))})();var ki=2,vi=.62;function Ai(e,t=ki){let n=Ae(e,t);if(I(A(e))[2]>=vi)return n;let[r,o,a]=I(A(n));return a<=de[1]?n:E(U([r,o,de[1]]))}var $i=e=>Object.fromEntries(Object.entries(e).map(([t,n])=>[t,n?n.map(r=>Ai(r)):null])),am=$i(Br);var _i={anonymous:"This building has no name or date in the map data.",named:"The map data has no date for this building.",place:"A mapped place; the map data has no date for its building."},mm=new Set(Object.values(_i));var tt=["canal","c19","school","postwar","modern","tower"];var Fi=8;var Wm=16+Math.log2(Fi);var D=256,Ei=["upper","ground","door","plain","shop"],Li=2;var Um=tt.length*Li*Ei.length;var Ur=.6;function gt(e,t,n){let r=Math.imul(e|0,374761393)^Math.imul(t|0,668265263)^Math.imul(n|0,2246822519);return r=Math.imul(r^r>>>13,1274126177),((r^r>>>16)>>>0)/4294967296}function Vr(e,t){let n=0;for(let o=0;o<e.length;o+=4)n+=e[o];let r=n/(e.length/4);for(let o=0;o<e.length;o+=4){let a=Math.round(Math.max(0,Math.min(255,r+(e[o]-r)*t)));e[o]=e[o+1]=e[o+2]=a}}function zr(e){let t=new Uint8ClampedArray(D*D*4),n=(r,o,a,s,i)=>{let c=(o*D+r)*4,l=i??[a,a,a];t[c]=l[0],t[c+1]=l[1],t[c+2]=l[2],t[c+3]=s};if(e==="flat")for(let r=0;r<D;r++)for(let o=0;o<D;o++)n(o,r,Math.round((.9+(gt(o>>3,r>>3,3)-.5)*.08)*255),255);else if(e==="tile"){let a=D/8,s=D/5;for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=Math.floor(i/a),d=i%a/a,u=(c+l%2*s*.5)%D,p=Math.floor(u/s),h=u%s/s,R=.7+.22*Math.sin(h*Math.PI)-.28*Math.pow(Math.max(0,1-d*3.2),1.5)*0-.22*Math.max(0,(.18-d)/.18);R+=(gt(p,l,7)-.5)*.14,n(c,i,Math.round(Math.max(0,Math.min(1,R))*255),255)}Vr(t,Ur)}else if(e==="slate"){let a=D/11,s=D/6;for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=Math.floor(i/a),d=i%a/a,u=(c+l%2*s*.5)%D,p=Math.floor(u/s),h=u%s/s,g=.82+(gt(p,l,11)-.5)*.16-.16*Math.max(0,(.16-d)/.16);(h<.025||d<.04)&&(g=g*.7),n(c,i,Math.round(Math.max(0,Math.min(1,g))*255),255)}Vr(t,Ur)}else for(let i=0;i<D;i++)for(let c=0;c<D;c++){let l=c/D,d=i/D,u=l>.2-.06&&l<.8+.06&&d>.2-.06&&d<.82+.06,p=l>.2+.03&&l<.8-.03&&d>.2+.03&&d<.82-.03,h=Math.abs(l-.5)<.018||Math.abs(d-.5)<.018;if(p&&!h){let g=(d-.2)/.6199999999999999,R=[40+80*g*g,55+90*g*g,68+90*g*g];n(c,i,0,0,[R[0],R[1],R[2]])}else if(u)n(c,i,0,0,[236,232,221]);else{let g=.85+(gt(c>>3,i>>3,5)-.5)*.12;n(c,i,Math.round(g*255),255)}}return t}function Yr(e,t){let r=e.createElement("canvas");r.width=r.height=336;let o=r.getContext("2d",{willReadFrequently:!0});if(t)for(let l=0;l<336;l+=112)for(let d=0;d<336;d+=112)o.drawImage(t,d,l,112,112);else{let l=7,d=()=>(l=l*16807%2147483647)/2147483647;for(let u=0,p=0;p<336;p+=14,u++)for(let h=-(u%2)*24;h<336;h+=48){let g=150+d()*50;o.fillStyle=`rgb(${g},${g*.92},${g*.86})`,o.fillRect(h,p,48,14)}}o.strokeStyle="rgba(235,223,205,0.18)",o.lineWidth=1.7;for(let l=0,d=6;d<336;d+=14,l++){o.beginPath(),o.moveTo(0,d),o.lineTo(336,d),o.stroke();for(let u=l%2*24;u<336;u+=48)o.beginPath(),o.moveTo(u,d),o.lineTo(u,d+14),o.stroke()}let a=o.getImageData(0,0,336,336),s=a.data,i=0;for(let l=0;l<s.length;l+=4)i+=(s[l]+s[l+1]+s[l+2])/3;i/=s.length/4;let c=i>0?Math.min(2.4,225/i):1;for(let l=0;l<s.length;l+=4){let d=(s[l]+s[l+1]+s[l+2])/3,u=Math.min(255,(d+(i-d)*.7)*c);s[l]=s[l+1]=s[l+2]=u,s[l+3]=255}return o.putImageData(a,0,0),r}function qr(e){let t=e.createElement("canvas");t.width=64,t.height=128;let n=t.getContext("2d"),r=n.createLinearGradient(0,0,0,128);return r.addColorStop(0,"#8aa1b0"),r.addColorStop(.5,"#4d606c"),r.addColorStop(1,"#3c474e"),n.fillStyle=r,n.fillRect(0,0,64,128),n.fillStyle="rgba(235,242,248,0.16)",n.beginPath(),n.moveTo(10,0),n.lineTo(34,0),n.lineTo(4,70),n.lineTo(-20,70),n.closePath(),n.fill(),t}function Kr(e){let t=e.createElement("canvas");t.width=Se,t.height=Re;let n=t.getContext("2d"),r=n.createImageData(Se,Re);for(let o=0;o<Re;o++)for(let a=0;a<Se;a++){let s=(o*Se+a)*4,i=Vt(a,o);r.data[s]=r.data[s+1]=r.data[s+2]=i,r.data[s+3]=255}return n.putImageData(r,0,0),t}function Xr(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d");n.fillStyle="#ffffff",n.fillRect(0,0,128,128),n.fillStyle="rgba(0,0,0,0.10)";for(let r=0;r<128;r+=16)n.fillRect(r,0,1.5,128);return t}function Zr(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=23,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<128;s++){let i=(a()-.5)*3;for(let c=0;c<128;c++){let l=(s*128+c)*4,d=a()<.012?-14:0,u=243+(a()-.5)*8+i+d;r.data[l]=r.data[l+1]=r.data[l+2]=u,r.data[l+3]=255}}return n.putImageData(r,0,0),t}function Jr(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=11,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<r.data.length;s+=4){let i=228+(a()-.5)*16;r.data[s]=r.data[s+1]=r.data[s+2]=i,r.data[s+3]=255}return n.putImageData(r,0,0),n.fillStyle="rgba(80,70,60,0.18)",n.fillRect(0,0,128,1.5),t}function yt(e,t){let n=zr(t),r=Math.round(Math.sqrt(n.length/4)),o=e.createElement("canvas");o.width=o.height=r;let a=o.getContext("2d"),s=a.createImageData(r,r);for(let i=0;i<n.length;i+=4)s.data[i]=n[i],s.data[i+1]=n[i+1],s.data[i+2]=n[i+2],s.data[i+3]=255;return a.putImageData(s,0,0),o}var Ti=238;function Qr(e,t){let r=e.createElement("canvas");r.width=r.height=336;let o=r.getContext("2d",{willReadFrequently:!0});if(t)for(let l=0;l<336;l+=112)for(let d=0;d<336;d+=112)o.drawImage(t,d,l,112,112);else{let l=13,d=()=>(l=l*16807%2147483647)/2147483647;for(let u=0,p=0;p<336;p+=14,u++)for(let h=-(u%2)*24;h<336;h+=48){let g=165+d()*30;o.fillStyle=`rgb(${g},${g*.93},${g*.88})`,o.fillRect(h,p,48,14)}}o.strokeStyle="rgba(245,240,230,0.26)",o.lineWidth=1.2;for(let l=0,d=6;d<336;d+=14,l++){o.beginPath(),o.moveTo(0,d),o.lineTo(336,d),o.stroke();for(let u=l%2*24;u<336;u+=48)o.beginPath(),o.moveTo(u,d),o.lineTo(u,d+14),o.stroke()}let a=o.getImageData(0,0,336,336),s=a.data,i=0;for(let l=0;l<s.length;l+=4)i+=(s[l]+s[l+1]+s[l+2])/3;i/=s.length/4;let c=i>0?Math.min(2.6,Ti/i):1;for(let l=0;l<s.length;l+=4){let d=(s[l]+s[l+1]+s[l+2])/3,u=Math.min(255,(d+(i-d)*.82)*c);s[l]=s[l+1]=s[l+2]=u,s[l+3]=255}return o.putImageData(a,0,0),r}function eo(e){let t=e.createElement("canvas");t.width=t.height=128;let n=t.getContext("2d"),r=n.createImageData(128,128),o=31,a=()=>(o=o*16807%2147483647)/2147483647;for(let s=0;s<128;s++)for(let i=0;i<128;i++){let c=(s*128+i)*4,l=246+(a()-.5)*3;r.data[c]=r.data[c+1]=r.data[c+2]=l,r.data[c+3]=255}return n.putImageData(r,0,0),t}function to(e){let t=e.createElement("canvas");t.width=t.height=4;let n=t.getContext("2d");return n.fillStyle="#fff",n.fillRect(0,0,4,4),t}var ge=e=>Number.isInteger(e)?e.toFixed(1):String(e);var $e={x0:.28,x1:.72,y0:.3,y1:.8,frame:.035},no=`
void cityWindowGrid(vec2 m, inout vec3 c, inout vec2 mk) {
  vec2 cell = fract(m / vec2(${ge(3)}, ${ge(3.2)}));
  vec2 lo = vec2(${ge($e.x0)}, ${ge($e.y0)}), hi = vec2(${ge($e.x1)}, ${ge($e.y1)});
  vec2 aa = max(fwidth(cell), vec2(1e-4));
  vec2 inO = smoothstep(lo - aa, lo + aa, cell) * (1.0 - smoothstep(hi - aa, hi + aa, cell));
  vec2 lg = lo + ${ge($e.frame)}, hg = hi - ${ge($e.frame)};
  vec2 inG = smoothstep(lg - aa, lg + aa, cell) * (1.0 - smoothstep(hg - aa, hg + aa, cell));
  float outer = inO.x * inO.y, glass = inG.x * inG.y;
  // far away the cells shrink under a pixel: fade the grid to the wall rather than shimmer
  float fade = 1.0 - smoothstep(0.08, 0.2, max(aa.x, aa.y));
  vec3 win = mix(vec3(0.86, 0.85, 0.82), mix(vec3(0.17, 0.21, 0.25), vec3(0.33, 0.39, 0.44), cell.y), glass);
  float k = outer * fade;
  c = mix(c, win, k);
  mk.r *= 1.0 - k;
  mk.g *= 1.0 - k;
}`;var ro={minFilter:"LinearMipmapLinear",magFilter:"Linear",generateMipmaps:!0};function Ii(e,t){let n=t.coarse?128:256,r=e==="facadeCells"?Math.min(t.gpuMaxAnisotropy,t.coarse?4:16):4;return{...ro,cellPx:n,anisotropy:r,tierScale:1}}function Oi(e,t){if(!t.enabled||t.coarse||t.tier!=="high")return Ii(e,t);let n=Number.isFinite(t.gpuMaxAnisotropy)&&t.gpuMaxAnisotropy>=1?t.gpuMaxAnisotropy:1,r=Number(t.cellPx),o=Number.isInteger(r)&&r>256&&r<=512&&r%32===0?r:256,a=Number(t.facadeAnisotropy),s=e==="facadeCells"?Number.isFinite(a)&&a>=1?Math.min(a,16):4:16;return{...ro,cellPx:o,anisotropy:Math.min(n,s),tierScale:o/256}}function Pi(){try{let e=globalThis,t=Number(e.__canalRecallTexAniso??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("texAniso"):null)??NaN);return Number.isFinite(t)&&t>=1?t:null}catch{return null}}function Di(){try{let e=globalThis,t=e.__canalRecallTexturePolicy??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("texturePolicy"):null);return!(t===!1||t==="0"||t==="false"||t==="off")}catch{return!0}}function Bi(){try{let e=globalThis,t=Number(e.__canalRecallCellPx??(typeof URLSearchParams=="function"?new URLSearchParams(e.location?.search??"").get("cellPx"):null)??NaN);return Number.isFinite(t)&&t>0?t:null}catch{return null}}function Ni(){let e=globalThis.__canalPerf?.tier;return e==="low"||e==="mid"||e==="high"?e:null}function Wi(){return!!globalThis.matchMedia?.("(pointer: coarse)").matches}function oo(e,t){return Oi(e,{tier:Ni(),coarse:Wi(),gpuMaxAnisotropy:t,enabled:Di(),cellPx:Bi(),facadeAnisotropy:Pi()})}var Be=(e,t)=>`(${e}.g + 1.0 - ${t}.a)`;function Hi(){let e=globalThis;return(e.__canalRecallMaskFormat??new URLSearchParams(e.location?.search??"").get("maskFormat"))==="rg"?"rg":"r8"}function so(e,t,n=Hi()){let r=t.length>>1;if(e.length!==r*4)throw new Error(`packMask: ${e.length} colour bytes for ${r} mask texels`);if(n==="rg"){for(let a=0;a<r;a++)e[a*4+3]=255;return{colour:e,mask:t,channels:2}}let o=new Uint8Array(r);for(let a=0;a<r;a++)o[a]=t[a*2],e[a*4+3]=255-t[a*2+1];return{colour:e,mask:o,channels:1}}var Gi=70,ji=190,Ui=.5,ao=15,io=40;var gn="12.0";var lo=[-1,-1];var uo=[-1,-1],co=()=>[Gi,ji,Ui],Mt=e=>Number.isInteger(e)?e.toFixed(1):String(e),mo=`
uniform vec2 roofLayers;
uniform vec3 roofTier;
vec3 roofTierColour(vec3 fine, vec2 uv, float layer, float dist) {
  if (roofLayers.x < 0.0 || layer < roofLayers.x - 0.5 || layer > roofLayers.y - 0.5) return fine;
  float mid = smoothstep(roofTier.x - ${Mt(ao)}, roofTier.x + ${Mt(ao)}, dist);
  if (mid <= 0.0) return fine;
  float far = smoothstep(roofTier.y - ${Mt(io)}, roofTier.y + ${Mt(io)}, dist);
  vec3 coarse = texture(cells, vec3(uv * roofTier.z, layer)).rgb;
  vec3 flatMean = textureLod(cells, vec3(uv, layer), ${gn}).rgb;
  return mix(mix(fine, coarse, mid), flatMean, far);
}`;var Vi={threshold:20,taps:9,spread:1,grad:.85,sdf:1},zi=`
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
}`;function yn(e=Vi,t=1){let n=Number.isFinite(t)&&t>0?t:1;return{cellTaps:[e.threshold*n,e.taps,e.spread,e.grad],cellTapsSdf:e.sdf}}var fo=`${$r}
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
${zi}
#endif
void cellTierSample(vec3 p, float dist, out vec3 c, out vec2 m) {
#ifdef CELL_LOD_BIAS
  vec4 cc = texture(cells, p, cellLodBias); vec2 mm = texture(masks, p, cellLodBias).rg;
#else
  vec4 cc = texture(cells, p); vec2 mm = texture(masks, p).rg;
#endif
  c = cc.rgb; m = vec2(mm.r, ${Be("mm","cc")});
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
  // ?farWindows with painted windows only (?windowSdf=0): the cell keeps its windows until
  // the screen-footprint tier flattens them; faces with no UV footprint (far prisms, UV 0) still take the depth fade.
  float farWinUv = max(length(dFdx(p.xy)), length(dFdy(p.xy)));
  if (farWinUv <= 0.0) far = max(far, ${ln("dist")});
#else
  far = max(far, ${ln("dist")});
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
      c = mix(c, tc.rgb, cellTapW); m = mix(m, vec2(tm.r, ${Be("tm","tc")}), cellTapW);
    }
  }
#endif
  if (far <= 0.0) return;
  vec4 fc = textureLod(cells, p, ${gn}); vec2 fm = textureLod(masks, p, ${gn}).rg;
  c = mix(c, fc.rgb, far); m = mix(m, vec2(fm.r, ${Be("fm","fc")}), far);
}`,Yi=[1,2];function Mn(e,t=Yi){return{cellAniso:Number.isFinite(e)&&e>=1?e:1,cellAnisoRule:[1,1,t[0],t[1]]}}var qi=.5,xt={sunAzimuthDeg:215,sunElevationDeg:40,sunColour:"#ffe9cc",sunIntensity:2.15,skyColour:"#e3ebf6",groundColour:"#998a72",skyIntensity:1.75,shadows:!0,shadowMapSize:2048,shadowIntensity:1-qi};var ff={...xt,...Gr};function Ki(e,t){let n=e*Math.PI/180,r=t*Math.PI/180;return[Math.sin(n)*Math.cos(r),Math.cos(n)*Math.cos(r),Math.sin(r)]}var po=Ki(xt.sunAzimuthDeg,xt.sunElevationDeg),St=(()=>{let e=xt.sunAzimuthDeg*Math.PI/180;return[Math.sin(e),Math.cos(e)]})(),wt=[St[0]*.6,St[1]*.6,.8],ho=.84;function bo(e){let t=e[0]*wt[0]+e[1]*wt[1]+e[2]*wt[2];return Math.max(.5,Math.min(1,.58+.42*Math.max(0,t)))}var Xi=bo([0,0,1]),nt=e=>Number.isInteger(e)?e.toFixed(1):String(+e.toFixed(6)),Rt=`
  float shade;
  if (abs(n.z) < 0.5) { vec2 h = normalize(n.xy + vec2(1e-6, 0.0)); shade = ${nt(ho)} + ${nt(1-ho)} * (0.5 + 0.5 * dot(h, vec2(${nt(St[0])}, ${nt(St[1])}))); }
  else if (n.z < 0.0) shade = 0.5;
  else shade = clamp(0.58 + 0.42 * max(0.0, dot(n, vec3(${wt.map(nt).join(", ")}))), 0.5, 1.0);`;var wn;function Zi(e,t){let n=e?/[?&]wallRule=(\w+)/.exec(e)?.[1]:void 0,r=n??t??"";return r==="1"||r==="on"||r==="true"}function Ji(){if(wn!==void 0)return wn;let e=globalThis;return wn=Zi(e.location?.search??null,e.process?.env?.WALL_RULE??null)}var Qi=new Set(["#7a3e2c","#4e3027","#9a5236","#b39468","#6d6560","#2a2a2a","#e6e2d8","#d9ccaa","#9a9a94","#c8bb9c","#ece9e0","#e4dcc4","#26392f","#1e1e1e","#5a2224","#23303f","#7c7f7c","#4a3426","#7a5a3a","#9a5240","#7d7871","#ac624e"]);function el(e,t){return t==="measured"?"measured":Qi.has(e.toLowerCase())?"guessed":"measured"}function go(e,t,n){return!Ji()||n==="measured"||e!=="brick"&&e!=="accent"?n:el(t,n)==="measured"?"measured":n}var xn={offset:.05,floor:.14,ceil:.6,paleL:.62,buff:{l:.5,s:.3,h:[35,65]},sat:[.12,.5],greyBelowS:.12,profileGain:.4};function tl(e){let[t,n,r]=I(A(e)),o=xn.buff;return r<xn.paleL&&!(r>=o.l&&n>=o.s&&t>=o.h[0]&&t<=o.h[1])}function yo(e){if(!tl(e))return null;let[t,n,r]=I(A(e)),o=xn;return E(U([t,n<o.greyBelowS?n:Math.min(o.sat[1],Math.max(o.sat[0],n)),Math.min(o.ceil,Math.max(o.floor,r+o.offset))]))}var Mo=[.4,2.5],nl=["brick","accent","stucco"];function rl(e){let t=(e?.white?bn(e.white):1.106)*(e?.stripOverDrawn??1);return Math.max(Mo[0],Math.min(Mo[1],t))}var ol=["brick","accent"];function wo(e,t,n,r,o=be()){return o!=="sunny"||r==="measured"?t:n?nl.includes(e)?Ae(t,rl(n)):t:ol.includes(e)?Ae(t,1.106):t}var B=[{name:"magnified (rho < 1)",rgb:[255,0,0]},{name:"rho 1-2",rgb:[255,255,0]},{name:"rho 2-4",rgb:[0,255,0]},{name:"rho 4-8",rgb:[0,255,255]},{name:"rho 8-16",rgb:[0,0,255]},{name:"rho 16-tier",rgb:[255,128,0]},{name:"tier far > 0",rgb:[255,0,255]},{name:"depth-fade far > 0 (tier 0)",rgb:[255,255,255]},{name:"under fade > 0",rgb:[128,0,255]},{name:"roof layer",rgb:[128,128,128]}];var Cf=B.length-1,sl=3;var al=520,il=al.toFixed(1),ll=String(sl),N=e=>`vec3(${e.map(t=>(t/255).toFixed(4)).join(", ")})`,So=`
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
#endif`;function rt(e){try{return typeof URLSearchParams=="function"?new URLSearchParams(globalThis.location?.search??"").get(e):null}catch{return null}}var ul=1.25,xo=[2.5,5],cl={footprint:1,fadePx:[2,4],frameMinPx:0,barPx:[0,0],tent:!0};function dl(){let t=globalThis.__canalRecallWindowSdfBand??rt("windowSdfBand");return!(t===!1||t==="0"||t==="false"||t==="off")}var kt=(e,t)=>{if(e==null)return null;let n=e.split(",").map(Number);return n.length===t&&n.every(r=>Number.isFinite(r)&&r>=0)?n:null};function ml(){let e=cl,t=kt(rt("windowSdfFoot"),1)?.[0]??e.footprint,n=kt(rt("windowSdfFade"),2)??e.fadePx,r=kt(rt("windowSdfFrameMin"),1)?.[0]??e.frameMinPx,o=kt(rt("windowSdfBar"),2)??e.barPx;return{band:[dl()?1:0,t,n[0],n[1]],shape:[r,o[0],o[1],e.tent?1:0]}}var Sn=null;function Ro(){let e=`${globalThis.location?.search??""}|${String(globalThis.__canalRecallWindowSdfBand)}`;Sn?.key!==e&&(Sn={key:e,v:ml()});let t=Sn.v;return{windowSdfBand:{value:[...t.band]},windowSdfShape:{value:[...t.shape]}}}var ae=["#6f8796","#2f4350","#1d2a33"],vt=e=>N([parseInt(e.slice(1,3),16),parseInt(e.slice(3,5),16),parseInt(e.slice(5,7),16)]),ko=`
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
  vec2 cell = vec2(${il}, head.y);
  vec2 p = fract(uv) * cell;
  // The pixel's footprint from the continuous uv (fract jumps at the cell seam), in canvas px per framebuffer px.
  vec2 fpx = max(fwidth(uv * cell), vec2(1e-3));
  vec2 fw = fpx * (band ? windowSdfBand.y : ${ul.toFixed(2)});
#ifdef CELL_TAPS
  // The footprint prefilter's taps (roofTier.ts, lane R4-D #246) widen the edge box with the wall under the windows.
  fw *= mix(1.0, cellTapsSdf, cellTapW);
#endif
  vec2 fade = band ? windowSdfBand.zw : vec2(${xo[0].toFixed(1)}, ${xo[1].toFixed(1)});
  for (int i = 0; i < ${ll}; i++) {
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
    vec3 gc = g < 0.55 ? mix(${vt(ae[0])}, ${vt(ae[1])}, g / 0.55) : mix(${vt(ae[1])}, ${vt(ae[2])}, (g - 0.55) / 0.45);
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
#endif`;var pl=["default","osm","3dbag","ahn","pdok-ortho","vision-judge","bag","monument-text","streetlevel-measured","reviewed"],oh=new Map(pl.map((e,t)=>[e,t]));var O=["reviewed","default"],lh={plotWidthM:["bag","3dbag","streetlevel-measured",...O],depthM:["bag","3dbag",...O],eavesHeightM:["ahn","3dbag","streetlevel-measured",...O],ridgeHeightM:["ahn","3dbag","streetlevel-measured",...O],ridgeSagM:["ahn","streetlevel-measured",...O],storeys:["3dbag","osm","monument-text","streetlevel-measured",...O],storeyHeights:["streetlevel-measured",...O],hasSouterrain:["osm","monument-text","streetlevel-measured",...O],hasBelEtage:["osm","monument-text","streetlevel-measured",...O],gable:["monument-text","streetlevel-measured",...O],gableOrnament:["monument-text","streetlevel-measured",...O],corniceType:["monument-text","streetlevel-measured",...O],dressings:["monument-text","streetlevel-measured",...O],windowType:["monument-text","streetlevel-measured",...O],puiType:["monument-text","streetlevel-measured",...O],hoistBeam:["monument-text","streetlevel-measured",...O],bays:["monument-text","streetlevel-measured",...O],bayOffsetsM:["streetlevel-measured",...O],doorPositionM:["streetlevel-measured",...O],hoistBeamOffsetM:["streetlevel-measured",...O],leanDeg:["streetlevel-measured",...O],brick:["streetlevel-measured",...O]};var Th=Object.freeze({shell:"3",roof:"11",frontage:"4",opening:"20",glazedBay:"1",facadeDetail:"11",ornament:"2",dormer:"8",nativeAperture:"1",cornice:"6",crown:"5",entrance:"9",hoist:"1"});var pp={jamb:.32,out:2*W,entH:.42,maxTympanumH:1.4};var Ml=.012,bp=W-Ml,gp=2*W;var yp={postW:.14,postOut:3*W,railH:.12,railOut:2*W,maxSegM:9};var wl={postW:.1,postOut:3*W,railH:.1,railOut:2*W,maxSegM:9};var Mp={back:W,out:2*W,minH:.15},wp={...wl,postOut:4*W,railOut:3*W};var xl={from:.15,to:.92,joint:.06,back:W,out:2*W,minW:.4};var xp={post:.24,postOut:4*W,sillH:.12,sillOut:.15,headGap:.06,maxSegM:9};var Sp={bayOut:.45,flushOut:2*W,post:.18,slabH:.18,transomH:.1,slabOverhang:.18,maxSegM:9,postOut:2*W,slabOut:4*W};var Rn={horizontalBars:[.25,.5,.75],horizontalBarWidthsM:[.03,.06,.03],mullionWidthM:.03},ug={sash:{verticalBars:[.5],horizontalBars:[.55]},"two-light":{verticalBars:[.5],horizontalBars:[.8]},"sash-small-panes":{verticalBars:[1/3,2/3],horizontalBars:[.25,.5,.75]},cross:{verticalBars:[.5],horizontalBars:[.36]},plain:{},arched:{verticalBars:[.5],horizontalBars:[.55]},shop:{},ladder:{horizontalBars:[.2,.4,.6,.8]},"sash-6-over-6":{verticalBars:[1/3,2/3],...Rn},"sash-8-over-8":{verticalBars:[.25,.5,.75],...Rn},"sash-4-over-4":{verticalBars:[.5],...Rn},"sash-1-over-1":{horizontalBars:[.5],horizontalBarWidthsM:[.06]},"sash-9-over-9":{verticalBars:[1/3,2/3],horizontalBars:[1/6,1/3,.5,2/3,5/6],horizontalBarWidthsM:[.03,.03,.06,.03,.03],mullionWidthM:.03},"six-pane":{verticalBars:[.5],horizontalBars:[1/3,2/3],mullionWidthM:.045},"t-window":{horizontalBars:[.76],horizontalBarWidthsM:[.07],diagonalBars:[[[.5,.05],[.5,.73]]]},"small-over-one":{verticalBars:[.5],horizontalBars:[.62,.81],horizontalBarWidthsM:[.06,.03],mullionWidthM:.045,diagonalBars:[[[1/3,.65],[1/3,.95]],[[2/3,.65],[2/3,.95]]]},"cross-transom":{verticalBars:[.5],horizontalBars:[.6],horizontalBarWidthsM:[.07],diagonalBars:[[[.25,.05],[.25,.95]],[[.75,.05],[.75,.95]],[[.05,.3],[.95,.3]],[[.05,.8],[.95,.8]]]},"casement-toplight":{verticalBars:[.5],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05},"casement-transom":{horizontalBars:[.8],horizontalBarWidthsM:[.05]},"casement-gridded-toplight":{verticalBars:[.5],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05,diagonalBars:[[[.25,.81],[.25,.95]],[[.75,.81],[.75,.95]]]},"casement-triple":{verticalBars:[.27,.73],mullionWidthM:.05},"casement-toplight-double":{verticalBars:[.25,.5,.75],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05},"casement-gridded-toplight-double":{verticalBars:[.25,.5,.75],horizontalBars:[.8],horizontalBarWidthsM:[.05],mullionWidthM:.05,diagonalBars:[.125,.375,.625,.875].map(e=>[[e,.81],[e,.95]])},"casement-pair":{verticalBars:[.5],mullionWidthM:.05},"casement-small-panes":{verticalBars:[.25,.5,.75],horizontalBars:[.36,.8],horizontalBarWidthsM:[.03,.05],mullionWidthM:.05},"casement-sidelights-toplight":{verticalBars:[.14,.86],horizontalBars:[.86],horizontalBarWidthsM:[.035],mullionWidthM:.035}};var _o=["spout","neck","raised-neck","bell","step","point","cornice","flat","shouldered"];var Co=["slate","black-tile","red-tile","bitumen","zinc","copper"];var kn=64;var J1=[...Co,"flat-bitumen","unknown"];var Fo={canal:2.5,c19:2.2,school:1.6,postwar:1.8,modern:2.1,tower:1.5},f=(e,t,n,r,o)=>({name:e,kind:t,byte:n,...r!==void 0?{bit:r,width:o}:{}}),vn=[f("wall","rgb",0),f("wallMaterial","bits",3,0,4),f("wallSrc","bits",3,4,2),f("lifted","bits",3,6,1),f("frame","rgb",4),f("frameSrc","bits",7,0,2),f("glassTone","bits",7,2,3),f("style","bits",7,5,3),f("wallHcm","u16",8),f("plinthDm","u8",10),f("seed","u8",11),f("roof","rgb",12),f("roofMaterial","bits",15,0,4),f("roofSrc","bits",15,4,2),f("lid","bits",15,6,1),f("storeys","u8",16),f("groundDm","u8",17),f("upperDm","u8",18),f("atticDm","u8",19),f("baysGround","u8",20),f("baysUpper","u8",21),f("baysAttic","u8",22),f("doorBay","u8",23),f("windowKind","u8",24),f("windowHead","bits",25,0,3),f("archRing","bits",25,3,2),f("keystone","bits",25,5,1),f("tympanum","bits",25,6,2),f("windowShare","u8",26),f("windowHeightQ","u8",27),f("cornice","bits",28,0,3),f("corniceDepthDm","bits",28,3,3),f("hoist","bits",28,6,1),f("shutters","bits",28,7,1),f("basement","bits",29,0,2),f("souterrain","bits",29,2,1),f("stoop","bits",29,3,1),f("balconies","bits",29,4,1),f("bayWindow","bits",29,5,1),f("tallGround","bits",29,6,1),f("dormers","bits",29,7,1),f("statedMask","u8",30),f("mirrored","bits",31,0,1),f("shareQ","bits",31,1,7),f("accent","rgb",32),f("bands","bits",35,0,3),f("bandLines","bits",35,3,3),f("sills","bits",35,6,1),f("quoins","bits",35,7,1),f("spekSpacing","u8",36),f("spekCourses","u8",37),f("surround","bits",38,0,3),f("archRingColour","bits",38,3,2),f("quoinsKind","bits",38,5,2),f("bandSillCm","u8",39),f("bandHeadCm","u8",40),f("bandTransomAt","u8",41),f("band","rgb",42),f("bandsSrc","bits",45,0,2),f("surroundSrc","bits",45,2,2),f("keystoneSrc","bits",45,4,2),f("quoinsSrc","bits",45,6,2),f("windowRevealCm","u8",46),f("doorRevealCm","u8",47),f("groundKind","bits",48,0,4),f("groundSrc","bits",48,4,2),f("awning","bits",48,6,1),f("stallriserOn","bits",48,7,1),f("entrance","bits",49,0,3),f("glazing","bits",49,3,2),f("stallriser","bits",49,5,2),f("fasciaOn","bits",49,7,1),f("fascia","rgb",50),f("shopPaint","rgb",53),f("displayWindows","u8",56),f("fasciaHeightDm","u8",57),f("stallriserDm","u8",58),f("shopStoreys2","bits",59,0,1),f("souterrainUnderStoop","bits",59,1,1),f("ribbonStorey1","bits",59,2,1),f("door","rgb",60)],Q1=new Map(vn.map(e=>[e.name,e]));var S=e=>Number.isInteger(e)?e.toFixed(1):String(e),$t=e=>`vec3(${[1,3,5].map(t=>(parseInt(e.slice(t,t+2),16)/255).toFixed(5)).join(", ")})`;function Rl(){let e=t=>`((frT${t>>4}[${t>>2&3}] >> ${(t&3)*8}u) & 255u)`;return vn.map(t=>t.kind==="rgb"?`vec3 fr_${t.name}() { return vec3(float(${e(t.byte)}), float(${e(t.byte+1)}), float(${e(t.byte+2)})) / 255.0; }`:t.kind==="u16"?`float fr_${t.name}() { return float(${e(t.byte)} | (${e(t.byte+1)} << 8u)); }`:t.kind==="u8"?`float fr_${t.name}() { return float(${e(t.byte)}); }`:`float fr_${t.name}() { return float((${e(t.byte)} >> ${t.bit}u) & ${(1<<t.width)-1}u); }`).join(`
`)}var kl=`float frPitch(float style) { ${tt.map((e,t)=>`if (style < ${S(t+.5)}) return ${S(Fo[e])};`).join(" ")} return 2.0; }`,vl=1;var ie=.0625,We=.22,He=.012,Oo=1.35,Al=.14,Eo=He/ie+He/We-He/ie*(He/We),$l=Eo*Oo+(1-Eo),Lo=[1,0,.35,0,0,0,0],_l=.6,An=.125,To=.22,Io=[.55,.7],Cl=.5,_e=[[1,2,0,0,0],[3,4,0,0,0],[2,2,0,0,0],[1,1,0,0,0],[2,1,0,0,0],[1,1,0,0,0],[2,1,0,0,0],[1,5,0,0,0],[3,4,0,0,0],[4,4,0,0,0],[3,6,0,0,0],[2,3,0,0,0],[2,1,1,1,.3],[1,1,4,1,.3],[2,1,2,1,.3],[2,1,1,1,.25],[2,1,2,1,.25],[2,1,4,2,.3],[3,1,3,1,.25],[2,1,2,1,.25],[2,1,6,2,.3],[2,1,0,0,0],[2,4,0,0,0],[3,1,1,1,.25]],_t=.04,Fl=.45,Ct=[0,.25,.4,.55,.5],El=e=>e.map(t=>`vec4(${t.map(S).join(", ")})`).join(", "),Ll=`
const vec4 FR_PANES[${_e.length}] = vec4[${_e.length}](${El(_e.map(e=>e.slice(0,4)))});
const float FR_PANE_TOP[${_e.length}] = float[${_e.length}](${_e.map(e=>S(e[4])).join(", ")});
// Bars dividing [a, b] into n parts (n - 1 bars of FR_BAR), box-filtered; their area share once a part is under a pixel.
float frBars(float x, float a, float b, float n, float fw) {
  if (n < 1.5) return 0.0;
  float part = (b - a) / n, t = (x - a) / part, d = abs(t - floor(t + 0.5)) * part;
  if (t < 0.5 || t > n - 0.5) return 0.0;
  float c = clamp(0.5 + (${S(_t/2)} - d) / fw, 0.0, 1.0);
  return mix(c, ${S(_t)} / part, smoothstep(0.5 * part, part, fw));
}
// Glazing bars of a window kind over the pane [x0, x1] x [y0, y1]; a transom bar under the toplight.
float frGlazing(vec2 p, vec2 fw, float x0, float x1, float y0, float y1, float kind) {
  int k = int(clamp(kind, 0.0, ${S(_e.length-1)}) + 0.5);
  vec4 g = FR_PANES[k]; float top = FR_PANE_TOP[k];
  float split = top > 0.0 ? y1 - (y1 - y0) * top : y1;
  float c;
  if (p.y < split) c = max(frBars(p.x, x0, x1, g.x, fw.x), frBars(p.y, y0, split, g.y, fw.y));
  else c = max(frBars(p.x, x0, x1, g.z, fw.x), frBars(p.y, split, y1, g.w, fw.y));
  if (top > 0.0) c = max(c, frCover(p.y, split - ${S(_t/2)}, split + ${S(_t/2)}, fw.y));
  return c;
}
// The reveal's shadow on the glass: a strip along the head and the left jamb as deep as the reveal (sun from the upper left).
float frReveal(vec2 p, vec2 fw, float x0, float y1, float depth) {
  return max(frCover(p.x, x0, x0 + depth, fw.x), frCover(p.y, y1 - depth, y1, fw.y)) * ${S(Fl)};
}
float frHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Brick coursing, mean 1 over the wall; it fades to its mean as a course falls under about two pixels. Brick patches
// (two bricks x two courses) carry the brick's texture further out (FR_MOTTLE, S6c).
float frBrick(vec2 w, vec2 fw, float material, float contrast) {
  float amp = material < 0.5 ? ${S(Lo[0])} : (material > 1.5 && material < 2.5 ? ${S(Lo[2])} : 0.0);
  if (amp <= 0.0) return 1.0;
  float prow = floor(w.y / ${S(An)}), pcol = floor((w.x + mod(prow, 2.0) * ${S(.5*To)}) / ${S(To)});
  float brickPatch = 1.0 + amp * contrast * ${S(_l)} * (frHash(vec2(prow * 7.0 + 3.0, pcol * 3.0 + 11.0)) - 0.5)
    * (1.0 - smoothstep(${S(.3*An)}, ${S(.5*An)}, max(fw.x, fw.y)));
  amp *= contrast * (1.0 - smoothstep(${S(.25*ie)}, ${S(.6*ie)}, max(fw.x, fw.y)));
  if (amp <= 0.0) return brickPatch;
  float row = floor(w.y / ${S(ie)}), yy = w.y - row * ${S(ie)};
  float x = w.x + mod(row, 2.0) * ${S(.5*We)}, col = floor(x / ${S(We)}), xx = x - col * ${S(We)};
  float joint = max(1.0 - frCover(yy, ${S(He)}, ${S(ie)}, fw.y), 1.0 - frCover(xx, ${S(He)}, ${S(We)}, fw.x));
  float tone = 1.0 + (frHash(vec2(row, col)) - 0.5) * ${S(Al)};
  return brickPatch * (1.0 + amp * (mix(tone, ${S(Oo)}, joint) / ${S($l)} - 1.0));
}
// Speklagen: spekCourses stone courses every spekSpacing + spekCourses courses, averaged when under a pixel.
float frSpek(float y, vec2 fw) {
  float s = fr_spekSpacing(), n = fr_spekCourses();
  if (s < 0.5 || n < 0.5) return 0.0;
  float per = (s + n) * ${S(ie)}, h = n * ${S(ie)};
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
  float h = k == 1 ? ${S(Ct[1])} : k == 2 ? ${S(Ct[2])} : k == 3 ? ${S(Ct[3])} : k == 4 ? ${S(Ct[4])} : 0.0;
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
`,Po=`
attribute vec3 wall;
attribute float rec;
attribute float wallKind;
uniform float wallUnit;
varying vec3 vWall;
flat varying float vRec;
flat varying float vWallKind;
`,Do=`
vWall = wall * wallUnit; vRec = rec; vWallKind = wallKind;
`,Bo=`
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
  ivec2 at = ivec2((r % ${kn}) * 4, int(recBase + 0.5) + r / ${kn});
  frT0 = texelFetch(facadeRecords, at, 0); frT1 = texelFetch(facadeRecords, at + ivec2(1, 0), 0);
  frT2 = texelFetch(facadeRecords, at + ivec2(2, 0), 0); frT3 = texelFetch(facadeRecords, at + ivec2(3, 0), 0);
}
${Rl()}
${kl}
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
  return g < 0.55 ? mix(${$t(ae[0])}, ${$t(ae[1])}, g / 0.55) : mix(${$t(ae[1])}, ${$t(ae[2])}, (g - 0.55) / 0.45);
}
${Ll}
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
  float paleK = mix(1.0, ${S(Cl)}, smoothstep(${S(Io[0])}, ${S(Io[1])}, pow(dot(wl, vec3(0.2126, 0.7152, 0.0722)), 1.0 / 3.0)));
  vec3 wallC = fr_wall() * ${S(vl)} * frBrick(w, fw, fr_wallMaterial(), facadeKnobs.x * paleK);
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
`;var py=[..._o,"cornice-ledge"];var Il=["STRS","FOOT","ATTR","STYL","ROOF","GRP ","HIDE","SHEL","SHL1","FREC","CROW"],Ry=Il.slice(0,7);var Dy=2**-17;var Ol=["kind","index","dup","xyCode","dx","dy","quadZ","quadH","quadU","quadDu","quadV","quadDv","z","u","v","layer","shade","colourSame","colour","bids"],By=[...Ol,"thinCm","thinClass"];var No=.02;var Pl="glassReflect";function Wo(e){try{let t=globalThis;if(e===void 0&&typeof t.__canalRecallGlassReflect=="boolean")return t.__canalRecallGlassReflect;let n=e??t.location?.search;return n!==void 0?new URLSearchParams(n).get(Pl)!=="0":t.process?.env?.GLASS_REFLECT!=="0"}catch{return!0}}var $n="glassFinish",Dl=["reflective"],Ho=e=>typeof e=="string"&&Dl.includes(e),K={f0:.6,metalness:.2,roughness:.12,skyline:.14,street:-.2,glintPeak:3,clouds:.55},Ge={zenith:bt.zenith,horizon:bt.horizon,facades:"#69635c",street:"#8f887c",sun:"#fff4e2",cloud:"#e9edf0"},Bl=e=>{let t=e/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4},je=e=>[1,3,5].map(t=>Bl(parseInt(e.slice(t,t+2),16))),Ue={zenith:je(Ge.zenith),horizon:je(Ge.horizon),facades:je(Ge.facades),street:je(Ge.street),sun:je(Ge.sun),cloud:je(Ge.cloud)},Nl=e=>.03+.5*e,Wl=e=>2/Math.max(e*e,.001);var Y=e=>Number.isInteger(e)?e.toFixed(1):String(+e.toFixed(6)),Ce=e=>`vec3(${e.map(Y).join(", ")})`,Go=`
vec3 cityGlassEnv(vec3 r) {
  float w = ${Y(Nl(K.roughness))};
  float up = smoothstep(${Y(K.skyline)}, 1.0, r.z);
  float skyK = smoothstep(${Y(K.skyline)} - w, ${Y(K.skyline)} + w, r.z);
  float lowK = smoothstep(${Y(K.street)} - w, ${Y(K.skyline)}, r.z);
  float ck = 3.0 / (max(r.z, 0.0) + 0.3);
  vec2 cp = r.xy * ck;
  float cc = smoothstep(0.45, 0.85, 0.5 + 0.25 * (sin(cp.x * 1.7 + sin(cp.y * 2.3)) + sin(cp.y * 1.3 + sin(cp.x * 2.9 + 1.0))));
  vec3 s = mix(mix(${Ce(Ue.horizon)}, ${Ce(Ue.zenith)}, up), ${Ce(Ue.cloud)}, ${Y(K.clouds)} * (skyK > 0.0 ? cc : 0.0));
  vec3 b = mix(${Ce(Ue.street)}, ${Ce(Ue.facades)}, lowK);
  return mix(b, s, skyK);
}
vec3 cityGlassReflect(vec3 n, vec3 v, vec3 albedo, out vec3 keep) {
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 r = 2.0 * nv * n - v;
  vec3 sunDir = ${Ce(po)};
  float glint = dot(n, sunDir) > 0.0 ? ${Y(K.glintPeak)} * pow(max(dot(r, sunDir), 0.0), ${Y(Wl(K.roughness))}) : 0.0;
  vec3 f0 = mix(vec3(${Y(K.f0)}), albedo, ${Y(K.metalness)});
  vec3 F = f0 + (max(vec3(${Y(1-K.roughness)}), f0) - f0) * pow(1.0 - nv, 5.0);
  keep = (1.0 - F) * ${Y(1-K.metalness)};
  return F * (cityGlassEnv(r) + glint * ${Ce(Ue.sun)});
}`;var Hl={legacy:.9,sunny:1},Gl=(e=be())=>Hl[e],le=Gl(),ot=255/Xe,jl=255/228,Ul=255/243,Vl=255/246,Et=[{cell:"brick",tileM:Z.brick,clampUv:!1,litGain:ot*le,skyTint:!1},{cell:"stucco",tileM:Z.stucco,clampUv:!1,litGain:Ul*le,skyTint:!1},{cell:"stone",tileM:Z.stone,clampUv:!1,litGain:jl*le,skyTint:!1},{cell:"white",tileM:1,clampUv:!1,litGain:1,skyTint:!1},{cell:"door",tileM:Z.door,clampUv:!1,litGain:1,skyTint:!1},{cell:"glass",tileM:Z.glass,clampUv:!0,litGain:1,skyTint:!0},{cell:"tile",tileM:Z.roofTile,clampUv:!1,litGain:ot*le,skyTint:!1},{cell:"slate",tileM:Z.slate,clampUv:!1,litGain:ot*le,skyTint:!1},{cell:"flat",tileM:Z.bitumen,clampUv:!1,litGain:ot*le,skyTint:!1},{cell:"brick20",tileM:Z.brick,clampUv:!1,litGain:ot*le,skyTint:!1},{cell:"whiteStucco",tileM:Z.stucco,clampUv:!1,litGain:Vl*le,skyTint:!1},{cell:"glassTint",tileM:Z.glass,clampUv:!0,litGain:1,skyTint:!0}],Ft=Et.length,st=Object.fromEntries(Et.map((e,t)=>[e.cell,t])),Cn=64,zl=jt.school;function En(e,t={}){let n=ql(e,t);return t.windowGrid&&Yl.has(Ut[e])?n+Cn:n}var Yl=new Set(["brick","stucco","stone"]);function ql(e,t){let n=Ut[e],r=t.source==="measured";return n==="glass"&&r?st.glassTint:n==="brick"&&!r&&typeof t.year=="number"&&t.year>=zl?st.brick20:n==="stucco"&&t.white?st.whiteStucco:n==="frame"?st.white:st[n]}function Kl(){return Et.map(e=>[1/e.tileM,e.clampUv?1:0,e.litGain,e.skyTint?1:0])}var Xl=.38,Zl=.8,Jl=.27,Ql=.97,eu=.75,tu=.5,nu=.12,ru=(e,t)=>(e<45||e>340)&&t>=.2;function Yo(e,t,n,r=be(),o,a=!1,s=!1){if(s&&(e==="brick"||e==="accent")&&!zt(e,n)&&fr())return hr(Yo(e,t,n,r,o,a),t);if(zt(e,n))return ft(e,jr(e,t,n,r,o),n);let i=A(t),[c,l,d]=I(i);if(e==="slate"&&ru(c,l))return ft("roofTile",t);if((e==="brick"||e==="accent")&&a){let u=yo(t);if(u)return u}return(e==="brick"||e==="accent")&&l<nu?E(U([c,l,Math.min(de[1],Math.max(de[0],.12+d*.9))])):e==="slate"&&d>Xl?E(U([c,Math.min(l,.12),Math.min(.72,d/Zl)])):e==="slate"?d<Jl?oe.slate[1]:oe.slate[0]:e==="frame"&&d>=.5&&d<eu?E(i):e==="stone"&&d<tu?E(i):ft(e,t)}function qo(e,t,n,r=be(),o,a,s=!1,i=!1){let c=Yo(e,t,n,r,o,s,i),[l,d,u]=A(wo(e,c,a??null,n,r));return[l,d,u,255]}function ou(e,t,n){switch(t){case"brick":return Yr(e,n);case"brick20":return Qr(e,n);case"stucco":return Zr(e);case"whiteStucco":return eo(e);case"stone":return Jr(e);case"white":case"frame":return to(e);case"door":return Xr(e);case"glass":return qr(e);case"glassTint":return Kr(e);case"tile":return yt(e,"tile");case"slate":return yt(e,"slate");case"flat":return yt(e,"flat")}}function su(e,t,n){let r=n*n,o=new Uint8Array(r*4*Ft),a=new Uint8Array(r*2*Ft),s=e.createElement("canvas");s.width=s.height=n;let i=s.getContext("2d",{willReadFrequently:!0});return i.imageSmoothingQuality="high",Et.forEach((c,l)=>{i.clearRect(0,0,n,n),i.drawImage(ou(e,c.cell,t),0,0,n,n);let d=i.getImageData(0,0,n,n).data;for(let u=0;u<n;u++)for(let p=0;p<n;p++){let h=((n-1-u)*n+p)*4,g=l*r+u*n+p;o[g*4]=d[h],o[g*4+1]=d[h+1],o[g*4+2]=d[h+2],o[g*4+3]=255,a[g*2]=255,a[g*2+1]=0}}),{colour:o,mask:a}}async function au(e=document){let t=new Image;t.src=new URL("materials/ambientcg/Bricks057/colour.jpg",e.baseURI).href;try{return await t.decode(),t}catch{return null}}var Ln=e=>`${e.lit?"lit":"unlit"}|${e.kind}|${e.kind==="slot"?e.uv??"uv":"-"}|${e.highlight?"hl":e.dim?"dim":"-"}|${e.side??0}${e.noFade?"|nofade":""}${e.swap?"|swap":""}${e.cellDebug?`|dbg-${e.cellDebug}`:""}${e.windows?"|wsdf2":""}${e.farWindows&&e.kind==="chunk"?"|fwin":""}${e.lodBias?"|lodb":""}${e.aniso?"|aniso":""}${e.taps?"|taps":""}${Tt(e)?"|frec":""}${Lt(e)?"|grefl":""}`,Lt=e=>!!e.reflect&&e.lit&&e.kind==="slot",Tt=e=>!!e.records&&e.lit&&e.kind==="chunk";function iu(e){let t={CITY_SLOT_COUNT:String(Ft)};return e.kind==="slot"&&(t.CITY_SLOT=""),e.swap&&(t.CITY_SWAP=""),e.cellDebug&&e.kind==="chunk"&&(t.CELL_TIER_PROBE="",t.CELL_DEBUG_RHO="",e.cellDebug==="under"&&(t.CELL_DEBUG_UNDER="")),e.windows&&e.kind==="chunk"&&(t.CELL_TIER_PROBE="",t.CITY_WINDOW_SDF=""),e.farWindows&&e.kind==="chunk"&&(t.FAR_WINDOWS=""),e.lodBias&&e.kind==="chunk"&&(t.CELL_LOD_BIAS=""),e.aniso&&e.kind==="chunk"&&(t.CELL_TIER_ANISO=""),e.taps&&e.kind==="chunk"&&(t.CELL_TAPS=""),Tt(e)&&(t.CITY_FACADE_RECORD=""),Lt(e)&&(t.CITY_GLASS_REFLECT=""),e.lit?(t.CITY_VARIANT_UNIFORMS="",{...t,...Qt()}):(e.kind==="slot"&&e.uv==="box"&&(t.CITY_BOX_UV=""),e.highlight?t.CITY_HIGHLIGHT="":e.dim&&(t.CITY_DIM=""),{...t,...Qt()})}function jo(e){return{cityForce:{value:e.highlight?1:e.dim?2:0},cityBoxUv:{value:e.kind==="slot"&&e.uv==="box"?1:0}}}var lu=e=>e.lit?`city-look-v4|lit|${e.kind}${e.swap?"|swap":""}${e.cellDebug?`|dbg-${e.cellDebug}`:""}${e.windows?"|wsdf2":""}${e.farWindows&&e.kind==="chunk"?"|fwin":""}${e.lodBias?"|lodb":""}${e.aniso?"|aniso":""}${e.taps?"|taps":""}${Tt(e)?"|frec":""}${Lt(e)?"|grefl":""}`:`city-look-v3|${Ln({...e,side:0})}`,uu="vec3(1.0, 0.824, 0.122)",Uo="vec3(1.0, 0.637, 0.0137)",Vo="vec3(0.035, 0.05, 0.07)",cu=`else {
  vec3 cityGN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec3 cityGV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
  vec3 cityGKeep;
  totalEmissiveRadiance += cityGlassReflect(cityGN, cityGV, diffuseColor.rgb, cityGKeep) * vSlot.w;
  diffuseColor.rgb *= mix(vec3(1.0), cityGKeep, vSlot.w);
}`,du=1,mu=.2,fu=.75,hu=1.8,Ve=e=>Number.isInteger(e)?e.toFixed(1):String(e),Ko=`
float cityGrain(vec3 cell) {
  float g = clamp(dot(cell, vec3(0.299, 0.587, 0.114)) / ${Ve(Xe/255)}, 0.45, 1.1);
  return mix(1.0, g, ${Ve(fu)});
}`,Xo=32,Zo=`
#ifdef CITY_SWAP
attribute float swapSlot;
uniform vec4 citySwapUnder[${Xo/4}];
uniform float cityUnder;
flat varying float vCityUnder;
#endif`,Jo=`
#ifdef CITY_SWAP
int citySw = int(swapSlot + 0.5) - 1;
vCityUnder = citySw >= 0 ? citySwapUnder[citySw / 4][citySw % 4] : cityUnder;
#endif`,pu=[.5,.59],Qo=`
#define BOX_PANE_UV vec2(${pu.map(e=>e.toFixed(2)).join(", ")})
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
${Zo}
${Je}`,es=`
${Jo}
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
  vGrid = step(${Cn-.5}, layer);
  int cityS = int(clamp(layer - ${Cn}.0 * vGrid + 0.5, 0.0, float(CITY_SLOT_COUNT - 1)));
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
#endif`,ts=`
vFacDist = length((modelViewMatrix * vec4(position, 1.0)).xyz);
if (hidden > 0.5 && hidden < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,ns=`
precision highp sampler2DArray;
uniform sampler2DArray cells;
uniform sampler2DArray masks;
uniform float cityFade;
uniform float wallGain;
${mo}
${fo}
${So}
${ko}
${no}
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
${Ko}
${Je}`,rs=`
if (HL_GHOST(vHighlight)) discard;
#ifdef CITY_SWAP
float cityHash = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296)));
if (cityFade < 1.0 && cityHash >= cityFade) discard;
// The complement of a replacement dissolving in over (or out from) this mesh: where it draws, this one does not.
if (cityHash < vCityUnder) discard;
#else
if (cityFade < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= cityFade) discard;
#endif`,os=`
vec2 cityUv = vSlot.y > 0.5 ? clamp(vFacUv, 0.0, 1.0) : vFacUv;
vec3 cityP = vec3(cityUv, vLayer);
vec3 cityC; vec2 cityM;
#ifdef CITY_SLOT
vec4 cityCC = texture(cells, cityP); vec2 cityMM = texture(masks, cityP).rg;
cityC = cityCC.rgb; cityM = vec2(cityMM.r, ${Be("cityMM","cityCC")});
if (vGrid > 0.5) cityWindowGrid(vFacUv / vSlot.x, cityC, cityM);
#else
cellTierSample(cityP, vFacDist, cityC, cityM);
#ifdef CITY_WINDOW_SDF
windowSdf(cityUv, vLayer, 1.0 - cellFar, cityC, cityM);
#endif
cityC = roofTierColour(cityC, cityUv, vLayer, vFacDist);
#endif
float cityG = cityGrain(cityC);
cityC *= mix(vec3(1.0), vTint, cityM.r) * mix(vec3(1.0), vAccent, cityM.g);`,bu=`
uniform mat3 enuFromWorld;
${Qo}
varying float vShade;
void main() {
${es}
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
${Rt}
  vShade = shade;
#else
  vShade = tint.a;
#endif
${ts}
}`,gu=`
precision highp float;
${ns}
varying float vShade;
void main() {
${rs}
${os}
  if (HL_PAINT(vHighlight)) {
    float hlShade = clamp(1.0 - (1.0 - vShade) * ${Ve(hu)}, 0.6, 1.0);
    gl_FragColor = vec4(${uu} * cityG * hlShade, 1.0);
    return;
  }
  cityC = hlDesat(cityC, vHighlight);
  gl_FragColor = vec4(cityC * vShade, 1.0);
#ifdef CELL_DEBUG_RHO
  gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif
}`,yu=`
attribute float hidden;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_VARIANT_UNIFORMS
uniform float cityForce;
uniform float cityBoxUv;
#endif
${Zo}
${Je}
${Po}`,Mu=`
${Jo}
vHighlight = hlState(hidden);
#ifdef CITY_VARIANT_UNIFORMS
if (cityForce > 0.5) vHighlight = cityForce;
#endif
${Do}`,wu=`
uniform float cityFade;
uniform float wallGain;
${Bo}
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_SWAP
flat varying float vCityUnder;
#endif
${Ko}
${Je}`,xu=`
vec3 cityC; vec2 cityM;
cityC = facadeRecordColour(cityM);
float cityG = cityGrain(cityC);`,Su=(e=null)=>({facadeRecords:{value:e},recBase:{value:0},facadeKnobs:{value:[1,1,1,0]},wallUnit:{value:No}});function Ru(e,t={}){return{cells:t.cells??{value:null},masks:t.masks??{value:null},slotBase:t.slotBase??{value:0},slotParams:t.slotParams??{value:Kl().map(n=>new e.Vector4(...n))},cityFade:t.cityFade??{value:1},wallGain:t.wallGain??{value:1},roofLayers:t.roofLayers??{value:uo},roofTier:t.roofTier??{value:co()},cellTier:t.cellTier??{value:lo},enuFromWorld:t.enuFromWorld??{value:new e.Matrix3},citySwapUnder:t.citySwapUnder??{value:new Float32Array(Xo)},cityUnder:t.cityUnder??{value:0},windowTable:t.windowTable??{value:null},windowSdfMix:t.windowSdfMix??{value:1},cellLodBias:t.cellLodBias??{value:0},cellAniso:t.cellAniso??{value:Mn(16).cellAniso},cellAnisoRule:t.cellAnisoRule??{value:Mn(16).cellAnisoRule},cellTaps:t.cellTaps??{value:yn().cellTaps},cellTapsSdf:t.cellTapsSdf??{value:yn().cellTapsSdf},...Ro(),...t.windowSdfBand?{windowSdfBand:t.windowSdfBand}:{},...t.windowSdfShape?{windowSdfShape:t.windowSdfShape}:{}}}var ku={accent:[1,1,1,1],hidden:[0],color:[1,1,1],uv:[0,0],uv1:[0,0],swapSlot:[0]},Fn="recipeLookShared";function vu(e,t,n){let r=iu(t),o=t.side??e.FrontSide,a,s;if(!t.lit)a=new e.ShaderMaterial({uniforms:n,defines:r,vertexShader:bu,fragmentShader:gu,side:o});else{a=new e.MeshLambertMaterial({side:o,flatShading:t.kind==="chunk"}),a.defines={...a.defines??{},...r};let i=Tt(t),c=i?{...jo(t),...Su()}:jo(t);i&&(s=c);let l=i?yu:Qo,d=i?Mu:es,u=Lt(t),p=(i?wu:ns)+(u?Go:""),h=i?xu:os;a.onBeforeCompile=R=>{for(let M of Object.keys(n))R.uniforms[M]=n[M];Object.assign(R.uniforms,c),R.vertexShader=R.vertexShader.replace("#include <common>",`#include <common>${l}`).replace("#include <begin_vertex>",`#include <begin_vertex>${d}`).replace("#include <project_vertex>",`#include <project_vertex>${ts}`),R.fragmentShader=R.fragmentShader.replace("#include <common>",`#include <common>${p}
float cityLuma;`).replace("#include <dithering_fragment>",`#include <dithering_fragment>
#ifdef CELL_DEBUG_RHO
gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>${rs}`).replace("#include <map_fragment>",`${h}
#ifdef CITY_SLOT
cityC *= vSlot.z;
#else
cityC *= mix(1.0, wallGain * ${Ve(le)}, cityM.r);
#endif
cityLuma = dot(cityC, vec3(0.299, 0.587, 0.114));
diffuseColor.rgb *= HL_PAINT(vHighlight) ? ${Uo} * ${Ve(du)} * pow(cityG, 2.2) : pow(hlDesat(cityC, vHighlight), vec3(2.2));`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
if (HL_PAINT(vHighlight)) totalEmissiveRadiance += ${Uo} * ${Ve(mu)};
#ifdef CITY_SLOT
${u?cu:`else totalEmissiveRadiance += ${Vo} * vSlot.w;`}
#else
// Bay glazing (dark, untinted texels): the same constant sky tint as landmark glass, never a hotspot.
else totalEmissiveRadiance += ${Vo} * (1.0 - smoothstep(0.06, 0.2, cityLuma)) * (1.0 - cityM.r);
#endif`)};let g=lu(t);a.customProgramCacheKey=()=>g,a.uniforms=n}return a.defaultAttributeValues={...ku},a.name=`city-look/${Ln(t)}`,a.userData={cityLook:!0,cityVariant:{...t},[Fn]:!0},s&&(a.userData.facadeRecordUniforms=s),t.noFade&&_r(a),t.kind==="chunk"?Mr(a,!!t.lit):a}function Au(e){return e?e.isMeshBasicMaterial||e.userData?.unlit?"unlit (decal / emissive sign)":e.transparent||(e.opacity??1)<1?"transparent":e.vertexColors?"vertex colours":e.map?"own texture":null:"no material"}function $u(e,t,n=Wo()){let r=e?.userData??{};if(n&&Ho(r[$n])&&dn(r.materialSlot)&&typeof r.tint=="string"){let s=r.materialSlot==="glass"&&r.tintSource==="measured";return{slot:"glass",tint:r.tint,inferred:r.materialSlotSource===cn,...s?{source:"measured"}:{},glassFinish:r[$n]}}if(dn(r.materialSlot)&&typeof r.tint=="string"){let s=go(r.materialSlot,r.tint,r.tintSource==="measured"?"measured":void 0)==="measured";return{slot:r.materialSlot,tint:r.tint,inferred:r.materialSlotSource===cn,...s?{source:"measured"}:{},...s&&typeof r.tintWhitePoint=="string"?{white:r.tintWhitePoint}:{},...r.windowGrid===!0?{windowGrid:!0}:{}}}if(!t||Au(e)||!e.color)return null;let o="#"+e.color.getHexString(),a=Fr(e.name,o);return{slot:a.slot,tint:a.tint,inferred:!0}}function zo(e,t,n,r,o={}){let a=t.getAttribute("position")?.count??0,s=En(n,o),i=qo(n,r,o.source,void 0,o.whitePoint,o.exposure,!1,!0),c=t.getAttribute("layer"),l=t.getAttribute("tint");if(c&&l)return c.getX(0)===s&&Math.round(l.getX(0)*255)===i[0]&&Math.round(l.getY(0)*255)===i[1]&&Math.round(l.getZ(0)*255)===i[2];t.setAttribute("layer",new e.BufferAttribute(new Uint8Array(a).fill(s),1,!1));let d=new Uint8Array(a*4);for(let u=0;u<a;u++)d.set(i,u*4);return t.setAttribute("tint",new e.BufferAttribute(d,4,!0)),!0}function _u(e,t,n,r,o,a={}){let s=r.getAttribute("normal"),i=r.getAttribute("layer"),c=r.getAttribute("tint");if(!s||!i||!c)return 0;let[l,d,u]=qo("bitumen",o,a.source);t.updateWorldMatrix(!0,!0);let p=new e.Matrix4().copy(t.matrixWorld).invert().multiply(n.matrixWorld),h=new e.Matrix3().getNormalMatrix(p),g=new e.Vector3,R=En("bitumen",a),M=0;for(let x=0;x<s.count;x++)g.set(s.getX(x),s.getY(x),s.getZ(x)).applyMatrix3(h).normalize(),!(g.y<Ql)&&(i.setX(x,R),c.setXYZW(x,l/255,d/255,u/255,1),M++);return M&&(i.needsUpdate=!0,c.needsUpdate=!0),M}var Cu="__canalRecallCityLookShared";function ss(e,t={}){let n=globalThis,r=n[Cu]??=new Map,o=r.get(e);return o||r.set(e,o=Fu(e,t)),o}function Fu(e,t={}){let n=t.document??globalThis.document,r=t.size??(globalThis.matchMedia?.("(pointer: coarse)").matches?128:256),o=Ru(e),a=new Map,s=null,i=!1,c=(u,p)=>{let h=new e.DataArrayTexture(u,r,r,Ft);return h.format=p,h.type=e.UnsignedByteType,h.wrapS=h.wrapT=e.RepeatWrapping,h.minFilter=e.LinearMipmapLinearFilter,h.magFilter=e.LinearFilter,h.generateMipmaps=!0,h.anisotropy=t.anisotropy??oo("slotCells",16).anisotropy,h.unpackAlignment=1,h.needsUpdate=!0,h.userData={bytes:u.byteLength,[Fn]:!0},h},l=(async()=>{if(!n)return;let u=t.brick!==void 0?t.brick:await au(n),{colour:p,mask:h}=su(n,u,r),g=so(p,h);s={colour:c(g.colour,e.RGBAFormat),mask:c(g.mask,g.channels===1?e.RedFormat:e.RGFormat)},i||(o.cells.value=s.colour,o.masks.value=s.mask,o.slotBase.value=0)})(),d=u=>{let p=Ln(u),h=a.get(p);return h||a.set(p,h=vu(e,u,o)),h};return{uniforms:o,ready:l,material:d,dress(u,{lit:p,infer:h=!1,year:g=null,wallExposure:R=null}){let M=0;return u.traverse(x=>{if(!x.isMesh||Array.isArray(x.material)||x.material?.userData?.cityLook)return;let b=$u(x.material,h);if(!b)return;let _=x.geometry;if(!_?.getAttribute("position"))return;let J=!!_.getAttribute("uv");!J&&!_.getAttribute("normal")&&_.computeVertexNormals();let k={year:g,white:b.inferred&&Er(x.material.name),source:b.source,...b.white?{whitePoint:b.white}:{},...R?{exposure:R}:{},...b.windowGrid?{windowGrid:!0}:{}};zo(e,_,b.slot,b.tint,k)||(_=x.geometry=_.clone(),_.deleteAttribute("layer"),_.deleteAttribute("tint"),zo(e,_,b.slot,b.tint,k)),b.inferred&&b.slot==="slate"&&!b.source&&_u(e,u,x,_,b.tint,k);let L=x.material;x.material=d({lit:p,kind:"slot",uv:J?"uv":"box",side:L.side,...b.glassFinish==="reflective"&&p?{reflect:!0}:{}}),x.userData.citySlot={slot:b.slot,tint:b.tint,...b.source?{source:b.source}:{},...b.glassFinish?{glassFinish:b.glassFinish}:{},inferred:b.inferred,from:L.name,layer:En(b.slot,k)},L.userData?.[Fn]||L.dispose(),M++}),M},highlighted(u,p){let h=u?.userData?.cityVariant;return h?d({...h,highlight:p,dim:!1}):u},dimmed(u,p){let h=u?.userData?.cityVariant;return h?d({...h,highlight:!1,dim:p}):u},bindAtlas(u){i=!!u,u?(o.cells.value=u.colour,o.masks.value=u.mask,o.slotBase.value=u.slotBase):s&&(o.cells.value=s.colour,o.masks.value=s.mask,o.slotBase.value=0)},textureBytes(){return s&&!i?Math.round((s.colour.userData.bytes+s.mask.userData.bytes)*4/3):0}}}var Eu=2*Math.PI*6378137;function as(e,t){return[(180+e)/360,(180-180/Math.PI*Math.log(Math.tan(Math.PI/4+t*Math.PI/360)))/360]}var Lu=e=>1/Eu/Math.cos(e*Math.PI/180);function Tn(e,t){let[n,r]=as(e[0],e[1]),[o,a]=as(t[0],t[1]),s=Lu(e[1]);return[(o-n)/s,(a-r)/s]}function It(e){let t=e.map(r=>r.anchor[0]),n=e.map(r=>r.anchor[1]);return[(Math.min(...t)+Math.max(...t))/2,(Math.min(...n)+Math.max(...n))/2]}var Tu=e=>Math.PI-(180+e)*Math.PI/180;function In(e,t){let[n,r]=Tn(t,e.anchor),o=Tu(e.northOffsetDegrees),a=Math.cos(o),s=Math.sin(o),[i,c,l]=e.scale;return[a*i,0,-s*i,0,0,c,0,0,s*l,0,a*l,0,n,e.groundAltitudeMetres,r,1]}function ds(e){let t=new Map;for(let n of e)t.set(n.area??"default",[...t.get(n.area??"default")??[],n]);return t}function ms(e){let t=It(e);return Math.max(50,...e.map(n=>Math.hypot(...Tn(t,n.anchor))))+30}var Iu=e=>`NL.IMBAG.Pand.${e}`;function On(e){return[...new Set(e.flatMap(t=>[t.pand,...t.alsoSuppress??[]].map(Iu)))].sort()}function Pn(e){let t=e.L0/2,n=e.W0/2,r=e.E0,o={positions:[],normals:[],uvs:[],index:[]},a={positions:[],normals:[],uvs:[],index:[]},s=(u,p,h,g,R,M,x)=>{let b=u.positions.length/3;for(let _ of[p,h,g,R])u.positions.push(..._),u.normals.push(...M),u.uvs.push(...x(_));u.index.push(b,b+1,b+2,b,b+2,b+3)},i=u=>[u[0],u[1]],c=u=>[u[2],u[1]],l=u=>[u[0],u[2]];s(o,[-t,0,n],[t,0,n],[t,r,n],[-t,r,n],[0,0,1],i),s(o,[t,0,-n],[-t,0,-n],[-t,r,-n],[t,r,-n],[0,0,-1],i),s(o,[t,0,n],[t,0,-n],[t,r,-n],[t,r,n],[1,0,0],c),s(o,[-t,0,-n],[-t,0,n],[-t,r,n],[-t,r,-n],[-1,0,0],c);let d=e.R0!==void 0&&e.R0>r+.3?e.R0:void 0;if(d===void 0)s(a,[-t,r,n],[t,r,n],[t,r,-n],[-t,r,-n],[0,1,0],l);else{let u=d-r,p=Math.hypot(n,u),h=u/p,g=n/p;s(a,[-t,r,n],[t,r,n],[t,d,0],[-t,d,0],[0,g,h],l),s(a,[t,r,-n],[-t,r,-n],[-t,d,0],[t,d,0],[0,g,-h],l);let R=(M,x,b)=>{let _=o.positions.length/3,J=b?[[M,r,-n],[M,r,n],[M,d,0]]:[[M,r,n],[M,r,-n],[M,d,0]];for(let k of J)o.positions.push(...k),o.normals.push(x,0,0),o.uvs.push(...c(k));o.index.push(_,_+1,_+2)};R(t,1,!1),R(-t,-1,!0)}return{walls:o,roof:a}}function Ou(e,t=fs){return e?Math.max(t,Math.round(3*Math.max(e.L0,e.E0))):t}function Dn(e,t,n,r,o,a=20){let s=new Set(o?.near),i=new Set(o?.far),c=[],l=[];return e.forEach((d,u)=>{let p=Math.hypot(d.x-t.x,d.z-t.z),h=typeof n=="number"?n:n[u],g=s.has(u)?h+a:h-(i.has(u)?a:0),R=s.has(u)||i.has(u)?r+a:r;p<=g?c.push(u):p<=R&&l.push(u)}),{near:c,far:l,culled:e.length-c.length-l.length}}var fs=140,Pu=700;function Du(e){let t=e.reduce((s,i)=>s+i.positions.length/3,0),n=e.reduce((s,i)=>s+(i.index?i.index.length:i.positions.length/3),0),r={positions:new Float32Array(t*3),normals:new Float32Array(t*3),uvs:new Float32Array(t*2),textures:new Float32Array(t),tints:new Float32Array(t*3),index:new Uint32Array(n)},o=0,a=0;for(let s of e){let i=s.matrix,c=s.positions.length/3,l=i[0],d=i[4],u=i[8],p=i[1],h=i[5],g=i[9],R=i[2],M=i[6],x=i[10],b=[h*x-g*M,g*R-p*x,p*M-h*R,u*M-d*x,l*x-u*R,d*R-l*M,d*g-u*h,u*p-l*g,l*h-d*p],_=l*b[0]+d*b[1]+u*b[2]<0;for(let k=0;k<c;k++){let L=s.positions[k*3],ee=s.positions[k*3+1],X=s.positions[k*3+2],z=(o+k)*3;r.positions[z]=i[0]*L+i[4]*ee+i[8]*X+i[12],r.positions[z+1]=i[1]*L+i[5]*ee+i[9]*X+i[13],r.positions[z+2]=i[2]*L+i[6]*ee+i[10]*X+i[14];let ye=s.normals[k*3],ze=s.normals[k*3+1],ue=s.normals[k*3+2],Me=b[0]*ye+b[1]*ze+b[2]*ue,Fe=b[3]*ye+b[4]*ze+b[5]*ue,it=b[6]*ye+b[7]*ze+b[8]*ue,te=(Math.hypot(Me,Fe,it)||1)*(_?-1:1);r.normals[z]=Me/te,r.normals[z+1]=Fe/te,r.normals[z+2]=it/te,r.uvs[(o+k)*2]=s.uvs[k*2]*s.uvScale,r.uvs[(o+k)*2+1]=s.uvs[k*2+1]*s.uvScale,r.textures[o+k]=s.texture,r.tints[z]=s.tint[0],r.tints[z+1]=s.tint[1],r.tints[z+2]=s.tint[2]}let J=s.index?s.index.length:c;for(let k=0;k<J;k+=3){let L=s.index?s.index[k]:k,ee=s.index?s.index[k+1]:k+1,X=s.index?s.index[k+2]:k+2;r.index[a++]=o+L,r.index[a++]=o+(_?X:ee),r.index[a++]=o+(_?ee:X)}o+=c}return r}function Bu(e){let t=Math.max(1,e),n=Array.from({length:t},(r,o)=>o===t-1?`c = texture2D(t${o}, vUv).rgb;`:`if (vTex < ${o}.5) c = texture2D(t${o}, vUv).rgb; else`).join(`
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
${Rt}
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
}`}}var at=10;function Nu(e){let t=Math.max(1,e),n=Array.from({length:t},(r,o)=>o===t-1?`btC = texture2D(btT${o}, vBtUv);`:`if (vBtTex < ${o}.5) btC = texture2D(btT${o}, vBtUv); else`).join(`
  `);return{declarations:`${Array.from({length:t},(r,o)=>`uniform sampler2D btT${o};`).join(`
`)}
varying float vBtTex;
varying vec3 vBtTint;
varying vec2 vBtUv;`,sample:`vec4 btC;
  ${n}
  diffuseColor *= vec4(btC.rgb * vBtTint, btC.a);
#undef USE_MAP
#include <map_fragment>`}}var is=new WeakMap;function Wu(e,t,n){let r=is.get(e.MeshLambertMaterial);r||(r=class extends e.MeshLambertMaterial{btTextures=[];constructor(a){super(a),this.onBeforeCompile=function(s){let{declarations:i,sample:c}=Nu(at);for(let l=0;l<at;l++)s.uniforms[`btT${l}`]={value:this.btTextures[l]??this.btTextures[0]??null};s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
attribute float btTex;
attribute vec3 btTint;
varying float vBtTex;
varying vec3 vBtTint;
varying vec2 vBtUv;`).replace("#include <uv_vertex>",`#include <uv_vertex>
  vBtUv = uv; vBtTex = btTex; vBtTint = btTint;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
${i}`).replace("#include <map_fragment>",c)},this.customProgramCacheKey=function(){return`building-types/lit-merged/${at}`}}copy(a){return super.copy(a),this.btTextures=[...a.btTextures??[]],this.onBeforeCompile=a.onBeforeCompile,this.customProgramCacheKey=a.customProgramCacheKey,this}},is.set(e.MeshLambertMaterial,r));let o=new r({map:t[0],side:n});return o.btTextures=[...t],o.name="building-types/lit-merged",o.userData={recipeLookShared:!0,litMerged:!0},o}function ls(e,t,n){if(!t?.isShaderMaterial)return t;let r=n.get(t);if(!r){let o=String(t.vertexShader).replace("mat3(modelMatrix) * normal","mat3(modelMatrix * instanceMatrix) * normal").replace("modelViewMatrix * vec4(position, 1.0)","modelViewMatrix * instanceMatrix * vec4(position, 1.0)");if(o===t.vertexShader)throw new Error("recipe look vertex shader changed: instancing patch no longer applies");r=new e.ShaderMaterial({uniforms:t.uniforms,vertexShader:o,fragmentShader:t.fragmentShader,side:t.side}),r.name=`${t.name}/instanced`,r.userData={...t.userData},n.set(t,r)}return r}var us=new Set(["brick","stucco","stone"]),cs=new Set(["roofTile","slate","bitumen"]);async function hs(e,t){let{THREE:n}=e,r=e.nearMetres??fs,o=e.cullMetres??Pu;if(!t.length)throw new Error("no building-type instances");let a=It(t),s=new n.Group;s.name="building-types";let i=t.map(m=>new n.Matrix4().fromArray(In(m,a))),c=i.map(m=>({x:m.elements[12],z:m.elements[14]})),l=Math.max(50,...c.map(m=>Math.hypot(m.x,m.z)))+30,d=new Map,u=new Map;t.forEach((m,y)=>u.set(m.unit,[...u.get(m.unit)??[],y]));let p=[],h=[],g=[],R=t.map(()=>r),M=[],x=m=>!!(m?.isShaderMaterial&&m.uniforms?.map?.value&&m.uniforms.tint?.value&&m.uniforms.uvScale&&m.uniforms.enuFromWorld),b=m=>!!m?.userData?.cityLook,_=m=>!!(m?.isMeshLambertMaterial&&m.userData?.recipeLookShared&&!m.userData?.litMerged&&m.map&&m.color&&Math.abs(m.map.repeat.x-m.map.repeat.y)<1e-9&&!m.map.offset.x&&!m.map.offset.y&&!m.map.rotation),J=!0,k=m=>x(m)||b(m)||J&&_(m);for(let[m,y]of u){let w=await e.loadUnit(m);w.updateMatrixWorld(!0);let $;w.traverse(C=>{C.userData?.nominal&&($=C.userData.nominal)});let v=[];w.traverse(C=>{C.isMesh&&v.push(C)});for(let C of v)x(C.material)&&!M.includes(C.material.uniforms.map.value)&&M.push(C.material.uniforms.map.value),_(C.material)&&!M.includes(C.material.map)&&M.push(C.material.map);if(g.push({unit:m,indices:y,meshes:v,nominal:$}),e.nearMetres===void 0)for(let C of y)R[C]=Ou($,r)}J=M.length<=at,!J&&g.some(m=>m.meshes.some(y=>_(y.material)))&&console.warn(`building types: ${M.length} textures, over ${at}; lit units keep one draw per material`);let L=new Map,ee=m=>{if(b(m))return m;if(_(m)){let w=L.get(`lit|${m.side}`);return w||(w=Wu(n,M,m.side),L.set(`lit|${m.side}`,w)),w}let y=L.get(m.side);if(!y){let w={enuFromWorld:m.uniforms.enuFromWorld,hlDimAll:{value:0}};M.forEach(($,v)=>{w[`t${v}`]={value:$}}),y=new n.ShaderMaterial({uniforms:w,...Bu(M.length),side:m.side}),y.name="building-types/merged",y.userData={recipeLookShared:!0},L.set(m.side,y)}return y},X=(m,y,w)=>{if(b(m.material)){let v=m.geometry.getAttribute("layer"),C=m.geometry.getAttribute("tint");return{...y,matrix:w,uvScale:1,texture:v.getX(0),tint:[C.getX(0),C.getY(0),C.getZ(0)]}}if(_(m.material)){let v=m.material.color;return{...y,matrix:w,uvScale:m.material.map.repeat.x,texture:M.indexOf(m.material.map),tint:[v.r,v.g,v.b]}}let $=m.material.uniforms.tint.value;return{...y,matrix:w,uvScale:m.material.uniforms.uvScale.value,texture:M.indexOf(m.material.uniforms.map.value),tint:[$.x,$.y,$.z]}},z=(m,y="recipe")=>{let w=new n.BufferGeometry;return w.setAttribute("position",new n.BufferAttribute(m.positions,3)),w.setAttribute("normal",new n.BufferAttribute(m.normals,3)),w.setAttribute("uv",new n.BufferAttribute(m.uvs,2)),w.setAttribute(y==="city"?"layer":y==="lit"?"btTex":"aTex",new n.BufferAttribute(m.textures,1)),w.setAttribute(y==="city"?"tint":y==="lit"?"btTint":"aTint",new n.BufferAttribute(m.tints,3)),w.setIndex(new n.BufferAttribute(m.index,1)),h.push(w),w},ye=(m,y)=>{let w=[];for(let $=0;$<m.count;$++)w.push(m.getX($)),y>1&&w.push(m.getY($)),y>2&&w.push(m.getZ($));return w},ze=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let{unit:m,indices:y,meshes:w,nominal:$}of g){let v=new Map,C=new Map,F=new Map;for(let T of w){let P=T.geometry;if(!k(T.material)){let ne=new n.InstancedMesh(P,ls(n,T.material,d),y.length);ne.name=`${m}/near/${T.name}`,ne.userData.layer="near",p.push({mesh:ne,indices:y,local:T.matrixWorld.clone(),far:!1,triangles:(P.index?.count??P.attributes.position.count)/3}),s.add(ne);continue}let G=T.material.side;F.set(G,T.material),v.set(G,[...v.get(G)??[],X(T,{positions:ye(P.attributes.position,3),normals:ye(P.attributes.normal,3),uvs:ye(P.attributes.uv,2),index:P.index?.array},T.matrixWorld.elements)])}if($){let T=V=>b(V.material)?V.userData?.citySlot?.slot:V.material?.userData?.materialSlot,P=V=>w.filter(H=>k(H.material)&&V.has(T(H))).sort((H,we)=>we.geometry.attributes.position.count-H.geometry.attributes.position.count)[0],G=P(us),ne=P(cs),j=Pn($);if(!G){let V=ut=>w.filter(re=>ut.has(re.material?.userData?.materialSlot)).sort((re,Dt)=>Dt.geometry.attributes.position.count-re.geometry.attributes.position.count)[0],H=V(us),we=V(cs)??H;for(let[ut,re,Dt]of[[H,j.walls,"walls"],[we,j.roof,"roof"]]){if(!ut||!re.index.length)continue;let Ee=new n.BufferGeometry;Ee.setAttribute("position",new n.Float32BufferAttribute(re.positions,3)),Ee.setAttribute("normal",new n.Float32BufferAttribute(re.normals,3)),Ee.setAttribute("uv",new n.Float32BufferAttribute(re.uvs,2)),Ee.setIndex(re.index),h.push(Ee);let ct=new n.InstancedMesh(Ee,ls(n,ut.material,d),y.length);ct.name=`${m}/far/${Dt}`,ct.userData.layer="far",p.push({mesh:ct,indices:y,local:new n.Matrix4,far:!0,triangles:re.index.length/3}),s.add(ct)}}for(let[V,H]of[[G,j.walls],[ne,j.roof]]){if(!V||!H.index.length)continue;let we=V.material.side;F.set(we,V.material),C.set(we,[...C.get(we)??[],X(V,{positions:H.positions,normals:H.normals,uvs:H.uvs,index:H.index},ze)])}}for(let[T,P]of[[v,!1],[C,!0]])for(let[G,ne]of T){let j=F.get(G),V=Du(ne),H=new n.InstancedMesh(z(V,b(j)?"city":_(j)?"lit":"recipe"),ee(j),y.length);H.name=`${m}/${P?"far":"near"}/merged-${G}`,H.userData.layer=P?"far":"near",p.push({mesh:H,indices:y,local:new n.Matrix4,far:P,triangles:V.index.length/3}),s.add(H)}}let ue,Me=null,Fe=new n.Matrix4,it=new n.Matrix4().makeScale(0,0,0),te=new Map,Ye=[],Bn={near:0,far:0,culled:0},Ot=m=>{ue=m;let y=new Set(m.near),w=new Set(m.far),$=0;for(let v of p){let C=v.indices.map((F,T)=>({global:F,k:T})).filter(({global:F})=>(v.far?w:y).has(F));C.forEach(({global:F},T)=>{Fe.multiplyMatrices(i[F],v.local),v.mesh.setMatrixAt(T,te.has(F)?it:Fe)}),v.mesh.userData.slotToGlobal=C.map(F=>F.global),v.mesh.count=C.length,v.mesh.instanceMatrix.needsUpdate=!0,v.mesh.visible=C.length>0,C.length&&(v.mesh.computeBoundingSphere(),v.mesh.computeBoundingBox(),$++)}Bn={near:m.near.length,far:m.far.length,culled:m.culled};for(let v of Ye)v.mesh.visible=(v.layer.far?w:y).has(v.global)},Pt=(m=!1)=>{let y=e.getCentre();if(!y)return;let[w,$]=Tn(a,[y.lng,y.lat]),v={x:w,z:$};!m&&Me&&Math.hypot(v.x-Me.x,v.z-Me.z)<10||(Me=v,Ot(Dn(c,v,R,o,ue)))};Ot({near:[],far:c.map((m,y)=>y),culled:0}),Pt(!0);let lt=new n.Mesh(new n.BufferGeometry,new n.MeshBasicMaterial);return lt.name="building-types/driver",lt.frustumCulled=!1,lt.onBeforeRender=()=>Pt(),s.add(lt),{anchor:a,group:s,suppress:On(t),radiusMetres:l,update:Pt,setHighlighted(m,y){let w=Ie(),$=Ze[w],v=new Set([...m].map(F=>String(F).replace(/^NL\.IMBAG\.Pand\./,"")));for(let F of Ye)s.remove(F.mesh),F.mesh.dispose?.();Ye=[],te.clear(),t.forEach((F,T)=>{v.has(F.pand)?te.set(T,"highlight"):$.desaturate&&y&&ar(y.lngLat,F.anchor)&&te.set(T,"dim")});let C=ss(n);for(let[F,T]of te)for(let P of p){if(!P.indices.includes(F))continue;let G=P.mesh.material,ne=T==="highlight"?$.keepMaterials?G:b(G)?C.highlighted(G,!0):en(n,G,"highlight",w):b(G)?C.dimmed(G,!0):en(n,G,"dim",w),j=new n.InstancedMesh(P.mesh.geometry,ne,1);j.setMatrixAt(0,Fe.multiplyMatrices(i[F],P.local)),j.name=`${P.mesh.name}/${T}`,j.userData.slotToGlobal=[F],j.computeBoundingSphere(),j.computeBoundingBox(),T==="highlight"&&lr(n,j,{style:w,up:[0,1,0]}),s.add(j),Ye.push({global:F,layer:P,mesh:j})}return ue&&Ot(ue),[...te.values()].filter(F=>F==="highlight").length},pandForHit(m,y){let w=m?.userData?.slotToGlobal;return y===void 0||!w?null:t[w[y]]?.pand??null},stats(){let m=p.filter($=>$.mesh.visible&&$.mesh.count>0).length,y=0,w=0;for(let $ of p)$.mesh.visible&&($.far?w+=$.triangles*$.mesh.count:y+=$.triangles*$.mesh.count);return{instances:t.length,...Bn,units:u.size,drawCalls:m,nearTriangles:y,farTriangles:w}},dispose(){for(let m of Ye)m.mesh.dispose?.();for(let m of p)m.mesh.dispose?.();for(let m of h)m.dispose();for(let m of L.values())m.dispose()}}}return ws(Hu);})();
