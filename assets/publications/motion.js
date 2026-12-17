// Animated schematics, with static covers for reduced motion and loading.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const width = 720, height = 480, tau = 2 * Math.PI;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const samples = new Image();
  function layer() {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c.getContext('2d');
  }
  function dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  }
  function line(ctx, x, y, u, v, color, weight) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(u,v);
    ctx.stroke();
  }
  function arrow(ctx, x, y, u, v, color, weight) {
    line(ctx, x, y, u, v, color, weight);
    const angle = Math.atan2(v-y,u-x);
    for (const sign of [-1, 1]) {
      const a = angle + sign*.59;
      line(ctx, u, v, u-16*Math.cos(a), v-16*Math.sin(a), color, weight);
    }
  }
  // Seed the stipple and trajectories so the still and loop have the same geometry.
  let seed = 123;
  function rand() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function normal() { return Math.sqrt(-2*Math.log(1-rand()))*Math.cos(tau*rand()); }
  function paper(ctx, color) {
    seed=123;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    for (let i=0; i<48000; i++) {
      ctx.fillStyle = i%2 ? '#2505590b' : '#ffffff38';
      ctx.fillRect(rand()*width, rand()*height, 1.6, 1.6);
    }
    ctx.lineCap = 'round';
  }

  // Adapted from Zhang et al., JIVE, Fig. 1 (CC BY 4.0).
  // https://arxiv.org/html/2609.33906v1#S1.F1 — original sample crops
  // https://creativecommons.org/licenses/by/4.0/
  function jive() {
    const base = layer();
    paper(base, '#eee1fc');
    const purple = '#512598', orange = '#ec481a';
    // Each endpoint stores its position and the source rectangle in Figure 1.
    const ends = [
      [424,86,1336,146,95], [605,106,1655,132,111],
      [522,240,1428,265,148],
      [421,394,1211,451,114], [602,371,1554,461,111]
    ];
    for (let i=0; i<9800; i++) {
      const r=Math.sqrt(rand()), a=tau*rand();
      const x=532+145*r*Math.cos(a)+normal()*17;
      const y=240+209*r*Math.sin(a)+normal()*15;
      base.fillStyle = '#6025aa57';
      base.fillRect(x,y,2.7,2.7);
    }
    // A common noise seed reaches x_t. Dashed continuation = original endpoint.
    const waist = 218;
    for (let i=0; i<3000; i++) {
      const x=87+normal()*32, y=240+normal()*40;
      base.fillStyle='#6433a994';
      base.fillRect(x,y,2.5,2.5);
    }
    for (let i=-18;i<=18;i++) {
      base.beginPath();
      base.moveTo(81,240+i*3);
      base.bezierCurveTo(133,240+i*3,152,240,waist,240);
      base.bezierCurveTo(295,240,424,240+i*10,534,240+i*10);
      base.strokeStyle='#6433a936';
      base.lineWidth=1.7;
      base.stroke();
    }
    function path(i,u) {
      const [x,y]=ends[i];
      return [waist+(x-waist)*u,240+(y-240)*(.55*u+.45*u*u*(3-2*u))];
    }
    for (let i=0;i<ends.length;i++) {
      base.setLineDash(i===2?[11,10]:[]);
      base.beginPath();
      for (let k=0;k<=50;k++) base.lineTo(...path(i,k/50));
      base.strokeStyle=purple;
      base.lineWidth=i===2?4:3;
      base.stroke();
    }
    base.fillStyle=purple;
    base.font='italic 48px Georgia,serif';
    base.fillText('δv',174,129);
    const dust=Array.from({length:330},()=>[rand(),normal()*4,rand()*2+1]);
    return (ctx,t) => {
      ctx.drawImage(base.canvas,0,0);
      const pulse = .5-.5*Math.cos(tau*t*2);
      for (const [start,offset,size] of dust) {
        const u=(start+2*t)%1;
        const x=80+460*u, k=(x-waist)/320;
        dot(ctx,x,240+offset*(k<0?-k*3:k*k*9),size,'#63299dab');
      }
      // A small velocity perturbation along a leading right singular direction.
      for (const sign of [-1,1]) {
        arrow(ctx,waist,240,waist+sign*16,240+sign*(68+13*pulse),orange,6);
      }
      dot(ctx,waist,240,13,'#fff');
      dot(ctx,waist,240,9,purple);
      const q=(2*t)%1;
      if (q<.32) {
        dot(ctx,80+138*q/.32,240,10,orange);
      }
      ends.forEach(([x,y,sx,sy,side],i)=>{
        const original = i===2;
        const v=Math.max(0,Math.min(1,(q-.32)/.55));
        const hit=Math.sin(v*Math.PI);
        if (v>0 && v<1) {
          dot(ctx,...path(i,v),6+5*hit,original?purple:orange);
        }
        const r=(original?65:54)+4*Math.exp(-(((q-.86)/.065)**2));
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x-r,y-r,2*r,2*r,17);
        ctx.clip();
        ctx.drawImage(samples,sx,sy,side,side,x-r,y-r,2*r,2*r);
        ctx.restore();
        ctx.strokeStyle=original?purple:'#ffffff';
        ctx.lineWidth=5;
        ctx.stroke();
      });
    };
  }

  // A visual metaphor for SMF's stability penalty. The highlighted pair
  // travels together without drifting apart or collapsing into a single point.
  function flow() {
    const base=layer();
    paper(base,'#e2f3fc');
    const streams=[
      {side:-1, ink:'#244ed2', core:'#102c99'},
      {side: 1, ink:'#009e9f', core:'#00696e'}
    ];
    function path(u,side,offset=0) {
      const middle=239+102*Math.cos(Math.PI*(1.36*u-.18))+10*Math.sin(tau*(2.1*u-.14));
      const gap=76-44*u*u*(3-2*u);
      const spread=16+57*(1-u)**3+16*Math.cos(tau*u-.4)**2;
      return middle+side*gap+offset*spread;
    }
    for (const {side,ink} of streams) {
      // Fine strands and loose pigment give each current a soft edge.
      for (let i=0;i<120;i++) {
        const offset=normal()*.68, phase=rand()*tau;
        base.beginPath();
        for (let k=0;k<=120;k++) {
          const u=k/120;
          base.lineTo(width*u,path(u,side,offset+.18*Math.sin(phase+tau*u)));
        }
        base.lineWidth=1+rand()*1.7;
        base.strokeStyle=ink+'32';
        base.stroke();
      }
      base.fillStyle=ink+'45';
      for (let i=0;i<6600;i++) {
        const u=rand(), size=.8+rand()*2;
        base.fillRect(width*u,path(u,side,normal()*(.76+rand())),size,size);
      }
    }
    const flecks=Array.from({length:190},()=>[rand(),normal(),1+rand()*2.2]);
    const period=width+44, wake=220;
    return (ctx,t)=>{
      ctx.drawImage(base.canvas,0,0);
      const q=(2*t+.5)%1;
      for (const {side,ink,core} of streams) {
        // Let the lighter filaments ripple through the fixed ink.
        ctx.strokeStyle='#ffffff58';
        ctx.lineWidth=2;
        ctx.beginPath();
        for (let i=-5;i<=5;i++) {
          for (let k=0;k<=80;k++) {
            const u=k/80;
            const offset=.24*i+.28*Math.sin(tau*(1.6*u-q)+i*.5);
            const y=path(u,side,side*offset);
            if (k===0) ctx.moveTo(0,y);
            else ctx.lineTo(width*u,y);
          }
        }
        ctx.stroke();
        for (const [start,offset,r] of flecks) {
          const u=(start+q+.04*Math.sin(tau*q+offset)+1)%1;
          dot(ctx,width*u,path(u,side,side*offset),r,r<2.3?core+'99':'#ffffffc4');
        }
        // Let the previous pair's wakes clear the right edge as the loop restarts.
        for (const x of [q*period-22,(q+1)*period-22]) {
          if (x>width+wake) continue;
          const y=path(x/width,side);
          const tail=ctx.createLinearGradient(x-wake,0,x,0);
          tail.addColorStop(0,ink+'00');
          tail.addColorStop(1,core);
          ctx.fillStyle=tail;
          ctx.beginPath();
          for (const sign of [-1,1]) {
            for (let i=0;i<=36;i++) {
              const v=sign<0?i/36:1-i/36;
              const px=x-wake*(1-v);
              ctx.lineTo(px,path(px/width,side)+sign*12*v*v);
            }
          }
          ctx.fill();
          dot(ctx,x,y,20,'#fff');
          dot(ctx,x,y,15,core);
        }
      }
    };
  }

  // IDC: synthetic feature maps and a tissue-inspired illustration.
  function pyramid() {
    const base=layer();
    paper(base,'#f8e7ec');
    const levels=[
      {x:175,y:82,r:101,color:'#59309b'},
      {x:175,y:205,r:126,color:'#aa2763'},
      {x:175,y:354,r:149,color:'#d45138'}
    ];
    // The same spatial signal at three resolutions, with successively finer detail.
    const size=160;
    const bands=Array.from({length:3},(_,level)=> {
      const n=6*(2**level);
      const field=Array.from({length:(n+1)**2},()=>rand());
      return (x,y)=>{
        const u=n*x, v=n*y, i=Math.floor(u), j=Math.floor(v), k=j*(n+1)+i;
        const a=u-i, b=v-j;
        return (field[k]*(1-a)+field[k+1]*a)*(1-b)+(field[k+n+1]*(1-a)+field[k+n+2]*a)*b;
      };
    });
    // Three frequency bands of the same synthetic feature field and its fusion.
    const palettes=[
      ['#291974','#7753c0','#c4a2fd','#fff2ff'],
      ['#571059','#ba366f','#ff91b4','#fff0ec'],
      ['#9d2347','#e35748','#ffa374','#fff1cd'],
      ['#501b75','#b056a2','#f4a9c9','#ffe5ec']
    ];
    function texture(palette,level) {
      const c=document.createElement('canvas');
      c.width=c.height=size;
      const tex=c.getContext('2d'), data=tex.createImageData(size,size);
      const colors=palette.map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)));
      for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
        const x=i/size, y=j/size;
        const coarse=bands[0](x,y);
        const mid=.46*coarse+.54*bands[1](x,y);
        const fine=.43*mid+.57*bands[2](x,y);
        const v=[coarse,mid,fine,(coarse+mid+fine)/3][level];
        const a=Math.max(0,Math.min(2.999,1.5+5.1*(v-.5)));
        const index=(j*size+i)*4, lo=Math.floor(a);
        for(let k=0;k<3;k++)
          data.data[index+k]=colors[lo][k]*(1+lo-a)+colors[lo+1][k]*(a-lo);
        data.data[index+3]=255;
      }
      tex.putImageData(data,0,0);
      return c;
    }
    const maps=palettes.map(texture);
    // Draw the nuclei in screen space to keep them legible on the tilted tile.
    function cells(r,h) {
      const nuclei=[];
      for (let i=0;i<600;i++) {
        const x=(2*rand()-1)*r, y=(2*rand()-1)*h, a=5+rand()*6;
        if (Math.abs(x)/r+Math.abs(y)/h>1.12) continue;
        if (nuclei.some(n=>Math.hypot(x-n.x,y-n.y)<.94*(a+n.a))) continue;
        nuclei.push({x,y,a});
      }
      for (const {x,y,a} of nuclei) {
        base.save();
        base.translate(x,y);
        base.rotate(rand()*Math.PI);
        base.scale(1,.62+rand()*.36);
        dot(base,0,0,a+3,'#ffe1f374');
        const stain=base.createRadialGradient(-a*.3,0,0,0,0,a);
        stain.addColorStop(0,rand()<.5?'#290b52':'#853d9c');
        stain.addColorStop(.78,rand()<.7?'#50116f':'#782e89');
        stain.addColorStop(1,'#8e398dbc');
        dot(base,0,0,a,stain);
        for (let j=0;j<6;j++) {
          dot(base,(rand()-.5)*a,(rand()-.5)*a,1+rand(),j%2?'#f5b4f14d':'#2f095786');
        }
        base.restore();
      }
    }
    function plane(x,y,r,index) {
      base.save();
      base.translate(x,y);
      const h=.46*r;
      base.beginPath();
      base.moveTo(-r,0);base.lineTo(0,h);base.lineTo(r,0);
      base.lineTo(r,9);base.lineTo(0,h+9);base.lineTo(-r,9);
      base.fillStyle=palettes[index][0];
      base.fill();
      base.save();
      base.transform(r,h,-r,h,0,0);
      base.drawImage(maps[index],-.5,-.5,1,1);
      base.restore();
      if (index===3) {
        base.save();
        base.beginPath();
        base.moveTo(-r,0);base.lineTo(0,h);base.lineTo(r,0);base.lineTo(0,-h);
        base.clip();
        cells(r,h);
        base.restore();
      }
      base.transform(r,h,-r,h,0,0);
      base.lineWidth=4/r;
      base.strokeStyle='#fffaf7';
      base.strokeRect(-.5,-.5,1,1);
      base.restore();
    }
    const targetX=401,targetY=228;
    // Cubic connectors share a tangent where the features merge.
    function path(level,t){
      const s=1-t, start=level.x+level.r;
      return [start*s**3+3*(start+70)*t*s*s+3*(targetX-65)*t*t*s+targetX*t**3,
        level.y+(targetY-level.y)*t*t*(3-2*t)];
    }
    levels.forEach((l,i)=>{
      plane(l.x,l.y,l.r,i);
      base.beginPath();
      for(let j=0;j<=30;j++)base.lineTo(...path(l,j/30));
      base.lineWidth=5;
      base.strokeStyle=l.color;
      base.stroke();
    });
    const radius=145, center=targetX+radius;
    plane(center,targetY,radius,3);
    const sweep=base.createLinearGradient(-65,0,65,0);
    sweep.addColorStop(0,'#ffecff00');
    sweep.addColorStop(.5,'#ffecff73');
    sweep.addColorStop(1,'#ffecff00');
    return (ctx,t)=>{
      ctx.drawImage(base.canvas,0,0);
      const phase=t*2%1;
      if(phase<.62) {
        for(const l of levels) {
          const [x,y]=path(l,phase/.62);
          dot(ctx,x,y,15,'#fff');
          dot(ctx,x,y,10,l.color);
        }
      } else {
        // The three signals arrive together and light up the fused map.
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(targetX,targetY);ctx.lineTo(center,targetY-radius*.46);
        ctx.lineTo(center+radius,targetY);ctx.lineTo(center,targetY+radius*.46);
        ctx.closePath();
        ctx.clip();
        ctx.translate(targetX-65+(2*radius+130)*(phase-.62)/.38,0);
        ctx.fillStyle=sweep;
        ctx.fillRect(-65,0,130,height);
        ctx.restore();
      }
    };
  }

  const drawings={jive,flow,pyramid};
  const scenes = new Map();
  let frame=0, last=0;
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (now-last < 1000/32) return;
    const delta=last?Math.min(80,now-last):0;
    last=now;
    scenes.forEach(scene=>{
      if (!scene.visible || !scene.paint) return;
      scene.time=(scene.time+delta)%6000;
      scene.paint(scene.ctx,scene.time/6000);
    });
  }
  function update(){
    let active=false;
    scenes.forEach((scene,host)=>{
      const run=scene.visible && !document.hidden && !reduced.matches;
      if (scene.video) {
        if (!run) scene.video.pause();
        else if (scene.video.paused) scene.video.play().catch(()=>{});
      } else if (run) {
        if (!scene.ctx) {
          if (host.dataset.motion==='jive') {
            if (!samples.src) samples.src='assets/publications/jive-fig1.webp';
            if (!samples.naturalWidth) return;
          }
          scene.ctx=layer();
          scene.paint=drawings[host.dataset.motion]();
          host.append(scene.ctx.canvas);
        }
        active=true;
      }
    });
    if(active && !frame){
      last=0;
      frame=requestAnimationFrame(tick);
    }else if(!active && frame){
      cancelAnimationFrame(frame);
      frame=0;
    }
  }
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(e=>scenes.get(e.target).visible=e.isIntersecting);
    update();
  });
  document.querySelectorAll('.pub-art').forEach(host=>{
    scenes.set(host,{video:host.querySelector('video'),visible:false,time:0});
    observer.observe(host);
  });
  samples.onload=update;
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
})();
