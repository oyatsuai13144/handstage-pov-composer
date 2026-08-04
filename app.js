const canvas = document.querySelector('#sceneCanvas');
const ctx = canvas.getContext('2d');
const imageInput = document.querySelector('#imageInput');
const toast = document.querySelector('#toast');

const tones = {
  peach: '#f2b398', light: '#f5cbb6', warm: '#c77f64', brown: '#8d4d3e', violet: '#b88c93'
};

const state = {
  selected: 'left',
  backgroundImage: null,
  grid: true,
  prop: 'pencil',
  detached: false,
  hands: {
    left: { x: 330, y: 884, scale: 1.13, rotation: -15, depth: 50, pose: 'open', tone: 'peach' },
    right: { x: 1160, y: 892, scale: 1.23, rotation: 17, depth: 60, pose: 'grip', tone: 'peach' }
  }
};

const refs = {
  tabs: [...document.querySelectorAll('.hand-tab')],
  layerItems: [...document.querySelectorAll('.layer-item[data-layer]')],
  poseCards: [...document.querySelectorAll('.pose-card')],
  swatches: [...document.querySelectorAll('.swatch')],
  scale: document.querySelector('#scaleRange'),
  rotation: document.querySelector('#rotateRange'),
  depth: document.querySelector('#depthRange'),
  scaleOutput: document.querySelector('#scaleOutput'),
  rotateOutput: document.querySelector('#rotateOutput'),
  depthOutput: document.querySelector('#depthOutput'),
  handName: document.querySelector('#handName'),
  selectionBadge: document.querySelector('#selectionBadge'),
  activeLayerName: document.querySelector('#activeLayerName'),
  activePoseName: document.querySelector('#activePoseName'),
  backgroundState: document.querySelector('#backgroundState'),
  propName: document.querySelector('#propName')
};

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
}
function shade(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = x => Math.max(0, Math.min(255, x));
  return `rgb(${clamp(r + amount)}, ${clamp(g + amount)}, ${clamp(b + amount)})`;
}
function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}
function line(context, points, outer, fill, width) {
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.strokeStyle = outer;
  context.lineWidth = width + 6;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(p => context.lineTo(p[0], p[1]));
  context.stroke();
  context.strokeStyle = fill;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(p => context.lineTo(p[0], p[1]));
  context.stroke();
}
function drawBackdrop() {
  const { width: w, height: h } = canvas;
  ctx.fillStyle = '#d89898';
  ctx.fillRect(0, 0, w, h);
  // wall panels
  ctx.fillStyle = '#eba7a2'; ctx.fillRect(0, 0, w, 675);
  ctx.fillStyle = '#d07c84'; ctx.fillRect(0, 613, w, 62);
  ctx.fillStyle = '#efb7ae'; ctx.fillRect(0, 0, 135, 615);
  ctx.fillStyle = '#c5707c'; ctx.fillRect(135, 0, 13, 615);
  // poster
  ctx.fillStyle = '#f9e6d4'; ctx.fillRect(230, 105, 260, 300);
  ctx.strokeStyle = '#994f62'; ctx.lineWidth = 9; ctx.strokeRect(230, 105, 260, 300);
  ctx.fillStyle = '#eea156'; ctx.beginPath(); ctx.arc(358, 208, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b759c'; ctx.beginPath(); ctx.moveTo(252, 366);ctx.lineTo(333, 256);ctx.lineTo(395, 334);ctx.lineTo(457, 265);ctx.lineTo(478, 386);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#6e4d69';ctx.font = '700 21px "DM Sans", sans-serif';ctx.fillText('STAY CURIOUS', 272, 137);
  // window
  ctx.fillStyle = '#687ca0'; ctx.fillRect(1062, 63, 361, 374);
  ctx.fillStyle = '#b6d4dc'; ctx.fillRect(1081, 83, 321, 334);
  ctx.fillStyle = '#e7d5b1';ctx.beginPath();ctx.arc(1288, 173, 47, 0, Math.PI * 2);ctx.fill();
  ctx.fillStyle = '#8da6a6';ctx.beginPath();ctx.moveTo(1081,338);ctx.lineTo(1195,210);ctx.lineTo(1264,330);ctx.lineTo(1351,238);ctx.lineTo(1402,307);ctx.lineTo(1402,417);ctx.lineTo(1081,417);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#79908d';ctx.beginPath();ctx.moveTo(1081,368);ctx.lineTo(1151,295);ctx.lineTo(1218,365);ctx.lineTo(1295,273);ctx.lineTo(1402,351);ctx.lineTo(1402,417);ctx.lineTo(1081,417);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#687ca0';ctx.fillRect(1238,83,10,334);ctx.fillRect(1081,243,321,10);
  // curtains
  ctx.fillStyle = '#cf7883';ctx.beginPath();ctx.moveTo(1015,0);ctx.lineTo(1095,0);ctx.lineTo(1070,468);ctx.lineTo(1014,476);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#ba6876';ctx.beginPath();ctx.moveTo(1392,0);ctx.lineTo(1480,0);ctx.lineTo(1465,478);ctx.lineTo(1404,440);ctx.closePath();ctx.fill();
  // desk
  ctx.fillStyle = '#aab8cd';ctx.fillRect(0,675,w,325);
  ctx.fillStyle = '#7186a5';ctx.fillRect(0,675,w,25);
  ctx.fillStyle = '#b9c7d9';ctx.beginPath();ctx.moveTo(0,745);ctx.lineTo(w,700);ctx.lineTo(w,1000);ctx.lineTo(0,1000);ctx.closePath();ctx.fill();
  // desktop details: book
  ctx.save();ctx.translate(790, 688);ctx.rotate(-.10);ctx.fillStyle='#f7ecdb';ctx.fillRect(-149,-22,298,127);ctx.strokeStyle='#58617b';ctx.lineWidth=5;ctx.strokeRect(-149,-22,298,127);ctx.fillStyle='#edbc61';ctx.fillRect(-148,-22,22,127);ctx.fillStyle='#6c6181';ctx.font='600 27px "Shippori Mincho B1", serif';ctx.fillText('手の練習帳',-102,28);ctx.strokeStyle='#d7c7b4';ctx.lineWidth=2;for(let y=50;y<94;y+=15){ctx.beginPath();ctx.moveTo(-102,y);ctx.lineTo(125,y);ctx.stroke()}ctx.restore();
  // mug
  ctx.fillStyle='#e8f3e8';roundedRect(ctx,1352,646,104,90,12);ctx.fill();ctx.strokeStyle='#507c74';ctx.lineWidth=5;ctx.stroke();ctx.beginPath();ctx.arc(1454,682,29,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.fillStyle='#765444';ctx.beginPath();ctx.ellipse(1403,657,39,10,0,0,Math.PI*2);ctx.fill();
  // paper clips / shadows
  ctx.fillStyle='rgba(44,57,84,.20)';ctx.beginPath();ctx.ellipse(277,790,176,20,-.25,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(1289,817,222,28,.1,0,Math.PI*2);ctx.fill();
  // tiny paper accents
  ctx.strokeStyle='#6c7795';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(92,748);ctx.lineTo(254,716);ctx.moveTo(102,770);ctx.lineTo(229,747);ctx.stroke();
}
function drawImageBackground(image) {
  const w = canvas.width, h = canvas.height;
  const ir = image.width / image.height;
  const cr = w / h;
  let dw, dh, dx, dy;
  if (ir > cr) { dh = h; dw = h * ir; dx = (w - dw) / 2; dy = 0; }
  else { dw = w; dh = w / ir; dx = 0; dy = (h - dh) / 2; }
  ctx.fillStyle = '#d5d0ca'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, dx, dy, dw, dh);
  ctx.fillStyle = 'rgba(32,33,47,.08)';ctx.fillRect(0,0,w,h);
}
function palmPath() {
  ctx.beginPath();
  ctx.moveTo(-66, 12); ctx.quadraticCurveTo(-73, 49, -61, 102);
  ctx.quadraticCurveTo(-44, 130, 0, 132);ctx.quadraticCurveTo(52, 130, 71, 99);
  ctx.quadraticCurveTo(83, 50, 66, 5);ctx.quadraticCurveTo(38, -20, 0, -15);
  ctx.quadraticCurveTo(-38,-20,-66,12);ctx.closePath();
}
function drawPalm(skin, edge) {
  palmPath();ctx.fillStyle=skin;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=7;ctx.lineJoin='round';ctx.stroke();
  ctx.save();ctx.clip();ctx.fillStyle=shade(skin,-18);ctx.beginPath();ctx.ellipse(48,84,48,58,.4,0,Math.PI*2);ctx.fill();ctx.fillStyle=shade(skin,15);ctx.beginPath();ctx.ellipse(-35,22,24,50,-.5,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.strokeStyle=shade(edge,20);ctx.lineWidth=2;ctx.beginPath();ctx.arc(1,61,42,.12,2.8);ctx.stroke();
}
function drawOpenHand(skin, edge, mirror) {
  const m = mirror ? -1 : 1;
  drawPalm(skin, edge);
  line(ctx, [[m*-51,20],[m*-94,-20],[m*-116,-79]], edge, skin, 29); // thumb
  line(ctx, [[m*-48,4],[m*-66,-124],[m*-65,-176]], edge, skin, 27);
  line(ctx, [[m*-20,-4],[m*-29,-168],[m*-22,-222]], edge, skin, 31);
  line(ctx, [[m*13,-7],[m*12,-181],[m*20,-234]], edge, skin, 32);
  line(ctx, [[m*44,-1],[m*57,-151],[m*73,-193]], edge, skin, 28);
  // nails and crease accents
  ctx.fillStyle=shade(skin,31);ctx.strokeStyle=shade(edge,18);ctx.lineWidth=2;
  [[m*-65,-176,13,8],[m*-22,-222,14,9],[m*20,-234,14,9],[m*73,-193,12,8]].forEach(([x,y,w,h]) => {ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();ctx.stroke();});
  ctx.strokeStyle=shade(edge,22);ctx.lineWidth=2;
  [[m*-40,-57,m*-61,-61],[m*-11,-58,m*-30,-59],[m*23,-59,m*7,-61],[m*50,-44,m*34,-46]].forEach(p=>{ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);ctx.stroke();});
}
function drawGripHand(skin, edge, mirror) {
  const m = mirror ? -1 : 1;
  drawPalm(skin, edge);
  // curled fingers, intentionally layered for a readable cel-shaded grip
  line(ctx, [[m*-56,17],[m*-108,-22],[m*-101,-73],[m*-65,-79]], edge, skin, 30);
  line(ctx, [[m*-42,-5],[m*-50,-106],[m*-5,-116],[m*20,-92]], edge, skin, 31);
  line(ctx, [[m*-9,-8],[m*0,-125],[m*47,-120],[m*59,-89]], edge, skin, 32);
  line(ctx, [[m*24,0],[m*48,-100],[m*83,-87],[m*89,-56]], edge, skin, 28);
  line(ctx, [[m*52,20],[m*91,-47],[m*112,-20]], edge, skin, 26);
  ctx.strokeStyle=shade(edge,20);ctx.lineWidth=3;
  [[m*-51,-78,m*-16,-77],[m*2,-88,m*42,-87],[m*47,-63,m*78,-58]].forEach(p=>{ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);ctx.stroke();});
  ctx.fillStyle=shade(skin,28); [[m*-65,-79],[m*20,-92],[m*59,-89]].forEach(([x,y])=>{ctx.beginPath();ctx.ellipse(x,y,11,6,0,0,Math.PI*2);ctx.fill();});
}
function drawPeaceHand(skin, edge, mirror) {
  const m = mirror ? -1 : 1;
  drawPalm(skin, edge);
  line(ctx, [[m*-54,20],[m*-105,-22],[m*-112,-72]], edge, skin, 29);
  line(ctx, [[m*-38,0],[m*-34,-140],[m*-31,-205]], edge, skin, 31);
  line(ctx, [[m*0,-5],[m*31,-150],[m*45,-204]], edge, skin, 31);
  line(ctx, [[m*35,5],[m*75,-56],[m*86,-25]], edge, skin, 27);
  line(ctx, [[m*48,27],[m*91,-20],[m*111,5]], edge, skin, 25);
  ctx.strokeStyle=shade(edge,22);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(m*-31,-85);ctx.lineTo(m*-3,-86);ctx.moveTo(m*18,-77);ctx.lineTo(m*47,-69);ctx.stroke();
}
function drawHand(which, hand, guide = true) {
  const skin = tones[hand.tone];
  const edge = shade(skin, -70);
  const mirror = which === 'left';
  ctx.save();ctx.translate(hand.x, hand.y);ctx.rotate(hand.rotation * Math.PI / 180);ctx.scale(hand.scale, hand.scale);
  // sleeve and wrist
  const m = mirror ? -1 : 1;
  ctx.fillStyle = which === 'left' ? '#ead9c8' : '#e7d7c5';
  ctx.strokeStyle = '#654f57';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(m*-73,257);ctx.lineTo(m*62,257);ctx.lineTo(m*64,101);ctx.lineTo(m*-63,103);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#d5c1ad';ctx.fillRect(m < 0 ? -60 : -60, 192,120,18);
  if(hand.pose === 'open') drawOpenHand(skin, edge, mirror);
  if(hand.pose === 'grip') drawGripHand(skin, edge, mirror);
  if(hand.pose === 'peace') drawPeaceHand(skin, edge, mirror);
  if (guide && state.selected === which) {
    ctx.save();ctx.setLineDash([8,7]);ctx.strokeStyle='rgba(45,90,202,.74)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,10,155,270,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#3d69dc';ctx.beginPath();ctx.arc(0,-266,7,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.restore();
}
function drawPencil(hand) {
  ctx.save();ctx.translate(hand.x,hand.y);ctx.rotate(hand.rotation * Math.PI/180);ctx.scale(hand.scale,hand.scale);ctx.rotate(.56);
  ctx.strokeStyle='#623f35';ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-9,-165);ctx.lineTo(-9,80);ctx.stroke();
  ctx.strokeStyle='#ec7942';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-9,-160);ctx.lineTo(-9,75);ctx.stroke();
  ctx.fillStyle='#f2d4af';ctx.beginPath();ctx.moveTo(-15,-174);ctx.lineTo(-3,-174);ctx.lineTo(-9,-196);ctx.closePath();ctx.fill();ctx.strokeStyle='#623f35';ctx.lineWidth=3;ctx.stroke();ctx.restore();
}
function drawCamera(hand) {
  ctx.save();ctx.translate(hand.x,hand.y-80);ctx.rotate(hand.rotation*Math.PI/180);ctx.scale(hand.scale,hand.scale);ctx.rotate(-.05);roundedRect(ctx,-92,-54,184,108,16);ctx.fillStyle='#5c7096';ctx.fill();ctx.strokeStyle='#303b57';ctx.lineWidth=7;ctx.stroke();ctx.fillStyle='#435573';ctx.fillRect(-46,-72,50,20);ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fillStyle='#c6d6e5';ctx.fill();ctx.strokeStyle='#303b57';ctx.lineWidth=7;ctx.stroke();ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fillStyle='#506c8a';ctx.fill();ctx.restore();
}
function drawCup(hand) {
  ctx.save();ctx.translate(hand.x,hand.y-90);ctx.rotate(hand.rotation*Math.PI/180);ctx.scale(hand.scale,hand.scale);roundedRect(ctx,-43,-60,86,110,10);ctx.fillStyle='#d4eee5';ctx.fill();ctx.strokeStyle='#51796f';ctx.lineWidth=6;ctx.stroke();ctx.beginPath();ctx.arc(43,-18,23,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.fillStyle='#765444';ctx.beginPath();ctx.ellipse(0,-54,36,9,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawProp() {
  if (state.detached || state.prop === 'none') return;
  const right = state.hands.right;
  if(state.prop === 'pencil') drawPencil(right);
  if(state.prop === 'camera') drawCamera(right);
  if(state.prop === 'cup') drawCup(right);
}
function drawGrid() {
  if (!state.grid) return;
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.30)';ctx.lineWidth=1;for(let x=100;x<canvas.width;x+=100){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke()}for(let y=100;y<canvas.height;y+=100){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke()}ctx.strokeStyle='rgba(48,82,156,.46)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(canvas.width/2,0);ctx.lineTo(canvas.width/2,canvas.height);ctx.moveTo(0,canvas.height/2);ctx.lineTo(canvas.width,canvas.height/2);ctx.stroke();ctx.restore();
}
function render(includeGuides = true) {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if (state.backgroundImage) drawImageBackground(state.backgroundImage); else drawBackdrop();
  drawGrid();
  const order = Object.entries(state.hands).sort(([,a],[,b]) => a.depth-b.depth);
  order.forEach(([key, hand]) => {
    drawHand(key, hand, includeGuides);
    if(key === 'right') drawProp();
  });
}
function syncUI() {
  const h = state.hands[state.selected];
  refs.tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.hand === state.selected));
  refs.layerItems.forEach(item => item.classList.toggle('selected', item.dataset.layer === state.selected));
  refs.poseCards.forEach(card => card.classList.toggle('selected', card.dataset.pose === h.pose));
  refs.swatches.forEach(swatch => swatch.classList.toggle('selected', swatch.dataset.tone === h.tone));
  refs.scale.value = Math.round(h.scale * 100); refs.rotation.value = h.rotation; refs.depth.value = h.depth;
  refs.scaleOutput.textContent = `${Math.round(h.scale * 100)}%`; refs.rotateOutput.textContent = `${h.rotation}°`; refs.depthOutput.textContent = h.depth;
  refs.handName.textContent = `${state.selected === 'left' ? 'Left' : 'Right'} hand`;
  refs.selectionBadge.innerHTML = `<span style="background:${state.selected === 'left' ? '#ef8f90' : '#7895e7'}"></span> ${state.selected.toUpperCase()} HAND`;
  refs.activeLayerName.textContent = `${state.selected === 'left' ? 'Left' : 'Right'} hand`;
  refs.activePoseName.textContent = `${h.pose[0].toUpperCase() + h.pose.slice(1)} pose`;
  document.querySelector('#modelPreview').classList.toggle('right-model', state.selected === 'right');
  render();
}
function selectHand(which) { state.selected = which; syncUI(); }
function showToast(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200); }

