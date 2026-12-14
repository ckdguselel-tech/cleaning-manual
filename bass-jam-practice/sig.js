/* ════════════════════════════════════════════════════════════════════
   원곡 시그니처 그루브 (SIG)
   — 곡마다 원곡의 리프·싱코페이션·음 길이(sustain)를 그대로 옮긴 패턴.
   — 공통 그루브(GROOVES)가 "코드만 짚는" 1마디 템플릿인 것과 달리,
     곡별로 마디 흐름에 따라 리프가 움직이고 음이 길게 이어진다.

   표기
     s : 16분 슬롯 위치 (0 = 마디 첫 박, 4 = 2박, 8 = 3박, 12 = 4박)
     l : 음 길이 (16분 슬롯 수, 4 = 1박)
     v : 셈여림 0~1
     d : 베이스/리드 도수 — R 루트 · O 옥타브 · 5 · 3 · b3 · 4 · b7 · 7 · 6 · 9
   드럼 문자열: 16글자 = 16개 16분 슬롯, 숫자 = 셈여림(0~9), '.' = 쉼
   ════════════════════════════════════════════════════════════════════ */
var SIG = (function(){

  function N(list){
    return list.map(function(a){
      return { s:a[0], l:(a[1] == null ? 1 : a[1]), v:(a[2] == null ? 0.86 : a[2]), d:(a[3] == null ? 'R' : a[3]) };
    });
  }
  /* 드럼 문자열 → 이벤트 */
  function D(str, inst, mul){
    var o = [], m = mul == null ? 1 : mul;
    for(var i = 0; i < 16; i++){
      var c = str.charAt(i);
      if(!c || c === '.' || c === ' ') continue;
      var n = (c >= '0' && c <= '9') ? (+c) / 9 : 0.7;
      o.push({ t: i * 0.25, inst: inst, vel: Math.min(1.15, n * m) });
    }
    return o;
  }
  function H(){                                  /* 드럼 문자열 여러 개 합치기 */
    var out = [];
    for(var i = 0; i < arguments.length; i += 2) out = out.concat(D(arguments[i], arguments[i + 1]));
    return out;
  }
  /* 스윙 8분(라이드/햇) — 셔플 자리(0 · 0.66 · 1 · 1.66 …) */
  function swing8(vel, inst){
    var b = [0, 0.66, 1, 1.66, 2, 2.66, 3, 3.66], o = [];
    for(var i = 0; i < b.length; i++) o.push({ t:b[i], inst:(inst || 'hihat'), vel: (i % 2 ? vel * 0.58 : vel) });
    return o;
  }
  /* 스트레이트 8분 */
  function eight(vel, inst){
    var o = [];
    for(var i = 0; i < 8; i++) o.push({ t:i * 0.5, inst:(inst || 'hihat'), vel: (i % 2 ? vel * 0.6 : vel) });
    return o;
  }
  /* 16분 햇 */
  function sixteen(str, inst){
    return D(str, inst || 'hihat');
  }
  function C(s, l, v){ return { s:s, l:(l == null ? 2 : l), v:(v == null ? 0.6 : v) }; }

  return {

    /* ══════════════════ The Chicken — B♭ 펑크 16 (레퍼런스 실측 95 BPM) ══════════════════
       유튜브 레퍼런스(CrZ_bAZn0JA) 실측: 16분 = 158ms(94.9 BPM), 16분 햇 연속,
       베이스는 루트를 0.5~0.6초씩 길게 끌고 가다 구간 끝에서 F–G–A–B♭ 크로매틱 픽업.
       12마디 N.C.는 한 방 치고 브레이크, 13~16마디는 B♭7–E♭7 태그(2박씩). */
    chicken: {
      label:'원곡 (펑크 16 · 95)', short:'원곡',
      cycle: 16,
      drum: function(bi){
        var b = bi % 16, o = [];
        if(b === 11){                                    /* 12마디 N.C. 브레이크 */
          o = o.concat(D('9...............', 'kick'));
          o = o.concat(D('9...............', 'snare'));
          o = o.concat(D('..............4.', 'snare'));
          return o;
        }
        var q = b % 4;
        o = o.concat(sixteen(q === 3 ? '6556657565556578' : '6556657565556575'));
        if(q === 3) o = o.concat(D('...............6', 'openhat'));
        o = o.concat(D(q % 2 ? '9..5..7..6.5...' : '9..5..7..6...5.', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));       /* 2·4박 */
        o = o.concat(D(q === 2 ? '......3...4...2.' : '......3.....3...', 'snare'));  /* 고스트 */
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 16;
          if(b === 11) return [];
          if(b >= 12){                                   /* B♭7–E♭7 태그 */
            return N([[0,5,.95,'R'], [6,3,.66,'R'], [8,5,.9,'R'], [14,2,.58,'5']]);
          }
          if(b === 3 || b === 5 || b === 10){            /* 구간 끝 크로매틱 픽업 */
            return N([[0,4,.95,'R'], [6,2,.68,'R'], [9,2,.7,'5'], [11,1,.6,'6'], [12,1,.68,'7'], [13,3,.9,'O']]);
          }
          if(b === 6) return N([[0,4,.95,'R'], [6,3,.74,'b7'], [10,2,.68,'5'], [14,2,.8,'b3']]);
          return N([[0,5,.95,'R'], [6,3,.7,'R'], [9,2,.64,'5'], [12,3,.86,'R']]);
        },
        keys: function(bi){
          var b = bi % 16;
          if(b === 11) return [];
          if(b === 12 || b === 14) return [C(0, 8, .62), C(8, 8, .52)];   /* B♭7–E♭7 태그 */
          return [C(0, 8, .64), C(8, 8, .46)];
        },
        guitar: function(bi){
          var b = bi % 16;
          if(b === 11) return [{ s:0, l:3, v:.92 }];
          var out = [], stab = { 0:.8, 2:.6, 6:.72, 10:.64, 14:.78 };
          for(var i = 0; i < 16; i++){
            if(stab[i]) out.push({ s:i, l:(i === 14 ? 4 : 2), v:stab[i] });
            else if(i % 2 === 1) out.push({ s:i, l:1, v:.32 });     /* 뮤트 스크래치 */
          }
          return out;
        }
      }
    },

    /* ══════════════════ Chameleon — B♭m7–E♭7 신스 오스티나토 ══════════════════ */
    chameleon: {
      label:'원곡 (B♭m 오스티나토)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = [];
        o = o.concat(eight(.55));
        o = o.concat(D('9.....5...9.....', 'kick'));
        o = o.concat(D('........9.......', 'snare'));      /* 하프타임 3박 */
        o = o.concat(D('......3.....2...', 'snare'));
        if(bi % 2 === 1) o = o.concat(D('..............5.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(){ return N([[0,4,.96,'R'], [4,2,.64,'R'], [6,4,.86,'b3'], [11,2,.58,'R'], [13,3,.82,'R']]); },
        keys: function(){ return [C(0, 12, .5), C(12, 4, .36)]; },
        lead: function(){ return N([[2,2,.6,'5'], [6,2,.52,'b7'], [10,2,.58,'R']]); },
        guitar: function(){
          var o = [];
          for(var i = 1; i < 16; i += 2) o.push({ s:i, l:1, v:.28 });
          o.push({ s:6, l:2, v:.58 }); o.push({ s:14, l:2, v:.5 });
          return o;
        }
      }
    },

    /* ══════════════════ So What — Dm7 모달 스윙 ══════════════════ */
    sowhat: {
      label:'원곡 (모달 스윙)', short:'원곡',
      cycle: 4,
      drum: function(bi){
        var o = swing8(.52);
        o = o.concat(D('....4.......4...', 'stick'));     /* 2·4박 */
        o = o.concat(D('4.......3.......', 'kick'));
        if(bi % 4 === 3) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 4;
          return N([[0,7,.92,'R'], [8,3,.8,'5'], [12,2,.76,b === 3 ? 'b7' : '3'], [15,1,.7, b === 3 ? 'APP' : 'R']]);
        },
        keys: function(){ return [C(4, 2.5, .56), C(12, 2.5, .5)]; },   /* 두 번 찍는 "So What" 스탭 */
        guitar: function(){ return [{ s:6, l:2, v:.42 }, { s:14, l:2, v:.4 }]; }
      }
    },

    /* ══════════════════ Cantaloupe Island — Fm7 부갈루 ══════════════════ */
    cantaloupe: {
      label:'원곡 (부갈루 오스티나토)', short:'원곡',
      cycle: 16,
      drum: function(bi){
        var o = sixteen('6.4.5.6.4.5.6.5.');
        o = o.concat(D('9..5..4...9..5..', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('..2.....3.......', 'snare'));
        if(bi % 16 === 15) o = o.concat(D('..............5.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 16, third = (b < 4 || b >= 12) ? 'b3' : '5';   /* Fm 구간은 ♭3, D♭7 구간은 5 */
          return N([[0,5,.94,'R'], [5,2,.68,'R'], [7,2,.8,third], [10,3,.72,'5'], [13,2,.8,'R'], [15,1,.6,'APP']]);
        },
        keys: function(){
          return [C(0, 3, .66), C(3, 2, .5), C(6, 3, .62), C(10, 3, .62), C(14, 2, .52)];
        },
        lead: function(){ return N([[3,2,.52,'b7'], [7,2,.48,'6'], [11,2,.52,'5'], [15,2,.46,'b7']]); },
        guitar: function(){
          var o = [], q = [2, 6, 10, 14];
          for(var i = 0; i < q.length; i++) o.push({ s:q[i], l:2, v:.55 });
          return o;
        }
      }
    },

    /* ══════════════════ Watermelon Man — F 부갈루 ══════════════════ */
    watermelon: {
      label:'원곡 (부갈루 펑크)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = eight(.6);
        o = o.concat(D('9..5..6...9.5...', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('......2...3...2.', 'snare'));
        if(bi % 2 === 1) o = o.concat(D('..............5.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(){ return N([[0,4,.95,'R'], [4,2,.68,'R'], [6,3,.86,'b3'], [10,2,.7,'4'], [12,3,.8,'R'], [15,1,.6,'APP']]); },
        keys: function(){ return [C(2, 2, .6), C(6, 2, .52), C(10, 2, .6), C(14, 2, .5)]; },
        guitar: function(){
          var o = [{ s:0, l:2, v:.72 }], q = [3, 7, 11];
          for(var i = 0; i < q.length; i++) o.push({ s:q[i], l:1, v:.3 });
          o.push({ s:14, l:2, v:.62 });
          return o;
        }
      }
    },

    /* ══════════════════ Sunny — Am 펑크 16 ══════════════════ */
    sunny: {
      label:'원곡 (펑크 16)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = sixteen('6556657565556575');
        o = o.concat(D('9..6..7...9..5..', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('.......2..3.....', 'snare'));
        if(bi % 2 === 1) o = o.concat(D('.............5..', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,3,.94,'R'], [3,1,.66,'R'], [6,2,.8,'5'], [8,3,.84,'R'], [11,1,.6,'b7'], [12,3,.8,'R'], [15,1,.62, b ? 'APP' : '5']]);
        },
        keys: function(){ return [C(0, 6, .6), C(6, 4, .46), C(10, 6, .56)]; },
        guitar: function(){
          var out = [], stab = { 0:.78, 3:.5, 6:.68, 10:.62, 13:.5 };
          for(var i = 0; i < 16; i++){
            if(stab[i]) out.push({ s:i, l:2, v:stab[i] });
            else if(i % 2 === 1) out.push({ s:i, l:1, v:.28 });
          }
          return out;
        }
      }
    },

    /* ══════════════════ Song For My Father — Fm 라틴 오스티나토 ══════════════════ */
    songfather: {
      label:'원곡 (라틴 오스티나토)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = eight(.5);
        o = o.concat(D('4.......4.......', 'stick'));
        o = o.concat(D('..3...3...3...3.', 'stick'));
        o = o.concat(D('9.......5.......', 'kick'));
        if(bi % 2 === 1) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,3,.95,'R'], [3,1,.7,'5'], [6,2,.82,'R'], [8,3,.86,'R'], [11,1,.66,'5'], [13,2,.8, b ? 'APP' : 'R']]);
        },
        keys: function(){ return [C(0, 3, .6), C(6, 2, .5), C(10, 3, .56), C(14, 2, .5)]; },
        guitar: function(){ return [{ s:3, l:2, v:.4 }, { s:11, l:2, v:.4 }]; }
      }
    },

    /* ══════════════════ All Blues — G 6/8 → 셔플 ══════════════════ */
    allblues: {
      label:'원곡 (셔플 블루스)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = swing8(.5);
        o = o.concat(D('....4.......4...', 'stick'));
        o = o.concat(D('4.......3.......', 'kick'));
        if(bi % 2 === 1) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,3,.92,'R'], [4,3,.76,b ? 'b7' : '3'], [8,3,.82,'5'], [12,3,.74, b ? 'APP' : 'R']]);
        },
        keys: function(){ return [C(4, 3, .5), C(10, 3, .46)]; },
        guitar: function(){ return [{ s:6, l:3, v:.4 }]; }
      }
    },

    /* ══════════════════ Cissy Strut — C 뉴올리언스 펑크 ══════════════════ */
    cissy: {
      label:'원곡 (뉴올리언스 펑크)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = sixteen('7.4.6.4.7.4.5.4.');
        o = o.concat(D('9..5..7...9.5...', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('...2..3...2..3..', 'snare'));
        if(bi % 2 === 1) o = o.concat(D('.............5..', 'openhat'));
        return o;
      },
      comp: {
        bass: function(){
          return N([[0,2,.94,'R'], [2,1,.68,'R'], [4,3,.84,'b3'], [8,2,.78,'R'], [10,2,.66,'5'], [13,3,.82,'R']]);
        },
        keys: function(){ return [C(0, 2, .56), C(6, 2, .46), C(10, 2, .52)]; },
        guitar: function(){
          var out = [{ s:2, l:1, v:.66 }], q = [5, 7, 11, 14];
          for(var i = 0; i < q.length; i++) out.push({ s:q[i], l:1, v:.3 });
          out.push({ s:8, l:2, v:.6 });
          return out;
        }
      }
    },

    /* ══════════════════ Blue Bossa — Cm 보사노바 ══════════════════ */
    bluebossa: {
      label:'원곡 (보사노바)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = eight(.42);
        o = o.concat(D('....3.......3...', 'stick'));
        o = o.concat(D('..3...3...3...3.', 'stick'));
        o = o.concat(D('4.......4.......', 'kick'));
        if(bi % 2 === 1) o = o.concat(D('..............3.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,4,.94,'R'], [6,2,.7,'5'], [8,4,.86,'R'], [14,2,.66, b ? 'APP' : '5']]);
        },
        keys: function(){ return [C(0, 4, .58), C(6, 2, .46), C(10, 4, .54)]; },
        guitar: function(){ return [{ s:6, l:2, v:.38 }, { s:14, l:2, v:.36 }]; }
      }
    },

    /* ══════════════════ Autumn Leaves — Gm 스윙 ══════════════════ */
    autumn: {
      label:'원곡 (스윙 컴핑)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = swing8(.5);
        o = o.concat(D('....4.......4...', 'stick'));
        o = o.concat(D('4.......3.......', 'kick'));
        if(bi % 2 === 1) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,3,.92,'R'], [4,3,.78,'3'], [8,3,.84,'5'], [12,3,.76, b ? 'APP' : '6']]);
        },
        keys: function(){ return [C(4, 2, .52), C(8, 2, .46), C(14, 2, .48)]; },
        guitar: function(){ return [{ s:6, l:2, v:.36 }]; }
      }
    },

    /* ══════════════════ Strasbourg St. Denis — A♭ 네오소울 하프타임 ══════════════════ */
    strasbourg: {
      label:'원곡 (네오소울 하프타임)', short:'원곡',
      cycle: 8,
      drum: function(bi){
        var o = sixteen('5.3.4.3.5.3.4.3.');
        o = o.concat(D('9.......5.......', 'kick'));
        o = o.concat(D('........9.......', 'snare'));
        o = o.concat(D('.....2.......2..', 'stick'));
        if(bi % 8 === 7) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 8;
          return N([[0,5,.95,'R'], [6,2,.66,'R'], [8,4,.84,'5'], [13,3,.78, b === 7 ? 'APP' : 'b7']]);
        },
        keys: function(){ return [C(0, 10, .6), C(10, 6, .44)]; },
        guitar: function(){ return [{ s:6, l:2, v:.44 }, { s:14, l:2, v:.4 }]; }
      }
    },

    /* ══════════════════ Just The Two Of Us — Fm 소울 ══════════════════ */
    twoofus: {
      label:'원곡 (소울 그루브)', short:'원곡',
      cycle: 8,
      drum: function(bi){
        var o = sixteen('5.4.5.4.5.4.5.4.');
        o = o.concat(D('9.......4.......', 'kick'));
        o = o.concat(D('....6.......6...', 'snare'));
        o = o.concat(D('.......2.....2..', 'snare'));
        if(bi % 8 === 7) o = o.concat(D('..............3.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 8;
          return N([[0,4,.95,'R'], [4,3,.72,'R'], [7,3,.84,'5'], [11,2,.66,'R'], [13,4,.8, b === 7 ? 'APP' : 'b7']]);
        },
        keys: function(){ return [C(0, 8, .62), C(8, 8, .48)]; },
        guitar: function(){ return [{ s:3, l:2, v:.4 }, { s:11, l:2, v:.38 }]; }
      }
    },

    /* ══════════════════ Isn't She Lovely — E 펑크 ══════════════════ */
    lovely: {
      label:'원곡 (디스코 펑크)', short:'원곡',
      cycle: 16,
      drum: function(bi){
        var b = bi % 16, o = [];
        o = o.concat(sixteen('6556657565556578'));
        o = o.concat(D('9..6..5...9..6..', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('.......2..3.....', 'snare'));
        if(b % 4 === 3) o = o.concat(D('.............5..', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 16;
          return N([[0,3,.95,'R'], [3,1,.7,'O'], [6,2,.82,'R'], [8,3,.8,'5'], [11,1,.6,'R'], [12,3,.78,'R'], [15,1,.6, b === 15 ? 'APP' : 'b7']]);
        },
        keys: function(){ return [C(2, 2, .56), C(6, 2, .48), C(10, 2, .56), C(14, 2, .48)]; },
        guitar: function(){
          var out = [], stab = { 2:.6, 6:.5, 10:.6, 14:.5 };
          for(var i = 0; i < 16; i++){
            if(stab[i]) out.push({ s:i, l:2, v:stab[i] });
            else if(i % 2 === 0) out.push({ s:i, l:1, v:.3 });
          }
          return out;
        }
      }
    },

    /* ══════════════════ The Sidewinder — E♭ 부갈루 ══════════════════ */
    sidewinder: {
      label:'원곡 (부갈루 블루스)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = eight(.6);
        o = o.concat(D('9..5..6...9.5...', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D('......2...3.....', 'snare'));
        if(bi % 2 === 1) o = o.concat(D('.............5..', 'openhat'));
        return o;
      },
      comp: {
        bass: function(){ return N([[0,3,.95,'R'], [3,1,.7,'R'], [6,3,.84,'5'], [10,2,.7,'R'], [12,3,.8,'b3'], [15,1,.62,'APP']]); },
        keys: function(){ return [C(0, 2, .62), C(3, 2, .48), C(8, 2, .58), C(11, 2, .48)]; },
        guitar: function(){ return [{ s:2, l:1, v:.5 }, { s:6, l:1, v:.34 }, { s:10, l:1, v:.5 }, { s:14, l:1, v:.34 }]; }
      }
    },

    /* ══════════════════ Spain — Bm 라틴 ══════════════════ */
    spain: {
      label:'원곡 (라틴 몬투노)', short:'원곡',
      cycle: 2,
      drum: function(bi){
        var o = eight(.46);
        o = o.concat(D('..3...3...3...3.', 'stick'));
        o = o.concat(D('....3.......3...', 'stick'));
        o = o.concat(D('4.......4.......', 'kick'));
        if(bi % 2 === 1) o = o.concat(D('..............4.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 2;
          return N([[0,3,.94,'R'], [3,1,.72,'5'], [6,2,.82,'R'], [8,3,.86,'5'], [11,1,.68,'R'], [13,2,.8, b ? 'APP' : 'R']]);
        },
        keys: function(){ return [C(0, 2, .56), C(2, 2, .42), C(4, 2, .52), C(8, 2, .54), C(10, 2, .42), C(12, 2, .5)]; },
        guitar: function(){ return [{ s:6, l:1, v:.4 }, { s:14, l:1, v:.38 }]; }
      }
    },

    /* ══════════════════ Giant Steps — B 비밥 스윙 ══════════════════ */
    giantsteps: {
      label:'원곡 (비밥 스윙)', short:'원곡',
      cycle: 1,
      drum: function(){
        var o = swing8(.46);
        o = o.concat(D('....3.......3...', 'stick'));
        o = o.concat(D('4.......3.......', 'kick'));
        return o;
      },
      comp: {
        bass: function(){ return N([[0,3,.9,'R'], [4,3,.76,'3'], [8,3,.82,'5'], [12,3,.74,'APP']]); },
        keys: function(){ return [C(6, 2, .44), C(14, 2, .42)]; },
        guitar: function(){ return [{ s:6, l:1, v:.3 }, { s:14, l:1, v:.28 }]; }
      }
    },

    /* ══════════════════ Affirmation — Bm 펑크 ══════════════════ */
    affirmation: {
      label:'원곡 (펑크 16)', short:'원곡',
      cycle: 8,
      drum: function(bi){
        var b = bi % 8, o = [];
        o = o.concat(sixteen('6556657565556575'));
        o = o.concat(D('9..5..6...9..5..', 'kick'));
        o = o.concat(D('....9.......9...', 'snare'));
        o = o.concat(D(b === 7 ? '......3...4.....': '.......2........', 'snare'));
        if(b === 7) o = o.concat(D('..............5.', 'openhat'));
        return o;
      },
      comp: {
        bass: function(bi){
          var b = bi % 8;
          return N([[0,4,.94,'R'], [4,2,.7,'R'], [6,3,.82,'b3'], [10,2,.66,'5'], [12,3,.8,'R'], [15,1,.6, b === 7 ? 'APP' : 'b7']]);
        },
        keys: function(){ return [C(0, 4, .6), C(4, 3, .44), C(8, 4, .56), C(13, 3, .42)]; },
        guitar: function(){
          var out = [], stab = { 2:.6, 6:.5, 10:.6, 14:.5 };
          for(var i = 0; i < 16; i++){
            if(stab[i]) out.push({ s:i, l:2, v:stab[i] });
            else if(i % 2 === 1) out.push({ s:i, l:1, v:.3 });
          }
          return out;
        }
      }
    }
  };
})();
