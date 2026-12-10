(function(){
  var T_LO = [0,20,28,38,48,58,68,88,128];
  var T_AMT = [6,7,9,11,13,15,17,19,22];
  var D_LO = [0,40,60];
  var D_AMT = [5,6,7];
  var ACTS = ['mj','nc','shop','fav','rbc','pt','new','daily','dm'];

  function $(id){ return document.getElementById(id); }
  function v(id){ var x = parseFloat($(id).value); return isNaN(x) ? 0 : x; }
  function on(id){ return $(id).checked; }
  function actOn(k){ var el = $('sw_'+k); return el ? el.checked : true; }
  function m(n){ return (Math.round(n*100)/100).toFixed(2); }
  function neg(n){ return Math.abs(n) < 0.005 ? '0.00' : '−' + m(n); }
  /* 平台收费 D/E/F/G：保留两位小数，第 3 位起有数值一律向上进 1 分 */
  function c2(x){ return Math.ceil((x - 1e-6) * 100) / 100; }
  function r4(x){ return (Math.round(x*10000)/10000).toString(); }
  function hasTail(x){ return Math.abs(x*100 - Math.round(x*100)) > 1e-6; }
  function tierIdx(a, tiers){
    for(var i=0;i<tiers.length;i++){ if(a < tiers[i][0]) return i; }
    return tiers.length-1;
  }
  function tierPick(a, tiers){ return tiers[tierIdx(a, tiers)][1]; }

  /* 可编辑档位表 */
  function buildTable(bodyId, n, los, amts, pfx){
    var html = '';
    for(var i=0;i<n;i++){
      html += '<tr>'
            + '<td class="no">' + (i+1) + '</td>'
            + '<td><input type="number" id="' + pfx + 'lo' + (i+1) + '" value="' + los[i] + '" step="1" min="0"></td>'
            + '<td><input type="number" id="' + pfx + 'v' + (i+1) + '" value="' + amts[i] + '" step="0.5" min="0"></td>'
            + '<td class="rng" id="' + pfx + 'rng' + (i+1) + '"></td>'
            + '</tr>';
    }
    $(bodyId).innerHTML = html;
  }
  function readTiers(n, pfx){
    var list = [];
    for(var i=1;i<=n;i++){
      list.push([v(pfx+'lo'+i), v(pfx+'v'+i)]);
    }
    return list;
  }
  function pickEditable(a, n, pfx){
    var list = readTiers(n, pfx), res = list.length ? list[0][1] : 0, hit = 0;
    for(var i=0;i<list.length;i++){ if(a >= list[i][0]){ res = list[i][1]; hit = i; } }
    return {amt:res, idx:hit, list:list};
  }
  function paintRanges(n, pfx){
    for(var i=1;i<=n;i++){
      var lo = v(pfx+'lo'+i), nx = (i < n) ? v(pfx+'lo'+(i+1)) : null;
      $(pfx+'rng'+i).textContent = (nx === null) ? ('≥ ' + m(lo)) : (m(lo) + ' – ' + m(nx));
    }
  }
  function setAll(sel, off){ document.querySelectorAll(sel).forEach(function(el){ el.disabled = off; }); }

  /* 折叠 */
  document.querySelectorAll('.cardhd[data-fold]').forEach(function(hd){
    hd.addEventListener('click', function(e){
      if(e.target.closest('.sw') || e.target.closest('.fold')) return;
      hd.parentNode.classList.toggle('collapsed');
    });
    var fb = hd.querySelector('.fold');
    if(fb) fb.addEventListener('click', function(e){
      e.stopPropagation();
      hd.parentNode.classList.toggle('collapsed');
    });
  });

  function calc(){
    var X = v('x'), P = v('p');
    var A = X + P;
    var cfee = v('cfee');
    var dist = v('dist');
    var isNew = on('isNew');

    /* B2-1 满减 */
    var manjian = 0, mjHit = null;
    if(actOn('mj')){
      var ths = [];
      for(var i=1;i<=5;i++){
        var tt = v('th'+i+'t'), tv2 = v('th'+i+'v');
        if(tt > 0) ths.push([tt, tv2]);
      }
      ths.sort(function(a,b){ return a[0]-b[0]; });
      for(var a1=0;a1<ths.length;a1++){ if(X >= ths[a1][0]){ manjian = ths[a1][1]; mjHit = ths[a1]; } }
    }
    $('roMJ').textContent = m(manjian);

    /* B2-2 新客立减 */
    var newCut = (actOn('nc') && isNew) ? v('newCut') : 0;
    $('roNC').textContent = m(newCut);

    /* B3-1 店内领券 */
    var sAmt = 0, sName = '';
    if(actOn('shop')){
      var sUse = parseInt($('sUse').value,10) || 0;
      if(sUse > 0){
        var sv = v('s'+sUse+'v'), st = v('s'+sUse+'t');
        if(A >= st){ sAmt = sv; sName = '券' + sUse; }
      }
    }
    $('roSHOP').textContent = m(sAmt);

    /* B3-2 收藏有礼 */
    var fAmt = 0;
    if(actOn('fav') && on('fon')){
      if(A >= v('ft')) fAmt = v('fv');
    }
    $('roFAV').textContent = m(fAmt);

    /* B3-3 下单返券 */
    var rAmt = 0;
    if(actOn('rbc') && on('ron')){
      if(A >= v('rt')) rAmt = v('rv');
    }
    $('roRBC').textContent = m(rAmt);

    /* B3-4 集点返券 */
    var pAmt = 0;
    if(actOn('pt') && on('pon')){
      if(A >= v('pt')) pAmt = v('pv');
    }
    $('roPT').textContent = m(pAmt);

    var B3 = sAmt + fAmt + rAmt + pAmt;

    /* B4 神券 */
    paintRanges(9, 'nt');
    paintRanges(3, 'dt');
    var np = pickEditable(A, 9, 'nt');
    var nb = np.amt;
    $('roNB').textContent = m(nb);
    $('ntHit').textContent = '命中第' + (np.idx+1) + '档 · ' + m(nb) + ' 元';
    var nTotal = null, nParts = null;
    if(actOn('new')){
      var thMode = $('nThMode').value, nTh = 0;
      if(thMode === 'uniform'){ nTh = v('nAddT'); }
      else if(thMode === 'byTier'){
        var arr = [v('nT1'),v('nT2'),v('nT3'),v('nT4'),v('nT5'),v('nT6'),v('nT7'),v('nT8'),v('nT9')];
        var idx = np.idx;
        nTh = arr[idx];
        if(nTh === 0){ for(var k=idx-1;k>=0;k--){ if(arr[k] > 0){ nTh = arr[k]; break; } } }
      }
      var nTm = on('nTimeOn') ? v('nAddTime') : 0;
      var nNc = isNew ? v('nAddNew') : 0;
      nTotal = nb + nTh + nTm + nNc;
      nParts = {base:nb, th:nTh, tm:nTm, nc:nNc};
    }

    var dMode = $('dMode').value;
    var dp = pickEditable(A, 3, 'dt');
    var db = dMode === 'expand' ? dp.amt : v('dbBase');
    $('dBaseRow').style.display = dMode === 'base' ? 'flex' : 'none';
    $('dtHit').textContent = dMode === 'expand' ? ('命中第' + (dp.idx+1) + '档 · ' + m(db) + ' 元') : '当前用基础档位封顶';
    $('roDB').textContent = actOn('daily') ? m(db) : '0.00';
    var dTotal = null, dParts = null;
    if(actOn('daily')){
      var dAll = v('dAddAll');
      var dTm = on('dTimeOn') ? v('dAddTime') : dAll;
      var dNc = isNew ? v('dAddNew') : 0;
      dTotal = db + dTm + dNc;
      dParts = {base:db, tm:dTm, nc:dNc, override:on('dTimeOn')};
    }
    $('roDAILY').textContent = dTotal === null ? '0.00' : m(dTotal);

    var B4 = 0, win = 'none';
    if(nTotal !== null && dTotal !== null){
      if(nTotal >= dTotal){ B4 = nTotal; win='new'; } else { B4 = dTotal; win='daily'; }
    } else if(nTotal !== null){ B4 = nTotal; win='new'; }
    else if(dTotal !== null){ B4 = dTotal; win='daily'; }
    $('roI1').textContent = m(B4);

    /* B5 减配送费 */
    var dmMode = $('dmMode').value, B5 = 0, dmNote = '未开启', f5 = '未开启';
    if(actOn('dm')){
      if(dmMode === 'flat'){
        B5 = v('dmFlatV');
        dmNote = '统一立减 ' + m(B5) + ' 元';
        f5 = '统一立减 ' + m(B5);
      } else if(dmMode === 'dist'){
        var dl = [];
        for(var j=1;j<=5;j++){ dl.push([v('dl'+j+'t'), v('dl'+j+'v')]); }
        dl.sort(function(a,b){ return a[0]-b[0]; });
        B5 = dl[dl.length-1][1];
        f5 = '距离 ' + dist + 'km 超出全部阶段，取末档 ' + m(B5);
        for(var q=0;q<dl.length;q++){ if(dist <= dl[q][0]){ B5 = dl[q][1]; f5 = '距离 ' + dist + 'km 落在 ≤' + dl[q][0] + 'km 档，减 ' + m(B5); break; } }
        dmNote = dist + 'km 命中距离阶梯，减 ' + m(B5) + ' 元';
      } else {
        var pl = [];
        for(var j2=1;j2<=5;j2++){ pl.push([v('pl'+j2+'t'), v('pl'+j2+'v'), on('pl'+j2+'f')]); }
        pl.sort(function(a,b){ return a[0]-b[0]; });
        var hit = null;
        for(var w=0;w<pl.length;w++){ if(A >= pl[w][0]) hit = pl[w]; }
        if(hit){
          if(hit[2]){ B5 = cfee; f5 = '小计 ' + m(A) + ' 命中满' + m(hit[0]) + '档 → 免配，补贴顾客配送费 ' + m(cfee); }
          else { B5 = hit[1]; f5 = '小计 ' + m(A) + ' 命中满' + m(hit[0]) + '档，减 ' + m(B5); }
        } else { B5 = 0; f5 = '小计 ' + m(A) + ' 未达任何阶梯门槛'; }
        dmNote = '小计 ' + m(A) + ' 元命中价格阶梯，减 ' + m(B5) + ' 元';
      }
    }
    $('roI2').textContent = m(B5);

    /* 汇总 */
    var B = manjian + newCut + B3 + B4 + B5;
    var C = Math.max(A - B, 0);
    var rate = v('rate')/100, floorV = v('floor');
    var Draw = C * rate;
    var Draw = Math.max(Draw, floorV);
    var D = c2(Draw);
    if(D < floorV) D = floorV;
    var dCeil = hasTail(Draw) && D >= floorV;

    var Eraw, fE;
    if(dist <= 3){ Eraw = 3.9; fE = '距离 ' + dist + 'km ≤ 3km，起步价 3.90'; }
    else {
      var stp = Math.ceil((dist - 3)/0.1 + 1e-9);
      Eraw = 3.9 + stp * 0.1;
      fE = '3.90 + ⌈(' + dist + '−3)/0.1⌉×0.1 = 3.90 + ' + stp + '×0.1 = ' + r4(Eraw) + (hasTail(Eraw) ? '，向上取整 ' : ' = ') + m(c2(Eraw));
    }
    var E = c2(Eraw);
    if(dist > 3 && hasTail(Eraw)) fE = '3.90 + ⌈(' + dist + '−3)/0.1⌉×0.1 = ' + r4(Eraw) + '，有尾数向上进 1 分 → ' + m(E);

    var Fraw, fF;
    if(C <= 30){ Fraw = 0; fF = 'C = ' + m(C) + ' ≤ 30，价格收费为 0'; }
    else if(C <= 35){
      Fraw = (C - 30) * 0.13;
      fF = '(C−30)×0.13 = (' + m(C) + '−30)×0.13 = ' + r4(Fraw) + (hasTail(Fraw) ? '，向上取整 → ' + m(c2(Fraw)) : '');
    } else {
      Fraw = 5*0.13 + (C - 35)*0.15;
      fF = '(35−30)×0.13 + (C−35)×0.15 = 0.65 + (' + m(C) + '−35)×0.15 = ' + r4(Fraw) + (hasTail(Fraw) ? '，向上取整 → ' + m(c2(Fraw)) : '');
    }
    var F = c2(Fraw);
    var Graw = parseFloat($('gs').value) || 0;
    var G = c2(Graw);
    var fG = G === 0 ? '非夜间时段，不加收' : '夜间时段附加 +' + m(G);
    var H = E + F + G;

    var J = B + D + H;
    var K = A - J;
    var cost = v('cost');
    var gross = K - cost;
    var room = K - cost;

    /* 输出 */
    $('roA').textContent = m(A);
    $('roC').textContent = m(C);
    $('roE').textContent = m(E);
    $('roF').textContent = m(F);
    $('roG').textContent = m(G);
    $('roH').textContent = m(H);
    $('roMax').textContent = m(room);
    $('roRoom2').textContent = m(room);
    $('outK').textContent = m(K);
    $('outPlat').textContent = m(J);
    $('outRate').textContent = A > 0 ? (J/A*100).toFixed(1) + '%' : '—';
    $('outB').textContent = m(B);
    $('outD').textContent = m(D);
    $('outH').textContent = m(H);
    $('outSub').textContent = m(B4 + B5);

    /* 明细 */
    var f2 = '满减 ' + m(manjian) + (mjHit ? '（原价 ' + m(X) + ' 命中满' + m(mjHit[0]) + '减' + m(mjHit[1]) + '）' : (actOn('mj') ? '（未达门槛）' : '（已关闭）'))
           + ' + 新客立减 ' + m(newCut);
    var f3 = '领券 ' + m(sAmt) + ' + 收藏有礼 ' + m(fAmt) + ' + 返券核销 ' + m(rAmt) + ' + 集点券 ' + m(pAmt);
    var f4 = '未开启';
    if(win === 'new'){
      f4 = '新阶梯 = 基础(' + m(nParts.base) + ') + 门槛(' + m(nParts.th) + ') + 时段(' + m(nParts.tm) + ') + 新客(' + m(nParts.nc) + ') = ' + m(nTotal)
         + (dTotal !== null ? '；日常 = ' + m(dTotal) + ' → 取较高 ' + m(B4) : '');
    } else if(win === 'daily'){
      f4 = '日常 = 基础(' + m(dParts.base) + ') + ' + (dParts.override ? '特殊时段(' : '全时段(') + m(dParts.tm) + ') + 新客(' + m(dParts.nc) + ') = ' + m(dTotal)
         + (nTotal !== null ? '；新阶梯 = ' + m(nTotal) + ' → 取较高 ' + m(B4) : '');
    }

    var rows = [];
    function row(cls, name, fm, val){ rows.push([cls, name, fm, val]); }
    row('grp','商品与商家优惠','','');
    row('', 'A 商品小计', '菜品原价 ' + m(X) + ' + 打包费 ' + m(P) + ' = ' + m(A), m(A));
    row('', 'B2 满减 + 新客立减', f2, neg(manjian + newCut));
    row('', 'B3 商家代金券', f3, neg(B3));
    row('hl', 'B4 流量神券补贴', f4, neg(B4));
    row('hl', 'B5 减配送费补贴', f5, neg(B5));
    row('sum', 'B 商家承担优惠合计', 'B2+B3+B4+B5 = ' + m(manjian + newCut) + '+' + m(B3) + '+' + m(B4) + '+' + m(B5) + ' = ' + m(B), m(B));
    row('', 'C 计费基数', 'A − B = ' + m(A) + ' − ' + m(B) + ' = ' + m(C), m(C));

    row('grp','平台收取','','');
    row('', 'D 平台佣金', 'MAX(C×' + (rate*100).toFixed(1) + '%, ' + m(floorV) + ') = ' + r4(C*rate)
        + (C*rate < floorV ? '（低于保底，按 ' + m(floorV) + '）' : (dCeil ? '，有尾数向上进 1 分' : ''))
        + ' → ' + m(D), neg(D));
    row('', 'E 距离收费', fE, neg(E));
    row('', 'F 价格收费', fF, neg(F));
    row('', 'G 时段收费', fG, neg(G));
    row('sum', 'H 履约配送费合计', 'E+F+G = ' + m(E) + '+' + m(F) + '+' + m(G) + ' = ' + m(H), m(H));

    row('grp','结果','','');
    row('', '总扣减 J', 'B + D + H = ' + m(B) + '+' + m(D) + '+' + m(H) + ' = ' + m(J), m(J));

    var html = '';
    for(var t=0;t<rows.length;t++){
      var r0 = rows[t];
      if(r0[0] === 'grp'){ html += '<tr class="grp"><td colspan="2">' + r0[1] + '</td></tr>'; }
      else { html += '<tr class="' + r0[0] + '"><td><div class="nm">' + r0[1] + '</div><div class="fm">' + r0[2] + '</div></td><td>' + r0[3] + '</td></tr>'; }
    }
    html += '<tr class="sum"><td><div class="nm">K 商家实收到手</div><div class="fm">A − J = ' + m(A) + ' − ' + m(J) + ' = ' + m(K) + '</div></td><td>' + m(K) + '</td></tr>';
    if(cost > 0){
      html += '<tr><td><div class="nm">菜品成本</div><div class="fm">食材 + 包材</div></td><td>−' + m(cost) + '</td></tr>';
      html += '<tr class="sum"><td><div class="nm">本单毛利</div><div class="fm">K − 成本 = ' + m(K) + ' − ' + m(cost) + '</div></td><td style="color:' + (gross >= 0 ? 'var(--ok)' : 'var(--warn)') + '">' + m(gross) + '</td></tr>';
    }
    $('tbl').innerHTML = html;

    /* 生效活动 */
    var acts = [];
    if(manjian > 0) acts.push(['店铺满减（满' + m(mjHit[0]) + '减' + m(mjHit[1]) + '）', m(manjian)]);
    if(newCut > 0) acts.push(['门店新客立减', m(newCut)]);
    if(sAmt > 0) acts.push(['店内领券 ' + sName, m(sAmt)]);
    if(fAmt > 0) acts.push([$('fType').value === 'shop' ? '收藏有礼 · 店铺券' : '收藏有礼 · 商品券', m(fAmt)]);
    if(rAmt > 0) acts.push(['下单返券核销', m(rAmt)]);
    if(pAmt > 0) acts.push(['集点返券核销（集满' + v('pcN') + '单）', m(pAmt)]);
    if(B4 > 0) acts.push([win === 'new' ? '新阶梯神券' : '日常神券红包', m(B4)]);
    if(B5 > 0) acts.push(['减配送费', m(B5)]);
    if(!acts.length){
      $('actlist').innerHTML = '<div><span style="color:#6b7280">本单未使用任何营销活动</span><em>0.00</em></div>';
    } else {
      var ah = '';
      for(var z=0;z<acts.length;z++){ ah += '<div><span>' + acts[z][0] + '</span><em>' + acts[z][1] + ' 元</em></div>'; }
      $('actlist').innerHTML = ah;
    }

    /* 过程 */
    var s = '';
    s += '<i>①</i> A = 原价 ' + m(X) + ' + 打包 ' + m(P) + ' = <b>' + m(A) + '</b><br>';
    s += '<i>②</i> B = 满减/新客 ' + m(manjian + newCut) + ' + 券类 ' + m(B3) + ' + 神券 ' + m(B4) + ' + 减配 ' + m(B5) + ' = <b>' + m(B) + '</b><br>';
    s += '<i>③</i> C = A − B = <b>' + m(C) + '</b><br>';
    s += '<i>④</i> D = MAX(' + m(C) + '×' + (rate*100).toFixed(1) + '%, ' + m(floorV) + ') = <b>' + m(D) + '</b>' + (C*rate < floorV ? '（保底）' : (dCeil ? '（尾数向上取整）' : '')) + '<br>';
    s += '<i>⑤</i> H = E ' + m(E) + ' + F ' + m(F) + ' + G ' + m(G) + ' = <b>' + m(H) + '</b><br>';
    s += '<i>⑥</i> J = B ' + m(B) + ' + D ' + m(D) + ' + H ' + m(H) + ' = <b>' + m(J) + '</b><br>';
    s += '<i>⑦</i> K = A − J = <b>' + m(K) + '</b>';
    $('steps').innerHTML = s;

    var verdict = '';
    if(A > 0 && J/A >= 0.4) verdict = '<div class="warnbox"><b>扣减率偏高：</b>B+D+H 占商品小计 ' + (J/A*100).toFixed(1) + '%，低价单最容易踩这个坑。</div>';
    else if(A > 0) verdict = '<div class="okbox"><b>扣减率：</b>' + (J/A*100).toFixed(1) + '%，距保本还有约 ' + m(room) + ' 元补贴空间。</div>';
    if(cost > 0 && gross < 0) verdict += '<div class="warnbox"><b>本单亏损：</b>毛利 ' + m(gross) + ' 元。</div>';
    $('verdict').innerHTML = verdict;

    /* 显隐 + 禁用 */
    $('dmFlat').style.display  = dmMode === 'flat'  ? 'flex' : 'none';
    $('dmDist').style.display  = dmMode === 'dist'  ? 'block' : 'none';
    $('dmPrice').style.display = dmMode === 'price' ? 'block' : 'none';

    var thMode2 = $('nThMode').value;
    $('nUniRow').style.display = thMode2 === 'uniform' ? 'flex' : 'none';
    $('nTierBox').style.display = thMode2 === 'byTier' ? 'block' : 'none';

    /* 活动关闭 → 卡片置灰 + 内部控件禁用 */
    ACTS.forEach(function(k){
      var card = $('card-'+k);
      var off = !actOn(k);
      if(card) card.classList.toggle('off', off);
      if(card) card.querySelectorAll('.cardbd input, .cardbd select').forEach(function(el){ el.disabled = off; });
    });

    /* 未关闭时再按内部条件细化 */
    if(actOn('new')){
      var tmo = $('nThMode').value;
      $('nAddT').disabled = tmo !== 'uniform';
      ['nT1','nT2','nT3','nT4','nT5','nT6','nT7','nT8','nT9'].forEach(function(id){ $(id).disabled = tmo !== 'byTier'; });
      $('nAddTime').disabled = !on('nTimeOn');
      $('nAddNew').disabled = !isNew;
    }
    if(actOn('daily')){
      $('dAddTime').disabled = !on('dTimeOn');
      $('dAddNew').disabled = !isNew;
    }
    if(actOn('fav')){ $('fv').disabled = !on('fon'); $('ft').disabled = !on('fon'); }
    if(actOn('rbc')){
      var rm = $('rbMode').value;
      $('rbAmt').disabled = rm !== 'fixed';
      $('rbRatio').disabled = rm !== 'ratio';
      $('rv').disabled = !on('ron'); $('rt').disabled = !on('ron');
    }
    if(actOn('pt')){ $('pv').disabled = !on('pon'); $('pt').disabled = !on('pon'); }

    saveState();
  }

  var presets = {
    '1': {x:35,p:5,cfee:3,dist:2.5,gs:'0.3',rate:6,floor:1.34,isNew:false,
          sw_mj:true,th1t:30,th1v:3,th2t:60,th2v:8,th3t:100,th3v:15,th4t:0,th4v:0,th5t:0,th5v:0,
          sw_nc:false,newCut:0,
          sw_shop:true,s1v:2,s1t:0,s2v:0,s2t:0,s3v:0,s3t:0,sUse:'1',
          sw_fav:false,sw_rbc:false,sw_pt:false,
          sw_new:false,sw_daily:false,
          sw_dm:true,dmMode:'flat',dmFlatV:3,cost:0},
    '2': {x:30,p:0,cfee:3,dist:2.2,gs:'0',rate:6,floor:1.34,isNew:false,
          sw_mj:true,th1t:30,th1v:3,th2t:60,th2v:8,th3t:100,th3v:15,th4t:0,th4v:0,th5t:0,th5v:0,
          sw_nc:false,newCut:0,sw_shop:false,sw_fav:false,sw_rbc:false,sw_pt:false,
          sw_new:true,nThMode:'uniform',nAddT:2,nTimeOn:true,nAddTime:1,nAddNew:0,
          sw_daily:true,dMode:'expand',dAddAll:1,dTimeOn:false,dAddTime:0,dAddNew:0,
          sw_dm:false,cost:0},
    '3': {x:30,p:0,cfee:3,dist:2.2,gs:'0',rate:6,floor:1.34,isNew:true,
          sw_mj:true,th1t:30,th1v:3,th2t:60,th2v:8,th3t:100,th3v:15,th4t:0,th4v:0,th5t:0,th5v:0,
          sw_nc:false,newCut:0,sw_shop:false,sw_fav:false,sw_rbc:false,sw_pt:false,
          sw_new:true,nThMode:'uniform',nAddT:2,nTimeOn:true,nAddTime:1,nAddNew:2,
          sw_daily:true,dMode:'expand',dAddAll:1,dTimeOn:false,dAddTime:0,dAddNew:0,
          sw_dm:false,cost:0},
    '0': {sw_mj:false,sw_nc:false,sw_shop:false,sw_fav:false,sw_rbc:false,sw_pt:false,sw_new:false,sw_daily:false,sw_dm:false}
  };

  function applyPreset(key){
    var pr = presets[key];
    if(!pr) return;
    buildTable('ntBody', 9, T_LO, T_AMT, 'nt');
    buildTable('dtBody', 3, D_LO, D_AMT, 'dt');
    for(var k in pr){
      if(!pr.hasOwnProperty(k)) continue;
      var el = $(k);
      if(!el) continue;
      if(el.type === 'checkbox') el.checked = !!pr[k];
      else el.value = pr[k];
    }
    if(key === '2' || key === '3'){ $('nTimeSeg').value = '10:00–14:00'; $('dTimeSeg').value = '10:00–14:00'; }
    calc();
  }

  document.querySelectorAll('.presets button').forEach(function(b){
    b.addEventListener('click', function(){ applyPreset(b.getAttribute('data-preset')); });
  });

  buildTable('ntBody', 9, T_LO, T_AMT, 'nt');
  buildTable('dtBody', 3, D_LO, D_AMT, 'dt');
  function bindTier(btnId, boxId){
    $(btnId).addEventListener('click', function(e){
      e.stopPropagation();
      var box = $(boxId);
      var open = box.style.display === 'none';
      box.style.display = open ? 'block' : 'none';
      $(btnId).classList.toggle('open', open);
      calc();
    });
  }
  bindTier('ntBtn','ntBox');
  bindTier('dtBtn','dtBox');

  /* ===== 多方案本地保存 / 加载 / 删除 ===== */
  var SCH_KEY = 'mtCostSchemesV2';
  var OLD_KEY = 'mtCostSchemeV1';
  var currentName = null;
  var skipFirstStatus = true;

  function nowHM(){
    var d = new Date();
    function p(n){ return (n<10?'0':'')+n; }
    return p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());
  }
  function fmtTs(ts){
    var d = new Date(ts);
    function p(n){ return (n<10?'0':'')+n; }
    return (d.getMonth()+1)+'/'+d.getDate()+' '+p(d.getHours())+':'+p(d.getMinutes());
  }
  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function loadStore(){
    var store = {schemes:{}, current:null, draft:null};
    try{
      var raw = localStorage.getItem(SCH_KEY);
      if(raw){ var p = JSON.parse(raw); if(p && typeof p==='object'){
        store.schemes = p.schemes || {};
        store.current = p.current || null;
        store.draft = p.draft || null;
      }}
    }catch(e){}
    if(!store.draft){
      try{
        var old = localStorage.getItem(OLD_KEY);
        if(old){ var op = JSON.parse(old); store.draft = {ts:Date.now(), data:op.data||op}; }
      }catch(e){}
    }
    return store;
  }
  var store = loadStore();
  function persist(){
    try{ localStorage.setItem(SCH_KEY, JSON.stringify(store)); }catch(e){}
  }
  function collectState(){
    var s = {};
    document.querySelectorAll('input[id], select[id], textarea[id]').forEach(function(el){
      if(el.type === 'checkbox' || el.type === 'radio') s[el.id] = el.checked;
      else s[el.id] = el.value;
    });
    return s;
  }
  function applyData(s){
    if(!s) return;
    Object.keys(s).forEach(function(id){
      var el = $(id);
      if(!el) return;
      if(el.type === 'checkbox' || el.type === 'radio') el.checked = !!s[id];
      else el.value = s[id];
    });
  }
  function setStatus(t){ var st=$('saveStatus'); if(st) st.textContent=t; }
  function saveState(manual){
    var data = collectState();
    store.draft = {ts:Date.now(), data:data};
    persist();
    if(!manual && skipFirstStatus){ skipFirstStatus = false; return; }
    skipFirstStatus = false;
    if(currentName) setStatus('已加载方案「'+currentName+'」，修改暂存草稿；点「保存」更新该方案');
    else setStatus('已自动保存为草稿 · '+nowHM());
  }
  function saveCurrent(){
    if(!currentName){ saveAs(); return; }
    var data = collectState();
    store.schemes[currentName] = {ts:Date.now(), data:data};
    store.draft = {ts:Date.now(), data:data};
    persist();
    refreshSelect(currentName);
    setStatus('已保存到方案「'+currentName+'」 · '+nowHM());
  }
  function refreshSelect(keep){
    var sel = $('schemeSelect');
    var names = Object.keys(store.schemes).sort(function(a,b){
      return (store.schemes[b].ts||0) - (store.schemes[a].ts||0);
    });
    sel.innerHTML = '<option value="">选择已保存方案…</option>' +
      names.map(function(n){ return '<option value="'+esc(n)+'">'+esc(n)+'</option>'; }).join('');
    if(keep && names.indexOf(keep) >= 0) sel.value = keep;
  }
  function saveAs(){
    var name = window.prompt('给这套方案起个名字：', currentName || '我的方案');
    if(name === null) return;
    name = name.trim();
    if(!name){ alert('方案名称不能为空'); return; }
    if(store.schemes[name] && !window.confirm('已存在同名方案「'+name+'」，是否覆盖？')) return;
    currentName = name;
    store.current = name;
    store.schemes[name] = {ts:Date.now(), data:collectState()};
    persist();
    refreshSelect(name);
    saveState(true);
    setStatus('已保存为方案「'+name+'」 · '+nowHM());
  }
  function loadSelected(){
    var name = $('schemeSelect').value;
    if(!name){ alert('请先在下拉框选择要加载的方案'); return; }
    var sc = store.schemes[name];
    if(!sc){ alert('该方案不存在或已被删除'); refreshSelect(); return; }
    applyData(sc.data);
    currentName = name;
    store.current = name;
    persist();
    calc();
    setStatus('已加载方案「'+name+'」（保存于 '+fmtTs(sc.ts)+'）');
  }
  function deleteSelected(){
    var name = $('schemeSelect').value;
    if(!name){ alert('请先选择要删除的方案'); return; }
    if(!window.confirm('确定删除方案「'+name+'」吗？此操作不可恢复。')) return;
    delete store.schemes[name];
    if(currentName === name){ currentName = null; store.current = null; }
    persist();
    refreshSelect();
    saveState(false);
    setStatus('已删除方案「'+name+'」；当前修改仍保留在草稿中');
  }

  $('btnLoad').addEventListener('click', loadSelected);
  $('btnSave').addEventListener('click', saveCurrent);
  $('btnSaveAs').addEventListener('click', saveAs);
  $('btnDel').addEventListener('click', deleteSelected);
  $('btnReset').addEventListener('click', function(){
    if(window.confirm('恢复页面默认设置？已命名保存的方案不会被删除。')){
      currentName = null;
      store.current = null;
      store.draft = null;
      persist();
      location.reload();
    }
  });

  document.addEventListener('input', calc);
  document.addEventListener('change', calc);

  refreshSelect();
  var initName = (store.current && store.schemes[store.current]) ? store.current : null;
  currentName = initName;
  var draftData = store.draft && store.draft.data;
  if(draftData){
    applyData(draftData);
    var sameAsScheme = initName && store.schemes[initName] &&
      JSON.stringify(draftData) === JSON.stringify(store.schemes[initName].data);
    if(sameAsScheme){
      refreshSelect(initName);
      setStatus('已载入方案「'+initName+'」（保存于 '+fmtTs(store.schemes[initName].ts)+'）');
    } else if(initName){
      refreshSelect(initName);
      setStatus('已恢复上次未保存的修改（属于方案「'+initName+'」）；点「保存」可更新该方案');
    } else {
      setStatus('已载入上次未命名的草稿（'+fmtTs(store.draft.ts)+'）');
    }
  } else if(initName){
    applyData(store.schemes[initName].data);
    refreshSelect(initName);
    setStatus('已载入方案「'+initName+'」（保存于 '+fmtTs(store.schemes[initName].ts)+'）');
  }
  calc();
})();