refs.tabs.forEach(tab => tab.addEventListener('click', () => selectHand(tab.dataset.hand)));
refs.layerItems.forEach(item => item.addEventListener('click', () => selectHand(item.dataset.layer)));
refs.poseCards.forEach(card => card.addEventListener('click', () => { state.hands[state.selected].pose = card.dataset.pose; syncUI(); }));
refs.swatches.forEach(swatch => swatch.addEventListener('click', () => { state.hands[state.selected].tone = swatch.dataset.tone; syncUI(); }));
refs.scale.addEventListener('input', e => { state.hands[state.selected].scale = Number(e.target.value)/100; syncUI(); });
refs.rotation.addEventListener('input', e => { state.hands[state.selected].rotation = Number(e.target.value); syncUI(); });
refs.depth.addEventListener('input', e => { state.hands[state.selected].depth = Number(e.target.value); syncUI(); });

document.querySelector('#resetTransform').addEventListener('click', () => {
  const defaults = state.selected === 'left' ? {x:330,y:884,scale:1.13,rotation:-15,depth:50} : {x:1160,y:892,scale:1.23,rotation:17,depth:60};
  Object.assign(state.hands[state.selected], defaults); syncUI(); showToast('配置をリセットしました');
});
document.querySelector('#uploadButton').addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', e => {
  const file = e.target.files?.[0]; if (!file) return;
  if(!file.type.startsWith('image/')) { showToast('画像ファイルを選択してください'); return; }
  const img = new Image(); img.onload = () => { state.backgroundImage = img; refs.backgroundState.textContent = file.name.length > 18 ? `${file.name.slice(0,18)}…` : file.name; render(); showToast('背景画像を読み込みました');}; img.src = URL.createObjectURL(file);
});

