// Integer cents or paise throughout. A bar stores [date, open, high, low, close, volume].
(() => {
  const high = a => Math.max(...a.map(b => b[2]));
  const low = a => Math.min(...a.map(b => b[3]));
  const names = ['Wait', 'Range long', 'Range short', 'Pullback long', 'Pullback short', 'Breakout long', 'Breakout short'];
  function read(rows, i) {
    const prior = rows.slice(i-12,i), early = prior.slice(0,6), late = prior.slice(6);
    const [,o,h,l,c,v] = rows[i], top = high(prior), floor = low(prior);
    const avg = prior.reduce((a,b)=>a+b[5],0)/12;
    const trend = high(late)>high(early) && low(late)>low(early) ? 1 :
      high(late)<high(early) && low(late)<low(early) ? -1 : 0;
    const dir = Math.sign(c-o), span = top-floor, width = Math.floor(span/5);
    const volume = v>avg, outside = c>top ? 1 : c<floor ? -1 : 0;
    const level = dir>0 ? floor+width : top-width;
    const swing = dir>0 ? low(late) : high(late);
    const wick = dir>0 ? o-l : h-o;
    const strong = dir!==0 && (dir>0 ? h-c : c-l)*3<=h-l;
    const reversal = strong && (wick>=Math.abs(c-o) ||
      (dir*(rows[i-1][4]-rows[i-1][1])<0 && dir*(o-rows[i-1][4])<=0 && dir*(c-rows[i-1][1])>=0));
    const atEdge = dir>0 ? l<=level && c>level : h>=level && c<level;
    const pullback = dir>0 ? l<=swing+width && l>=low(early) && c>swing && c<top :
      h>=swing-width && h<=high(early) && c<swing && c>floor;
    const breakout = outside!==0 && outside===dir && volume;
    const kind = breakout ? 3 : outside || !reversal ? 0 :
      trend===0 && atEdge ? 1 : trend===dir && pullback ? 2 : 0;
    const entry = dir>0?h+1:l-1, stop = breakout ? (dir>0?top-1:floor+1) : (dir>0?l-1:h+1);
    const risk = Math.abs(entry-stop), target = breakout ? entry+2*dir*risk : (dir>0?top:floor);
    const reward = dir*(target-entry), ratio = reward/risk;
    const qualifies = (kind===3 || (kind===2 && 2*reward>=3*risk) || (kind===1 && reward>2*risk)) && target>0 && stop>0;
    const id = qualifies ? kind*2-(dir>0?1:0) : 0;
    return {i,trend,dir,avg,volume,outside,top,floor,level,width,swing,wick,strong,reversal,atEdge,pullback,kind,entry,stop,risk,target,ratio,id};
  }
  function size(plan,cash,budget,cost) {
    if(!plan.id)return 0;
    return Math.max(0,Math.min(Math.floor(cash/plan.entry),Math.floor(budget/(plan.risk+cost))));
  }
  // Entry order expires after one session. Daily candles cannot resolve intraday order.
  function simulate(rows,plan,qty,cost,days) {
    const {i,entry,dir,target,kind}=plan;
    if(!qty || !plan.id)return {note:'No position.',net:0,filled:false};
    const [,open,hi,lo]=rows[i+1];
    if((open-entry)*dir>0)return {note:'Skipped. The opening price crossed the entry limit.',net:0,filled:false};
    if(dir>0 ? hi<entry : lo>entry)return {note:'Expired. Price never reached the entry that day.',net:0,filled:false};
    let left=qty,stop=plan.stop,net=0,log=[],partial=false,uncertain=false;
    function sell(n,px,why,d){
      net+=n*((px-entry)*dir-cost);
      left-=n;
      log.push({n,px,why,d});
    }
    for(let d=1;d<=days&&left>0;d++){
      const [,o,h,l,c]=rows[i+d];
      const through = d>1 && dir*(o-stop)<=0, hit = dir>0 ? l<=stop : h>=stop;
      const win = !partial && (dir>0 ? h>=target : l<=target);
      const atOpen = d>1 && win && dir*(o-target)>=0;
      function take(){
        const n=kind===2&&qty>1?Math.ceil(qty/2):qty;
        sell(n,target,n===qty?'Target':'Partial',d); partial=true;
      }
      if(atOpen)take();
      if(!left)break;
      if(hit){
        uncertain=(d===1&&o!==entry)||(win&&!atOpen&&!through);
        sell(left,through?o:stop,through?'Gap exit':'Stop',d);break;
      }
      if(win&&!atOpen)take();
      if(!left)break;
      if(partial && d>=3){
        const [a,b,e]=rows.slice(i+d-2,i+d+1);
        if(dir>0 && b[3]<Math.min(a[3],e[3]))stop=Math.max(stop,b[3]-1);
        if(dir<0 && b[2]>Math.max(a[2],e[2]))stop=Math.min(stop,b[2]+1);
      }
      if(d===5)sell(left,c,'Time exit',d);
    }
    return {filled:true,net,log,left,stop,uncertain};
  }
  window.priceRules={read,simulate,size,names};
})();
