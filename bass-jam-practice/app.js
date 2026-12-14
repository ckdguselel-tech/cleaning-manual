/* ══════════════════════════════════════════════════════════════════════
   JAM STANDARD PRACTICE ROOM
   리얼 드럼 샘플 + 기타 컴핑 + EP 컴핑 / 4현 지판 코드톤 / 구간 루프
   ══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';

var $ = function(s, r){ return (r || document).querySelector(s); };
var mod = function(n, m){ return ((n % m) + m) % m; };
var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

/* ─────────────────────────────── storage ─────────────────────────── */
var NS = 'bjp.';
var store = {
  get: function(k, d){
    try{ var v = localStorage.getItem(NS + k); return v === null ? d : JSON.parse(v); }
    catch(e){ return d; }
  },
  set: function(k, v){
    try{ localStorage.setItem(NS + k, JSON.stringify(v)); }catch(e){}
  },
  del: function(k){ try{ localStorage.removeItem(NS + k); }catch(e){} }
};

/* ─────────────────────────────── notes ───────────────────────────── */
var PC_SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
var PC_FLAT  = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
var PC_SOLFA = PC_FLAT;

function nameToPc(str){
  var m = /^([A-Ga-g])([#b♯♭]{0,3})/.exec(str || '');
  if(!m) return null;
  var base = {C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1].toUpperCase()];
  var alt = 0;
  for(var i = 0; i < m[2].length; i++) alt += (m[2][i] === '#' || m[2][i] === '♯') ? 1 : -1;
  return mod(base + alt, 12);
}
function pcName(pc, pref){ return (pref === 'sharp' ? PC_SHARP : PC_FLAT)[mod(pc, 12)]; }

/* 코드 심볼을 보기 좋게 — Bb7 → B♭7, F#7 → F♯7, m7b5 → m7♭5 */
function pretty(sym){
  if(!sym) return '';
  return String(sym)
    .replace(/([A-G])b/g, '$1♭')
    .replace(/([A-G])#/g, '$1♯')
    .replace(/b(?=\d)/g, '♭')
    .replace(/#(?=\d)/g, '♯')
    .replace(/\^/g, 'maj');
}
/* 지판/차트 모두 같은 문자열을 쓴다 (♭·♯ 글리프를 span 으로 감싸면 오히려 벌어진다) */
function prettyHtml(sym){ return pretty(sym); }

/* ─────────────────────────── chord parsing ───────────────────────── */
/* 반환: {sym, root, quality, tones:[{pc,label,role}], voicing:[offsets], scale:{name,pcs}, nc} */
function parseChord(raw){
  if(raw == null) return null;
  var s = String(raw).trim()
    .replace(/♭/g, 'b').replace(/♯/g, '#')
    .replace(/[–—−]/g, '-')
    .replace(/△/g, 'maj')
    .replace(/\^/g, 'maj');        /* Bb^7 · Db^7 처럼 ^ 로 쓴 메이저 7도 */
  if(!s) return null;
  if(/^(n\.?c\.?|nc)$/i.test(s.replace(/\s/g, ''))) return { sym:'N.C.', nc:true, tones:[], scale:null };

  var m = /^([A-Ga-g])([#b]{0,2})(.*)$/.exec(s);
  if(!m) return null;
  var letter = m[1].toUpperCase();
  var acc = m[2] || '';
  var rest = (m[3] || '').replace(/[()]/g, '');
  var rootPc = mod({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter] +
    (acc.split('').reduce(function(a, c){ return a + (c === '#' ? 1 : -1); }, 0)), 12);

  var low = rest.toLowerCase();
  var halfDim  = /ø|h(?![a-z])|m7b5|min7b5/.test(low);
  var dim      = !halfDim && /dim|°|o(?![a-z])|o7/.test(low) || /dim|°/.test(low);
  var minor    = !halfDim && (/^m(?!aj)/.test(low) || /^-/.test(low) || /min/.test(low));
  /* 메이저 7도 — maj7 · ma7 · Δ7. 'm7'(마이너 7)은 여기에 들어오면 안 된다 */
  var majSeven = /maj|ma7/.test(low);
  var aug      = /aug|\+/.test(low);
  var susM     = /sus([24])?/.exec(low);
  var sus      = susM ? Number(susM[1] || 4) : 0;

  /* 확장음 */
  var nums = low.match(/\d{1,2}/g) || [];
  var has = function(n){ return nums.indexOf(String(n)) >= 0; };
  var six      = has(6) && !has(13) && !has(7) && !has(9);
  var seventh  = has(7) || has(9) || has(11) || has(13);
  var b5 = /b5/.test(low), s5 = /#5/.test(low) || /\+/.test(low);
  var b9 = /b9/.test(low), s9 = /#9/.test(low);
  var s11 = /#11/.test(low), n11 = has(11) && !s11;
  var n9 = has(9) && !b9 && !s9;
  var b13 = /b13/.test(low), n13 = has(13);
  var alt = /alt/.test(low);

  var tones = [];
  function add(pc, label, role){ tones.push({ pc: mod(pc,12), label: label, role: role }); }

  add(rootPc, 'R', 'R');

  /* 3도 / sus */
  var thirdOff = minor || halfDim || dim ? 3 : 4;
  if(sus === 4) add(rootPc + 5, '4', '3');
  else if(sus === 2) add(rootPc + 2, '2', '3');
  else add(rootPc + thirdOff, thirdOff === 3 ? '♭3' : '3', '3');

  /* 5도 */
  if(dim || b5) add(rootPc + 6, '♭5', '5');
  else if(aug || s5) add(rootPc + 8, '♯5', '5');
  else add(rootPc + 7, '5', '5');

  /* 7도 */
  var sevOff = null, sevLabel = '';
  if(halfDim){ sevOff = 10; sevLabel = '♭7'; }
  else if(dim){ sevOff = 9; sevLabel = '6'; }
  else if(majSeven && seventh){ sevOff = 11; sevLabel = '7'; }
  else if(six){ sevOff = 9; sevLabel = '6'; }
  else if(seventh){ sevOff = 10; sevLabel = '♭7'; }
  if(sevOff !== null) add(rootPc + sevOff, sevLabel, '7');

  /* 컬러 톤 */
  if(b9) add(rootPc + 1, '♭9', 'color');
  if(n9 || alt) add(rootPc + 2, '9', 'color');
  if(s9) add(rootPc + 3, '♯9', 'color');
  if(n11) add(rootPc + 5, '11', 'color');
  if(s11) add(rootPc + 6, '♯11', 'color');
  if(b13) add(rootPc + 8, '♭13', 'color');
  if(n13 && !b13) add(rootPc + 9, '13', 'color');

  /* 스케일 추천 */
  var scale;
  if(halfDim)      scale = { name:'로크리안', pcs:[0,1,3,5,6,8,10] };
  else if(dim)     scale = { name:'디미니시드', pcs:[0,2,3,5,6,8,9,11] };
  else if(minor)   scale = { name:'도리안', pcs:[0,2,3,5,7,9,10] };
  else if(sus)     scale = { name:'믹솔리디안', pcs:[0,2,4,5,7,9,10] };
  else if(majSeven && seventh){
    scale = s11 ? { name:'리디안', pcs:[0,2,4,6,7,9,11] } : { name:'아이오니안', pcs:[0,2,4,5,7,9,11] };
  } else if(seventh || six){
    if(alt)        scale = { name:'알터드', pcs:[0,1,3,4,6,8,10] };
    else if(s9)    scale = { name:'메이저 블루스', pcs:[0,2,3,4,5,7,9,10] };
    else if(s11)   scale = { name:'리디안 도미넌트', pcs:[0,2,4,6,7,9,10] };
    else if(b9)    scale = { name:'하프-디미니시드', pcs:[0,1,3,4,6,7,9] };
    else           scale = { name:'믹솔리디안', pcs:[0,2,4,5,7,9,10] };
  } else {
    scale = { name:'아이오니안', pcs:[0,2,4,5,7,9,11] };
  }
  scale.pcs = scale.pcs.map(function(o){ return mod(rootPc + o, 12); });

  /* 컴핑 보이싱 (우선순위 세미톤) */
  var voicing;
  if(halfDim)      voicing = [3,10,6,2];
  else if(dim)     voicing = [3,9,6,10];
  else if(minor)   voicing = [3,10,2,7,5];
  else if(six)     voicing = [4,9,7,2];
  else if(majSeven) voicing = [11,4,2,7,9];
  else if(seventh) voicing = [10,4,2,9,5];
  else             voicing = [4,7,2,9];

  var quality = halfDim ? 'm7b5' : dim ? 'dim' : minor ? 'm' : (sus ? 'sus' : (majSeven && seventh ? 'maj7' : seventh ? '7' : 'maj'));

  return {
    sym: s, nc: false, root: rootPc, quality: quality,
    minor: minor, maj7: majSeven && seventh, dom: (seventh || six) && !majSeven && !minor,
    tones: tones, voicing: voicing, scale: scale,
    text: pretty(s)
  };
}

/* ─────────────────────────── song library ────────────────────────── */
function rep(s, n){ var a = []; for(var i = 0; i < n; i++) a.push(s); return a.join(' | '); }
/* 같은 코드가 이어지는 마디는 %(반복 기호)로 접어 4마디 단위 차트로 만든다 */
function grp(s, n){ var a = []; for(var i = 0; i < n; i++) a.push(s + ' | % | % | %'); return a.join(' | '); }

var SONGS = [
  /* ── 입문 ───────────────────────────────────────────── */
  { id:'chameleon', title:'Chameleon', composer:'Herbie Hancock', level:'입문', key:'Bbm', bpm:98, groove:'funkhalf',
    chart: rep('Bbm7 | Eb7', 8),
    note:'16마디 AABB · 한 마디에 한 코드씩 B♭m7–E♭7이 번갈아 · 베이스는 원곡 12음 신스 리프(B♭–D♭–E♭–E–F–G♭ 하행)' },
  { id:'sowhat', title:'So What', composer:'Miles Davis', level:'입문', key:'Dm', bpm:132, groove:'swing',
    chart: grp('Dm7', 4) + ' | ' + grp('Ebm7', 2) + ' | ' + grp('Dm7', 2),
    note:'도리안 모드 32마디 · D 16 → E♭ 8 → D 8 · 베이스는 D 페달에 5도·♭7로만 살짝 움직여' },
  { id:'cantaloupe', title:'Cantaloupe Island', composer:'Herbie Hancock', level:'입문', key:'Fm', bpm:114, groove:'boogaloo',
    chart: grp('Fm7', 1) + ' | ' + grp('Db7', 1) + ' | ' + grp('Dm7', 1) + ' | ' + grp('Fm7', 1),
    note:'16마디 3코드 모달 뱀프 · 채널 인기 버전 114 BPM' },
  { id:'watermelon', title:'Watermelon Man', composer:'Herbie Hancock', level:'입문', key:'F', bpm:120, groove:'boogaloo',
    chart: 'F7#9 | % | % | % | Bb9 | % | F7#9 | % | C9 | Bb9 | C9 | Bb9 | C9 | Bb9 | F7#9 | %',
    note:'16마디 블루스 · 앞 8마디는 기본 블루스, 뒤 8마디는 C–B♭를 여섯 번 번갈아' },
  { id:'sunny', title:'Sunny', composer:'Bobby Hebb', level:'입문', key:'Am', bpm:115, groove:'funk16',
    chart:'Am7 | C7 | Fmaj7 | Bm7b5 E7b9 | Am7 | C7 | Fmaj7 | Bm7b5 E7b9 | Am7 | C7 | Fmaj7 | Bb7 | Bm7b5 | E7b9 | Am7 | E7b9',
    note:'16마디 · 12마디째 B♭7은 대리(♭II7) 코드 · 채널 인기 버전 115 BPM' },
  { id:'songfather', title:'Song For My Father', composer:'Horace Silver', level:'입문', key:'Fm', bpm:132, groove:'latin',
    chart: 'Fm | % | Eb7 | % | Db7 | C7sus | Fm | % | Fm | % | Eb7 | % | Db7 | C7sus | Fm | % | ' +
           'Eb7 | % | Fm | % | Eb7 Db7 | C7alt | Fm | %',
    note:'24마디 AAB · A는 Fm7–E♭7 두 마디씩, B는 5마디째 E♭7–D♭7이 반 마디씩' },
  { id:'allblues', title:'All Blues', composer:'Miles Davis', level:'입문', key:'G', bpm:120, groove:'swing', meter:'6/8',
    chart:'G7 | % | % | % | Gm7 | % | G7 | % | D7#9 | Eb7#9 | G7 | %',
    note:'12마디 블루스 · 원곡은 6/8이라 셔플(스윙)로 연주 · 9~10마디 D7♯9–E♭7♯9가 포인트' },

  /* ── 중급 ───────────────────────────────────────────── */
  { id:'chicken', title:'The Chicken', composer:'Pee Wee Ellis · Jaco Pastorius', level:'중급', key:'Bb', bpm:95, groove:'orig',
    chart:'Bb7 | % | % | % | Bb7 | % | % | % | Eb7 | % | D7 | G7 | C7 | % | % | Break',
    note:'영상 코드표 그대로 — B♭7 8마디 · E♭7 2 · D7 · G7 · C7 3 · Break · 베이스는 B♭–B♭–D–D–E♭–E♭–F–G–B♭ 리프' },
  { id:'cissy', title:'Cissy Strut', composer:'The Meters', level:'중급', key:'C', bpm:88, groove:'funk16',
    chart:'C9 | % | F9 | % | C9 | % | F9 | % | C9 | % | % | %',
    note:'C9 스태틱 뱀프 · A(2마디 ×2) + B(4마디) · 원곡 A는 C9에서 F(4 sus)로 잠깐 기울어' },
  { id:'bluebossa', title:'Blue Bossa', composer:'Kenny Dorham', level:'중급', key:'Cm', bpm:150, groove:'latin',
    chart:'Cm7 | % | Fm7 | % | Dm7b5 | G7 | Cm7 | % | Ebm7 | Ab7 | Db^7 | % | Dm7b5 | G7 | Cm7 | %',
    note:'16마디 · Cm7 → E♭m7–A♭7 → D♭Maj7 · 채널 인기 버전 150 BPM' },
  { id:'autumn', title:'Autumn Leaves', composer:'Joseph Kosma', level:'중급', key:'Gm', bpm:120, groove:'swing',
    chart:'Cm7 | F7 | Bb^7 | Eb^7 | Am7b5 | D7 | Gm7 | % | ' +
          'Cm7 | F7 | Bb^7 | Eb^7 | Am7b5 | D7 | Gm7 | % | ' +
          'Am7b5 | D7 | Gm7 | % | Cm7 | F7 | Bb^7 | Eb^7 | Am7b5 | D7 | Gm7 C7 | Fm7 Bb7 | Eb^7 | % | % | %',
    note:'32마디 AABC · 마지막 4마디 E♭Maj7 · 채널 인기 버전 120 BPM' },
  { id:'strasbourg', title:'Strasbourg St. Denis', composer:'Roy Hargrove', level:'중급', key:'Ab', bpm:100, groove:'funkhalf',
    chart:'Bbm7 Cm7 | Dbmaj7 F7b9 | Bbm7 Cm7 | Dbmaj7 F7b9 | Bbm7 Cm7 | Dbmaj7 Eb7b9 | Abmaj7 F7b9 | F7b9',
    note:'8마디 네오소울 그루브 · B♭m7–C♯m7–D♭Maj7–F7♭9 크로매틱 하강 · 원곡 100 BPM' },
  { id:'twoofus', title:'Just The Two Of Us', composer:'Bill Withers · Grover Washington Jr.', level:'중급', key:'Fm', bpm:80, groove:'funkhalf',
    chart:'Dbmaj7 C7 | Fm7 Ebm7 Ab7 | Dbmaj7 C7 | Fm7 | Dbmaj7 C7 | Fm7 Em7 Ebm7 Ab7 | Dbmaj7 C7 | Fm7',
    note:'8마디 소울 그루브 · D♭Maj7–C7–Fm7 순환 · 80 BPM(채널 무료 배포판과 같은 템포)' },
  { id:'lovely', title:"Isn't She Lovely", composer:'Stevie Wonder', level:'중급', key:'E', bpm:104, groove:'funk16',
    chart:"C#m7 | F#9 | B11 B9 | E | C#m7 | F#9 | B11 B9 | E | Amaj7 | G#7#5 | C#m7 | F#9 | B11 | B9 | E | E G#7",
    note:'16마디 · C♯m7–F♯9–B9–E 순환(VI–II7–V–I) · 후반 A♭Maj7–G♯7♯5 구간' },
  { id:'sidewinder', title:'The Sidewinder', composer:'Lee Morgan', level:'중급', key:'Eb', bpm:132, groove:'boogaloo',
    chart:'Eb7 | % | % | % | Eb7 | % | % | % | Ab7 | % | % | % | Eb7 | % | % | % | Bb7 | % | % | % | Eb7 | % | % | %',
    note:'24마디 블루스(E♭7 8 · A♭7 4 · E♭7 4 · B♭7 4 · E♭7 4) · 테마에서는 17~18마디에 마이너 코드가 들어와' },

  /* ── 상급 ───────────────────────────────────────────── */
  { id:'spain', title:'Spain', composer:'Chick Corea', level:'상급', key:'Bm', bpm:138, groove:'latin',
    chart: grp('Gmaj7#11', 1) + ' | ' + grp('F#7b13', 1) + ' | ' +
           'Em7 | % | A7 | % | Dmaj7 | % | Gmaj7#11 | % | ' +
           'C#7alt | % | F#7b13 | % | Bm7 | % | B7 | %',
    note:'24마디 · G△7♯11 4 → F♯7♭13 4 → 5도 하행 → C♯7alt → Bm7–B7' },
  { id:'giantsteps', title:'Giant Steps', composer:'John Coltrane', level:'상급', key:'B', bpm:180, groove:'swing',
    chart:'Bmaj7 | D7 | Gmaj7 | Bb7 | Ebmaj7 | Am7 D7 | Gmaj7 | Bb7 | Ebmaj7 | F#7 | Bmaj7 | Fm7 Bb7 | Ebmaj7 | Am7 D7 | Gmaj7 | C#m7 F#7',
    note:'16마디 3키 순환 · B–G–E♭ 콜트레인 체인지' },
  { id:'affirmation', title:'Affirmation', composer:'George Benson · José Feliciano', level:'상급', key:'Bm', bpm:104, groove:'funk16',
    chart:'Em9 | % | Bm9 | % | Em9 | % | Bm9 | % | Bm9 | Am7 D7 | Gmaj9 | % | E9 | % | A9sus | % | ' +
          'Em9 | % | Bm9 | % | Em9 | % | Bm9 | % | Bm9 | Am7 D7 | Gmaj9 | C9 | F#m7 F9 | Em7 Eb9 | Dmaj9 | % | ' +
          'Bbmaj9 | % | % | % | Bbmaj9 | % | A9sus | %',
    note:'40마디 AAB · Bm9–Em9 뱀프 → G△9 → B♭△9 브리지 · 훵크 16분 그루브' }
];

/* 차트 텍스트 → 마디 배열 */
function compileChart(text){
  var raw = String(text || '').split('|').map(function(t){ return t.trim(); }).filter(function(t){ return t.length; });
  var cells = [];
  raw.forEach(function(t){
    if(t === '%' || t === '-' || t === '/'){
      /* 앞 마디 그대로 반복 — 영상 코드표처럼 '%' 로만 보여 준다 */
      var prev = '';
      for(var j = cells.length - 1; j >= 0; j--){ if(cells[j] && !cells[j].rep){ prev = cells[j].text; break; } }
      cells.push({ text: prev, rep: true });
      return;
    }
    cells.push({ text: t });
  });
  var bars = [];
  cells.forEach(function(cell){
    if(!cell || !cell.text) { if(cell) bars.push({ segs: [{ sym:'%', chord: null, beat: 0, len: 4, nc: false, rep: true }], rep: true }); return; }
    var toks = cell.text.replace(/,/g, ' ').split(/\s+/).filter(function(x){ return x.length; });
    var segs = [];
    var n = toks.length || 1;
    var cuts;
    if(n === 1) cuts = [[0, 4]];
    else if(n === 2) cuts = [[0, 2], [2, 2]];
    else if(n === 3) cuts = [[0, 2], [2, 1], [3, 1]];
    else cuts = toks.map(function(_, i){ return [i, 1]; });
    var last = null;
    for(var i = 0; i < n; i++){
      var t = toks[i] || last || 'N.C.';
      last = t;
      var isBreak = /^(break|brk)$/i.test(t);
      var ch = isBreak ? { sym:'N.C.', nc:true, tones:[], scale:null, root:0, voicing:[4,7], text:'Break', quality:'maj' }
                       : (parseChord(t) || { sym:t, nc:false, tones:[], scale:null, root:nameToPc(t) || 0, voicing:[4,7], text:t, quality:'maj' });
      segs.push({ sym: isBreak ? 'Break' : t, chord: ch, beat: cuts[i][0], len: cuts[i][1], nc: !!ch.nc, rep: !!cell.rep });
    }
    bars.push({ segs: segs, rep: !!cell.rep });
  });
  return bars;
}

SONGS.forEach(function(s){ s.bars = compileChart(s.chart); s.builtin = true; });

/* 원곡 시그니처 그루브(sig.js)가 있는 곡은 그 곡의 원곡 패턴을 기본으로 쓴다 */
SONGS.forEach(function(s){ if(typeof SIG !== 'undefined' && SIG[s.id]) s.groove = 'orig'; });

/* 가져온 곡 */
function customIds(){ var v = store.get('customIds', []); return Array.isArray(v) ? v : []; }
function loadCustom(){
  var out = [];
  customIds().forEach(function(id){
    var s = store.get('custom.' + id, null);
    if(s && s.chart){ s.id = id; s.level = '내 곡'; s.custom = true; s.bars = compileChart(s.chart); out.push(s); }
  });
  return out;
}
function allSongs(){ return SONGS.concat(loadCustom()); }
function findSong(id){
  var list = allSongs();
  for(var i = 0; i < list.length; i++) if(list[i].id === id) return list[i];
  return SONGS[0];
}

/* ─────────────────────────── grooves ─────────────────────────────── */
/* comp: [beat, durBeats, velocity] · bass: [beat, durBeats, velocity, degree]
   degree — R 루트 · O 옥타브 · 5 · 3 · b7 · 6 · 4 · 9 · APP (다음 코드로 다가가는 경과음) */
var GROOVES = {
  swing: {
    label:'스윙',
    comp: {
      guitar: [[0,.42,.58],[1,.42,.48],[2,.42,.58],[3,.42,.5]],
      keys:   [[0.66,.5,.5],[1.66,.46,.42],[2.66,.4,.46],[3.33,.36,.36]],
      bass:   [[0,.9,.95,'R'],[1,.9,.82,'3'],[2,.9,.86,'5'],[3,.85,.8,'APP']]
    },
    drum: function(){
      var o = [];
      [0, .66, 1, 1.66, 2, 2.66, 3, 3.66].forEach(function(t){
        o.push({ t:t, inst:'hihat', vel: (t % 1 === 0 ? .62 : .34) });
      });
      o.push({ t:1, inst:'stick', vel:.4 });
      o.push({ t:3, inst:'stick', vel:.4 });
      o.push({ t:0, inst:'kick', vel:.34 });
      o.push({ t:2, inst:'kick', vel:.3 });
      o.push({ t:2.66, inst:'snare', vel:.22 });
      o.push({ t:3.66, inst:'snare', vel:.18 });
      return o;
    }
  },
  funk16: {
    label:'펑크 16',
    comp: {
      guitar: [[0,.13,.92],[.75,.11,.52],[1.5,.12,.82],[2.25,.1,.46],[2.75,.11,.66],[3.25,.1,.42],[3.5,.12,.86]],
      keys:   [[.5,.3,.58],[1.75,.24,.42],[2.5,.3,.6],[3.25,.24,.4]],
      bass:   [[0,.2,.98,'R'],[.75,.13,.7,'R'],[1.5,.15,.8,'O'],[1.75,.09,.54,'R'],
               [2.25,.15,.78,'5'],[2.75,.13,.72,'R'],[3.25,.11,.58,'b7'],[3.5,.15,.88,'R']]
    },
    drum: function(){
      var o = [];
      var acc = [0.95,0.3,0.52,0.32, 0.86,0.3,0.54,0.34, 0.9,0.3,0.52,0.32, 0.84,0.34,0.56,0.36];
      for(var i = 0; i < 16; i++){
        var t = i * 0.25;
        o.push({ t:t, inst:'hihat', vel: acc[i] });
      }
      [0, .75, 2, 2.75, 3.5].forEach(function(t, i){ o.push({ t:t, inst:'kick', vel: i === 0 ? 1 : .78 }); });
      [[1,.98],[3,.94]].forEach(function(p){ o.push({ t:p[0], inst:'snare', vel:p[1] }); });
      o.push({ t:1.75, inst:'snare', vel:.16 });
      o.push({ t:3.75, inst:'snare', vel:.2 });
      return o;
    }
  },
  funkhalf: {
    label:'하프타임',
    comp: {
      guitar: [[0,.2,.9],[.75,.14,.55],[2.25,.16,.6],[3.25,.14,.5]],
      keys:   [[0,.5,.7],[1.5,.3,.5],[2.5,.4,.65],[3.5,.25,.45]],
      bass:   [[0,.34,.98,'R'],[.75,.22,.72,'R'],[1.5,.22,.78,'O'],
               [2,.34,.88,'R'],[2.5,.22,.72,'5'],[3.25,.22,.64,'R'],[3.5,.26,.8,'b7']]
    },
    drum: function(){
      var o = [];
      for(var i = 0; i < 16; i++){
        o.push({ t: i * .25, inst:'hihat', vel: i % 4 === 0 ? .78 : (i % 2 === 0 ? .4 : .3) });
      }
      o.push({ t:0, inst:'kick', vel:1 });
      o.push({ t:2.5, inst:'kick', vel:.8 });
      o.push({ t:3.75, inst:'kick', vel:.6 });
      o.push({ t:2, inst:'snare', vel:1 });
      o.push({ t:1.75, inst:'snare', vel:.22 });
      o.push({ t:3.5, inst:'snare', vel:.2 });
      return o;
    }
  },
  latin: {
    label:'라틴',
    comp: {
      guitar: [[0,.16,.8],[1.5,.16,.6],[2.5,.16,.7],[3.5,.16,.55]],
      keys:   [[0,.2,.75],[.75,.16,.5],[1.5,.2,.6],[2.25,.16,.5],[2.75,.2,.6],[3.5,.16,.45]],
      bass:   [[0,.5,.94,'R'],[1.5,.46,.74,'5'],[2,.5,.84,'R'],[3,.44,.7,'5'],[3.5,.24,.56,'R']]
    },
    drum: function(){
      var o = [];
      for(var i = 0; i < 8; i++) o.push({ t: i * .5, inst:'hihat', vel: i % 2 === 0 ? .5 : .3 });
      o.push({ t:0, inst:'kick', vel:.9 });
      o.push({ t:2, inst:'kick', vel:.7 });
      o.push({ t:3.5, inst:'kick', vel:.4 });
      o.push({ t:1.5, inst:'stick', vel:.8 });
      o.push({ t:3, inst:'stick', vel:.7 });
      o.push({ t:2.5, inst:'stick', vel:.4 });
      return o;
    }
  },
  boogaloo: {
    label:'부갈루',
    comp: {
      guitar: [[0,.16,.85],[.75,.14,.6],[1.75,.14,.55],[2.5,.16,.75],[3.25,.14,.5]],
      keys:   [[0,.3,.8],[.66,.2,.55],[1.5,.25,.6],[2.5,.3,.7],[3.33,.2,.5]],
      bass:   [[0,.26,.96,'R'],[.75,.2,.7,'R'],[1.5,.22,.8,'O'],
               [2,.24,.74,'5'],[2.75,.2,.8,'R'],[3.5,.2,.66,'b7']]
    },
    drum: function(){
      var o = [];
      for(var i = 0; i < 8; i++) o.push({ t: i * .5, inst:'hihat', vel: i % 2 === 0 ? .62 : .34 });
      o.push({ t:0, inst:'kick', vel:.95 });
      o.push({ t:2.75, inst:'kick', vel:.8 });
      o.push({ t:3.5, inst:'kick', vel:.55 });
      o.push({ t:1, inst:'snare', vel:.95 });
      o.push({ t:3, inst:'snare', vel:.9 });
      o.push({ t:3.5, inst:'openhat', vel:.5 });
      return o;
    }
  }
};
var GROOVE_KEYS = ['swing','funk16','funkhalf','latin','boogaloo'];

/* ── 곡별 원곡 시그니처 그루브 ──────────────────────────────────────
   state.groove === 'orig' 이면 그 곡의 SIG 패턴(원곡 리프·음 길이)으로 연주한다.
   아래 그루브 칩으로 공통 그루브로 바꿔 칠 수도 있다. */
function hasSig(id){ return typeof SIG !== 'undefined' && !!SIG[id]; }
function grooveOf(real){
  if(state.groove === 'orig' && hasSig(curSong.id)) return SIG[curSong.id];
  return GROOVES[state.groove] || GROOVES.swing;
}
function grooveLabel(){
  if(state.groove === 'orig' && hasSig(curSong.id)) return SIG[curSong.id].label || '원곡';
  return (GROOVES[state.groove] || {}).label || '—';
}
/* 공통 그루브([박, 길이, 셈여림, 도수])와 원곡 패턴({s,l,v,d})을 같은 형태로 */
function evOf(spec, bi, bar){
  var a = (typeof spec === 'function') ? (spec(bi, bar) || []) : (spec || []);
  var out = [];
  for(var i = 0; i < a.length; i++){
    var e = a[i];
    if(e == null) continue;
    if(e.s != null) out.push({ beat: e.s * 0.25, dur: (e.l == null ? 1 : e.l) * 0.25, vel: (e.v == null ? 0.8 : e.v), deg: e.d, p: e.p });
    else out.push({ beat: e[0], dur: e[1], vel: e[2], deg: e[3], p: e[4] });
  }
  return out;
}

/* ───────────────────────────── audio ─────────────────────────────── */
var Sound = (function(){
  var ctx = null, master = null, comp = null, lim = null, noiseBuf = null, satCurve = null, rv = null, outTrim = null;
  var bus = { drum:null, guitar:null, keys:null, bass:null };
  var vin = { guitar:null, keys:null, bass:null };   /* 악기별 보이스 입력단 */
  var sub = { kick:null, snare:null, hat:null, stick:null };
  var samples = {}, order = ['kick','snare','hihat','openhat','stick'];
  /* 실제 악기 멀티샘플 — [{ buf, m: 원음 MIDI, c: 실측 센트, on: 어택 위치 }] */
  var smp = { guitar: [], keys: [], bass: [] };
  var SAMPLE_GAIN = { kick:.86, snare:.9, hihat:.62, openhat:.26, stick:.62 };
  /* 드럼 하나하나의 게이트 길이(초) — 펑크 킷처럼 꼬리를 딱 끊는다 */
  var GATE = { kick:.30, snare:.24, hihat:.11, openhat:.38, stick:.10 };
  /* 믹스 버스 톤 셰이핑 — 유저가 좋다고 한 드럼 소리를 그대로 지키기 위해
     마스터 EQ는 건드리지 않는다. 악기별 톤은 각 보이스 체인에서 잡는다. */
  var MIXEQ = [
    { f: 35,  q: 1.2,  g: 2.0 },   /* 서브 아래쪽 채우기 */
    { f: 58,  q: 1.4,  g: 3.0 },   /* 킥·베이스 아래쪽 */
    { f: 82,  q: 1.8,  g: 1.0 },   /* 80Hz */
    { f: 100, q: 1.3,  g: 4.0 },   /* 베이스 기본음 두께 */
    { f: 155, q: 1.4,  g: 8.5 },   /* 펀치 — 레퍼런스가 강한 대역 */
    { f: 320, q: 1.4,  g: -2.0 },  /* 300Hz 언저리 먹먹함 */
    { f: 500, q: 0.9,  g: 4.0 },   /* 중역 */
    { f: 760, q: 1.1,  g: 2.0 },   /* 몸통 */
    { f: 1100, q: 0.8, g: 3.0 },   /* 픽·손끝 어택 */
    { f: 1500, q: 0.9, g: 1.0 },   /* 스네어 몸통 */
    { f: 2000, q: 1.0, g: 1.0 },   /* 프레즌스 */
    { f: 4100, q: 1.0, g: -1.0 },  /* 4k 살짝 정리 */
    { f: 5400, q: 1.0, g: 5.5 },   /* 햇·기타 윗숨 */
    { f: 9000, q: 1.2, g: 1.0 },   /* 8~10k 치찰음 */
    { f: 14000, q: 0.7, g: 4.5 }   /* 공기감 */
  ];


  var state = 'idle', ok = 0, active = [], fired = 0;

  function b64ToBuf(b64){
    var bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
    for(var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }
  function onsetOf(buf){
    var d = buf.getChannelData(0), peak = 0, i;
    for(i = 0; i < d.length; i++) if(Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
    var thr = peak * 0.08;
    for(i = 0; i < d.length; i++) if(Math.abs(d[i]) > thr) return i / buf.sampleRate;
    return 0;
  }
  function makeNoise(){
    var len = Math.floor(ctx.sampleRate * 1.2), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for(var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  /* −0.6 아래는 그대로, 위쪽만 부드럽게 눌러 최대 −1dBFS 남짓으로 */
  function limitCurve(){
    var n = 2048, c = new Float32Array(n), knee = 0.6, span = 0.3, ceil = 0.3;
    for(var i = 0; i < n; i++){
      var x = (i * 2) / (n - 1) - 1, a = Math.abs(x);
      var y = a <= knee ? a : knee + ceil * Math.tanh((a - knee) / span);
      c[i] = (x < 0 ? -1 : 1) * y;
    }
    return c;
  }
  function track(node){
    active.push(node);
    node.onended = function(){
      var i = active.indexOf(node);
      if(i >= 0) active.splice(i, 1);
    };
    if(active.length > 500) active.splice(0, 120);
  }
  function noiseSrc(t, dur){
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    s.start(t, Math.random() * 0.4, Math.max(dur, 0.02));
    return s;
  }

  function ensure(){
    if(ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    try{ ctx = new AC(); }catch(e){ return null; }
    master = ctx.createGain(); master.gain.value = 0.45;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 2.2;
    comp.attack.value = 0.007; comp.release.value = 0.26;
    /* 네 채널이 겹칠 때도 찌그러지지 않게 마지막에 부드러운 리미터 */
    lim = ctx.createWaveShaper(); lim.curve = limitCurve(); lim.oversample = '2x';
    /* 마스터 → (서브소닉 HP → 믹스 EQ) → 컴프레서 → 리미터 */
    var sub20 = ctx.createBiquadFilter(); sub20.type = 'highpass'; sub20.frequency.value = 20; sub20.Q.value = 0.7;
    master.connect(sub20);
    var prev = sub20;
    MIXEQ.forEach(function(b){
      var f = ctx.createBiquadFilter();
      f.type = 'peaking'; f.frequency.value = b.f; f.Q.value = b.q; f.gain.value = b.g;
      prev.connect(f); prev = f;
    });
    prev.connect(comp); comp.connect(lim);
    /* 전체 출력 트림 — 레퍼런스 음량(-18.2 dBFS)에 맞춘 상수 */
    var outG = ctx.createGain(); outG.gain.value = 0.80;
    lim.connect(outG); outG.connect(ctx.destination);
    outTrim = outG;
    bus.drum = ctx.createGain(); bus.drum.gain.value = 1; bus.drum.connect(master);
    bus.guitar = ctx.createGain(); bus.guitar.gain.value = 1; bus.guitar.connect(master);
    bus.keys = ctx.createGain(); bus.keys.gain.value = 1; bus.keys.connect(master);
    bus.bass = ctx.createGain(); bus.bass.gain.value = 1; bus.bass.connect(master);
    /* 룸 리버브 — 건반·기타 뒤에 짧은 방 울림. 원곡의 '공간'을 만들어 준다 */
    (function(){
      var len = Math.floor(ctx.sampleRate * 0.85);
      var ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for(var c = 0; c < 2; c++){
        var d = ir.getChannelData(c);
        for(var i = 0; i < len; i++){
          var decay = Math.pow(1 - i / len, 3.4);
          d[i] = (Math.random() * 2 - 1) * decay * 0.6;
        }
      }
      rv = ctx.createConvolver(); rv.buffer = ir;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = 0.6;
      var out = ctx.createGain(); out.gain.value = 0.13;
      rv.connect(lp); lp.connect(out); out.connect(master);
      var sg = ctx.createGain(); sg.gain.value = 0.10; bus.guitar.connect(sg); sg.connect(rv);
      var sk = ctx.createGain(); sk.gain.value = 0.16; bus.keys.connect(sk); sk.connect(rv);
    })();
    /* 악기 보이스 — 실제 녹음 샘플의 몸통은 살리고, 겹침만 가볍게 정리 */
    function vchain(inst, trim, spec){
      var head = ctx.createGain(); head.gain.value = trim;
      var p = head;
      spec.forEach(function(b2){
        var f = ctx.createBiquadFilter();
        f.type = b2.t; f.frequency.value = b2.f;
        if(b2.q != null) f.Q.value = b2.q;
        if(b2.g != null) f.gain.value = b2.g;
        p.connect(f); p = f;
      });
      p.connect(bus[inst]);
      vin[inst] = head;
    }
    /* 기타 — 재즈 할로우바디 톤: 우디한 중저역을 살리고, 톡 쏘는 1.6k와 밝은 상단을 눌러
       2.6~3.2k 위로는 부드럽게 롤오프한다(레퍼런스 실측 톤 커브 기준) */
    vchain('guitar', 0.34, [
      { t:'highpass', f: 130, q: 0.7 },          /* 저역만 정리 — 베이스와 겹치는 아래 */
      { t:'lowshelf', f: 380, g: 5.0 },         /* 몸통 전체를 따뜻하게 — 할로우바디의 두께 */
      { t:'peaking', f: 420, q: 0.9, g: 4.0 },  /* 우디 바디 — 몸통이 울리는 자리 */
      { t:'peaking', f: 800, q: 1.0, g: 2.0 },   /* 중역 두께 */
      { t:'peaking', f: 950, q: 0.9, g: -3.5 },  /* 1k 언저리 톡 쏘는 소리를 눌러 둥글게 */
      { t:'peaking', f: 2600, q: 1.1, g: -1.5 }, /* 프레즌스 살짝만 */
      { t:'peaking', f: 3600, q: 0.8, g: 2.0 },  /* 3~4k 숨통 — 완전히 먹먹하지 않게 */
      { t:'lowpass', f: 3800, q: 0.5 }           /* 넥 픽업 같은 감미로운 롤오프 */
    ]);
    vchain('keys', 0.84, [
      { t:'highpass', f: 105, q: 0.7 },
      { t:'peaking', f: 620, q: 1.0, g: -4.0 },
      { t:'peaking', f: 1300, q: 0.8, g: -3.5 },
      { t:'highshelf', f: 3000, g: -3.5 },
      { t:'lowpass', f: 6200, q: 0.6 }
    ]);
    vchain('bass', 2.12, [
      { t:'lowshelf', f: 110, g: 3.0 },
      { t:'peaking', f: 300, q: 0.9, g: -6.0 },
      { t:'peaking', f: 700, q: 0.9, g: -6.0 },
      { t:'lowpass', f: 3600, q: 0.7 }
    ]);
    /* 드럼 서브버스 톤 — 킥은 단단하게, 스네어는 크랙, 햇은 밝게 */
    sub.kick = ctx.createGain(); sub.kick.gain.value = 1;
    sub.snare = ctx.createGain(); sub.snare.gain.value = 1;
    sub.hat = ctx.createGain(); sub.hat.gain.value = 1;
    sub.stick = ctx.createGain(); sub.stick.gain.value = 1;
    function chain(src, spec){
      var p = src;
      spec.forEach(function(b2){
        var f = ctx.createBiquadFilter();
        f.type = b2.t; f.frequency.value = b2.f;
        if(b2.q != null) f.Q.value = b2.q;
        if(b2.g != null) f.gain.value = b2.g;
        p.connect(f); p = f;
      });
      p.connect(bus.drum);
    }
    chain(sub.kick, [
      { t:'highpass', f: 33, q: 0.7 },
      { t:'peaking', f: 70, q: 1.1, g: 5.0 },
      { t:'peaking', f: 330, q: 1.0, g: -3.0 },
      { t:'lowpass', f: 5200, q: 0.7 }
    ]);
    chain(sub.snare, [
      { t:'highpass', f: 165, q: 0.7 },
      { t:'peaking', f: 400, q: 1.0, g: -2.0 },
      { t:'peaking', f: 3600, q: 0.9, g: 5.0 },
      { t:'lowpass', f: 12000, q: 0.7 }
    ]);
    chain(sub.hat, [
      { t:'highpass', f: 6000, q: 0.7 },
      { t:'peaking', f: 9500, q: 0.8, g: 2.5 }
    ]);
    chain(sub.stick, [
      { t:'peaking', f: 2400, q: 1.2, g: 2.0 },
      { t:'highpass', f: 400, q: 0.7 }
    ]);
    noiseBuf = makeNoise();
    satCurve = (function(){
      var k = 3, n = 1024, c = new Float32Array(n);
      for(var i = 0; i < n; i++){ var x = (i * 2) / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
      return c;
    })();
    decodeAll();
    return ctx;
  }

  function decodeAll(){
    state = 'loading';
    var dTotal = order.length;
    var iTotal = 0;
    if(typeof SAMPLE_MAP !== 'undefined'){
      ['guitar','keys','bass'].forEach(function(i){ iTotal += (SAMPLE_MAP[i] || []).length; });
    }
    var dOk = 0, iOk = 0;
    function report(){
      var okAll = dOk + iOk, totalAll = dTotal + iTotal;
      if(okAll >= totalAll) state = 'ready';
      else if(state !== 'loading' && okAll > 0) state = 'partial';
      onSamples && onSamples(state, okAll, totalAll);
    }
    order.forEach(function(n){
      var b64 = (typeof SAMPLES_B64 !== 'undefined') ? SAMPLES_B64[n] : null;
      if(!b64){ return; }
      var ab;
      try{ ab = b64ToBuf(b64); }catch(e){ return; }
      try{
        ctx.decodeAudioData(ab, function(buf){
          samples[n] = { buf: buf, onset: onsetOf(buf), gain: SAMPLE_GAIN[n] || 1 };
          dOk++;
          report();
        }, function(){ report(); });
      }catch(e){ report(); }
    });
    /* 악기 멀티샘플 — 기타·건반·베이스 실제 녹음 */
    if(typeof SAMPLE_MAP !== 'undefined' && typeof SAMPLES_B64 !== 'undefined'){
      ['guitar','keys','bass'].forEach(function(inst){
        var rows = SAMPLE_MAP[inst] || [];
        rows.forEach(function(row){
          var b64 = SAMPLES_B64[row.k];
          if(!b64){ return; }
          var ab;
          try{ ab = b64ToBuf(b64); }catch(e){ return; }
          try{
            ctx.decodeAudioData(ab, function(buf){
              smp[inst].push({ buf: buf, m: row.m, c: row.c || 0, on: onsetOf(buf) });
              smp[inst].sort(function(a, b){ return a.m - b.m; });
              iOk++;
              report();
            }, function(){ report(); });
          }catch(e){ report(); }
        });
      });
    }
    if(!iTotal){ state = 'failed'; }
  }
  var onSamples = null;

  function dest(inst){
    if(inst === 'kick') return sub.kick;
    if(inst === 'snare') return sub.snare;
    if(inst === 'stick') return sub.stick;
    return sub.hat;
  }

  function playSample(name, t, vel, gainMul){
    var s = samples[name];
    if(!s) return false;
    var src = ctx.createBufferSource(), g = ctx.createGain(), env = ctx.createGain();
    var amp = (s.gain || 1) * (gainMul == null ? 1 : gainMul) * clamp(vel, 0, 1.3);
    g.gain.value = 1;
    src.buffer = s.buf;
    src.connect(g); g.connect(env); env.connect(dest(name));
    var when = Math.max(t, ctx.currentTime + 0.001);
    var off = Math.min(s.onset || 0, Math.max(0, s.buf.duration - 0.05));
    /* 게이트 — 어택 직후 붙잡고 게이트 길이에서 딱 끊어 잔향·울림을 지운다 */
    var gate = Math.min(GATE[name] || 0.3, Math.max(0.05, s.buf.duration - off));
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.0012);
    env.gain.setValueAtTime(amp, when + Math.min(gate * 0.45, 0.05));
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.02), when + gate);
    try{ src.start(when, off, gate + 0.02); }catch(e){ return false; }
    track(src);
    return true;
  }

  /* ── 합성 fallback ── */
  function synthKick(t, vel){
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(132, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.95 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g); g.connect(sub.kick);
    o.start(t); o.stop(t + 0.4); track(o);
  }
  function synthSnare(t, vel){
    var n = noiseSrc(t, 0.18), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.7 * vel, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    n.connect(hp); hp.connect(g); g.connect(sub.snare);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.05);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(0.35 * vel, t + 0.002);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(og); og.connect(sub.snare);
    o.start(t); o.stop(t + 0.1); track(o);
  }
  function synthHat(t, vel, open){
    var n = noiseSrc(t, open ? 0.4 : 0.08), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 8200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5 * vel, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.34 : 0.055));
    n.connect(hp); hp.connect(g); g.connect(sub.hat);
  }
  function synthStick(t, vel){
    var n = noiseSrc(t, 0.05), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 1.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.75 * vel, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(bp); bp.connect(g); g.connect(sub.stick);
  }

  function hit(inst, t, vel, open){
    fired++;
    if(inst === 'kick'){ if(playSample('kick', t, vel)) return; synthKick(t, vel); return; }
    if(inst === 'snare'){ if(playSample('snare', t, vel)) return; synthSnare(t, vel); return; }
    if(inst === 'stick'){ if(playSample('stick', t, vel)) return; synthStick(t, vel); return; }
    if(inst === 'openhat'){ if(playSample('openhat', t, vel)) return; synthHat(t, vel, true); return; }
    if(playSample('hihat', t, vel)) return;
    synthHat(t, vel, false);
  }

  /* ══════════════ 리얼 멀티샘플 엔진 ══════════════
     실제 녹음된 음원 중 목표 음과 가장 가까운 원음을 골라 재생한다.
     피치 이동은 최대 ±1.5반음이라 원음의 배음·바디·어택이 그대로 남는다. */
  function pickSmp(inst, midi){
    var arr = smp[inst];
    if(!arr || !arr.length) return null;
    var best = null, bd = 1e9;
    for(var i = 0; i < arr.length; i++){
      var d = Math.abs(arr[i].m - midi);
      if(d < bd){ bd = d; best = arr[i]; }
    }
    return best;
  }

  /* 한 음 재생 — 악기별 어택·릴리즈와 손맛 톤 컷을 입힌다 */
  function playInst(inst, midi, t, vel, dur){
    var s = pickSmp(inst, midi);
    if(!s) return false;
    var v = clamp(vel, 0, 1.35);
    var when = Math.max(t, ctx.currentTime + 0.001);
    var ratio = Math.pow(2, (midi - s.m) / 12);
    var src = ctx.createBufferSource();
    src.buffer = s.buf;
    src.playbackRate.value = ratio;
    if(src.detune && s.c){ try{ src.detune.value = -s.c; }catch(e){} }
    var amp = ctx.createGain(), lp = ctx.createBiquadFilter();
    var out = vin[inst] || bus[inst];
    lp.type = 'lowpass'; lp.Q.value = 0.75;
    src.connect(lp); lp.connect(amp); amp.connect(out);
    var off = Math.max(0, (s.on || 0) - 0.004);            /* MP3 앞쪽 무음 건너뛰기 */
    var availReal = Math.max(0.06, (s.buf.duration - off) / ratio);
    var peak, hold, rel, open, closed, atk;
    if(inst === 'guitar'){
      /* 펑크 컴핑 — 짧은 뮤트 스크래치는 손날로 끊고, 긴 코드는 현이 살아 있게 */
      var ring = dur >= 0.24;
      peak = 0.92 * v;
      rel = ring ? 0.115 : 0.055;                /* 재즈 — 끝을 딱 자르지 않고 부드럽게 놓는다 */
      hold = clamp(Math.min(dur, availReal - rel - 0.03), 0.045, availReal - rel - 0.02);
      open = 2300 + 600 * v;                     /* 어택도 3k 언저리에서 부드럽게 시작 */
      closed = ring ? (1650 + 350 * v) : (1200 + 350 * (1 - v * 0.5));
      atk = ring ? 0.0085 : 0.0070;              /* 5~6ms — 살짝 부드러운 어택 */
    } else if(inst === 'keys'){
      /* 로즈 — 부드러운 어택, 긴 꼬리를 자연스럽게 놓아준다 */
      peak = 0.80 * v;
      rel = 0.26;
      hold = clamp(Math.min(dur + 0.05, availReal - rel - 0.04), 0.10, availReal - rel - 0.02);
      open = 5200 + 1600 * v; closed = 3000;
      atk = 0.004;
    } else {
      /* 핑거 베이스 — 길게 끌고 가는 음은 몸통을 살리고, 짧은 음만 통통하게 */
      var longB = dur >= 0.35;
      peak = 1.0 * v;
      rel = longB ? 0.085 : 0.030;
      hold = clamp(Math.min(dur, availReal - rel - 0.03), 0.05, availReal - rel - 0.02);
      open = 2800 + 1600 * v; closed = longB ? 1600 : 1200;
      atk = 0.0022;
    }
    lp.frequency.setValueAtTime(open, when);
    lp.frequency.exponentialRampToValueAtTime(Math.max(600, closed), when + Math.max(0.06, hold + rel));
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.linearRampToValueAtTime(peak, when + atk);
    amp.gain.setTargetAtTime(peak, when + atk, 0.001);
    amp.gain.setValueAtTime(peak, when + hold);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.02), when + hold + rel);
    amp.gain.linearRampToValueAtTime(0.0001, when + hold + rel + 0.008);
    var life = Math.min(availReal, hold + rel + 0.02);
    try{ src.start(when, off); }catch(e){ return false; }
    try{ src.stop(when + life); }catch(e){}
    track(src);
    return true;
  }

  /* ── 기타 (재즈 컴핑) ── 실제 할로우바디 재즈 일렉 기타 녹음 멀티샘플 */
  function pluck(midi, t, vel, dur){
    fired++;
    if(playInst('guitar', midi, t, vel, dur)) return;
    if(state === 'failed' || state === 'partial') synthPluck(midi, t, vel, dur);
  }

  /* ── 일렉트릭 핑거 베이스 ── 실제 핑거 베이스 녹음 멀티샘플 */
  function bass(midi, t, vel, dur){
    fired++;
    if(playInst('bass', midi, t, vel, dur)) return;
    if(state === 'failed' || state === 'partial') synthBass(midi, t, vel, dur);
  }

  /* ── 전기 피아노 (로즈 EP) ── 실제 Rhodes 녹음 멀티샘플 */
  function ep(midi, t, vel, dur){
    fired++;
    if(playInst('keys', midi, t, vel, dur)) return;
    if(state === 'failed' || state === 'partial') synthEp(midi, t, vel, dur);
  }

  /* ── 합성 fallback — 샘플 디코딩이 실패했을 때만 쓰인다 ── */
  /* 기타 합성 fallback — 재즈 톤(우디 바디 + 부드러운 상단) */
  function synthPluck(midi, t, vel, dur){
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    var tail = Math.max(0.20, dur * 1.25);
    var out = ctx.createGain(); out.gain.value = 2.0; out.connect(bus.guitar);
    /* 저역만 정리 — 베이스와 부딪히는 아래 */
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 130; hp.Q.value = 0.6;
    /* 할로우바디 몸통 — 따뜻한 중저역 */
    var body = ctx.createBiquadFilter(); body.type = 'peaking';
    body.frequency.value = 420; body.Q.value = 0.9; body.gain.value = 2.5;
    /* 다이나믹 감쇠 — 어택은 열고 서스테인에서 부드럽게 닫는다 */
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(Math.min(6000, f * 6), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(1200, f * 2.4), t + Math.max(0.09, dur * 0.7));
    /* 톡 쏘는 대역을 부드럽게 */
    var warm = ctx.createBiquadFilter(); warm.type = 'peaking';
    warm.frequency.value = 1600; warm.Q.value = 1.0; warm.gain.value = -1.5;
    /* 브라이트 컷 — 넥 픽업 같은 롤오프 */
    var air = ctx.createBiquadFilter(); air.type = 'lowpass';
    air.frequency.value = 4000; air.Q.value = 0.6;
    var amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(1.02 * vel, t + 0.0055);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    hp.connect(body); body.connect(warm); warm.connect(lp); lp.connect(air); air.connect(amp); amp.connect(out);
    /* 재즈 클린 — triangle 바디에 sine 배음을 살짝, saw는 거의 지운다 */
    var parts = [[1, 1, 'triangle'], [2, .34, 'sine'], [3.01, .16, 'sine'], [1, .09, 'sawtooth']];
    parts.forEach(function(p, i){
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = p[2]; o.frequency.value = f * p[0];
      o.detune.value = (Math.random() - 0.5) * (i === 3 ? 9 : 6);
      g.gain.value = p[1] * 0.34;
      o.connect(g); g.connect(hp);
      o.start(t); o.stop(t + tail + 0.06);
      track(o);
    });
    var n = noiseSrc(t, 0.04), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.0;
    ng.gain.setValueAtTime(0.13 * vel, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(bp); bp.connect(ng); ng.connect(out);
  }

  /* 베이스 합성 fallback */
  function synthBass(midi, t, vel, dur){
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    var tail = Math.max(0.26, dur * 1.35);
    var peak = 0.92 * vel;
    var out = ctx.createGain(); out.gain.value = 0.7; out.connect(bus.bass);
    /* 깊은 저역 — 베이스의 몸통 */
    var low = ctx.createBiquadFilter(); low.type = 'peaking';
    low.frequency.value = 95; low.Q.value = 1.0; low.gain.value = 5.5;
    /* 우디한 중저역 — 손가락이 닿는 소리 */
    var wood = ctx.createBiquadFilter(); wood.type = 'peaking';
    wood.frequency.value = 380; wood.Q.value = 1.1; wood.gain.value = 1.2;
    /* 2배음 대역 — 레퍼런스 베이스가 두툼하게 들리는 자리 */
    var thick = ctx.createBiquadFilter(); thick.type = 'peaking';
    thick.frequency.value = 165; thick.Q.value = 1.2; thick.gain.value = 3.5;
    /* 톤 감쇠 — 어택은 열고 서스테인에서 닫는다 */
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(Math.min(4200, f * 14), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(900, f * 4.5), t + Math.max(0.10, dur * 0.7));
    /* 핑거 어택 프레즌스 */
    var fin = ctx.createBiquadFilter(); fin.type = 'peaking';
    fin.frequency.value = 1100; fin.Q.value = 1.2; fin.gain.value = 4.5;
    var amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(peak, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.34), t + Math.max(0.12, dur * 0.55));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    lp.connect(low); low.connect(thick); thick.connect(wood); wood.connect(fin); fin.connect(amp); amp.connect(out);
    /* 바디 — sine 저역 + triangle + 약간의 픽업 개성(saw) */
    var parts = [[1, 1, 'sine'], [1, .55, 'triangle'], [1, .16, 'sawtooth'], [2, .18, 'sine']];
    parts.forEach(function(p, i){
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = p[2]; o.frequency.value = f * p[0];
      o.detune.value = (i === 2 ? (Math.random() - 0.5) * 7 : 0);
      g.gain.value = p[1] * 0.42;
      o.connect(g); g.connect(lp);
      o.start(t); o.stop(t + tail + 0.05);
      track(o);
    });
    /* 핑거 노이즈 어택 */
    var n = noiseSrc(t, 0.035), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 1.1;
    ng.gain.setValueAtTime(0.15 * vel, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    n.connect(bp); bp.connect(ng); ng.connect(out);
  }

  /* EP 합성 fallback */
  function synthEp(midi, t, vel, dur){
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    var carrier = ctx.createOscillator(), mod = ctx.createOscillator();
    var modG = ctx.createGain(), amp = ctx.createGain(), lp = ctx.createBiquadFilter();
    carrier.type = 'sine'; carrier.frequency.value = f;
    mod.type = 'sine'; mod.frequency.value = f * 2.01;
    modG.gain.setValueAtTime(f * 2.2 * vel, t);
    modG.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.05), t + 0.32);
    mod.connect(modG); modG.connect(carrier.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 4600;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(0.44 * vel, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.45);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, dur + 0.4));
    carrier.connect(lp); lp.connect(amp); amp.connect(bus.keys);
    carrier.start(t); carrier.stop(t + Math.max(0.7, dur + 0.45));
    mod.start(t); mod.stop(t + 0.5);
    track(carrier); track(mod);
  }

  function live(){ var out = []; active = active.filter(function(n){ try{ return n.playbackState !== 'finished'; }catch(e){ return true; } }); return active.length; }

  function stopAll(){
    active.forEach(function(n){ try{ n.stop(0); }catch(e){} });
    active = [];
  }

  function setMix(part, vol, muted){
    if(!bus[part]) return;
    var target = muted ? 0 : clamp(vol, 0, 1) * 1.15;
    try{ bus[part].gain.setTargetAtTime(target, ctx.currentTime, 0.02); }
    catch(e){ bus[part].gain.value = target; }
  }
  function setMaster(v){
    if(!master) return;
    try{ master.gain.setTargetAtTime(clamp(v, 0, 1), ctx.currentTime, 0.02); }
    catch(e){ master.gain.value = clamp(v, 0, 1); }
  }

  return {
    ensure: ensure, hit: hit, pluck: pluck, bass: bass, ep: ep, stopAll: stopAll,
    setMix: setMix, setMaster: setMaster, live: live,
    ctx: function(){ return ctx; },
    fired: function(){ return fired; },
    samples: function(){
      var out = { state: state, ok: ok, total: order.length };
      order.forEach(function(n){ var s = samples[n]; out[n] = s ? { dur: Math.round(s.buf.duration * 1000), onset: Math.round(s.onset * 1000) } : null; });
      ['guitar','keys','bass'].forEach(function(inst){
        out[inst] = smp[inst].map(function(s){ return s.m; });
        out[inst + 'Count'] = smp[inst].length;
      });
      return out;
    },
    pickSmp: function(inst, midi){
      var s = pickSmp(inst, midi);
      return s ? { m: s.m, shift: midi - s.m, c: s.c, dur: Math.round(s.buf.duration * 1000) } : null;
    },
    tap: function(){ return outTrim || lim || master; },
    gains: function(){
      var out = {};
      ['drum','guitar','keys','bass'].forEach(function(k){ out[k] = bus[k] ? +bus[k].gain.value.toFixed(3) : null; });
      out.master = master ? +master.gain.value.toFixed(3) : null;
      return out;
    },
    onSamples: function(fn){ onSamples = fn; }
  };
})();

/* ────────────────────────── voicings ─────────────────────────────── */
var vCache = {};
function voicingOf(chord, part){
  if(!chord || chord.nc) return [];
  var key = chord.sym + '|' + part;
  if(vCache[key]) return vCache[key];
  /* 재즈 컴핑: 루트리스 3·7도 중심의 좁은 보이싱을 중음역에 둔다.
     기존에는 각 음을 중심음 근처에서 따로 골라 보이싱 폭이 한 옥타브를
     넘고 음역이 높아, 기타가 얇고 건반과 부딪히게 들렸다. */
  var lo = part === 'guitar' ? 52 : 50;
  var hi = part === 'guitar' ? 66 : 67;
  var center = part === 'guitar' ? 58 : 57;
  var count = part === 'guitar' ? 3 : 4;
  var offs = (chord.voicing || [4, 7]).slice(0, count);
  var notes = [];
  offs.forEach(function(o){
    var pc = mod(chord.root + o, 12);
    var best = null, bestD = 99;
    for(var m = lo; m <= hi; m++){
      if(mod(m, 12) !== pc) continue;
      var d = Math.abs(m - center);
      if(d < bestD){ bestD = d; best = m; }
    }
    if(best !== null && notes.indexOf(best) < 0) notes.push(best);
  });
  notes.sort(function(a, b){ return a - b; });
  /* 폭이 10반음을 넘으면 가장 높은 음을 한 옥타브 내려 좁힌다 */
  while(notes.length > 1 && notes[notes.length - 1] - notes[0] > 10){
    var top = notes.pop() - 12;
    if(notes.indexOf(top) < 0) notes.push(top);
    notes.sort(function(a, b){ return a - b; });
  }
  vCache[key] = notes;
  return notes;
}

/* ─────────────────────────── app state ───────────────────────────── */
var state = {
  songId: store.get('song', 'chicken'),
  tab: store.get('tab', '중급'),
  bpm: 104,
  groove: 'funk16',
  countIn: store.get('countIn', true),
  scale: !!store.get('scale', false),
  focus: store.get('focus', 'all'),
  master: clamp(Number(store.get('master', 0.245)) || 0, 0, 1),
  loopOn: !!store.get('loopOn', false),
  loop: { a:-1, b:-1 },
  mix: {
    drum:   { vol: clamp(Number(store.get('vol.drum', .82)) || 0, 0, 1), muted: !!store.get('mute.drum', false) },
    guitar: { vol: clamp(Number(store.get('vol.guitar', .8)) || 0, 0, 1), muted: !!store.get('mute.guitar', false) },
    keys:   { vol: clamp(Number(store.get('vol.keys', .44)) || 0, 0, 1), muted: !!store.get('mute.keys', false) },
    bass:   { vol: clamp(Number(store.get('vol.bass', .78)) || 0, 0, 1), muted: !!store.get('mute.bass', false) }
  }
};
var curSong = findSong(state.songId);

/* ─────────────────────────── transport ───────────────────────────── */
var P = {
  playing: false, timer: null,
  abs: 0, nextAbs: 0,
  anchorAbs: 0, anchorTime: 0, barDur: 2.4,
  seekBase: 0, seekOrigin: 0, origin: 0,
  LOOKAHEAD: 0.16,
  curReal: -1, curSeg: null
};
var vis = [];

function barDurNow(){ return (60 / state.bpm) * 4; }
function timeOf(abs){ return P.anchorTime + (abs - P.anchorAbs) * P.barDur; }
function totalBars(){ return curSong.bars.length; }

function realOf(abs){
  if(abs < 0) return -1;
  var n = Math.max(0, abs - P.seekBase);
  var loop = state.loop;
  if(state.loopOn && loop.a >= 0 && loop.b >= loop.a){
    var len = loop.b - loop.a + 1;
    return loop.a + mod(n, len);
  }
  return mod(P.seekOrigin + n, totalBars());
}

function segAt(bar, beat){
  if(!bar) return null;
  var out = bar.segs[0];
  for(var i = 0; i < bar.segs.length; i++){
    var s = bar.segs[i];
    if(beat >= s.beat - 0.001 && beat < s.beat + s.len + 0.001){ out = s; break; }
  }
  return out;
}

/* ── 베이스 음 결정 ──────────────────────────────────────────────────
   4현 베이스 개방현 E1(28) A1(33) D2(38) G2(43) — 실제 음역 E1(28)~G3(55).
   · 악보에 적힌 실제 음(ev.p)은 절대 손대지 않고 그대로 연주한다.
   · 도수만 적힌 곳은 코드 루트를 베이스 기본 옥타브(28~39 = E1~D♯2)에 놓고 화음음을 쌓는다.
     옥타브 접기(BASS_FLOOR)도, 도약을 옥타브로 붙이는 보정(smoothLeap)도 쓰지 않는다 —
     루트-옥타브 도약·5도·♭7도 진행 같은 원곡 윤곽이 그대로 남는다. */
var BASS_LO = 28, BASS_HI = 55, BASS_TOP = 55, BASS_REF = 38;

/* 피치클래스 → 베이스 기본 옥타브(28~39)의 실제 음 */
function bassRoot(pc){ return BASS_LO + mod(mod(pc, 12) - mod(BASS_LO, 12), 12); }
/* 같은 피치클래스를 ref 근처 옥타브로 — 5도·7도 어프로치 계산용 */
function nearPc(pc, ref, lo, hi){
  lo = (lo == null ? BASS_LO : lo); hi = (hi == null ? BASS_HI : hi);
  var best = null, bestD = 999;
  for(var m = lo; m <= hi; m++){
    if(mod(m, 12) !== mod(pc, 12)) continue;
    var d = Math.abs(m - ref);
    if(d < bestD || (d === bestD && best !== null && m > best)){ bestD = d; best = m; }
  }
  return best;
}
function bassMidi(chord, deg, nextChord, ref){
  if(!chord || chord.nc) return null;
  var root = bassRoot(chord.root);
  var third = chord.minor ? 3 : 4;
  var off;
  if(deg === 'O') return Math.min(BASS_TOP, root + 12);      /* 옥타브 팝 — 정확히 +12 */
  if(deg === 'APP'){
    /* 워킹 — 다음 코드 루트로 반음에서 다가간다 */
    var nxPc = (nextChord && !nextChord.nc && nextChord.root !== chord.root) ? nextChord.root : mod(chord.root + 7, 12);
    var nx = nearPc(nxPc, root, BASS_LO, BASS_TOP);
    var m = nx - 1;
    if(m < BASS_LO) m += 12;
    if(m > BASS_TOP) m -= 12;
    return m;
  }
  if(deg === '5') off = 7;
  else if(deg === '3') off = third;
  else if(deg === 'b3') off = 3;
  else if(deg === 'b7') off = chord.maj7 ? 11 : 10;
  else if(deg === '7') off = 11;
  else if(deg === '6') off = 9;
  else if(deg === '4') off = 5;
  else if(deg === '2') off = 2;
  else if(deg === 'b6') off = 8;
  else if(deg === '9') off = 2;
  else off = 0;
  var v = root + off;
  if(v > BASS_TOP - 8) v -= 12;          /* 5도·♭7도가 지나치게 위로 뜨지 않게 한 옥타브 아래로 */
  if(v < BASS_LO) v += 12;
  return v;
}

/* BASSGEN-START */
/* ── 베이스 라인 생성 (수정본) ──────────────────────────────────────
   기존 문제: sig.js 타브 절대음을 그대로 재생해 마디마다 음역이 크게
   뛰고(예: 워킹 4박 접근음이 한 옥타브 아래로 떨어짐), 같은 패턴이
   모든 마디에 기계적으로 반복돼 곡 전체가 이상하게 들렸다.
   수정: 시그니처 리듬(타이밍·셈여림)은 유지하되 음정은 코드 구간마다
   스타일별 패턴 + 보이스 리딩으로 다시 만든다. 리프 자체가 곡인
   Chameleon/The Chicken/Cissy Strut만 원래 윤곽을 유지하고 음역만 접는다. */
var BASS_STYLE = {
  chameleon:'keep', sowhat:'modal', cantaloupe:'modal', watermelon:'boogaloo',
  sunny:'funk', songfather:'latin', allblues:'modal', chicken:'keep',
  cissy:'keep', bluebossa:'latin', autumn:'swing', strasbourg:'halftime',
  twoofus:'halftime', lovely:'funk', sidewinder:'boogaloo', spain:'latin',
  giantsteps:'swing', affirmation:'funk'
};
function bassDegOff(chord, deg){
  var third = chord.minor ? 3 : 4;
  if(deg === '3') return third;
  if(deg === 'b3') return 3;
  if(deg === '5') return chord.quality === 'm7b5' || chord.quality === 'dim' ? 6 : 7;
  if(deg === 'b7') return chord.maj7 ? 11 : 10;
  if(deg === '7') return 11;
  if(deg === '6') return 9;
  if(deg === '9') return 2;
  if(deg === '4') return 5;
  if(deg === 'O') return 12;
  return 0;
}
function bassCandidates(pc, lo, hi){
  var out = [];
  for(var m = lo; m <= hi; m++) if(mod(m, 12) === mod(pc, 12)) out.push(m);
  return out;
}
function bassRootPitch(pc, prev){
  var best = null, bestScore = 1e9;
  bassCandidates(pc, 31, 43).forEach(function(m){
    var score = Math.abs(m - 36) * 1.2 + Math.abs(m - prev) * 0.5;
    if(score < bestScore){ bestScore = score; best = m; }
  });
  return best;
}
function bassTonePitch(chord, deg, prev, rootPitch, ascend){
  var pc = mod(chord.root + bassDegOff(chord, deg), 12);
  var best = null, bestScore = 1e9;
  bassCandidates(pc, 29, 44).forEach(function(m){
    var leap = Math.abs(m - prev);
    var score = leap * 1.0 + Math.abs(m - 36) * 0.35;
    if(leap > 7) score += (leap - 7) * 3;
    if(ascend && m <= prev) score += 4;
    if(!ascend && m > prev + 5) score += 3;
    if(deg === 'O') score = Math.abs(m - (rootPitch + 12)) * 10;
    if(score < bestScore){ bestScore = score; best = m; }
  });
  return best;
}
function bassApproachPitch(nextPc, prev, nextRootPitch){
  /* 다음 루트 반음 아래/위 또는 온음 아래 중 이전 음과 가까운 것.
     다음 코드가 같으면 반음 접근 대신 5도를 쓴다(불협 방지). */
  var options = [nextRootPitch - 1, nextRootPitch + 1, nextRootPitch - 2];
  var best = null, bestScore = 1e9;
  options.forEach(function(m){
    if(m < 29 || m > 48) return;
    var score = Math.abs(m - prev) + Math.abs(m - 38) * 0.2;
    if(score < bestScore){ bestScore = score; best = m; }
  });
  return best;
}
var BASS_PATTERNS = {
  swing:    ['R','3','5','APP'],
  modal:    ['R','5','b7','R'],
  latin:    ['R','5','R','5'],
  boogaloo: ['R','5','b7','R'],
  funk:     ['R','R','O','R','b7','5','R','APP'],
  halftime: ['R','5','b7','R','5','R']
};
/* events: [{chord, nextChord, idxInSeg, segEventCount, isFirst, isLast, p, deg}]
   반환: events와 같은 길이의 MIDI 배열 */
function generateBassPitches(events, style){
  var out = [], prev = 36, rootPitch = 36;
  var pattern = BASS_PATTERNS[style] || BASS_PATTERNS.swing;
  for(var i = 0; i < events.length; i++){
    var ev = events[i], chord = ev.chord, m;
    if(style === 'keep' && ev.p != null){
      m = ev.p;
      while(m > 44) m -= 12;
      while(m < 29) m += 12;
      if(ev.isFirst) rootPitch = m;
    } else if(!chord || chord.nc){
      m = prev;
    } else if(ev.isFirst){
      rootPitch = bassRootPitch(chord.root, prev);
      m = rootPitch;
    } else if(ev.isLast && ev.nextChord && !ev.nextChord.nc &&
              ev.nextChord.root !== chord.root &&
              (style === 'swing' || style === 'latin' || style === 'funk') &&
              ev.segEventCount >= 3){
      var nrp = bassRootPitch(ev.nextChord.root, prev);
      m = bassApproachPitch(ev.nextChord.root, prev, nrp);
    } else {
      var deg = pattern[ev.idxInSeg % pattern.length];
      if(deg === 'APP') deg = '5';
      if(deg === 'R'){
        m = rootPitch; /* 루트 반복은 같은 음역 유지 (옥타브로 튀지 않음) */
      } else if(deg === 'O' && rootPitch + 12 > 44){
        m = bassTonePitch(chord, '5', prev, rootPitch, false);
      } else if(deg === '5' && style === 'latin'){
        m = rootPitch - 5 >= 29 ? rootPitch - 5 : rootPitch + 7; /* 루트 아래 5도 */
      } else {
        m = bassTonePitch(chord, deg, prev, rootPitch, style === 'swing' && ev.idxInSeg < 3);
      }
    }
    m = Math.max(28, Math.min(50, m));
    out.push(m);
    prev = m;
  }
  return out;
}
/* BASSGEN-END */

/* ── 곡별 베이스 라인 미리 계산 ──
   마디마다 (코드 · 도수 → 실제 음)을 풀어 두고 스케줄러는 결과만 읽는다.
   앞 마디에서 튼 음을 기준으로 옥타브를 고르므로 곡 단위로 한 번에 계산한다. */
var bassCache = { key:'', lines:null };
function bassCacheKey(){
  return [curSong && curSong.id, state.groove, curSong && curSong.bars ? curSong.bars.length : 0].join('|');
}
function buildBassLines(){
  var key = bassCacheKey();
  if(bassCache.key === key && bassCache.lines) return bassCache.lines;
  var bars = curSong.bars, n = bars.length;
  var style = BASS_STYLE[curSong.id] ||
    (state.groove === 'latin' ? 'latin' : state.groove === 'boogaloo' ? 'boogaloo' :
     state.groove === 'funk16' ? 'funk' : state.groove === 'funkhalf' ? 'halftime' : 'swing');
  /* 전체 폼 이벤트를 코드 구간 단위로 모아 음정을 한 번에 결정한다 */
  var flat = [], lines = [];
  for(var real = 0; real < n; real++){
    var bar = bars[real];
    var gg = grooveOf(real);
    var bi = mod(real, Math.max(1, gg.cycle || 1));
    var evs = evOf(gg.comp && gg.comp.bass, bi, bar);
    var line = [];
    evs.forEach(function(ev){
      var seg = segAt(bar, ev.beat);
      if(!seg || seg.nc) return;
      var item = { beat: ev.beat, dur: ev.dur, vel: ev.vel, deg: ev.deg, p: ev.p,
                   chord: seg.chord, segKey: real + ':' + seg.beat };
      flat.push(item);
      line.push(item);
    });
    lines.push(line);
  }
  /* 구간 정보(첫 음/마지막 음/다음 코드) 표시 */
  for(var i = 0; i < flat.length; i++){
    var it = flat[i];
    it.isFirst = (i === 0 || flat[i - 1].segKey !== it.segKey);
    it.isLast = (i === flat.length - 1 || flat[i + 1].segKey !== it.segKey);
    it.nextChord = (i + 1 < flat.length) ? flat[i + 1].chord : (flat[0] ? flat[0].chord : null);
    if(it.isFirst){
      var count = 0;
      for(var j = i; j < flat.length && flat[j].segKey === it.segKey; j++) count++;
      it.segEventCount = count;
      it.idxInSeg = 0;
    } else {
      it.segEventCount = flat[i - 1].segEventCount;
      it.idxInSeg = flat[i - 1].idxInSeg + 1;
    }
  }
  var pitches = generateBassPitches(flat, style);
  flat.forEach(function(it, idx){ it.midi = pitches[idx]; });
  lines = lines.map(function(line){
    return line.map(function(it){
      return { beat: it.beat, dur: it.dur, vel: it.vel, midi: it.midi, deg: it.deg };
    });
  });
  bassCache = { key:key, lines:lines };
  return lines;
}
function bassNotesAt(real){
  var lines = buildBassLines();
  return (real >= 0 && real < lines.length) ? lines[real] : [];
}
/* 시그니처 리드(한 음씩) — 기타 음역(C3~)으로 올려 연주 */
function leadMidi(chord, deg){
  if(!chord || chord.nc) return null;
  var r = 48 + mod(chord.root, 12);
  while(r < 52) r += 12;
  var map = { R:0, '2':2, b3:3, '3':(chord.minor ? 3 : 4), '4':5, '5':7, '6':9, b7: (chord.maj7 ? 11 : 10), '7':11, O:12, '9':14, b6:8 };
  var d = (map[deg] == null) ? 0 : map[deg];
  return Math.min(75, r + d);       /* 기타 샘플 원음 상한(G5=75) */
}
function queue(v){
  vis.push(v);
  if(vis.length > 2 && vis[vis.length - 1].t < vis[vis.length - 2].t){
    vis.sort(function(a, b){ return a.t - b.t; });
  }
}

function scheduleBar(abs){
  var ac = Sound.ctx();
  if(!ac) return;
  var t0 = timeOf(abs);
  var beat = 60 / state.bpm;
  var real = realOf(abs);

  if(real < 0){                                          /* 카운트 인 */
    for(var b = 0; b < 4; b++){
      Sound.hit('stick', t0 + b * beat, b === 0 ? 1 : 0.78);
      queue({ t: t0 + b * beat, kind:'beat', i: b, count:true });
      queue({ t: t0 + b * beat, kind:'hit', part:'drum' });
    }
    queue({ t: t0, kind:'countin' });
    return;
  }

  var bar = curSong.bars[real];
  var g = grooveOf(real);
  var bi = mod(real, Math.max(1, g.cycle || 1));

  /* 드럼 — 다운비트는 거의 정확히, 오프비트는 살짝 몸으로 타게 */
  var dr = (typeof g.drum === 'function') ? (g.drum(bi, bar) || []) : [];
  dr.forEach(function(e){
    var hum = (e.t % 1 === 0) ? (Math.random() - 0.5) * 0.003 : (Math.random() - 0.5) * 0.007;
    var t = t0 + e.t * beat + hum;
    Sound.hit(e.inst, t, e.vel, e.inst === 'openhat');
    queue({ t: t, kind:'hit', part:'drum' });
  });

  ['guitar','keys'].forEach(function(part){
    var pat = evOf(g.comp && g.comp[part], bi, bar);
    pat.forEach(function(ev, ei){
      var seg = segAt(bar, ev.beat);
      if(ev.p != null){                                  /* 악보에 적힌 실제 음(절대음) — N.C.에서도 울린다 */
        var tp = t0 + ev.beat * beat;
        var dp = Math.max(0.12, ev.dur * beat);
        if(part === 'guitar') Sound.pluck(ev.p, tp, ev.vel, dp);
        else Sound.ep(ev.p, tp, ev.vel * 0.9, Math.max(0.3, dp));
        queue({ t: tp, kind:'hit', part: part });
        return;
      }
      if(!seg || seg.nc) return;
      var t = t0 + ev.beat * beat;
      var dur = ev.dur * beat;
      var notes = voicingOf(seg.chord, part);
      if(!notes.length) return;
      /* 사람 손의 미세한 흔들림 — 건반은 살짝 늦게 앉고, 기타는 스트로크 방향에 따라 */
      var hum = part === 'guitar'
        ? (Math.random() - 0.5) * 0.008 + ((ev.beat % 1) ? 0.003 : 0)
        : 0.002 + Math.random() * 0.005;
      /* 기타는 실제 스트럼처럼 현을 훑는다 — 3현 기준 다운 15ms, 업 12ms, 낮은 현이 먼저 */
      var up = (ei % 2) === 1;
      var n = notes.length;
      notes.forEach(function(m, i){
        if(part === 'guitar'){
          var lag = up ? (n - 1 - i) * 0.0060 : i * 0.0075;
          var acc = ev.vel * 0.92 * (up ? (1 - i * 0.07) : (1 - i * 0.05));
          Sound.pluck(m, t + lag + hum + (Math.random() - 0.5) * 0.004, acc, Math.max(0.12, dur));
        } else {
          Sound.ep(m, t + i * 0.002 + hum + (Math.random() - 0.5) * 0.004, ev.vel * 0.85 * (1 - i * 0.04), Math.max(0.3, dur));
        }
      });
      queue({ t: t, kind:'hit', part: part });
    });
  });

  /* 시그니처 리드 — 원곡 리프를 한 음씩 */
  var ld = evOf(g.comp && g.comp.lead, bi, bar);
  ld.forEach(function(ev){
    var seg = segAt(bar, ev.beat);
    var m = (ev.p != null) ? ev.p : leadMidi(seg && !seg.nc ? seg.chord : null, ev.deg);
    if(m === null) return;
    var t = t0 + ev.beat * beat + (Math.random() - 0.5) * 0.008;
    Sound.pluck(m, t, ev.vel * (0.9 + Math.random() * 0.12), Math.max(0.18, ev.dur * beat));
    queue({ t: t, kind:'hit', part:'guitar' });
  });

  /* 베이스 — 그루브별 라인, N.C. 마디는 쉼. 옥타브·포지션은 곡 단위로 미리 계산된 값을 쓴다 */
  var bassPat = bassNotesAt(real);
  if(bassPat.length){
    bassPat.forEach(function(ev){
      var t = t0 + ev.beat * beat;
      /* 베이스는 그리드에 정확히 — 다만 셈여림과 2~4ms 흘림을 손으로 친 것처럼 */
      Sound.bass(ev.midi, t + (Math.random() - 0.5) * 0.009, ev.vel * (0.95 + Math.random() * 0.1), Math.max(0.18, ev.dur * beat));
      queue({ t: t, kind:'hit', part:'bass' });
    });
  }

  queue({ t: t0, kind:'bar', real: real });
  for(var i = 0; i < 4; i++) queue({ t: t0 + i * beat, kind:'beat', i: i });
  bar.segs.forEach(function(seg){ queue({ t: t0 + seg.beat * beat, kind:'chord', seg: seg, real: real }); });
}

function tick(){
  var ac = Sound.ctx();
  if(!ac || !P.playing) return;
  var now = ac.currentTime;
  if(timeOf(P.nextAbs) < now - 0.35){
    P.anchorAbs = P.nextAbs;
    P.anchorTime = now + 0.03;
    P.barDur = barDurNow();
  }
  var guard = 0;
  while(guard++ < 40 && timeOf(P.nextAbs) < now + P.LOOKAHEAD){
    scheduleBar(P.nextAbs);
    P.nextAbs++;
    P.abs = P.nextAbs;
  }
}

function start(){
  var ac = Sound.ensure();
  if(!ac){ warnNoAudio(); return; }
  try{ if(ac.state === 'suspended') ac.resume(); }catch(e){}
  Sound.stopAll();
  vis = [];
  P.playing = true;
  P.abs = 0; P.nextAbs = state.countIn ? -1 : 0;
  P.seekBase = Math.max(0, P.nextAbs);
  P.seekOrigin = state.loopOn && state.loop.a >= 0 ? state.loop.a : (P.origin || 0);
  P.anchorAbs = P.nextAbs;
  P.anchorTime = ac.currentTime + (Sound.samples().state === 'loading' ? 0.34 : 0.14);
  P.barDur = barDurNow();
  P.curReal = -1; P.curSeg = null;
  clearInterval(P.timer);
  P.timer = setInterval(tick, 25);
  tick();
  renderTransport();
}

function stop(){
  P.playing = false;
  clearInterval(P.timer); P.timer = null;
  Sound.stopAll();
  vis = [];
  clearBarHighlight();
  P.curReal = -1;
  liftAll();
  resetPips();
  renderTransport();
}

function togglePlay(){ P.playing ? stop() : start(); }

/* 루프/이동 */
function reseek(real){
  P.seekBase = Math.max(0, P.nextAbs);
  P.seekOrigin = real;
  vis = vis.filter(function(v){ return v.t <= Sound.ctx().currentTime; });
}
function seekTo(real){
  if(!P.playing){
    P.origin = real;
    P.curReal = real;
    renderChart(real);
    highlightBar(real, true);
    showChord(segAt(curSong.bars[real], 0).chord);
    renderTransport();
    return;
  }
  reseek(real);
}

/* ─────────────────────────── UI refs ─────────────────────────────── */
var el = {};
['app','statusBox','statusLed','statusTxt','levelTabs','songRail','chartMeta','songTitle','songComposer','songKey','songForm','songGroove','songNote',
 'dockFill','tempoPlan','simpleBtn','simpleTxt',
 'bpmNum','bpmSlider','tapBtn','beatPips','bars','loopSw','loopTxt','loopClear','chordName','chordSub','legend','neckScroll','neck',
 'rootHint','scaleBtn','strips','grooveChips','masterSlider','masterVal','sampleMeta','playBtn','playIcon','dockBar','dockTotal',
 'dockChord','dockSub','dockParts','dockBpm','importBtn','importWrap','impText','impName','impBpm','impPreview','impAdd','impClear','impList'
].forEach(function(id){ el[id] = document.getElementById(id); });

/* ── 간단히 보기(집중 모드) — 코드표 · 재생 · 지판만 ── */
var simpleOn = !!store.get('simple', false);
function applySimple(){
  document.body.classList.toggle('simple', simpleOn);
  if(el.simpleBtn){
    el.simpleBtn.setAttribute('aria-pressed', String(simpleOn));
    el.simpleBtn.setAttribute('title', simpleOn ? '전체 화면으로 (믹서·템포 플랜 다시 보기)' : '코드표만 크게 · 코드 · 재생 · 지판만');
  }
  if(el.simpleTxt) el.simpleTxt.textContent = simpleOn ? '전체' : '간단히';
}
function setSimple(v){
  simpleOn = !!v;
  store.set('simple', simpleOn);
  applySimple();
}

/* ─────────────────────────── render: rail ────────────────────────── */
function songListFor(tab){
  var list = allSongs();
  if(tab === '내 곡') return list.filter(function(s){ return s.custom; });
  return list.filter(function(s){ return s.level === tab; });
}
function levelDot(lv){
  return lv === '입문' ? 'var(--teal)' : lv === '중급' ? 'var(--amber)' : lv === '상급' ? 'var(--accent)' : 'var(--violet)';
}
function renderRail(){
  var list = songListFor(state.tab);
  el.songRail.innerHTML = '';
  if(!list.length){
    var empty = document.createElement('div');
    empty.style.cssText = 'font-size:11.5px;color:var(--ink-3);padding:14px 6px;';
    empty.textContent = '아직 가져온 곡이 없어 — 오른쪽 위 ＋ 코드표로 추가해 줘.';
    el.songRail.appendChild(empty);
    return;
  }
  list.forEach(function(s, i){
    var b = document.createElement('button');
    b.className = 'sleeve tactile' + (s.id === curSong.id ? ' on' : '') + (s.custom ? ' custom' : '');
    b.setAttribute('data-id', s.id);
    b.innerHTML =
      '<span class="no">' + String(i + 1).padStart(2, '0') + (s.custom ? ' · MINE' : '') + '</span>' +
      '<span class="ti">' + s.title + '</span>' +
      '<span class="bot"><span class="ky">' + pretty(s.key || '—') + ' · ' + s.bars.length + 'B</span>' +
      '<i class="lvd" style="background:' + levelDot(s.level) + '"></i></span>' +
      (s.custom ? '<span class="del" data-del="' + s.id + '" title="삭제">×</span>' : '');
    el.songRail.appendChild(b);
  });
}

/* ─────────────────────────── render: chart ───────────────────────── */
function renderChart(startReal){
  var bars = curSong.bars;
  el.bars.innerHTML = '';
  el.bars.style.animation = 'none';
  void el.bars.offsetWidth;
  el.bars.style.animation = '';

  bars.forEach(function(bar, i){
    var b = document.createElement('button');
    b.className = 'bar';
    b.setAttribute('data-bar', i);
    var sec = (i === 0 || (i % 8 === 0)) ? '§' + (Math.floor(i / 8) + 1) : '';
    var inner = '<span class="bn"><span>' + String(i + 1).padStart(2, '0') + '</span><span class="sec">' + sec + '</span></span><span class="chs">';
    bar.segs.forEach(function(seg){
      var lbl = seg.sym === 'Break' ? 'Break' : (seg.nc ? 'N.C.' : (seg.rep ? '%' : prettyHtml(seg.sym)));
      var cls = 'ch' + (seg.sym.length > 4 ? ' small' : '') + (seg.rep ? ' rep' : '') + (seg.sym === 'Break' ? ' brk' : '');
      inner += '<span class="' + cls + '" data-i="' + seg.beat + '">' + lbl + '</span>';
    });
    inner += '</span>';
    b.innerHTML = inner;
    if(bar.segs.length === 1 && bar.segs[0].nc) b.classList.add('nc');
    if(bar.rep) b.classList.add('rep');
    el.bars.appendChild(b);
  });
  paintLoop();

  el.chartMeta.textContent = bars.length + ' BARS · ' + (curSong.meter && curSong.meter !== '4/4' ? curSong.meter + ' → 4/4' : '4/4');
  el.dockTotal.textContent = '/ ' + String(bars.length).padStart(2, '0');
  el.songTitle.textContent = curSong.title;
  el.songComposer.textContent = curSong.composer;
  el.songNote.textContent = curSong.note || '코드 톤을 지판에서 찾으며 루트만으로 버티는 연습부터.';
  el.songKey.textContent = pretty(curSong.key || '—');
  el.songForm.textContent = bars.length + ' bars';
  el.songGroove.textContent = grooveLabel();

  var first = startReal != null ? segAt(bars[startReal], 0) : segAt(bars[0], 0);
  if(first) showChord(first.chord);
  highlightBar(startReal != null ? startReal : -1, !P.playing);
}

function highlightBar(i, stopped){
  var nodes = el.bars.children;
  for(var k = 0; k < nodes.length; k++) nodes[k].classList.remove('cur', 'pos');
  if(i >= 0 && nodes[i]) nodes[i].classList.add(stopped ? 'pos' : 'cur');
  el.dockBar.textContent = String((i >= 0 ? i : 0) + 1).padStart(2, '0');
  if(el.dockFill){
    var total = totalBars();
    el.dockFill.style.width = (i < 0 ? 0 : ((i + 1) / total * 100)) + '%';
  }
}
function clearBarHighlight(){ highlightBar(P.curReal >= 0 ? P.curReal : -1, true); }

function markChord(i, beat){
  var nodes = el.bars.children;
  var node = nodes[i];
  if(!node) return;
  var chs = node.querySelectorAll('.ch');
  for(var k = 0; k < chs.length; k++){
    chs[k].classList.toggle('on', Math.abs(Number(chs[k].getAttribute('data-i')) - beat) < 0.6);
  }
}

function paintLoop(){
  var loop = state.loop, on = state.loopOn && loop.a >= 0;
  var nodes = el.bars.children;
  for(var i = 0; i < nodes.length; i++){
    nodes[i].classList.toggle('inloop', !!on && i >= loop.a && i <= (loop.b >= loop.a ? loop.b : loop.a));
    nodes[i].classList.toggle('a', !!on && i === loop.a);
    nodes[i].classList.toggle('b', !!on && loop.b >= loop.a && i === loop.b);
  }
  el.loopSw.setAttribute('aria-checked', String(state.loopOn));
  if(!state.loopOn || loop.a < 0) el.loopTxt.textContent = '전체 폼';
  else if(loop.b <= loop.a) el.loopTxt.textContent = String(loop.a + 1).padStart(2, '0') + '마디만';
  else el.loopTxt.textContent = (loop.a + 1) + '–' + (loop.b + 1) + '마디';
}

/* ─────────────────────────── render: neck ────────────────────────── */
var TUNE = [{ n:'G', midi:43, w:1.6 }, { n:'D', midi:38, w:2.1 }, { n:'A', midi:33, w:2.7 }, { n:'E', midi:28, w:3.4 }];
var FRETS = 15;
var neckState = { chord: null };

function roleClass(role){
  if(role === 'R') return 'r';
  if(role === '3') return 'th';
  if(role === '5') return 'fi';
  if(role === '7') return 'se';
  return 'color';
}

function renderNeck(chord){
  neckState.chord = chord;
  var neck = el.neck;
  neck.innerHTML = '';

  var n = FRETS + 1;
  neck.style.setProperty('--cols', n);

  /* 인레이 마커 레이어 */
  var markers = document.createElement('div');
  markers.className = 'markers';
  markers.style.gridTemplateColumns = '22px repeat(' + n + ', minmax(33px, 1fr))';
  markers.style.inset = '5px 0';
  var mk = [3, 5, 7, 9, 12, 15];
  for(var f = 0; f < n; f++){
    var cell = document.createElement('div');
    cell.style.cssText = 'display:grid;place-items:center;height:100%';
    if(mk.indexOf(f) >= 0){
      if(f === 12){
        cell.innerHTML = '<div style="display:grid;gap:26px"><i class="mk"></i><i class="mk"></i></div>';
      } else {
        cell.innerHTML = '<i class="mk"></i>';
      }
    }
    markers.appendChild(cell);
  }
  var spacer = document.createElement('div');
  markers.insertBefore(spacer, markers.firstChild);
  neck.appendChild(markers);

  if(neckState.chord && !neckState.chord.nc){
    /* 지판 */
  }

  TUNE.forEach(function(str, si){
    var row = document.createElement('div');
    row.className = 'nrow';
    row.style.gridTemplateColumns = '22px repeat(' + n + ', minmax(33px, 1fr))';

    var lab = document.createElement('div');
    lab.className = 'nlab g';
    lab.textContent = str.n;
    row.appendChild(lab);

    for(var fret = 0; fret < n; fret++){
      var slot = document.createElement('div');
      slot.className = 'slot' + (fret === 0 ? ' open' : '') + (fret === 1 ? ' nut' : '') +
        (fret === 12 ? ' mk12' : (fret === 3 || fret === 5 || fret === 7 || fret === 9 ? ' mk5' : ''));
      slot.setAttribute('data-s', si);
      slot.setAttribute('data-f', fret);

      var midi = str.midi + fret;
      var pc = mod(midi, 12);
      var tone = null;
      if(chord && !chord.nc){
        for(var t = 0; t < chord.tones.length; t++){
          if(chord.tones[t].pc === pc){ tone = chord.tones[t]; break; }
        }
      }
      var showTone = tone && (
        state.focus === 'all' ||
        (state.focus === 'root' && tone.role === 'R') ||
        (state.focus === 'guide' && (tone.role === '3' || tone.role === '7'))
      );
      var inScale = !!(state.scale && chord && chord.scale && chord.scale.pcs.indexOf(pc) >= 0);

      if(showTone){
        var d = document.createElement('span');
        d.className = 'dot ' + roleClass(tone.role) + (tone.role === 'color' ? ' color' : '');
        d.textContent = tone.label;
        d.style.animationDelay = (fret * 14 + si * 24) + 'ms';
        slot.appendChild(d);
      } else if(inScale && fret > 0){
        var s = document.createElement('span');
        s.className = 'dot scale';
        slot.appendChild(s);
      }
      row.appendChild(slot);
    }
    neck.appendChild(row);
  });

  /* fret numbers */
  var nums = document.createElement('div');
  nums.className = 'nrow fretnums';
  nums.style.gridTemplateColumns = '22px repeat(' + n + ', minmax(33px, 1fr))';
  nums.innerHTML = '<span></span>' + (function(){
    var out = '';
    for(var f = 0; f < n; f++) out += '<span>' + (f === 0 ? '0' : f) + '</span>';
    return out;
  })();
  neck.appendChild(nums);

  /* 현 */
  TUNE.forEach(function(str, si){
    var row = neck.querySelectorAll('.nrow')[si];
    if(!row) return;
    var line = document.createElement('div');
    line.className = 'string';
    line.style.height = (str.w + 0.8) + 'px';
    line.style.left = '22px';
    line.style.background = 'linear-gradient(180deg,rgba(255,253,244,.92) 0%,rgba(224,218,203,.75) 34%,rgba(126,120,108,.6) 62%,rgba(44,36,26,.75) 100%)';
    line.style.boxShadow = '0 1px 2px rgba(0,0,0,.6)';
    line.style.left = '22px';
    row.appendChild(line);
  });
}

function showChord(chord){
  if(!chord) return;
  if(chord.nc){
    var isBreak = String(chord.text || '').toLowerCase() === 'break';
    el.chordName.textContent = isBreak ? 'Break' : 'N.C.';
    el.chordName.classList.add('nc');
    el.chordSub.textContent = isBreak ? '유니즌 브레이크 · 전 악기 같이' : '브레이크 · 드럼만';
    el.dockChord.textContent = isBreak ? 'Break' : 'N.C.';
    el.rootHint.textContent = 'ROOT —';
    renderNeck({ nc:true, tones:[], scale:null });
    return;
  }
  el.chordName.classList.remove('nc');
  el.chordName.innerHTML = prettyHtml(chord.sym);
  el.chordName.classList.remove('pop');
  void el.chordName.offsetWidth;
  el.chordName.classList.add('pop');
  el.chordSub.textContent = (chord.scale ? chord.scale.name : '') + ' · ' + chord.quality.toUpperCase();
  el.dockChord.innerHTML = prettyHtml(chord.sym);
  el.rootHint.textContent = 'ROOT ' + pcName(chord.root);
  renderNeck(chord);
}

/* ─────────────────────────── render: mixer ───────────────────────── */
var PARTS = [
  { key:'drum', mono:'DRM', ko:'드럼' },
  { key:'guitar', mono:'GTR', ko:'기타' },
  { key:'keys', mono:'KEY', ko:'건반' },
  { key:'bass', mono:'BAS', ko:'베이스' }
];
function renderStrips(){
  el.strips.innerHTML = '';
  PARTS.forEach(function(p){
    var m = state.mix[p.key];
    var d = document.createElement('div');
    d.className = 'strip' + (m.muted ? ' muted' : '');
    d.setAttribute('data-strip', p.key);
    d.innerHTML =
      '<div class="strip-head"><i class="pdot"></i><span class="strip-name">' + p.mono + '</span><span class="strip-ko">' + p.ko + '</span></div>' +
      '<div class="strip-mid">' +
        '<div class="meter">' + '<i></i>'.repeat(8) + '</div>' +
        '<div class="fader-wrap"><input class="vf" type="range" min="0" max="100" value="' + Math.round(m.vol * 100) + '" data-vol="' + p.key + '" aria-label="' + p.ko + ' 볼륨"></div>' +
      '</div>' +
      '<span class="strip-vol">' + String(Math.round(m.vol * 100)).padStart(2, '0') + '</span>' +
      '<button class="power" data-power="' + p.key + '" aria-pressed="' + String(!m.muted) + '">' + (m.muted ? 'MUTE' : 'ON') + '</button>';
    el.strips.appendChild(d);
  });
}
function paintMixer(){
  PARTS.forEach(function(p){
    var m = state.mix[p.key];
    var strip = el.strips.querySelector('[data-strip="' + p.key + '"]');
    if(!strip) return;
    strip.classList.toggle('muted', m.muted);
    var power = strip.querySelector('[data-power]');
    power.setAttribute('aria-pressed', String(!m.muted));
    power.textContent = m.muted ? 'MUTE' : 'ON';
    var vf = strip.querySelector('[data-vol]');
    vf.value = String(Math.round(m.vol * 100));
    strip.querySelector('.strip-vol').textContent = String(Math.round(m.vol * 100)).padStart(2, '0');
  });
  var dp = el.dockParts.querySelectorAll('i');
  for(var i = 0; i < dp.length; i++){
    var k = dp[i].getAttribute('data-part');
    dp[i].classList.toggle('muted', !!state.mix[k].muted);
  }
}
function applyMix(){
  PARTS.forEach(function(p){
    var m = state.mix[p.key];
    Sound.setMix(p.key, m.vol, m.muted);
  });
  Sound.setMaster(state.master);
}

/* ─────────────────────────── render: transport ───────────────────── */
function renderTransport(){
  if(P.playing){
    el.playBtn.classList.add('live');
    el.playBtn.setAttribute('aria-label', '정지');
    el.playIcon.innerHTML = '<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2"/>';
    el.statusBox.className = 'status live';
    el.statusTxt.textContent = 'PLAYING';
    el.dockSub.textContent = (state.loopOn && state.loop.a >= 0 ? 'LOOP ' + (state.loop.a + 1) + '–' + (Math.max(state.loop.a, state.loop.b) + 1) + ' · ' : 'FORM · ') + grooveLabel();
  } else {
    el.playBtn.classList.remove('live');
    el.playBtn.setAttribute('aria-label', '재생');
    el.playIcon.innerHTML = '<path d="M8 5.2v13.6a.8.8 0 0 0 1.22.68l11-6.8a.8.8 0 0 0 0-1.36l-11-6.8A.8.8 0 0 0 8 5.2Z"/>';
    el.statusBox.className = 'status';
    el.statusTxt.textContent = 'STANDBY';
    el.dockSub.textContent = curSong.title + ' · ' + pretty(curSong.key || '');
  }
}

/* ─────────────────────────── pips / pulses ──────────────────────── */
function renderPips(){
  el.beatPips.innerHTML = '<i class="first">1</i><i>2</i><i>3</i><i>4</i>';
  el.beatPips.setAttribute('data-sig', '4 / 4');
}
function setPip(i){
  var pips = el.beatPips.children;
  if(i < 0){ for(var k = 0; k < pips.length; k++) pips[k].classList.remove('on'); return; }
  for(var j = 0; j < pips.length; j++){
    var on = j === i;
    if(on && !pips[j].classList.contains('on')){
      pips[j].classList.remove('on'); void pips[j].offsetWidth;
    }
    pips[j].classList.toggle('on', on);
  }
}
function resetPips(){
  var pips = el.beatPips.children;
  for(var k = 0; k < pips.length; k++) pips[k].classList.remove('on');
}
var pulseTimers = {};
function pulse(part){
  var strip = el.strips.querySelector('[data-strip="' + part + '"]');
  if(strip){
    strip.classList.add('lit');
    var meter = strip.querySelector('.meter');
    if(meter) meter.classList.add('lit');
    clearTimeout(pulseTimers[part]);
    pulseTimers[part] = setTimeout(function(){
      strip.classList.remove('lit');
      if(meter) meter.classList.remove('lit');
    }, 105);
  }
  var dot = el.dockParts.querySelector('[data-part="' + part + '"]');
  if(dot){
    dot.classList.add('lit');
    setTimeout(function(){ dot.classList.remove('lit'); }, 100);
  }
}
function liftAll(){
  var s = el.strips.querySelectorAll('.strip');
  for(var i = 0; i < s.length; i++) s[i].classList.remove('lit');
  var d = el.dockParts.querySelectorAll('i');
  for(var j = 0; j < d.length; j++) d[j].classList.remove('lit');
}

/* ─────────────────────────── visual loop ────────────────────────── */
var beatSeen = -1;
function raf(){
  var ac = Sound.ctx();
  if(P.playing && ac){
    var now = ac.currentTime;
    var guard = 0;
    while(vis.length && vis[0].t <= now && guard++ < 400){
      var v = vis.shift();
      if(v.kind === 'bar'){
        P.curReal = v.real;
        highlightBar(v.real);
        markChord(v.real, -1);
      } else if(v.kind === 'beat'){
        setPip(v.i);
        if(v.count){
          el.statusBox.className = 'status count';
          el.statusTxt.textContent = 'COUNT ' + (v.i + 1);
        } else if(el.statusBox.className !== 'status live'){
          el.statusBox.className = 'status live';
          el.statusTxt.textContent = 'PLAYING';
        }
      } else if(v.kind === 'chord'){
        markChord(v.real, v.seg.beat);
        showChord(v.seg.chord);
      } else if(v.kind === 'hit'){
        pulse(v.part);
      }
    }
  }
  requestAnimationFrame(raf);
}

/* ─────────────────────────── bpm / song ────────────────────────── */
function setBpm(v, opts){
  opts = opts || {};
  var n = clamp(Math.round(Number(v) || 104), 40, 220);
  var changed = n !== state.bpm;
  state.bpm = n;
  el.bpmNum.textContent = n;
  el.bpmSlider.value = n;
  if(el.dockBpm) el.dockBpm.textContent = n;
  store.set('bpm.' + curSong.id, n);
  if(changed){
    el.bpmNum.classList.add('bump');
    setTimeout(function(){ el.bpmNum.classList.remove('bump'); }, 220);
    renderTempoPlan();
  }
  if(P.playing && Sound.ctx()){
    var t = timeOf(P.nextAbs);
    P.anchorAbs = P.nextAbs;
    P.anchorTime = t;
    P.barDur = barDurNow();
  }
}

function selectSong(id, opts){
  opts = opts || {};
  var s = findSong(id);
  var wasPlaying = P.playing;
  if(wasPlaying) stop();
  curSong = s;
  state.songId = s.id;
  store.set('song', s.id);

  state.bpm = clamp(Number(store.get('bpm.' + s.id, s.bpm)) || s.bpm, 40, 220);
  state.groove = store.get('groove.' + s.id, s.groove) || s.groove;
  if(state.groove === 'orig' && !hasSig(s.id)) state.groove = 'funk16';
  if(state.groove !== 'orig' && !GROOVES[state.groove]) state.groove = s.groove || 'funk16';
  if(state.groove !== 'orig' && !GROOVES[state.groove]) state.groove = 'funk16';
  var lp = store.get('loop.' + s.id, [-1, -1]);
  state.loop = { a: Array.isArray(lp) ? lp[0] : -1, b: Array.isArray(lp) ? lp[1] : -1 };
  if(state.loop.a >= s.bars.length) state.loop = { a:-1, b:-1 };

  el.bpmNum.textContent = state.bpm;
  el.bpmSlider.value = state.bpm;
  if(el.dockBpm) el.dockBpm.textContent = state.bpm;
  renderRail();
  renderChart();
  renderGroove();
  renderTempoPlan();
  paintFocus();
  paintLoop();
  renderTransport();
  P.origin = 0;
  if(wasPlaying) start();
  else { P.curReal = 0; highlightBar(0, true); }
}

/* ─────────────────────────── tempo plan ─────────────────────────── */
function renderTempoPlan(){
  if(!el.tempoPlan) return;
  var base = clamp(Number(curSong.bpm) || 104, 40, 220);
  var items = [
    { bpm: clamp(base - 24, 40, 220), label: 'WARM UP' },
    { bpm: base, label: 'BASE' },
    { bpm: clamp(base + 16, 40, 220), label: 'PUSH' }
  ];
  el.tempoPlan.innerHTML = '';
  items.forEach(function(it){
    var b = document.createElement('button');
    b.className = 'tp' + (it.bpm === state.bpm ? ' cur' : '');
    b.innerHTML = '<b>' + it.bpm + '</b><span>' + it.label + '</span>';
    b.addEventListener('click', function(){ setBpm(it.bpm); });
    el.tempoPlan.appendChild(b);
  });
}

function paintFocus(){
  var chips = document.querySelectorAll('.f-chip');
  for(var i = 0; i < chips.length; i++){
    chips[i].classList.toggle('on', chips[i].getAttribute('data-focus') === state.focus);
  }
}

/* ─────────────────────────── groove chips ──────────────────────── */
function renderGroove(){
  el.grooveChips.innerHTML = '';
  var sig = hasSig(curSong.id) ? SIG[curSong.id] : null;
  var keys = sig ? ['orig'].concat(GROOVE_KEYS) : GROOVE_KEYS.slice();
  keys.forEach(function(k){
    var b = document.createElement('button');
    b.className = (state.groove === k ? 'on' : '');
    b.textContent = (k === 'orig') ? (sig.short || '원곡') : GROOVES[k].label;
    if(k === 'orig') b.title = sig.label || '원곡 그루브';
    b.addEventListener('click', function(){
      state.groove = k;
      store.set('groove.' + curSong.id, k);
      renderGroove();
      el.songGroove.textContent = grooveLabel();
      renderTransport();
    });
    el.grooveChips.appendChild(b);
  });
}

/* ─────────────────────────── import ───────────────────────────── */
function cleanChordToken(t){
  return String(t || '')
    .replace(/^[(\[]+|[)\]]+$/g, '')
    .replace(/[|,]+$/g, '')
    .replace(/^[|,]+/g, '')
    .replace(/[:]+$/g, '')
    .replace(/\s+/g, '')
    .trim();
}
function looksLikeChord(t){
  return /^[A-Ga-g][#b♯♭]{0,2}(maj|min|dim|aug|sus|m|M|-|\+|°|ø|h|\^|△|maj7|7|9|11|13|6|5|$)/.test(t) && parseChord(t) !== null;
}

function parseProgression(prog){
  /* iReal Pro 진행 문자열 → 마디 배열 */
  var text = String(prog).replace(/\r/g, '');
  text = text.replace(/T(\d{2})/g, ' ');
  var bars = [];
  var cur = [];
  var section = '';
  var i = 0;
  function pushBar(){
    var toks = cur.filter(function(x){ return x !== ''; });
    if(toks.length) bars.push(toks.join(' '));
    cur = [];
  }
  while(i < text.length){
    var c = text[i];
    if(c === '{'){
      var end = text.indexOf('}', i);
      section = end > i ? text.slice(i + 1, end).replace(/T\d\d/g, '').trim() : '';
      i = end > i ? end + 1 : i + 1;
      if(/^[A-Za-z]/.test(section)) section = section[0].toUpperCase();
      continue;
    }
    if(c === '*'){ i++; if(/[A-Za-z]/.test(text[i] || '')){ section = text[i].toUpperCase(); i++; } continue; }
    if(c === '|' || c === '[' || c === ']' || c === 'Z'){ pushBar(); i++; continue; }
    if(/^N\.?C\.?/i.test(text.slice(i, i + 5))){ cur.push('N.C.'); i += /^N\.C\./i.test(text.slice(i, i + 5)) ? 4 : 3; continue; }
    if(c === '%'){ cur.push('%'); i++; continue; }
    if(c === 'x'){ cur.push('%'); i++; continue; }
    if(c === 'n'){ cur.push('N.C.'); i++; continue; }
    if('scdfqSU<>N,'.indexOf(c) >= 0){ i++; continue; }
    if(c === ' ' || c === '\t'){ cur.push(''); i++; continue; }
    /* 코드 토큰 */
    var m = /^([A-Ga-g][#b♯♭]{0,2}(?:maj|min|dim|aug|sus|add|alt|M|-|\+|°|ø|h|\^|△|\d|#|b|\(|\)|,)*)/.exec(text.slice(i));
    if(m && m[1]){
      cur.push(m[1].replace(/,/g, ''));
      i += m[1].length;
      continue;
    }
    i++;
  }
  pushBar();
  return bars;
}

function parseImport(text){
  var raw = String(text || '').trim();
  if(!raw) return { error:'코드표를 붙여 넣어 줘' };

  var isIreal = /^ireal(book|b)?:\/\//i.test(raw);
  var title = '', composer = '', progText = '', keyGuess = '';

  /* '%' (iReal 반복 기호) 가 남아 있으면 decodeURIComponent 가 통째로 실패하므로 관대한 디코더를 쓴다 */
  function decodeTolerant(s){
    return String(s).replace(/\+/g, ' ').replace(/%([0-9A-Fa-f]{2})/g, function(_, h){
      return String.fromCharCode(parseInt(h, 16));
    });
  }

  if(isIreal){
    var body = decodeTolerant(raw.replace(/^ireal(book|b)?:\/\//i, ''));
    var parts = body.split('=');
    if(parts.length < 5) return { error:'iReal 링크 형식이 아니야 — 곡 제목=작곡가=스타일=키=n=코드 순서여야 해' };
    title = parts[0].trim();
    composer = (parts[1] || '').trim();
    keyGuess = (parts[3] || '').trim();
    var rest = parts.slice(4);
    if(rest.length > 1 && rest[0].length <= 3) rest = rest.slice(1);
    progText = rest.join('=');
  } else {
    progText = raw;
  }

  var bars;
  if(isIreal){
    bars = parseProgression(progText);
  } else {
    bars = [];
    var lines = progText.split(/\r?\n/);
    var seenChord = false;
    lines.forEach(function(line){
      var t = line.trim();
      if(!t) return;
      if(!seenChord && !/[|]/.test(t) && !looksLikeChord(cleanChordToken(t.split(/\s+/)[0]))){
        if(!title && t.length < 40){ title = t.replace(/^[#*\s]+/, ''); return; }
      }
      var cells = t.split('|');
      cells.forEach(function(cell){
        var c = cell.trim();
        if(!c) return;
        var toks = c.replace(/,/g, ' ').split(/\s+/).filter(function(x){ return x.length; });
        var kept = [];
        toks.forEach(function(tk){
          var clean = cleanChordToken(tk);
          if(!clean) return;
          if(clean === '%' || clean === '-' || clean === 'x'){ kept.push('%'); return; }
          if(/^\/+$/.test(clean)){ kept.push('/'); return; }
          if(looksLikeChord(clean) || /^n\.?c\.?$/i.test(clean)){ kept.push(clean); seenChord = true; }
        });
        if(kept.length) bars.push(kept.join(' '));
        else if(bars.length && !/[A-Za-z]/.test(c)) bars.push('%');
      });
    });
  }

  if(!bars.length) return { error:'코드 마디를 찾지 못했어 — "| Bb7 | Eb7 |" 처럼 써 줘' };
  /* % 반복 기호를 실제 코드로 펼치기 */
  var expanded = [];
  bars.forEach(function(cell){
    if(cell === '%'){ expanded.push(expanded.length ? expanded[expanded.length - 1] : 'N.C.'); }
    else expanded.push(cell);
  });
  bars = expanded;
  if(bars.length > 96) bars = bars.slice(0, 96);

  var chart = bars.join(' | ');
  var compiled = compileChart(chart);
  var first = compiled[0] && compiled[0].segs[0];
  var key = keyGuess || (first && first.chord && !first.chord.nc ? pcName(first.chord.root) : '');

  return {
    ok: true, title: title || '가져온 코드표', composer: composer || '내 코드표',
    chart: chart, bars: compiled, key: key || '—', ireal: isIreal,
    barCount: compiled.length
  };
}

function openImport(){
  el.importWrap.classList.add('open');
  el.importWrap.setAttribute('aria-hidden', 'false');
  renderImportList();
  setTimeout(function(){ try{ el.impText.focus(); }catch(e){} }, 260);
}
function closeImport(){
  el.importWrap.classList.remove('open');
  el.importWrap.setAttribute('aria-hidden', 'true');
}
var pendingImport = null;

function previewImport(){
  var res = parseImport(el.impText.value);
  if(!res.ok){
    el.impPreview.className = 'imp-preview' + (el.impText.value.trim() ? ' err' : '');
    el.impPreview.textContent = el.impText.value.trim() ? res.error : '아직 읽은 게 없어';
    el.impAdd.disabled = true;
    pendingImport = null;
    return;
  }
  pendingImport = res;
  if(!el.impName.value.trim()) el.impName.value = res.title;
  el.impPreview.className = 'imp-preview ok';
  var firstBar = res.bars[0].segs.map(function(s){ return pretty(s.sym); }).join(' ');
  el.impPreview.innerHTML = '<b>' + res.title + '</b> · ' + res.barCount + '마디 · ' + (res.ireal ? 'iReal 링크' : '텍스트') +
    '<br><span style="opacity:.8">첫 마디 ' + firstBar + ' · 마지막 마디 ' +
    res.bars[res.bars.length - 1].segs.map(function(s){ return pretty(s.sym); }).join(' ') + '</span>';
  el.impAdd.disabled = false;
}

function renderImportList(){
  var list = loadCustom();
  el.impList.innerHTML = '';
  if(!list.length) return;
  var h = document.createElement('h4');
  h.textContent = 'MY CHARTS';
  el.impList.appendChild(h);
  list.forEach(function(s){
    var row = document.createElement('div');
    row.className = 'imp-item';
    row.innerHTML = '<span class="t">' + s.title + '</span><span class="m">' + s.bars.length + 'B</span>' +
      '<button class="mini-btn" data-rm="' + s.id + '">삭제</button>';
    el.impList.appendChild(row);
  });
}

function addImported(){
  if(!pendingImport) return;
  var id = 'u' + Date.now().toString(36);
  var name = (el.impName.value || pendingImport.title || '가져온 코드표').trim().slice(0, 40);
  var bpm = clamp(Number(el.impBpm.value) || 112, 40, 220);
  var song = {
    title: name, composer: pendingImport.composer || '내 코드표',
    key: pendingImport.key || '—', bpm: bpm, groove: 'swing',
    chart: pendingImport.chart, custom: true
  };
  store.set('custom.' + id, song);
  var ids = customIds(); ids.push(id); store.set('customIds', ids);
  el.impText.value = ''; el.impName.value = ''; el.impPreview.className = 'imp-preview';
  el.impPreview.textContent = '담았어 — SET LIST “내 곡”에서 열 수 있어';
  el.impAdd.disabled = true;
  pendingImport = null;
  state.tab = '내 곡'; store.set('tab', state.tab);
  paintTabs();
  selectSong(id);
  renderImportList();
}

function removeImported(id){
  store.del('custom.' + id);
  store.set('customIds', customIds().filter(function(x){ return x !== id; }));
  store.del('bpm.' + id); store.del('groove.' + id); store.del('loop.' + id);
  if(state.songId === id){ state.tab = '내 곡'; paintTabs(); selectSong(SONGS[0].id); }
  renderRail(); renderImportList();
}

/* ─────────────────────────── events ───────────────────────────── */
function paintTabs(){
  var tabs = el.levelTabs.querySelectorAll('button');
  for(var i = 0; i < tabs.length; i++){
    tabs[i].classList.toggle('on', tabs[i].getAttribute('data-lv') === state.tab);
  }
}

function handleBarClick(i){
  var total = totalBars();
  if(!state.loopOn){
    seekTo(i);
    return;
  }
  var l = state.loop;
  if(l.a < 0 || (l.b >= 0 && l.b !== l.a)){ l.a = i; l.b = i; }
  else if(l.a >= 0 && l.b === l.a && i !== l.a){ l.b = i; if(l.b < l.a){ var t = l.a; l.a = l.b; l.b = t; } }
  else { l.a = i; l.b = i; }
  if(l.a >= total) l.a = total - 1;
  if(l.b >= total) l.b = total - 1;
  store.set('loop.' + curSong.id, [l.a, l.b]);
  paintLoop();
  renderTransport();
  if(P.playing) reseek(l.a);
  else seekTo(l.a);
}

function warnNoAudio(){
  el.statusTxt.textContent = 'NO AUDIO';
  el.statusBox.className = 'status';
  el.dockSub.textContent = '이 브라우저에서는 소리를 낼 수 없어 (Web Audio 미지원)';
}

/* tap tempo */
var taps = [];
function tapTempo(){
  var now = performance.now();
  if(taps.length && now - taps[taps.length - 1] > 2200) taps = [];
  taps.push(now);
  if(taps.length > 6) taps.shift();
  if(taps.length >= 2){
    var sum = 0;
    for(var i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
    setBpm(60000 / (sum / (taps.length - 1)));
  }
  el.tapBtn.classList.add('hit');
  setTimeout(function(){ el.tapBtn.classList.remove('hit'); }, 130);
}

function bind(){
  /* 간단히 보기 토글 */
  if(el.simpleBtn) el.simpleBtn.addEventListener('click', function(){ setSimple(!simpleOn); });

  /* 도크 파트 점 — 눌러서 그 악기만 음소거 */
  if(el.dockParts) el.dockParts.addEventListener('click', function(e){
    var d = e.target.closest('i[data-part]');
    if(!d) return;
    var k = d.getAttribute('data-part');
    state.mix[k].muted = !state.mix[k].muted;
    store.set('mute.' + k, state.mix[k].muted);
    paintMixer(); applyMix();
  });

  /* 레벨 탭 */
  el.levelTabs.addEventListener('click', function(e){
    var b = e.target.closest('button');
    if(!b) return;
    state.tab = b.getAttribute('data-lv');
    store.set('tab', state.tab);
    paintTabs();
    renderRail();
  });

  /* 곡 선택 / 삭제 */
  el.songRail.addEventListener('click', function(e){
    var del = e.target.closest('.del');
    if(del){
      e.stopPropagation();
      var id = del.getAttribute('data-del');
      var sleeve = del.closest('.sleeve');
      if(!sleeve.classList.contains('confirm')){
        sleeve.classList.add('confirm');
        del.textContent = '삭제?';
        setTimeout(function(){ sleeve.classList.remove('confirm'); del.textContent = '×'; }, 2600);
        return;
      }
      removeImported(id);
      return;
    }
    var card = e.target.closest('.sleeve');
    if(!card) return;
    selectSong(card.getAttribute('data-id'));
  });

  /* 차트 마디 */
  el.bars.addEventListener('click', function(e){
    var b = e.target.closest('.bar');
    if(!b) return;
    handleBarClick(Number(b.getAttribute('data-bar')));
  });

  /* bpm */
  el.bpmSlider.addEventListener('input', function(){ setBpm(this.value); });
  document.querySelectorAll('.step').forEach(function(b){
    b.addEventListener('click', function(){ setBpm(state.bpm + Number(b.getAttribute('data-delta'))); });
  });
  el.tapBtn.addEventListener('click', tapTempo);

  /* loop */
  el.loopSw.addEventListener('click', function(){
    state.loopOn = !state.loopOn;
    store.set('loopOn', state.loopOn);
    store.set('loop.' + curSong.id, [state.loop.a, state.loop.b]);
    paintLoop();
    renderTransport();
    if(P.playing) reseek(state.loopOn && state.loop.a >= 0 ? state.loop.a : 0);
  });
  el.loopClear.addEventListener('click', function(){
    state.loop = { a:-1, b:-1 };
    store.set('loop.' + curSong.id, [-1, -1]);
    paintLoop();
    renderTransport();
    if(P.playing) reseek(0);
  });

  /* mixer */
  el.strips.addEventListener('click', function(e){
    var pw = e.target.closest('[data-power]');
    if(!pw) return;
    var k = pw.getAttribute('data-power');
    state.mix[k].muted = !state.mix[k].muted;
    store.set('mute.' + k, state.mix[k].muted);
    paintMixer();
    applyMix();
  });
  el.strips.addEventListener('input', function(e){
    var vf = e.target.closest('[data-vol]');
    if(!vf) return;
    var k = vf.getAttribute('data-vol');
    state.mix[k].vol = clamp(Number(vf.value) / 100, 0, 1);
    store.set('vol.' + k, state.mix[k].vol);
    applyMix();
    var strip = vf.closest('.strip');
    strip.querySelector('.strip-vol').textContent = String(vf.value).padStart(2, '0');
  });
  el.masterSlider.addEventListener('input', function(){
    state.master = clamp(Number(this.value) / 100, 0, 1);
    store.set('master', state.master);
    el.masterVal.textContent = String(this.value).padStart(2, '0');
    Sound.setMaster(state.master);
  });

  /* scale toggle */
  el.scaleBtn.addEventListener('click', function(){
    state.scale = !state.scale;
    store.set('scale', state.scale);
    el.scaleBtn.setAttribute('aria-pressed', String(state.scale));
    el.scaleBtn.textContent = state.scale ? '− 스케일' : '＋ 스케일';
    renderNeck(neckState.chord);
  });

  /* 지판 표시 필터 */
  document.querySelectorAll('.f-chip').forEach(function(b){
    b.addEventListener('click', function(){
      state.focus = b.getAttribute('data-focus');
      store.set('focus', state.focus);
      paintFocus();
      renderNeck(neckState.chord);
    });
  });

  /* play */
  el.playBtn.addEventListener('click', togglePlay);

  /* import */
  el.importBtn.addEventListener('click', openImport);
  el.importWrap.addEventListener('click', function(e){
    if(e.target === el.importWrap) closeImport();
  });
  el.impText.addEventListener('input', previewImport);
  el.impText.addEventListener('paste', function(){ setTimeout(previewImport, 30); });
  el.impAdd.addEventListener('click', addImported);
  el.impClear.addEventListener('click', function(){
    el.impText.value = '';
    el.impPreview.className = 'imp-preview';
    el.impPreview.textContent = '칸을 길게 눌러 코드표를 붙여넣어 줘';
    el.impAdd.disabled = true;
    pendingImport = null;
    try{ el.impText.focus(); }catch(e){}
  });
  el.impList.addEventListener('click', function(e){
    var b = e.target.closest('[data-rm]');
    if(b) removeImported(b.getAttribute('data-rm'));
  });

  /* keyboard */
  document.addEventListener('keydown', function(e){
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if(tag === 'input' || tag === 'textarea' || tag === 'select'){
      if(e.key === 'Escape') closeImport();
      return;
    }
    var handled = true;
    if(e.code === 'Space' || e.key === ' '){ togglePlay(); }
    else if(e.key === 'ArrowRight'){ setBpm(state.bpm + 1); }
    else if(e.key === 'ArrowLeft'){ setBpm(state.bpm - 1); }
    else if(e.key === 'ArrowUp'){ setBpm(state.bpm + 5); }
    else if(e.key === 'ArrowDown'){ setBpm(state.bpm - 5); }
    else if(e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4'){
      var k = ['drum','guitar','keys','bass'][Number(e.key) - 1];
      state.mix[k].muted = !state.mix[k].muted;
      store.set('mute.' + k, state.mix[k].muted);
      paintMixer(); applyMix();
    }
    else if(e.key === 'Escape'){ closeImport(); }
    else handled = false;
    if(handled) e.preventDefault();
  });
}

/* ─────────────────────────── boot ─────────────────────────────── */
function boot(){
  renderPips();
  paintTabs();
  renderStrips();
  applySimple();
  el.masterSlider.value = Math.round(state.master * 100);
  el.masterVal.textContent = String(Math.round(state.master * 100)).padStart(2, '0');
  el.scaleBtn.setAttribute('aria-pressed', String(state.scale));
  el.scaleBtn.textContent = state.scale ? '− 스케일' : '＋ 스케일';

  /* 존재하지 않는 곡 id 방어 */
  if(!allSongs().some(function(s){ return s.id === state.songId; })) state.songId = 'chicken';
  if(!['입문','중급','상급','내 곡'].some(function(t){ return t === state.tab; })) state.tab = '중급';

  selectSong(state.songId);

  Sound.onSamples(function(st, ok, total){
    el.sampleMeta.textContent = st === 'ready' ? 'SAMPLES ' + total + '/' + total
      : st === 'partial' ? 'SAMPLES ' + ok + '/' + total
      : 'SYNTH FALLBACK';
  });

  bind();
  requestAnimationFrame(raf);

  setTimeout(function(){
    try{
      var ac = Sound.ensure();
      applyMix();
      if(ac && ac.state === 'suspended'){ /* 사용자 제스처 전엔 조용히 대기 */ }
    }catch(e){}
  }, 220);

  /* 디버그/검증 훅 */
  window.__app = {
    get song(){ return curSong.id; },
    get songObj(){ return curSong; },
    get bpm(){ return state.bpm; },
    get groove(){ return state.groove; },
    get playing(){ return P.playing; },
    get bar(){ return P.curReal; },
    get chord(){ return neckState.chord && neckState.chord.sym; },
    get mix(){ return JSON.parse(JSON.stringify(state.mix)); },
    get loop(){ return JSON.parse(JSON.stringify(state.loop)); },
    get loopOn(){ return state.loopOn; },
    get samples(){ return Sound.samples(); },
    get gains(){ return Sound.gains(); },
    get fired(){ return Sound.fired(); },
    get ui(){ return { bar: P.curReal, dockBar: el.dockBar.textContent, cur: Array.prototype.indexOf.call(el.bars.children, el.bars.querySelector('.bar.cur')), pips: Array.prototype.map.call(el.beatPips.children, function(n){ return n.classList.contains('on') ? 1 : 0 }).join(''), status: el.statusTxt.textContent }; },
    dots: function(){
      var out = [];
      el.neck.querySelectorAll('.slot').forEach(function(sl){
        var d = sl.querySelector('.dot');
        if(d) out.push({ s: Number(sl.getAttribute('data-s')), f: Number(sl.getAttribute('data-f')), label: d.textContent, cls: d.className });
      });
      return out;
    },
    bars: function(){ return curSong.bars.length; },
    chordInfo: function(sym){
      var c = parseChord(sym);
      if(!c) return null;
      return { sym:c.sym, root:c.root, quality:c.quality, nc:!!c.nc, maj7:!!c.maj7, dom:!!c.dom,
               tones:(c.tones || []).map(function(t){ return t.label; }), scale:c.scale ? c.scale.name : null };
    },
    bassLine: function(real){
      return bassNotesAt(real).map(function(ev){
        var m = ev.midi;
        return { beat: ev.beat, dur: ev.dur, deg: ev.deg, midi: m, note: m === null ? null : (PC_SHARP[mod(m, 12)] + (Math.floor(m / 12) - 1)) };
      });
    },
    parse: function(t){ var r = parseImport(t); return r.ok ? { ok:true, title:r.title, bars:r.barCount, chart:r.chart, key:r.key } : r; },
    select: function(id){ selectSong(id); },
    setBpm: setBpm,
    setCountIn: function(v){ state.countIn = !!v; },
    setGroove: function(k){ state.groove = k; renderGroove(); renderTransport(); renderChart(); },
    songs: function(){ return SONGS.map(function(s){ return { id:s.id, title:s.title, bpm:s.bpm, bars:s.bars.length, groove:s.groove, sig:hasSig(s.id) }; }); },
    labels: function(){ return { groove: grooveLabel(), sig: hasSig(curSong.id) ? SIG[curSong.id].label : null }; },
    mixer: function(part, vol, muted){ state.mix[part].vol = vol; state.mix[part].muted = !!muted; applyMix(); paintMixer(); return state.mix[part]; },
    get simple(){ return simpleOn; },
    setSimple: setSimple,
    chart: function(){ return curSong.bars.map(function(b){ return b.segs.map(function(s){ return s.sym === 'Break' ? 'Break' : (s.nc ? 'N.C.' : (s.rep ? '%' : s.sym)); }).join(' '); }); },
    setMaster: function(v){ state.master = v; Sound.setMaster(v); },
    start: start, stop: stop,
    tap: tapTempo,
    setTab: function(t){ state.tab = t; paintTabs(); renderRail(); },
    importOpen: openImport, importClose: closeImport,
    importText: function(v){ el.impText.value = v; previewImport(); return pendingImport ? true : false; },
    addImport: addImported,
    pickSmp: function(inst, midi){ return Sound.pickSmp(inst, midi); },
    tap: function(){ return Sound.tap(); },
    audioReady: function(){ return !!Sound.ctx(); }
  };
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
})();