document.querySelector('#gridToggle').addEventListener('click', e => { state.grid = !state.grid; e.currentTarget.classList.toggle('active', state.grid); e.currentTarget.setAttribute('aria-pressed', String(state.grid)); render(); });
document.querySelector('#fitButton').addEventListener('click', () => { document.querySelector('#canvasWell').scrollTo({left:0,top:0,behavior:'smooth'}); showToast('キャンバスを画面にフィットしました'); });
document.querySelector('#zoomButton').addEventListener('click', () => showToast('表示倍率: 100%'));
document.querySelector('#addHandButton').addEventListener('click', () => showToast('このプロトタイプでは左右 2 つの手を編集できます'));

document.querySelectorAll('.prop-choice').forEach(button => button.addEventListener('click', () => {
  state.prop = button.dataset.prop; state.detached = button.dataset.prop === 'none';
  document.querySelectorAll('.prop-choice').forEach(p => p.classList.toggle('active', p === button));
  const names = {pencil:'Orange pencil',camera:'Film camera',cup:'Mint mug',none:'持ち物なし'}; refs.propName.textContent = names[state.prop]; render();
}));
document.querySelector('#detachButton').addEventListener('click', () => { state.detached = true; state.prop = 'none'; document.querySelectorAll('.prop-choice').forEach(p => p.classList.toggle('active', p.dataset.prop === 'none')); refs.propName.textContent = '持ち物なし'; render(); showToast('持ち物を外しました'); });
document.querySelector('#addPropButton').addEventListener('click', () => showToast('Pencil / Camera / Cup を選べます'));

