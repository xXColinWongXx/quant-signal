(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let frame = 0;
  let time = 0;
  let last = 0;
  const canvases = [...document.querySelectorAll('canvas[data-art]')].map(canvas => ({ canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, visible: false }));
  function stroke(ctx, points, color, width = 1) {
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function draw(item) {
    const { ctx:c, w, h, canvas } = item;
    if (!c || !w) return;
    c.clearRect(0,0,w,h);
    if (canvas.dataset.art === 'terrain') {
      const cx = w*.82, cy = h*.54;
      for (let j=0;j<65;j++) {
        const points=[];
        for (let k=0;k<=200;k++) {
          const a=k/200*Math.PI*2;
          const r=(35+j*5.6)*(1+.12*Math.sin(a*3+time*.1)+.07*Math.cos(a*5-time*.08));
          points.push([cx+Math.cos(a)*r*1.07,cy+Math.sin(a)*r*.66+Math.sin(a*2+j*.05)*36]);
        }
        stroke(c,points,j%7===0?'#506d4c88':'#506d4c42',j%7===0?1:.65);
      }
      c.beginPath();c.arc(cx,cy,4,0,7);c.fillStyle='#b94e30';c.fill();
    } else if (canvas.dataset.art === 'atlas') {
      const cx=w*.79, cy=h*.47,r=Math.min(w*.31,h*.48);
      c.save();c.translate(cx,cy);c.rotate(-.4);
      for(let j=0;j<20;j++){c.beginPath();c.ellipse(0,0,r*(.15+j*.045),r*(.12+j*.033),j*.025,0,7);c.strokeStyle=j%4===0?'#b8d1ff45':'#b8d1ff1c';c.lineWidth=.65;c.stroke()}
      for(let j=0;j<130;j++){
        const a=j*2.399+time*.02, radius=r*Math.sqrt(j/130),x=Math.cos(a)*radius,y=Math.sin(a)*radius*.77;
        c.beginPath();c.arc(x,y,j%23===0?3:1,0,7);c.fillStyle=j%23===0?'#dae8ff':'#97b4de80';c.shadowColor='#b2d0ff';c.shadowBlur=j%23===0?18:0;c.fill();c.shadowBlur=0;
        if(j%23===0){c.beginPath();c.arc(x,y,12+Math.sin(time+j)*2,0,7);c.strokeStyle='#a4c2f147';c.stroke()}
      }
      c.restore();
      for(let j=0;j<50;j++){c.fillStyle='#a5bfdf44';c.fillRect(j*173.7%w,j*97.3%h,1,1)}
    } else {
      const cx=w*.76,cy=h*.68,r=Math.min(w*.24,h*.36);
      c.save();c.translate(cx,cy);c.rotate(-.35);
      for(let j=0;j<60;j++){
        const points=[];
        for(let k=0;k<=160;k++){
          const a=k/160*Math.PI*2,rr=r*(.4+j*.012)*(1+.14*Math.sin(a*3+time*.13+j*.03));
          points.push([Math.cos(a)*rr*1.45,Math.sin(a)*rr*.69]);
        }
        stroke(c,points,'#532c2170',.9);
      }
      c.restore();
    }
  }
  function tick(stamp) {
    if(stamp-last>40){time+=.04;canvases.filter(item=>item.visible).forEach(draw);last=stamp;}
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);canvases.forEach(draw);
    if(!paused&&!reduced.matches&&!document.hidden&&canvases.some(item=>item.visible))frame=requestAnimationFrame(tick);
  }
  const resize=new ResizeObserver(entries=>entries.forEach(entry=>{
    const item=canvases.find(item=>item.canvas===entry.target);if(!item||!item.ctx)return;
    item.w=item.canvas.clientWidth;item.h=item.canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    item.canvas.width=item.w*dpr;item.canvas.height=item.h*dpr;
    item.ctx.setTransform(dpr,0,0,dpr,0,0);draw(item);
  }));
  const visible=new IntersectionObserver(entries=>{entries.forEach(entry=>{const item=canvases.find(item=>item.canvas===entry.target);if(item)item.visible=entry.isIntersecting;});sync();});
  canvases.forEach(item=>{resize.observe(item.canvas);visible.observe(item.canvas);});
  const reveals=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('shown');reveals.unobserve(entry.target);}}),{threshold:.12});
  document.documentElement.classList.add('js-motion');
  document.querySelectorAll('.reveal').forEach(el=>reveals.observe(el));
  document.getElementById('pause').addEventListener('click',event=>{
    paused=!paused;document.body.classList.toggle('paused',paused);
    event.currentTarget.setAttribute('aria-pressed',String(paused));event.currentTarget.textContent=paused?'▷ Resume motion':'Ⅱ Pause motion';sync();
  });
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);

  // Synthetic demonstration: paired values sum to 100M, giving a 50M prior average.
  const volumes=[40,60,48,52,35,65,42,58,45,55,38,62,47,53,43,57,46,54,41,59];
  const bars=document.getElementById('volume-bars');
  volumes.forEach(value=>{const bar=document.createElement('div');bar.className='bar';bar.style.height=`${value/200*100}%`;bar.setAttribute('aria-hidden','true');bars.append(bar);});
  const currentBar=document.createElement('div');currentBar.className='bar current';currentBar.setAttribute('aria-hidden','true');bars.append(currentBar);
  const volumeSlider=document.getElementById('volume-slider');
  function updateVolume(){
    const current=Number(volumeSlider.value),ratio=current/50;
    currentBar.style.height=`${current/200*100}%`;
    document.getElementById('field-ratio').innerHTML=`${ratio.toFixed(1)}<span>×</span>`;
    document.getElementById('volume-output').value=`${current}M shares`;
    document.getElementById('volume-formula').textContent=`${current}M ÷ 50M = ${ratio.toFixed(1)}×`;
    document.getElementById('volume-reading').textContent=ratio===1?'Equal to the prior average':ratio>1?'Above the prior average':'Below the prior average';
    bars.setAttribute('aria-label',`Twenty synthetic prior session volumes averaging 50 million shares. Current example ${current} million shares, ${ratio.toFixed(1)} times the average.`);
  }
  volumeSlider.addEventListener('input',updateVolume);updateVolume();

  const stocks=[
    {symbol:'NVDA',name:'NVIDIA',ret:3.2,volume:2.4},
    {symbol:'AAPL',name:'Apple',ret:-2.1,volume:1.6},
    {symbol:'MSFT',name:'Microsoft',ret:1.4,volume:1.2},
    {symbol:'AMD',name:'Advanced Micro Devices',ret:5.1,volume:3.1},
    {symbol:'JPM',name:'JPMorgan Chase',ret:-1.3,volume:2.2},
    {symbol:'KO',name:'Coca-Cola',ret:.3,volume:.8},
  ];
  const signed=value=>`${value>=0?'+':''}${value.toFixed(1)}%`;
  const plot=document.getElementById('scatter-plot');
  function selectStock(stock){
    plot.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.symbol===stock.symbol)));
    document.getElementById('selected-symbol').innerHTML=`${stock.symbol} <span>↗</span>`;
    document.getElementById('selected-name').textContent=`${stock.name} · illustrative example`;
    document.getElementById('selected-return').textContent=signed(stock.ret);
    document.getElementById('selected-volume').textContent=`${stock.volume.toFixed(1)}×`;
    document.getElementById('selected-context').textContent=`Volume is ${stock.volume.toFixed(1)} times the prior 20-session average. That measures participation, not who is buying.`;
    document.getElementById('selected-link').href=`/stocks/${stock.symbol}`;
  }
  stocks.forEach(stock=>{
    const button=document.createElement('button');button.type='button';button.className='point';button.dataset.symbol=stock.symbol;
    button.style.left=`${(stock.ret+6)/12*100}%`;button.style.bottom=`${stock.volume/4*100}%`;
    button.setAttribute('aria-label',`${stock.symbol}: ${signed(stock.ret)} daily return, ${stock.volume.toFixed(1)} times relative volume`);
    button.innerHTML=`<span>${stock.symbol}</span>`;button.addEventListener('click',()=>selectStock(stock));plot.append(button);
  });selectStock(stocks[0]);
  function updateScreen(){
    const threshold=Number(document.getElementById('threshold').value)/10;
    const positive=document.getElementById('positive-only').checked;
    const matches=stocks.filter(stock=>stock.volume>=threshold&&(!positive||stock.ret>0)).sort((a,b)=>b.volume-a.volume);
    document.getElementById('threshold-text').textContent=`${threshold.toFixed(1)}×`;
    document.getElementById('threshold-output').value=`${threshold.toFixed(1)}×`;
    document.getElementById('match-count').textContent=`${matches.length} of 6 sample names match`;
    const rows=document.getElementById('screen-results');rows.replaceChildren();
    matches.forEach(stock=>{
      const row=document.createElement('tr');
      row.innerHTML=`<td>${stock.symbol}</td><td>${signed(stock.ret)}</td><td>${stock.volume.toFixed(1)}×</td><td><a href="/stocks/${stock.symbol}" aria-label="Open actual ${stock.symbol} stock analysis">↗</a></td>`;
      rows.append(row);
    });
    document.getElementById('empty').hidden=matches.length>0;
  }
  document.getElementById('threshold').addEventListener('input',updateScreen);
  document.getElementById('positive-only').addEventListener('change',updateScreen);updateScreen();sync();
})();
