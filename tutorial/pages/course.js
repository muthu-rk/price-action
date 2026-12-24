// Shared first-attempt scoring and explicitly saved, browser-local journal entries.
(() => {
  const by=id=>document.getElementById(id);
  const key='price-action-lab.v2.';
  const topics=['Order matching','Price zones','Swing structure','Candle patterns','Acceptance','Relative volume','Trading plans','Risk and size','Testing rules','Decision discipline'];
  function openDestination(){
    const node=by(location.hash.slice(1));
    if(!node)return;
    let changed=false;
    for(let el=node;el;el=el.parentElement){
      if(el.tagName==='DETAILS'&&!el.open){el.open=true;changed=true}
    }
    if(changed)requestAnimationFrame(()=>node.scrollIntoView({block:'start'}));
  }
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href^="#"]');
    if(anchor && anchor.hash===location.hash)openDestination();
  });
  window.addEventListener('hashchange',openDestination);
  openDestination();
  const root=by('journal');
  let available=true;
  function get(k,fallback){
    try{return JSON.parse(localStorage.getItem(key+k))??fallback}catch{available=false;return fallback}
  }
  function put(k,v){
    try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{available=false;return false}
  }
  function element(tag,content,cls){
    const el=document.createElement(tag);
    if(content!==undefined)el.textContent=content;
    if(cls)el.className=cls;
    return el;
  }
  function results(){
    const scores=get('scores',{});
    const grid=by('skills');
    if(!grid)return;
    grid.replaceChildren();
    const links=[...document.querySelectorAll('#chapters a')];
    let completed=0;
    topics.forEach((topic,i)=>{
      const record=scores[i+1],a=element('a'),label=element('span',topic),value=element('strong',record?record.correct+'/4':'—');
      a.href=links[i].getAttribute('href')+'#check';a.append(label,value);
      if(record?.correct===4){a.className='full';completed++}
      grid.append(a);
    });
    by('progressCount').textContent=available?completed+' of 10 skill checks at 4/4':'Progress storage unavailable';
    const history=scores.history,patterns=scores.patterns;
    by('replayScore').textContent=(patterns?'Last pattern round '+patterns.correct+'/10 · '+patterns.attempts+(patterns.attempts===1?' round':' rounds'):'No pattern rounds yet')+' · '+(history?'Historical reads '+history.attempts+' · Structure '+history.hits[0]+'/'+history.attempts+' · Volume '+history.hits[1]+'/'+history.attempts+' · Plan '+history.hits[2]+'/'+history.attempts:'No historical reads yet');
  }
  function record({id,correct,total,marks}){
    const scores=get('scores',{}),old=scores[id];
    const next={correct,total,attempts:(old?.attempts||0)+1};
    if(marks)next.hits=marks.map((m,i)=>(old?.hits?.[i]||0)+Number(m));
    scores[id]=next;
    const saved=put('scores',scores);
    results();return saved;
  }
  window.addEventListener('lab-result',e=>record(e.detail));
  function journal(){
    if(!root)return;
    root.replaceChildren();
    const entries=get('journal',[]);
    const status=element('p',available?'Only entries you save appear here. They stay in this browser profile on this site. Other people using the same profile may see them. Avoid personal account details. Export before clearing browser data.':'Browser storage is unavailable. Copy notes before leaving.','small');
    root.append(status);
    if(!entries.length){root.append(element('p','No saved entries yet. Save a completed replay or a Chapter 10 note to start.'));return}
    const download=element('button','Export '+entries.length+(entries.length===1?' entry':' entries'));
    download.onclick=()=>{
      const file=new Blob([entries.map(r=>r.date+'\n'+r.note).join('\n\n———\n\n')],{type:'text/plain;charset=utf-8'});
      const a=element('a');a.href=URL.createObjectURL(file);a.download='price-action-journal.txt';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
    root.append(download);
    entries.forEach(entry=>{
      const details=element('details'),summary=element('summary',entry.date+' · '+entry.note.split('\n')[0].slice(0,90));
      const p=element('p',entry.note),remove=element('button','Delete entry');
      p.style.whiteSpace='pre-wrap';
      remove.onclick=()=>{
        if(!confirm('Delete this saved journal entry from this browser?'))return;
        if(put('journal',get('journal',[]).filter(r=>r.id!==entry.id)))journal();
        else status.textContent='Unable to update storage.';
      };
      details.append(summary,p,remove);root.append(details);
    });
  }
  window.lab={save(note){
    const entries=get('journal',[]);
    entries.unshift({note,date:new Date().toLocaleString(),id:Date.now()+'-'+Math.random()});
    const ok=put('journal',entries);journal();return ok;
  }};
  const css=element('style');
  css.textContent='#journal{overflow-wrap:anywhere}#journal>*+*,#journal details>*+*,#transfer>*+*{margin-top:16px}#transfer{margin:28px auto 0;max-width:820px}#transfer h3{font-size:27px}#transfer .row button{text-align:left}#transfer .small{font-size:14px}#transfer .row{flex-wrap:wrap}';
  css.textContent+='.detour{max-width:900px;margin:26px auto;padding:16px 20px;border:1px solid var(--line);border-radius:14px;background:var(--surface);scroll-margin-top:88px}.detour summary{color:var(--up)}.detour[open]>summary{margin-bottom:20px}.detour .part{margin-top:0;border:0;padding-top:12px}.detour>.card{box-shadow:none}.detour p+p{margin-top:14px}.menu nav{max-height:calc(100dvh - 100px);overflow:auto}#case-study,#transfer,details[id]{scroll-margin-top:94px}#transfer .row{gap:10px}#transfer .row button{white-space:normal}#transfer .row:last-child{justify-content:space-between}#debrief{margin:20px 0}#debrief p{margin:12px 0}#debrief textarea{width:100%}@media(max-width:540px){.detour{padding:14px 10px}.detour>.card{padding:14px}.detour .part>.card{padding:12px}#transfer{padding:16px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}';
  document.head.append(css);
  results();journal();
  window.addEventListener('pageshow',()=>{results();journal()});
  window.addEventListener('storage',()=>{results();journal()});
  if(by('clearChecks'))by('clearChecks').onclick=()=>{
    if(confirm('Clear quiz and replay scores? Your saved journal entries will stay.')){
      if(put('scores',{}))results();
      else by('progressCount').textContent='Unable to clear scores.';
    }
  };
  if(!by('questions'))return;
  const chapter=parseInt(location.pathname.split('/').pop(),10);
  function newCase(){
    const n=80+Math.floor(Math.random()*100), k=chapter===6?3+Math.floor(Math.random()*5):2+Math.floor(Math.random()*6), yes=Math.random()<.5;
    const base=k*10, stop=n-k, gain=2*k+Number(yes);
    switch(chapter){
      case 1:{
        const close=n+(yes?1:-1),open=n+4;
        return ['ABC opened at ₹'+open+', reached ₹'+(n+6)+', dipped to ₹'+(n-2)+' and closed at ₹'+close+'. Did this red candle finish above the ₹'+n+' mark?',
          yes?'Yes':'No',
          yes?'No':'Yes',
          'A red body runs from the open down to the close. Compare ₹'+close+' with ₹'+n+'. The high only tells you where price visited.',[open,n+6,n-2,close,n]];
      }
      case 2:{
        const low=n-2,high=n+1,close=yes?high+1:low-1;
        return ['Earlier declines turned near ₹'+low+'–₹'+high+'. Price now dips to ₹'+(low-2)+' and closes at ₹'+close+'. Which note could another reader verify on the chart?',
          yes?'The close recovered above the band':'The close finished below the band',
          yes?'The original buyers returned':'The original buyers cancelled their orders',
          'Compare ₹'+close+' with the original edges. The chart shows a close '+(yes?'above ₹'+high:'below ₹'+low)+'. It cannot identify the buyers. Watch whether a later close crosses back through the band.'];
      }
      case 3:return ['Highs rose from ₹'+(n+8)+' to ₹'+(n+12)+'. Lows moved from ₹'+n+' to ₹'+(n+(yes?3:-3))+'. What do these swings show?',yes?'Both rising':'Mixed structure',yes?'Mixed structure':'Both rising',yes?'Both highs and lows rose over this interval.':'The higher high conflicts with a lower low.'];
      case 4:return ['After a '+(yes?'decline':'rise')+', a small body closes near the high with a lower wick four times the body. Which contextual label fits?',yes?'Hammer':'Hanging man',yes?'Hanging man':'Hammer','The same lower wick is called a hammer after a decline and a hanging man after a rise. Neither guarantees a reversal.'];
      case 5:return ['Price trades above resistance at ₹'+n+' and closes at ₹'+(n+(yes?2:-2))+'. What is observable at that close?',yes?'Close beyond the level':'Return below the level',yes?'Return below the level':'Close beyond the level','Compare the close with ₹'+n+'. A later candle can change the interpretation.'];
      case 6:return ['A '+k+'-day rise trades '+base+'k shares in total. A two-day fall trades '+(yes?24:16)+'k. Which has higher daily activity?',yes?'The fall':'The rise',yes?'The rise':'The fall','The rise averages 10k shares per day and the fall '+(yes?12:8)+'k. Totals alone hide the different durations.'];
      case 7:return ['A range long has entry ₹'+n+', stop ₹'+stop+' and target ₹'+(n+gain)+'. Does it clear the strict reward test before costs?',yes?'Qualifies':'Wait',yes?'Wait':'Qualifies','The reward is ₹'+gain+' for ₹'+k+' risk. The range exercise needs more than twice risk. Equality fails.'];
      case 8:return ['A share costs ₹'+n+'. Your cash cap is ₹'+(n*base)+'. Risk including costs is ₹'+k+' per share and the loss budget is ₹'+(k*(base+(yes?3:-3)))+'. How many shares fit?',String(yes?base:base-3),String(yes?base+3:base),'The cash cap allows '+base+'. The loss budget allows '+(base+(yes?3:-3))+'. Take the smaller count.'];
      case 9:return ['Three trades gross +₹'+(k+3)+', −₹'+k+' and ₹0. Friction is ₹'+(yes?1:2)+' per trade. What is net expectancy?',yes?'₹0':'−₹1',yes?'−₹1':'₹0','The gross total is ₹3. Subtract all three costs, then divide by three trades.'];
      case 10:return ['A paper rule needs a crossing from at or below ₹100 to above ₹100. Closes were ₹'+(yes?99:101)+' then ₹103. The following session fell sharply. What matched the original rule?',yes?'Plan the trade':'Pass',yes?'Pass':'Plan the trade','The first close was '+(yes?'below':'already above')+' ₹100. Only the two known closes count.'];
    }
  }
  const section=element('div',undefined,'card');section.id='transfer';
  by('restart').parentElement.after(section);
  const directions=element('p','Four questions. You can change an answer to explore the feedback. Only your first answer to each question counts toward progress.','small');
  directions.style.marginTop='14px';
  by('questions').before(directions);
  by('restart').textContent='Restart all four';
  by('score').before(element('span','Current answers · Questions 1–3','small'));
  const restart=by('restart');
  let first=[];
  function draw(){
    first=[];section.replaceChildren();
    const [question,correct,other,why,chart]=newCase();
    const choices=element('div',undefined,'row'),feedback=element('p',undefined,'explain'),score=element('p','Complete the three questions above and this case. Your first answer on each counts.','small');
    score.id='skillScore';score.setAttribute('role','status');feedback.setAttribute('role','status');
    for(const value of Math.random()<.5?[correct,other]:[other,correct]){
      const b=element('button',value);
      b.onclick=()=>{
        for(const btn of choices.children)btn.setAttribute('aria-pressed',String(btn===b));
        feedback.textContent=(value===correct?'Correct. ':'Look again. ')+why;
        mark(3,value===correct);
      };choices.append(b);
    }
    const link=element('a','View progress →');link.href='index.html#progress';

    const row=element('div',undefined,'row');row.append(restart,link);
    section.append(element('div','Question 4 of 4 · Apply it','tag'),element('p',question));
    if(chart){
      const [open,high,low,close,level]=chart;
      const figure=element('div');
      const y=v=>138-(v-low)*14;
      figure.setAttribute('role','img');
      figure.setAttribute('aria-label','Red candle from ₹'+open+' to ₹'+close+' with a dashed line at ₹'+level+'. High ₹'+high+', low ₹'+low+'.');
      figure.innerHTML='<svg class="plot" style="max-width:320px;margin:auto" viewBox="0 0 300 166">'+
        line(32,y(level),228,y(level),ink,1.5,'4 4')+label(236,y(level)+4,'₹'+level,ink,'start',14)+
        stick(148,y,open,high,low,close,34)+label(120,y(open)+5,'Open ₹'+open,ink,'end',13)+
        label(120,y(close)+5,'Close ₹'+close,ink,'end',13)+'</svg>';
      section.append(figure);
    }
    section.append(choices,feedback,score,row);
  }
  function mark(i,success){
    if(i<0||first[i]!==undefined)return;
    first[i]=success;
    const count=first.filter(v=>v!==undefined).length,hits=first.filter(Boolean).length;
    by('skillScore').textContent='First answers · '+count+' of 4 attempted · '+hits+' correct.';
    if(count<4)by('skillScore').textContent+=' Still open · '+[0,1,2,3].filter(j=>first[j]===undefined).map(j=>'Q'+(j+1)).join(', ')+'.';
    if(count===4){
      const misses=first.map((ok,j)=>ok?'':'Q'+(j+1)).filter(Boolean);
      const ok=record({id:chapter,correct:hits,total:4});
      by('skillScore').textContent+=' '+(hits===4?'All four correct. Try an unfamiliar chart.':'Review '+misses.join(', ')+' before retrying.')+(ok?' Latest attempt saved in this browser.':' Storage unavailable.');
    }
  }
  by('questions').addEventListener('click',e=>{
    const box=e.target.closest('.check');
    if(box&&e.target.closest('button'))mark([...by('questions').children].indexOf(box),box.lastElementChild.textContent.startsWith('Correct.'));
  });
  by('restart').addEventListener('click',draw);draw();
})();