document.querySelector('#exportButton').addEventListener('click', () => {
  const hadGrid = state.grid; state.grid = false; render(false); const link=document.createElement('a'); link.download='handstage-pov.png';link.href=canvas.toDataURL('image/png');link.click();state.grid=hadGrid;render();showToast('PNG を書き出しました');
});

const dialog = document.querySelector('#shortcutDialog');document.querySelector('#shortcutButton').addEventListener('click',()=>dialog.showModal());document.querySelector('#closeDialog').addEventListener('click',()=>dialog.close());
window.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); document.querySelector('#exportButton').click(); } if(e.key.toLowerCase()==='v') selectHand('left'); if(e.key.toLowerCase()==='r') showToast('回転は左のスライダーで調整できます'); });

let dragging = false; let lastPoint = null;
function canvasPoint(event) { const rect=canvas.getBoundingClientRect(); return { x:(event.clientX-rect.left)*canvas.width/rect.width, y:(event.clientY-rect.top)*canvas.height/rect.height }; }
canvas.addEventListener('pointerdown', event => { const point=canvasPoint(event); const distances=Object.entries(state.hands).map(([name,h])=>[name,Math.hypot(point.x-h.x,point.y-h.y)]).sort((a,b)=>a[1]-b[1]);if(distances[0][1] < 310){ selectHand(distances[0][0]); dragging=true;lastPoint=point;canvas.setPointerCapture(event.pointerId); } });
canvas.addEventListener('pointermove', event => { if(!dragging) return; const point=canvasPoint(event);const h=state.hands[state.selected];h.x=Math.max(80,Math.min(1520,h.x+point.x-lastPoint.x));h.y=Math.max(300,Math.min(970,h.y+point.y-lastPoint.y));lastPoint=point;render(); });
canvas.addEventListener('pointerup', event => { dragging=false; try { canvas.releasePointerCapture(event.pointerId); } catch {} });

syncUI();
