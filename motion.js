(() => {
  const hero = $('.hero');
  const images = $('#full');


  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        entrances.unobserve(entry.target);
      }
    }
  });
  document.querySelectorAll('.motion-stage header,.intro').forEach(el => entrances.observe(el));

  // Keep the previous decoded image visible until the next one has loaded.
  let last = '', transition;
  function clearSlide() {
    transition?.remove();
    transition = null;
    images.getAnimations().forEach(effect => effect.cancel());
  }
  images.addEventListener('load', () => {
    clearSlide();
    if (!viewer.open) return;
    const previous = last;
    last = images.src;
    if (!previous || previous === last || reducedMotion.matches || stage.classList.contains('zoomed')) return;
    const direction = Number(images.dataset.direction) || 1;
    const ghost = new Image();
    transition = ghost;
    ghost.alt = '';
    ghost.src = previous;
    ghost.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#080808;pointer-events:none';
    stage.style.position = 'relative';
    stage.append(ghost);
    const timing = {duration:390,easing:'cubic-bezier(.25,.65,.3,1)'};
    const fade = ghost.animate([{opacity:1},{opacity:0,transform:'translateX('+(-direction*5)+'%)'}],{...timing,fill:'forwards'});
    images.animate([{transform:'translateX('+(direction*7)+'%) scale(.985)'},{transform:'none'}],timing);
    fade.onfinish = () => ghost.remove();
  });
  images.addEventListener('click', clearSlide);
  viewer.addEventListener('close', () => { last = ''; clearSlide(); });

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  hero.append(canvas);
  const ctx = canvas.getContext('2d');
  const random = Math.random;
  const flecks = Array.from({length:110}, () => ({
    x:random(),y:random(),size:.45 + random()**3 * 2.6,depth:.3 + random()*.7,phase:random()*6.28
  }));
  let w,h,frame,visible=true,lastTime=0;

  let targetX=0,targetY=0,x=0,y=0;
  function resize() {
    const dpr = Math.min(devicePixelRatio,1.6);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w*dpr;
    canvas.height = h*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  new ResizeObserver(resize).observe(hero);
  resize();
  hero.addEventListener('pointermove',e => {
    targetX = e.clientX/w-.5;
    targetY = (e.clientY + scrollY)/h-.5;
  });
  hero.addEventListener('pointerleave',() => {targetX=targetY=0;});

  function paint(time) {
    x += (targetX-x)*.08;
    y += (targetY-y)*.08;
    const mobile = w <= 760;
    const focus = mobile ? .48 : 1;
    const bloom = .25+.2*Math.sin(time*.7);
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    const sx = w*(mobile ? .81 : .91)+x*33, sy = h*(mobile ? .28 : .34)+y*23;
    const radius = Math.min(w,h)*(.34+.32*bloom+.04*Math.sin(time));
    const sun = ctx.createRadialGradient(sx,sy,0,sx,sy,radius);
    sun.addColorStop(0,'rgba(255,198,85,'+(.13+bloom*.27)+')');
    sun.addColorStop(.48,'rgba(242,147,38,.055)');
    sun.addColorStop(1,'rgba(210,118,12,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<(mobile ? 68 : 110);i++) {
      const p = flecks[i];
      const px = p.x*w + (Math.sin(time*.53+p.phase)*24+x*62)*p.depth;
      const py = (p.y*h + h - time*16*p.depth%h)%h + (y*42-scrollY*.16)*p.depth;
      if (py > h*focus || py < 0) continue;
      const nx = px/w, ny = py/h;
      if (nx > (mobile ? .25 : .44) && nx < (mobile ? .7 : .67) && ny < .39) continue;
      const light = .5+.5*Math.sin(time*1.9+p.phase);
      const r = p.size*(.8+bloom*.9);
      ctx.globalAlpha = (.14+.65*light)*Math.min(1,(h*focus-py)/65,py/60);
      ctx.fillStyle = '#ffcd78';
      ctx.beginPath();
      ctx.arc(px,py,r,0,Math.PI*2);
      ctx.fill();
      if (r>1.5) {
        ctx.globalAlpha *= .13;
        ctx.beginPath();
        ctx.arc(px,py,r*3,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }

  function tick(now) {
    frame=0;
    if (document.hidden || reducedMotion.matches) return;
    const onCover = visible && !viewer.open;
    if (!onCover) return;
    if (now-lastTime >= 12) {
      lastTime=now;
      paint(now/1000);
    }
    frame=requestAnimationFrame(tick);
  }
  function wake() {
    if (reducedMotion.matches) ctx.clearRect(0,0,w,h);
    if (!frame) frame=requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(hero);
  viewer.addEventListener('close',wake);
  reducedMotion.addEventListener('change',wake);
  document.addEventListener('visibilitychange',wake);
  wake();
})();
