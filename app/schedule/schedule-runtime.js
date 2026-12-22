export function mountSchedule(root, onDaySelected) {
  const dates=Array.from(root.querySelectorAll('.street section > button')),statusLine=root.querySelector('.street > p'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
  dates.forEach((btn,index)=>{
  btn.onclick=()=>{
   dates.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   statusLine.setAttribute('aria-label',btn.getAttribute('aria-label')+', event programme');
   onDaySelected(index);
   if(!reduce.matches&&statusLine.animate)statusLine.animate([{opacity:.3,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:340});
  };
  btn.onkeydown=e=>{
   const delta={ArrowDown:1,ArrowUp:-1,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(delta){e.preventDefault();const next=dates[(index+delta+4)%4];next.focus();next.click()}
  };
  });
  if(!reduce.matches&&statusLine.animate)dates.forEach((b,i)=>b.animate([{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:420,delay:80*i,fill:'backwards'}));
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  let rain=[],last=0,frame;
  function reset(){
   cancelAnimationFrame(frame);
   const w=canvas.width=innerWidth,h=canvas.height=innerHeight;
   rain=Array.from({length:Math.min(150,Math.round(w*h/7800))},()=>({x:Math.random()*w,y:Math.random()*h,s:300+Math.random()*400}));
   if(ctx&&!reduce.matches&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function draw(t){
   const dt=Math.min(.05,(t-last)/1000),w=canvas.width,h=canvas.height;last=t;
   ctx.clearRect(0,0,w,h);ctx.strokeStyle='rgba(225,235,255,.23)';ctx.lineWidth=.85;ctx.beginPath();
   for(const r of rain){
   r.y+=dt*r.s;r.x-=dt*r.s*.12;
   if(r.y>h+20){r.y=-18;r.x=Math.random()*w}if(r.x<0)r.x+=w;
   if(w/h<=1.1 ? (r.y>h*.15 && r.y<h*.61) : (r.y>h*.28 && r.y<h*.91 && r.x<w*.63))continue;
   ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-1.5,r.y+r.s*.022)
   }ctx.stroke();frame=requestAnimationFrame(draw)
  }
  document.addEventListener('visibilitychange',reset);addEventListener('resize',reset);reduce.addEventListener('change',reset);reset();
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',reset);
    window.removeEventListener('resize',reset);
    reduce.removeEventListener('change',reset);
    dates.forEach(btn => { btn.onclick = null; btn.onkeydown = null; });
  };
}
