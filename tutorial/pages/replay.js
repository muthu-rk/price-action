(() => {
  const {read,simulate,size,names}=window.priceRules;
  let rows=window.dailySample, unit='$', ticker='AAPL', queue=[], plan, days, locked, qty, cost, assessment;
  const cash=n=> (n<0?'−':'')+unit+(Math.abs(n)/100).toFixed(2);
  const format=n=>n.toLocaleString('en-US');
  const volumeText=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1000?(n/1000).toFixed(1)+'k':String(n);
  const jump=id=>$(id).scrollIntoView({block:'start'});
  function populate(){
    const setups=[],passes=[];
    for(let i=17;i<rows.length-5;i++)(read(rows,i).id?setups:passes).push(i);
    function take(a){const j=Math.floor(Math.random()*a.length),picked=a[j];a[j]=a[a.length-1];a.pop();return picked}
    queue=[];
    while(setups.length||passes.length){
      const a=(!passes.length||(setups.length&&Math.random()<.65))?setups:passes;
      queue.push(take(a));
    }
    queue.reverse();
  }
  names.forEach((name,i)=>$('setup').add(new Option(name,i)));
  function start(){
    if(!queue.length)populate();
    plan=read(rows,queue.pop());days=0;locked=false;
    $('instrument').textContent=ticker+' · Daily · '+(unit==='$'?'USD':'INR');
    $('source').textContent='Active series · '+ticker+' · '+rows.length+' sessions. The practice queue favours qualifying signals, mixes in passes and repeats only after exhaustion within this session. Use the full test for frequencies.';
    $('asof').textContent=rows[plan.i][0];
    $('pick').reset();$('decide').disabled=false;
    $('walk').hidden=true;$('planning').hidden=true;$('bands').checked=false;
    $('verdict').textContent=$('rationale').textContent=$('review').textContent=$('notice').textContent='';
    $('save').disabled=true;$('stepDay').disabled=$('finish').disabled=false;
    $('shares').value='';
    for(const el of $('estimates').querySelectorAll('input'))el.disabled=false;
    $('inspect').value=17;
    draw();
  }
  function draw(){
    const bars=rows.slice(plan.i-17,plan.i+days+1), narrow=$('history').clientWidth<490;
    const w=narrow?360:580, h=372, left=narrow?68:85, step=(w-left-4)/23;
    const x=i=>left+(i+.5)*step, vMax=Math.max(1,...bars.map(b=>b[5]));
    const lo=Math.min(...bars.map(b=>b[3])),hi=Math.max(...bars.map(b=>b[2])),span=Math.max(hi-lo,1);
    const y=p=>225-(p-lo)*194/span, vy=n=>335-n*64/vMax;
    const focus=Number($('inspect').value);
    let svg='';
    for(let j=0;j<=4;j++){
      const p=lo+span*j/4;
      svg+=line(left,y(p),w,y(p),grid,1,'4 4')+label(left-5,y(p)+4,(p/100).toFixed(2),ink,'end',13);
    }
    for(const [at,msg] of [[8,'First 6'],[14,'Last 6'],[20,'Next 5']]){
      svg+=line(x(at-3)-step/2,18,x(at-3)-step/2,335,grid,1.4,'4 3')+label(x(at)-step/2,12,msg,ink);
    }
    svg+='<rect x="'+(x(17)-step/2)+'" y="20" width="'+step+'" height="315" fill="'+gold+'" opacity=".23"/>';
    if($('bands').checked){
      for(const price of [plan.floor,plan.top])svg+=line(x(5)-step/2,y(price),w,y(price),ink,1.5,'5 3');
    }
    svg+=line(x(focus),19,x(focus),335,ink,1,'2 4')+label(left-5,vy(vMax)+5,volumeText(vMax),ink,'end',12)+label(left-5,333,'Vol.',ink,'end',12);
    bars.forEach(([,o,h,l,c,v],i)=>{
      svg+=stick(x(i),y,o,h,l,c,step*.65)+line(x(i),335,x(i),vy(v),c>=o?up:down,step*.66);
    });
    svg+=line(left,vy(plan.avg),w,vy(plan.avg),ink,1.5,'4 3')+label(left,359,bars[0][0].slice(5),ink,'start')+label(x(17),359,bars[17][0].slice(5),ink);
    if(days===5)svg+=label(w,359,bars[22][0].slice(5),ink,'end');
    const chart=$('history');
    chart.setAttribute('viewBox','0 0 '+w+' '+h);chart.innerHTML=svg;
    chart.onclick=event=>{
      const box=chart.getBoundingClientRect();
      $('inspect').value=Math.max(0,Math.min(bars.length-1,Math.floor(((event.clientX-box.left)/box.width*w-left)/step)));
      draw();
    };
    const [dt,o,high,low,c,v]=bars[focus];
    $('readout').textContent=dt+' · Open '+cash(o)+' · High '+cash(high)+' · Low '+cash(low)+' · Close '+cash(c)+' · '+format(v)+' shares · Prior mean '+format(Math.round(plan.avg))+($('bands').checked?' · Levels '+cash(plan.floor)+' to '+cash(plan.top):'');
    chart.setAttribute('aria-label',$('readout').textContent+'. Full values follow in the daily table.');
    $('values').innerHTML=bars.map(b=>'<tr>'+b.map((v,j)=>'<td>'+(j===0?v:j===5?format(v):cash(v))+'</td>').join('')+'</tr>').join('');
  }
  function explain(p){
    const halves=[rows.slice(p.i-12,p.i-6),rows.slice(p.i-6,p.i)];
    const levels=halves.map(a=>cash(Math.max(...a.map(b=>b[2])))+' / '+cash(Math.min(...a.map(b=>b[3]))));
    let why='High / low moved from '+levels[0]+' to '+levels[1]+'. Volume was '+format(rows[p.i][5])+' versus a mean of '+format(Math.round(p.avg))+'. ';
    if(p.outside)return why+(p.kind===3?'A directional close cleared the old boundary with above-average volume.':!p.volume?'Price finished outside, but volume did not exceed the baseline.':'The body did not point in the direction of the break.');
    if(!p.reversal)return why+'Inside the extremes, this candle misses the required wick or engulfing and close test.';
    if(!p.kind)return why+(p.trend?'The reversal does not meet both the trend direction and the six-day pullback conditions.':'The reversal did not enter and reclaim the outer fifth.');
    return why+(p.kind===1?'Reclaimed the range edge. ':'Reversal in a pullback. ')+'Gross reward / risk is '+p.ratio.toFixed(3)+' against '+(p.kind===1?'a strict > 2':'a ≥ 1.5')+' test. '+(p.id?'The plan qualifies.':'Pass on these prices.');
  }
  $('pick').onsubmit=e=>{
    e.preventDefault();if(locked)return;
    locked=true;$('decide').disabled=true;
    const p=plan, guesses=['structure','activity','setup'].map(k=>Number($(k).value));
    const actual=[p.trend,Number(p.volume),p.id];
    const marks=guesses.map((n,j)=>n===actual[j]),n=marks.filter(Boolean).length;
    const line=marks.map((ok,j)=>['Structure','Activity','Setup'][j]+(ok?' ✓':' ×')).join(' · ');
    $('verdict').textContent=n+'/3 · '+line;
    $('rationale').textContent=explain(p);
    assessment=ticker+' '+rows[p.i][0]+' · '+line+'\nYour read · '+$('structure').selectedOptions[0].text+' · '+$('activity').selectedOptions[0].text+' · '+names[guesses[2]]+'\n'+$('reason').value.trim()+'\nRule · '+names[p.id]+' · '+$('rationale').textContent;
    window.dispatchEvent(new CustomEvent('lab-result',{detail:{id:'history',correct:n,total:3,marks}}));
    $('planning').hidden=false;
    $('planName').textContent='Rule decision · '+names[p.id];
    $('terms').textContent=p.id?'Trigger '+cash(p.entry)+' · Stop '+cash(p.stop)+' · Target '+cash(p.target)+' · Planned risk '+cash(p.risk)+' per share before friction. All inputs in '+(unit==='$'?'USD.':'INR.'):'No order under these rules. Watch the five days anyway. A missed gain does not change the original evidence.';
    $('estimates').hidden=$('hint').hidden=!p.id;
    $('bands').checked=true;draw();
    $('verdict').scrollIntoView({block:'center'});
  };
  function values(ids){
    const inputs=ids.map($);
    for(const el of inputs){el.required=true;if(!el.reportValidity())return null}
    return inputs.map(el=>Math.round(el.valueAsNumber*100));
  }
  function drawOutcome(){
    const bars=rows.slice(plan.i,plan.i+1+days);
    const prices=bars.flatMap(b=>[b[2],b[3]]);
    const levels=plan.id?[plan.entry,plan.stop,plan.target]:[];
    const low=Math.min(...prices,...levels),high=Math.max(...prices,...levels);
    const y=p=>163-(p-low)*138/Math.max(1,high-low);
    let svg='';
    for(let j=0;j<4;j++){
      const v=low+(high-low)*j/3;
      if(high===low&&j>0)break;
      svg+=line(75,y(v),355,y(v),grid)+label(69,y(v)+4,(v/100).toFixed(2),ink,'end',12);
    }
    levels.forEach((v,j)=>svg+=line(75,y(v),355,y(v),[ink,down,up][j],1.6,'5 4'));
    bars.forEach(([,o,h,l,c],i)=>{
      svg+=stick(95+i*48,y,o,h,l,c,19)+label(95+i*48,190,i?'D'+i:'Signal',ink,'middle',12);
    });
    $('after').innerHTML=svg;
    $('walkKey').textContent=plan.id?'Dashed lines mark the original entry, stop (red) and target (green).':'Observe the path after the pass.';
    $('walk').hidden=false;
  }
  function reveal(finish){
    if(!locked||days===5)return;
    if(!days){
      const inputs=plan.id?values(['cash','loss','fees']):[0,0,0];
      if(!inputs||!$('shares').reportValidity())return;
      cost=inputs[2];qty=size(plan,...inputs);
      for(const el of $('estimates').querySelectorAll('input'))el.disabled=true;
    }
    days=finish?5:days+1;
    $('inspect').max=17+days;$('inspect').value=17+days;draw();
    const r=simulate(rows,plan,qty,cost,days);
    const guess=$('shares').value;
    let text='Day '+days+' of 5 · '+rows[plan.i+days][0]+' closed at '+cash(rows[plan.i+days][4])+'.\n';
    if(plan.id)text+=(guess===''?'':Number(guess)===qty?'Size correct. ':'Your estimate was '+guess+'. ')+'Size '+qty+' shares · cash limit '+Math.floor(Math.round($('cash').value*100)/plan.entry)+' · risk limit '+Math.floor(Math.round($('loss').value*100)/(plan.risk+cost))+' · cost '+cash(cost)+' each.\n';
    if(!r.filled)text+=r.note;
    else{
      text+='Assumed entry '+cash(plan.entry)+'. ';
      for(const f of r.log)text+='Day '+f.d+' · '+f.why+' · '+f.n+' at '+cash(f.px)+'. ';
      if(r.left)text+=r.left+' open · active stop '+cash(r.stop)+'. ';
      text+='Realised net '+cash(r.net)+'.';
      if(r.uncertain)text+=' Intraday order unknown. We assumed the adverse sequence.';
    }
    $('review').textContent=text;drawOutcome();
    $('stepDay').disabled=$('finish').disabled=days===5;$('save').disabled=days!==5;
    $('stepDay').textContent='Reveal day '+Math.min(5,days+1)+' →';
    $('walk').scrollIntoView({block:'center'});
  }
  $('stepDay').onclick=()=>reveal(false);$('finish').onclick=()=>reveal(true);
  $('save').onclick=()=>{
    const ok=window.lab.save(assessment+'\n'+$('terms').textContent+'\n'+$('review').textContent);
    $('notice').textContent=ok?'Saved on this browser.':'Storage unavailable. Copy your notes before leaving.';
    $('save').disabled=ok;
  };
  $('test').onclick=()=>{
    const inputs=values(['testCash','testLoss','testCost']);if(!inputs)return;
    const bins=names.map(()=>({signals:0,filled:0,net:0,ambiguous:0}));
    for(let i=17;i<rows.length-5;i++){
      const p=read(rows,i),group=bins[p.id];group.signals++;
      const r=simulate(rows,p,size(p,...inputs),inputs[2],5);
      if(r.filled){group.net+=r.net;group.filled++;if(r.uncertain)group.ambiguous++}
    }
    $('summary').textContent=(rows.length-22)+' windows · '+bins[0].signals+' passes. A qualifying setup can still expire, gap past entry or allow zero shares. “Unclear” counts fills with ambiguous intraday order. Net is after the entered friction.';
    $('results').innerHTML='<table><thead><tr><th>Setup</th><th>Signals</th><th>Filled</th><th>Unclear</th><th>Mean net</th></tr></thead><tbody>'+bins.slice(1).map((b,j)=>'<tr><td>'+names[j+1]+'</td><td>'+b.signals+'</td><td>'+b.filled+'</td><td>'+b.ambiguous+'</td><td>'+(b.filled?cash(b.net/b.filled):'—')+'</td></tr>').join('')+'</tbody></table>';
  };
  for(const id of ['testCash','testLoss','testCost'])$(id).oninput=()=>{$('summary').textContent='Inputs changed. Run the test again.';$('results').replaceChildren()};
  function replaceSeries(data,symbol,name){
    rows=data;unit=symbol;ticker=name;queue=[];
    $('summary').textContent=$('results').textContent='';
    $('fileMsg').textContent=rows.length+' daily bars loaded.';again();
  }
  $('import').onclick=async()=>{
    try{
      const file=$('file').files[0];if(!file||file.size>4e6)throw Error('Choose a daily CSV smaller than 4 MB.');
      const lines=(await file.text()).trim().split(/\r?\n/);
      if(lines.shift().toLowerCase().replace(/\s/g,'')!=='date,open,high,low,close,volume'||lines.length<23||lines.length>20000)throw Error('Check the six column names and provide 23–20,000 rows.');
      const data=lines.map((line,k)=>{
        const [dt,...vs]=line.split(',').map(s=>s.trim());
        const [o,h,l,c,v]=vs.map((s,i)=>i===4?Number(s):Math.round(Number(s)*100));
        const date=new Date(dt);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(dt)||isNaN(date)||date.toISOString().slice(0,10)!==dt ||
          vs.length!==5||!vs.every(s=>/^\d+(\.\d+)?$/.test(s))||!(l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c)&&h<=1e9&&Number.isSafeInteger(v)&&v<=1e13))
          throw Error('Check the date, candle and volume on line '+(k+2)+'.');
        return [dt,o,h,l,c,v];
      }).sort((a,b)=>a[0].localeCompare(b[0]));
      if(data.some((b,i)=>i&&data[i-1][0]===b[0]))throw Error('Use one row per date.');
      replaceSeries(data,$('currency').value,'Local CSV');
    }catch(e){$('fileMsg').textContent=e.message}
  };
  function again(){
    $('inspect').max=17;$('stepDay').textContent='Reveal one day →';start();jump('chart');
  }
  $('restore').onclick=()=>replaceSeries(window.dailySample,'$','AAPL');
  $('fresh').onclick=$('again').onclick=again;
  $('bands').onchange=draw;$('inspect').oninput=draw;
  window.addEventListener('resize',draw);
  start();
})();
