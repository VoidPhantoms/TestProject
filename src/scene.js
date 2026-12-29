/*
 * CELESTIAL ARCHIVE — seeded particle cinema
 * Copyright (c) 2026 VoidPhantoms. Original procedural artwork.
 * The scene is generated from mathematical surfaces, sampled ornaments,
 * organic leaf clusters, and time-dependent force fields. No stock imagery.
 */
(() => {
  'use strict';
  const W = 1080, H = 1384, DURATION = 13.6, COUNT = 24000;
  const canvas = document.getElementById('film');
  let ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = W; glowCanvas.height = H;
  const glow = glowCanvas.getContext('2d');
  const particleCanvas = document.createElement('canvas'); particleCanvas.width = W; particleCanvas.height = H;
  const ink = particleCanvas.getContext('2d');
  const sparkCanvas = document.createElement('canvas'); sparkCanvas.width = W; sparkCanvas.height = H;
  const sparkInk = sparkCanvas.getContext('2d');
  const sparkGlowCanvas = document.createElement('canvas'); sparkGlowCanvas.width = W; sparkGlowCanvas.height = H;
  const sparkGlow = sparkGlowCanvas.getContext('2d');
  const structureCanvas = document.createElement('canvas'); structureCanvas.width = W; structureCanvas.height = H;
  const structureCtx = structureCanvas.getContext('2d');
  const seedLabel = document.getElementById('seedValue');
  const statusLabel = document.getElementById('status');
  const timeLabel = document.getElementById('timecode');
  let seed = 842713, models = null, playing = true, lastNow = 0, playhead = 0, raf = 0;
  let stars = [], sparks = [], lanterns = [];

  function rngFactory(s) {
    let x = (Number(s) >>> 0) || 1;
    return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  }
  const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mix = (a,b,t)=>a+(b-a)*t;
  const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
  const TAU = Math.PI*2;
  function pushPoint(out, x,y,z, r,g,b, size=1) { out.x.push(x);out.y.push(y);out.z.push(z);out.r.push(r);out.g.push(g);out.b.push(b);out.s.push(size); }
  function modelBuilder(){return {x:[],y:[],z:[],r:[],g:[],b:[],s:[]};}
  function finishModel(o){for(const k of Object.keys(o))o[k]=Float32Array.from(o[k]);return o;}
  function palette(rand, tone='gold') {
    const q=rand();
    if(tone==='book') return q<.82?[mix(18,58,q),mix(22,55,q),mix(55,105,q)]:q<.97?[198+q*35,151+q*37,73+q*34]:[137,111,79];
    if(tone==='page') return q<.65?[226+q*23,198+q*35,135+q*35]:[169,125,69];
    if(tone==='green') return q<.6?[35+q*38,78+q*80,65+q*32]:[145,167,92];
    if(tone==='stone') return q<.64?[120+q*82,95+q*62,68+q*44]:[219,177,112];
    return q<.68?[232+q*23,174+q*44,82+q*36]:[154,118,73];
  }
  function addBookClosed(rand) {
    const o=modelBuilder();
    for(let i=0;i<COUNT;i++){
      const u=rand(),k=rand(); let x,y,z,tone='book',sz=.9+rand()*1.35;
      if(u<.38){ // front leather cover, now presented upright to camera
        x=(rand()-.5)*2.62; y=1.04+rand()*1.88; z=.20+(k-.5)*.035;
        if(Math.abs(x)>1.20||y<1.15||y>2.80) tone='gold';
        if(Math.abs(x)<.98&&y>1.32&&y<2.60&&rand()<.23) tone='gold';
      } else if(u<.72){ // exposed page block and gilt page edges
        const side=Math.floor(rand()*4),along=rand();
        if(side<2){x=(along-.5)*2.54;y=side===0?1.00:2.94;z=-.08+rand()*.28;}
        else{x=side===2?-1.32:1.32;y=1.06+rand()*1.82;z=.08+rand()*.16;}
        tone=rand()<.21?'gold':'page';
      } else if(u<.84){ // rounded spine, raised bands and leather stitching
        const a=rand()*TAU;x=-1.31+Math.cos(a)*.11;y=1.06+rand()*1.82;z=.10+Math.sin(a)*.14;tone=rand()<.56?'gold':'book';
      } else if(u<.95){ // solar medallion and orbital rings embossed on the cover
        const a=rand()*TAU,band=rand(),rr=band<.22?.15:band<.58?.30:.47;x=Math.cos(a)*(rr+(rand()-.5)*.016);y=1.98+Math.sin(a)*(rr+(rand()-.5)*.016)*.72;z=.245+x*.18;tone='gold';sz=1.0+rand()*1.25;
      } else { // radial sun rays and four corner filigree clusters
        const a=Math.floor(rand()*16)*TAU/16,rr=.16+rand()*.34;x=Math.cos(a)*rr;y=1.98+Math.sin(a)*rr*.72;z=.248+x*.18;
        if(rand()<.34){x=(rand()<.5?-1:1)*(.98+rand()*.24);y=(rand()<.5?1.17:2.79)+(rand()-.5)*.12;}tone='gold';
      }
      z+=x*.16;const c=palette(rand,tone);pushPoint(o,x,y,z,...c,sz);
    }
    return finishModel(o);
  }
  function addBookOpen(rand) {
    const o=modelBuilder();
    for(let i=0;i<COUNT;i++){
      const u=rand(),side=rand()<.5?-1:1; let x,y,z,tone='page',sz=.8+rand()*1.4;
      if(u<.48){ // two tall vellum leaves curving away from the central hinge
        const a=rand(),v=rand(); x=side*(.055+a*1.29); y=1.08+v*1.78;
        z=.12+.16*Math.sin(a*Math.PI*.82)+.035*Math.sin(v*8+a*4);
        if(a>.9&&rand()<.18) tone='gold';
      } else if(u<.68){ // tiny horizontal manuscript rules and illuminated margin strokes
        const line=Math.floor(rand()*13),a=rand();x=side*(.15+a*1.16);y=1.20+line*.127+(rand()-.5)*.018;
        z=.29+.11*Math.sin(a*Math.PI)+.018*Math.sin(line*2.4);tone=rand()<.29?'gold':'page';
      } else if(u<.83){ // indigo cover boards and central spine below the leaves
        x=side*(.07+rand()*1.32);y=1.01+rand()*1.88;z=-.02+(rand()-.5)*.045;tone=rand()<.24?'gold':'book';
      } else if(u<.92){ // illuminated page corners and engraved folio ornaments
        const a=rand()*TAU,rr=.08+rand()*.22;x=side*(1.25+Math.cos(a)*rr);y=(rand()<.5?1.18:2.78)+Math.sin(a)*rr*.8;z=.30;tone='gold';
      } else { // luminous hinge, central fold and tiny runic accents
        x=(rand()-.5)*.13;y=1.12+rand()*1.8;z=.31+rand()*.025;tone='gold';
      }
      z+=x*.18;const c=palette(rand,tone);pushPoint(o,x,y,z,...c,sz);
    }
    return finishModel(o);
  }
  function addTower(rand) {
    const o=modelBuilder();
    for(let i=0;i<COUNT;i++){
      const q=rand(),a=rand()*TAU,v=rand(); let x=0,y=0,z=0,tone='stone',sz=.8+rand()*1.35;
      if(q<.12){ // floating stone dais: layered circular plinth
        const rad=q<.045?1.34+rand()*.13:q<.08?1.17+rand()*.12:.96+rand()*.18;
        x=Math.cos(a)*rad;z=Math.sin(a)*rad*.78;y=.48+rand()*.28; tone=rand()<.24?'gold':'stone';
      } else if(q<.20){ // planted top and mossy carpet
        const rad=Math.sqrt(rand())*1.18;x=Math.cos(a)*rad;z=Math.sin(a)*rad*.80;y=.78+rand()*.15;tone=rand()<.8?'green':'gold';
      } else if(q<.39){ // octagonal stone shaft with fluted vertical surface
        const yy=.86+v*3.04;const rad=.32-.045*v+0.015*Math.sin(a*8);x=Math.cos(a)*rad;z=Math.sin(a)*rad;y=yy;tone=rand()<.16?'gold':'stone';
      } else if(q<.55){ // steep pavilion roof, cone surface and ribs
        const h=rand();const rad=.82*Math.pow(1-h,.82)+.12*Math.exp(-h*38);x=Math.cos(a)*rad;z=Math.sin(a)*rad*.83;y=4.52+h*.95;
        tone=(rand()<.20||Math.abs(Math.sin(a*8))<.055)?'gold':'book';
      } else if(q<.585){ // layered balcony rings and finely beaded balustrade
        const level=Math.floor(rand()*4);const radius=level<2?.78+rand()*.07:.66+rand()*.15;
        x=Math.cos(a)*radius;z=Math.sin(a)*radius*.84;y=3.86+level*.12+(rand()-.5)*.025;tone=rand()<.62?'gold':'stone';
      } else if(q<.615){ // slender columns holding the lantern chamber
        const angle=Math.floor(rand()*8)*TAU/8;const radius=.68;
        x=Math.cos(angle)*radius;z=Math.sin(angle)*radius*.84;y=3.91+v*.56;tone=rand()<.7?'gold':'stone';sz=1.1+rand()*1.2;
      } else if(q<.64){ // front-facing illuminated arches between the columns
        const a2=rand()*Math.PI; x=.48*Math.cos(a2);z=.56;y=3.91+.39*Math.sin(a2);tone='gold';sz=1.15+rand()*1.35;
      } else if(q<.79){ // emerald canopy and leaf clusters around the base
        const rad=.52+Math.sqrt(rand())*.88; x=Math.cos(a)*rad;z=Math.sin(a)*rad*.82;
        const tuft=rand();y=.81+tuft*.36+.10*Math.sin(a*5+tuft*8);tone=rand()<.88?'green':'gold';sz=1.0+rand()*2.0;
      } else if(q<.88){ // climbing ivy spirals up the shaft
        const yy=.85+v*3.18;const ang=yy*4.6+a*.12;const rad=.37+.025*Math.sin(yy*8);
        x=Math.cos(ang)*rad;z=Math.sin(ang)*rad;y=yy;tone=rand()<.7?'green':'gold';sz=1.0+rand()*1.7;
      } else if(q<.95){ // tall lancet windows and central arch
        const ang=Math.floor(rand()*8)*TAU/8;const yy=2.85+v*.95;const rr=.335;
        x=Math.cos(ang)*rr;z=Math.sin(ang)*rr;y=yy;tone='gold';sz=1.2+rand()*1.3;
      } else { // roof finial, gemstones and star-like architectural accents
        if(rand()<.55){x=(rand()-.5)*1.3;z=(rand()-.5)*1.1;y=.7+rand()*.35;tone='green';}
        else {x=(rand()-.5)*.12;z=(rand()-.5)*.12;y=5.03+rand()*.52;tone='gold';sz=1.4+rand()*1.7;}
      }
      const c=palette(rand,tone);pushPoint(o,x,y,z,...c,sz);
    }
    return finishModel(o);
  }
  function makeDecor(rand) {
    stars=[];sparks=[];lanterns=[];
    for(let i=0;i<680;i++) stars.push({x:rand()*W,y:rand()*H,z:rand(),s:.35+rand()*1.65,a:.12+rand()*.65,p:rand()*TAU});
    for(let i=0;i<1050;i++) sparks.push({x:(rand()-.5)*3.7,y:rand()*5.7,z:(rand()-.5)*1.7,phase:rand()*TAU,s:.5+rand()*1.7,rate:.25+rand()*.9});
    for(let i=0;i<22;i++) lanterns.push({x:(rand()-.5)*3.3,y:2.6+rand()*3.2,z:(rand()-.5)*1.9,phase:rand()*TAU,scale:.62+rand()*.48});
  }
  function buildScene(s) {
    const rand=rngFactory(s);
    models={closed:addBookClosed(rand),open:addBookOpen(rand),tower:addTower(rand)};
    makeDecor(rand);
    // Geometry is sampled once per seed; animation re-composites these deterministic layers.
    models.closedLayer=makeParticleLayer(models.closed);
    models.openLayer=makeParticleLayer(models.open);
    models.towerLayer=makeParticleLayer(models.tower);
    const activeCtx=ctx;
    ctx=structureCtx;structureCtx.clearRect(0,0,W,H);
    drawTowerUnderlay(0,true);drawTowerDetails(0,true);
    ctx=activeCtx;
  }
  function project(x,y,z,t) {
    const yaw=.10+Math.sin(t*.24)*.035, co=Math.cos(yaw),si=Math.sin(yaw);
    const xx=x*co-z*si, zz=x*si+z*co;
    const cam=9.8-zz, f=2250/cam;
    return [W*.5+xx*f,H*.53-(y-2.70)*f,zz,f];
  }
  function drawBackground(t) {
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#080611');bg.addColorStop(.48,'#090713');bg.addColorStop(1,'#030308');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const n=ctx.createRadialGradient(W*.5,H*.42,20,W*.5,H*.43,H*.66);n.addColorStop(0,'rgba(76,43,103,.34)');n.addColorStop(.48,'rgba(42,27,68,.20)');n.addColorStop(1,'rgba(9,7,19,0)');ctx.fillStyle=n;ctx.fillRect(0,0,W,H);
    const neb=ctx.createRadialGradient(W*.53,H*.27,3,W*.53,H*.27,H*.45);neb.addColorStop(0,'rgba(119,73,150,.14)');neb.addColorStop(1,'rgba(23,12,37,0)');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
    for(const s of stars){const tw=.42+.58*Math.sin(t*1.3+s.p)**2;const alpha=s.a*tw;ctx.fillStyle=`rgba(221,204,236,${alpha})`;ctx.fillRect(s.x+Math.sin(t*.03+s.p)*3,s.y,s.s,s.s);}
    // faint vertical cosmic dust, kept behind the central sculpture
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<9;i++){const x=W*(.12+i*.095);const g=ctx.createRadialGradient(x,H*.4,0,x,H*.4,150);g.addColorStop(0,'rgba(97,51,137,.025)');g.addColorStop(1,'rgba(50,32,70,0)');ctx.fillStyle=g;ctx.fillRect(x-150,0,300,H);}
    ctx.restore();
  }
  function makeParticleLayer(model) {
    const layer=document.createElement('canvas');layer.width=W;layer.height=H;
    const layerCtx=layer.getContext('2d');
    const bloomCanvas=document.createElement('canvas');bloomCanvas.width=W;bloomCanvas.height=H;
    const bloomCtx=bloomCanvas.getContext('2d');
    for(let i=0;i<COUNT;i++){
      const x=model.x[i],y=model.y[i],z=model.z[i],r=model.r[i],g=model.g[i],b=model.b[i],sz=model.s[i];
      const [sx,sy,zz,sc]=project(x,y,z,0);if(sx<-5||sx>W+5||sy<-5||sy>H+5)continue;
      const depth=clamp((zz+1.8)/3.2,.55,1.2),alpha=clamp((.72+Math.min(1.0,sc/190)*.28)*depth,.36,1);
      const size=Math.max(.85,sz*1.10*(.72+sc/190*.52));
      layerCtx.fillStyle=`rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;
      layerCtx.fillRect(sx-size*.5,sy-size*.5,size,size)q<.045?1.34+rand()*.13:q<.08?1.17+rand()*.12:.96+rand()*.18;
        x=Math.cos(a)*rad;z=Math.sin(a)*rad*.78;y=.48+rand()*.28; tone=rand()<.24?'gold':'stone';
      } else if(q<.20){ // planted top and mossy carpet
        const rad=Math.sqrt(rand())*1.18;x=Math.cos(a)*rad;z=Math.sin(a)*rad*.80;y=.78+rand()*.15;tone=rand()<.8?'green':'gold';
      } else if(q<.39){ // octagonal stone shaft with fluted vertical surface
        const yy=.86+v*3.04;const rad=.32-.045*v+0.015*Math.sin(a*8);x=Math.cos(a)*rad;z=Math.sin(a)*rad;y=yy;tone=rand()<.16?'gold':'stone';
      } else if(q<.55){ // steep pavilion roof, cone surface and ribs
        const h=rand();const rad=.82*Math.pow(1-h,.82)+.12*Math.exp(-h*38);x=Math.cos(a)*rad;z=Math.sin(a)*rad*.83;y=4.52+h*.95;
        tone=(rand()<.20||Math.abs(Math.sin(a*8))<.055)?'gold':'book';
      } else if(q<.585){ // layered balcony rings and finely beaded balustrade
        const level=Math.floor(rand()*4);const radius=level<2?.78+rand()*.07:.66+rand()*.15;
        x=Math.cos(a)*radius;z=Math.sin(a)*radius*.84;y=3.86+level*.12+(rand()-.5)*.025;tone=rand()<.62?'gold':'stone';
      } else if(q<.615){ // slender columns holding the lantern chamber
        const angle=Math.floor(rand()*8)*TAU/8;const radius=.68;
        x=Math.cos(angle)*radius;z=Math.sin(angle)*radius*.84;y=3.91+v*.56;tone=rand()<.7?'gold':'stone';sz=1.1+rand()*1.2;
      } else if(q<.64){ // front-facing illuminated arches between the columns
        const a2=rand()*Math.PI; x=.48*Math.cos(a2);z=.56;y=3.91+.39*Math.sin(a2);tone='gold';sz=1.15+rand()*1.35;
      } else if(q<.79){ // emerald canopy and leaf clusters around the base
        const rad=.52+Math.sqrt(rand())*.88; x=Math.cos(a)*rad;z=Math.sin(a)*rad*.82;
        const tuft=rand();y=.81+tuft*.36+.10*Math.sin(a*5+tuft*8);tone=rand()<.88?'green':'gold';sz=1.0+rand()*2.0;
      } else if(q<.88){ // climbing ivy spirals up the shaft
        const yy=.85+v*3.18;const ang=yy*4.6+a*.12;const rad=.37+.025*Math.sin(yy*8);
        x=Math.cos(ang)*rad;z=Math.sin(ang)*rad;y=yy;tone=rand()<.7?'green':'gold';sz=1.0+rand()*1.7;
      } else if(q<.95){ // tall lancet windows and central arch
        const ang=Math.floor(rand()*8)*TAU/8;const yy=2.85+v*.95;const rr=.335;
        x=Math.cos(ang)*rr;z=Math.sin(ang)*rr;y=yy;tone='gold';sz=1.2+rand()*1.3;
      } else { // roof finial, gemstones and star-like architectural accents
        if(rand()<.55){x=(rand()-.5)*1.3;z=(rand()-.5)*1.1;y=.7+rand()*.35;tone='green';}
        else {x=(rand()-.5)*.12;z=(rand()-.5)*.12;y=5.03+rand()*.52;tone='gold';sz=1.4+rand()*1.7;}
      }
      const c=palette(rand,tone);pushPoint(o,x,y,z,...c,sz);
    }
    return finishModel(o);
  }
  function makeDecor(rand) {
    stars=[];sparks=[];lanterns=[];
    for(let i=0;i<680;i++) stars.push({x:rand()*W,y:rand()*H,z:rand(),s:.35+rand()*1.65,a:.12+rand()*.65,p:rand()*TAU});
    for(let i=0;i<1050;i++) sparks.push({x:(rand()-.5)*3.7,y:rand()*5.7,z:(rand()-.5)*1.7,phase:rand()*TAU,s:.5+rand()*1.7,rate:.25+rand()*.9});
    for(let i=0;i<22;i++) lanterns.push({x:(rand()-.5)*3.3,y:2.6+rand()*3.2,z:(rand()-.5)*1.9,phase:rand()*TAU,scale:.62+rand()*.48});
  }
  function buildScene(s) {
    const rand=rngFactory(s);
    models={closed:addBookClosed(rand),open:addBookOpen(rand),tower:addTower(rand)};
    makeDecor(rand);
    // Geometry is sampled once per seed; animation re-composites these deterministic layers.
    models.closedLayer=makeParticleLayer(models.closed);
    models.openLayer=makeParticleLayer(models.open);
    models.towerLayer=makeParticleLayer(models.tower);
    const activeCtx=ctx;
    ctx=structureCtx;structureCtx.clearRect(0,0,W,H);
    drawTowerUnderlay(0,true);drawTowerDetails(0,true);
    ctx=activeCtx;
  }
  function project(x,y,z,t) {
    const yaw=.10+Math.sin(t*.24)*.035, co=Math.cos(yaw),si=Math.sin(yaw);
    const xx=x*co-z*si, zz=x*si+z*co;
    const cam=9.8-zz, f=2250/cam;
    return [W*.5+xx*f,H*.53-(y-2.70)*f,zz,f];
  }
  function drawBackground(t) {
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#080611');bg.addColorStop(.48,'#090713');bg.addColorStop(1,'#030308');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const n=ctx.createRadialGradient(W*.5,H*.42,20,W*.5,H*.43,H*.66);n.addColorStop(0,'rgba(76,43,103,.34)');n.addColorStop(.48,'rgba(42,27,68,.20)');n.addColorStop(1,'rgba(9,7,19,0)');ctx.fillStyle=n;ctx.fillRect(0,0,W,H);
    const neb=ctx.createRadialGradient(W*.53,H*.27,3,W*.53,H*.27,H*.45);neb.addColorStop(0,'rgba(119,73,150,.14)');neb.addColorStop(1,'rgba(23,12,37,0)');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
    for(const s of stars){const tw=.42+.58*Math.sin(t*1.3+s.p)**2;const alpha=s.a*tw;ctx.fillStyle=`rgba(221,204,236,${alpha})`;ctx.fillRect(s.x+Math.sin(t*.03+s.p)*3,s.y,s.s,s.s);}
    // faint vertical cosmic dust, kept behind the central sculpture
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<9;i++){const x=W*(.12+i*.095);const g=ctx.createRadialGradient(x,H*.4,0,x,H*.4,150);g.addColorStop(0,'rgba(97,51,137,.025)');g.addColorStop(1,'rgba(50,32,70,0)');ctx.fillStyle=g;ctx.fillRect(x-150,0,300,H);}
    ctx.restore();
  }
  function makeParticleLayer(model) {
    const layer=document.createElement('canvas');layer.width=W;layer.height=H;
    const layerCtx=layer.getContext('2d');
    const bloomCanvas=document.createElement('canvas');bloomCanvas.width=W;bloomCanvas.height=H;
    const bloomCtx=bloomCanvas.getContext('2d');
    for(let i=0;i<COUNT;i++){
      const x=model.x[i],y=model.y[i],z=model.z[i],r=model.r[i],g=model.g[i],b=model.b[i],sz=model.s[i];
      const [sx,sy,zz,sc]=project(x,y,z,0);if(sx<-5||sx>W+5||sy<-5||sy>H+5)continue;
      const depth=clamp((zz+1.8)/3.2,.55,1.2),alpha=clamp((.72+Math.min(1.0,sc/190)*.28)*depth,.36,1);
      const size=Math.max(.85,sz*1.10*(.72+sc/190*.52));
      layerCtx.fillStyle=`rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;
      layerCtx.fillRect(sx-size*.5,sy-size*.5,size,size);
      if((i%5===0)&&(r+g+b>390||b>95)){
        bloomCtx.fillStyle=`rgba(${Math.min(255,r+15)|0},${Math.min(255,g+12)|0},${Math.min(255,b+10)|0},${alpha*.48})`;
        bloomCtx.fillRect(sx-size*.6,sy-size*.6,size*1.2,size*1.2);
      }
    }
    layerCtx.save();layerCtx.globalCompositeOperation='screen';layerCtx.globalAlpha=.75;layerCtx.filter='blur(9px)';layerCtx.drawImage(bloomCanvas,0,0);layerCtx.filter='none';layerCtx.globalAlpha=1;layerCtx.drawImage(bloomCanvas,0,0);layerCtx.restore();
    return layer;
  }
  function drawParticleModels(t) {
    ctx.save();ctx.globalCompositeOperation='screen';
    if(t<2.6){
      const q=smooth(t/2.6);
      ctx.globalAlpha=1-q;ctx.drawImage(models.closedLayer,0,0);
      ctx.globalAlpha=q;ctx.drawImage(models.openLayer,0,0);
    } else {
      // The manuscript folds into the garden instead of passing through a shapeless cloud.
      const collapse=smooth((t-3.05)/2.05),bookAlpha=1-collapse;
      if(bookAlpha>.002){
        ctx.save();ctx.globalAlpha=bookAlpha;
        ctx.translate(W*.5,H*.87);ctx.scale(1-.12*collapse,1-.82*collapse);ctx.translate(-W*.5,-H*.87);
        ctx.drawImage(models.openLayer,0,0);ctx.restore();
      }
      // Reveal the tower from its roots to its finial with a feathered growth frontier.
      const growth=smooth((t-3.62)/3.75),frontier=.78+growth*4.78;
      if(growth>.002){
        const edge=project(0,frontier,0,0)[1];
        ctx.save();ctx.globalAlpha=.98;
        ctx.beginPath();ctx.rect(0,Math.max(0,edge-28),W,H-Math.max(0,edge-28));ctx.clip();
        ctx.drawImage(models.towerLayer,0,0);ctx.restore();
        const halo=ctx.createLinearGradient(0,edge-34,0,edge+12);
        halo.addColorStop(0,'rgba(255,211,139,0)');halo.addColorStop(.52,`rgba(255,193,103,${.20*(1-growth)})`);halo.addColorStop(1,'rgba(255,193,103,0)');
        ctx.fillStyle=halo;ctx.fillRect(W*.2,edge-34,W*.6,46);
      }
    }
    ctx.restore();
  }
  function drawBookUnderlay(t) {
    const closed=1-smooth((t-1.85)/.62);
    const opened=smooth((t-1.48)/.55)*(1-smooth((t-2.92)/.58));
    if(closed>.001){
      ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=closed;
      const back=[[-1.34,1.00,.04],[1.34,1.00,.04],[1.34,2.98,.04],[-1.34,2.98,.04]];
      const face=[[-1.27,1.05,.27],[1.27,1.05,.27],[1.27,2.91,.27],[-1.27,2.91,.27]];
      const path=(arr)=>{ctx.beginPath();arr.forEach((p,i)=>{const [x,y]=project(p[0],p[1],p[2],t);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();};
      path(back);ctx.fillStyle='#0c0a17';ctx.fill();ctx.strokeStyle='rgba(174,130,69,.8)';ctx.lineWidth=2;ctx.stroke();
      path(face);const p0=project(-1.27,1.05,.27,t),p1=project(1.27,2.91,.27,t);const grad=ctx.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);grad.addColorStop(0,'#11142e');grad.addColorStop(.5,'#191832');grad.addColorStop(1,'#090d20');ctx.fillStyle=grad;ctx.fill();
      ctx.strokeStyle='rgba(235,186,105,.82)';ctx.lineWidth=2.2;ctx.stroke();
      // Inset leather rule and spine-side bands.
      path([[-1.16,1.17,.285],[1.16,1.17,.285],[1.16,2.79,.285],[-1.16,2.79,.285]]);ctx.strokeStyle='rgba(215,169,91,.42)';ctx.lineWidth=1.25;ctx.stroke();
      for(let k=0;k<3;k++){const y=1.23+k*.27;const a=project(-1.31,y,.30,t),b=project(-1.20,y,.30,t);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle='rgba(236,190,117,.60)';ctx.lineWidth=1.2;ctx.stroke();}
      ctx.restore();
    }
    if(opened>.001){
      ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=opened;
      const page=(side)=>[[0,1.10,.31],[side*1.29,1.08,.22],[side*1.29,2.88,.22],[0,2.86,.31]];
      for(const side of [-1,1]){
        const arr=page(side);ctx.beginPath();arr.forEach((p,i)=>{const [x,y]=project(p[0],p[1],p[2],t);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();
        const a=project(0,1.1,.31,t),b=project(side*1.29,2.88,.22,t);const grad=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);grad.addColorStop(0,'rgba(146,103,53,.34)');grad.addColorStop(.22,'rgba(208,177,126,.34)');grad.addColorStop(1,'rgba(112,77,44,.26)');ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle='rgba(237,197,130,.62)';ctx.lineWidth=1.6;ctx.stroke();
        ctx.strokeStyle='rgba(223,191,137,.38)';ctx.lineWidth=.9;
        for(let line=0;line<12;line++){const y=1.30+line*.125;const p0=project(side*.16,y,.32,t),p1=project(side*1.10,y-.015,.23,t);ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();}
      }
      ctx.restore();
    }
  }
  function worldPath(points, t, close=true) {
    ctx.beginPath();
    points.forEach((p,i)=>{
      const q=project(p[0],p[1],p[2],t);
      if(i===0)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);
    });
    if(close)ctx.closePath();
  }
  function worldArc(rx, rz, y, t, start=0, end=Math.PI*2, steps=72) {
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const a=start+(end-start)*i/steps;
      const q=project(Math.cos(a)*rx,y,Math.sin(a)*rz,t);
      if(i===0)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);
    }
  }
  function worldEllipseFill(rx,rz,y,t,fill,stroke=null,width=1) {
    worldArc(rx,rz,y,t);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function drawTowerUnderlay(t, force=false) {
    const reveal=force?1:smooth((t-4.65)/2.55);if(reveal<=.001)return;
    ctx.save();ctx.globalAlpha=reveal;
    const [cx,cy]=project(0,2.85,0,t);
    const aura=ctx.createRadialGradient(cx,cy,18,cx,cy,510);
    aura.addColorStop(0,'rgba(117,70,144,.22)');aura.addColorStop(.55,'rgba(72,49,101,.12)');aura.addColorStop(1,'rgba(31,20,48,0)');
    ctx.fillStyle=aura;ctx.fillRect(cx-520,cy-520,1040,1040);

    // Floating circular stone plinth with a deep, beveled fascia.
    const top=[],bottom=[];
    for(let i=0;i<=96;i++){const a=i/96*TAU;top.push([Math.cos(a)*1.32,.69,Math.sin(a)*.91]);}
    for(let i=96;i>=0;i--){const a=i/96*TAU;bottom.push([Math.cos(a)*1.32,.31,Math.sin(a)*.91]);}
    worldPath(top.concat(bottom),t,true);
    const pTop=project(0,.69,0,t),pBot=project(0,.31,0,t);
    const fascia=ctx.createLinearGradient(pTop[0],pTop[1],pBot[0],pBot[1]);
    fascia.addColorStop(0,'#806447');fascia.addColorStop(.12,'#393044');fascia.addColorStop(.56,'#191927');fascia.addColorStop(.90,'#302538');fascia.addColorStop(1,'#090912');
    ctx.fillStyle=fascia;ctx.fill();ctx.strokeStyle='rgba(223,177,105,.82)';ctx.lineWidth=2.4;ctx.stroke();
    worldEllipseFill(1.32,.91,.69,t,'#332d39','rgba(246,204,132,.80)',2.4);
    worldEllipseFill(1.20,.82,.72,t,'rgba(39,54,43,.92)','rgba(145,177,112,.62)',1.5);
    worldEllipseFill(1.06,.72,.75,t,'rgba(29,43,34,.96)','rgba(224,184,111,.45)',1.4);
    // Inlaid radial stone joints and a double gilt perimeter.
    ctx.strokeStyle='rgba(205,174,124,.34)';ctx.lineWidth=1;
    for(let i=0;i<28;i++){
      const a=i/28*TAU, q0=project(0,.758,0,t),q1=project(Math.cos(a)*1.02,.758,Math.sin(a)*.70,t);
      ctx.beginPath();ctx.moveTo(q0[0],q0[1]);ctx.lineTo(q1[0],q1[1]);ctx.stroke();
    }
    worldArc(1.29,.89,.70,t);ctx.strokeStyle='rgba(255,222,157,.82)';ctx.lineWidth=1.2;ctx.stroke();
    worldArc(1.13,.77,.76,t);ctx.strokeStyle='rgba(169,202,123,.52)';ctx.lineWidth=1.1;ctx.stroke();
    // A shadowed, tapered masonry shaft, open enough for the particle surface to breathe.
    const shaft=[];const rb=.455,rt=.345;
    for(let i=0;i<=64;i++){const a=i/64*Math.PI;shaft.push([Math.cos(a)*rb,.76,Math.sin(a)*rb*.88]);}
    for(let i=64;i>=0;i--){const a=i/64*Math.PI;shaft.push([Math.cos(a)*rt,3.96,Math.sin(a)*rt*.88]);}
    worldPath(shaft,t,true);
    const sl=project(-.43,.9,.1,t),sr=project(.43,.9,.1,t),st=project(0,3.9,.25,t);
    const wall=ctx.createLinearGradient(sl[0],sl[1],sr[0],sr[1]);
    wall.addColorStop(0,'rgba(14,19,28,.92)');wall.addColorStop(.25,'rgba(62,66,67,.91)');wall.addColorStop(.50,'rgba(31,39,43,.94)');wall.addColorStop(.78,'rgba(77,70,59,.91)');wall.addColorStop(1,'rgba(13,17,26,.94)');
    ctx.fillStyle=wall;ctx.fill();ctx.strokeStyle='rgba(201,159,98,.68)';ctx.lineWidth=2;ctx.stroke();
    // Fine vertical stone flutes and horizontal masonry courses.
    for(let k=0;k<=10;k++){
      const a=k/10*Math.PI, x=Math.cos(a), z=Math.sin(a);
      const b=project(x*.445,.83,z*.39,t),e=project(x*.335,3.88,z*.30,t);
      ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(e[0],e[1]);
      ctx.strokeStyle=k%2===0?'rgba(227,184,116,.28)':'rgba(5,8,15,.52)';ctx.lineWidth=k%2===0?2.0:4.0;ctx.stroke();
    }
    for(let y=.98;y<3.82;y+=.34){
      const f=(y-.76)/(3.96-.76),r=mix(rb,rt,f);
      worldArc(r,r*.88,y,t,0,Math.PI,42);ctx.strokeStyle='rgba(205,174,132,.20)';ctx.lineWidth=1.1;ctx.stroke();
    }
    // A dark arched doorway and narrow, warm lancet windows.
    const drawWindow=(x0,y0,w,h,z,bright=.7)=>{
      const pts=[];const arcSteps=24;
      pts.push([x0-w/2,y0,z],[x0-w/2,y0+h*.66,z]);
      for(let i=0;i<=arcSteps;i++){const a=Math.PI-i*Math.PI/arcSteps;pts.push([x0+Math.cos(a)*w/2,y0+h*.66+Math.sin(a)*h*.34,z]);}
      pts.push([x0+w/2,y0,z]);worldPath(pts,t,true);
      const q0=project(x0,y0,z,t),q1=project(x0,y0+h,z,t);
      const g=ctx.createLinearGradient(q0[0],q0[1],q1[0],q1[1]);g.addColorStop(0,'rgba(255,189,94,.62)');g.addColorStop(.20,'rgba(252,173,78,.28)');g.addColorStop(1,'rgba(44,32,39,.88)');
      ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=`rgba(255,220,150,${bright})`;ctx.lineWidth=2.1;ctx.stroke();
      const mid=project(x0,y0+h*.45,z+.006,t),low=project(x0,y0+.10,z+.006,t);
      ctx.beginPath();ctx.moveTo(low[0],low[1]);ctx.lineTo(mid[0],mid[1]);ctx.strokeStyle='rgba(255,220,159,.6)';ctx.lineWidth=1.1;ctx.stroke();
    };
    drawWindow(0,1.20,.36,.86,.415,.76);drawWindow(-.225,2.48,.18,.56,.335,.62);drawWindow(.225,2.48,.18,.56,.335,.62);

    // Lantern-house chamber: glazed dark shell, arcade columns, balcony and trim.
    const chamber=[];
    for(let i=0;i<=64;i++){const a=i/64*Math.PI;chamber.push([Math.cos(a)*.68,3.92,Math.sin(a)*.57]);}
    for(let i=64;i>=0;i--){const a=i/64*Math.PI;chamber.push([Math.cos(a)*.64,4.52,Math.sin(a)*.54]);}
    worldPath(chamber,t,true);ctx.fillStyle='rgba(13,14,25,.78)';ctx.fill();ctx.strokeStyle='rgba(220,176,106,.65)';ctx.lineWidth=1.8;ctx.stroke();
    // Balcony fascia with stacked brass rails.
    const balcony=[];
    for(let i=0;i<=64;i++){const a=i/64*TAU;balcony.push([Math.cos(a)*.91,3.91,Math.sin(a)*.67]);}
    for(let i=64;i>=0;i--){const a=i/64*TAU;balcony.push([Math.cos(a)*.91,3.76,Math.sin(a)*.67]);}
    worldPath(balcony,t,true);ctx.fillStyle='rgba(38,30,34,.98)';ctx.fill();ctx.strokeStyle='rgba(239,194,119,.88)';ctx.lineWidth=2.2;ctx.stroke();
    worldArc(.92,.68,3.91,t);ctx.strokeStyle='rgba(255,223,159,.88)';ctx.lineWidth=2.0;ctx.stroke();
    worldArc(.88,.65,3.82,t);ctx.strokeStyle='rgba(171,119,65,.92)';ctx.lineWidth=1.5;ctx.stroke();
    // The conical pavilion roof is paneled in alternating indigo and bronze facets.
    const roofR=.92, roofY=4.49, apexY=5.48;
    for(let k=0;k<18;k++){
      const a0=k/18*TAU,a1=(k+1)/18*TAU;
      const p0=project(Math.cos(a0)*roofR,roofY,Math.sin(a0)*roofR*.82,t);
      const p1=project(Math.cos(a1)*roofR,roofY,Math.sin(a1)*roofR*.82,t);
      const tip=project(0,apexY,0,t);
      ctx.beginPath();ctx.moveTo(tip[0],tip[1]);ctx.lineTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.closePath();
      const shade=k%3===0?'rgba(68,48,86,.94)':k%3===1?'rgba(27,29,48,.96)':'rgba(43,37,62,.96)';
      ctx.fillStyle=shade;ctx.fill();ctx.strokeStyle='rgba(216,172,104,.25)';ctx.lineWidth=.75;ctx.stroke();
    }
    // Roof ribs, shingles and the gilded eave.
    const tip=project(0,apexY,0,t);
    for(let k=0;k<18;k++){
      const a=k/18*TAU,q=project(Math.cos(a)*roofR,roofY,Math.sin(a)*roofR*.82,t);
      ctx.beginPath();ctx.moveTo(tip[0],tip[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=k%2===0?'rgba(248,204,129,.72)':'rgba(130,94,65,.62)';ctx.lineWidth=k%2===0?1.6:1.0;ctx.stroke();
    }
    for(let f=.18;f<.96;f+=.14){const y=roofY+(apexY-roofY)*f,r=roofR*(1-f)*.94;worldArc(r,r*.82,y,t,0,TAU,60);ctx.strokeStyle='rgba(219,174,107,.38)';ctx.lineWidth=1.1;ctx.stroke();}
    worldArc(roofR,.82,roofY,t);ctx.strokeStyle='rgba(255,218,144,.96)';ctx.lineWidth=3.0;ctx.stroke();
    // Fine columns and open arches keep the upper room legible at thumbnail size.
    for(let i=0;i<=8;i++){
      const a=i/8*Math.PI,x=Math.cos(a)*.65,z=Math.sin(a)*.56;
      const b=project(x,3.96,z,t),e=project(x,4.46,z,t);
      ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(e[0],e[1]);
      ctx.strokeStyle='rgba(238,192,119,.92)';ctx.lineWidth=3.0;ctx.shadowColor='#f3c77c';ctx.shadowBlur=5;ctx.stroke();ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc((b[0]+e[0])/2,(b[1]+e[1])/2,1.8,0,TAU);ctx.fillStyle='#ffe1a5';ctx.fill();
    }
    // Strong central arch and warm inner lantern aperture.
    const arch=[];for(let i=0;i<=32;i++){const a=Math.PI-i*Math.PI/32;arch.push([Math.cos(a)*.30,4.13+Math.sin(a)*.29,.64]);}
    worldPath(arch,t,false);ctx.strokeStyle='rgba(255,205,131,.94)';ctx.lineWidth=3.5;ctx.shadowColor='#ffb856';ctx.shadowBlur=14;ctx.stroke();ctx.shadowBlur=0;
    const center=project(0,4.22,.645,t);const lamp=ctx.createRadialGradient(center[0],center[1],1,center[0],center[1],64);
    lamp.addColorStop(0,'rgba(255,211,133,.76)');lamp.addColorStop(.35,'rgba(246,161,69,.30)');lamp.addColorStop(1,'rgba(245,156,75,0)');
    ctx.fillStyle=lamp;ctx.fillRect(center[0]-64,center[1]-64,128,128);

    // Ivy is a living filigree: a winding stem with carefully spaced paired leaves.
    ctx.lineCap='round';ctx.lineJoin='round';
    const vine=[];
    for(let i=0;i<=120;i++){const v=i/120,y=.80+v*3.12,a=v*TAU*1.82-.45,r=.405-.035*v;vine.push([Math.cos(a)*r,y,Math.sin(a)*r*.92]);}
    worldPath(vine,t,false);ctx.strokeStyle='rgba(76,112,69,.92)';ctx.lineWidth=3.0;ctx.stroke();
    for(let i=0;i<43;i++){
      const v=(i+.5)/43,y=.84+v*3.0,a=v*TAU*1.82-.45,r=.405-.035*v;
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.92;
      const [sx,sy]=project(x,y,z,t);const side=i%2===0?1:-1;
      const leafAngle=Math.atan2(Math.cos(a)*.48*side,-1.0);
      ctx.save();ctx.translate(sx,sy);ctx.rotate(leafAngle);
      const leafW=7+(i%4)*1.3,leafH=15+(i%3)*2;
      const lg=ctx.createLinearGradient(-leafW,0,leafW,0);lg.addColorStop(0,'#284a35');lg.addColorStop(.55,'#6c9b5a');lg.addColorStop(1,'#c0ae67');
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(side*leafW,-leafH*.46,side*leafW*.30,-leafH);ctx.quadraticCurveTo(-side*leafW*.54,-leafH*.68,0,0);
      ctx.fillStyle=lg;ctx.fill();ctx.strokeStyle='rgba(191,197,124,.50)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
    }
    // Low, individually shaped foliage around the garden edge.
    for(let i=0;i<96;i++){
      const a=i/96*TAU,rad=.98+.10*Math.sin(i*2.37),y=.79+.035*Math.sin(i*4.1),z=Math.sin(a)*rad*.78;
      const q=project(Math.cos(a)*rad,y,z,t),tip2=project(Math.cos(a)*(rad+.12),y+.08,z+.10*Math.sin(i),t);
      ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.quadraticCurveTo((q[0]+tip2[0])*.52-5,(q[1]+tip2[1])*.52-6,tip2[0],tip2[1]);
      ctx.strokeStyle=i%5===0?'rgba(211,178,101,.70)':'rgba(79,128,72,.78)';ctx.lineWidth=i%5===0?2.1:2.8;ctx.stroke();
      ctx.beginPath();ctx.ellipse(tip2[0],tip2[1],2.3,5.5,a,0,TAU);ctx.fillStyle=i%4===0?'rgba(145,167,91,.92)':'rgba(43,91,59,.94)';ctx.fill();
    }
    // Finial over the roof and a faint ring of floating runes.
    const fin=project(0,5.60,0,t);ctx.beginPath();ctx.moveTo(fin[0],fin[1]+15);ctx.lineTo(fin[0],fin[1]-17);ctx.strokeStyle='#dfb56e';ctx.lineWidth=2.0;ctx.stroke();
    ctx.beginPath();ctx.arc(fin[0],fin[1]-18,3.5,0,TAU);ctx.fillStyle='#fff0c7';ctx.shadowColor='#ffd27e';ctx.shadowBlur=13;ctx.fill();ctx.shadowBlur=0;
    ctx.restore();
  }
  function drawTowerStructure(t) {
    const a=smooth((t-4.65)/2.55);if(a<=.001)return;
    ctx.save();ctx.globalAlpha=a;ctx.drawImage(structureCanvas,0,0);ctx.restore();
  }
  function drawTowerDetails(t, force=false) {
    const a=force?1:smooth((t-5.75)/1.65);if(a<=.001)return;
    ctx.save();ctx.globalAlpha=a;
    // Fine balcony beading and warm window light remain above the particulate layer.
    for(let i=0;i<48;i++){
      const ang=i/48*TAU,q=project(Math.cos(ang)*.91,3.92,Math.sin(ang)*.67,t);
      ctx.beginPath();ctx.arc(q[0],q[1],1.25+(i%3)*.30,0,TAU);
      ctx.fillStyle=i%4===0?'rgba(255,224,157,.96)':'rgba(197,151,87,.78)';ctx.fill();
    }
    for(let k=0;k<3;k++){
      const y=1.32+k*.70,q=project(0,y,.425,t);
      const glow=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],24);
      glow.addColorStop(0,'rgba(255,196,112,.22)');glow.addColorStop(1,'rgba(255,166,83,0)');
      ctx.fillStyle=glow;ctx.fillRect(q[0]-24,q[1]-24,48,48);
    }
    // Masonry courses: fine, staggered joints give the shaft a carved-stone reading.
    ctx.lineWidth=1.05;
    for(let row=0;row<9;row++){
      const y=.98+row*.315, f=(y-.76)/(3.96-.76),r=mix(.455,.345,f);
      worldArc(r+.004,(r+.004)*.88,y,t,0,Math.PI,44);
      ctx.strokeStyle='rgba(225,190,145,.34)';ctx.stroke();
      const count=5+(row%2);
      for(let col=0;col<count;col++){
        const ang=(col+.5+(row%2)*.5)/count*Math.PI;
        const x=Math.cos(ang)*r,z=Math.sin(ang)*r*.88;
        const q0=project(x,y+.012,z,t),q1=project(x,y+.315,z,t);
        ctx.beginPath();ctx.moveTo(q0[0],q0[1]);ctx.lineTo(q1[0],q1[1]);
        ctx.strokeStyle='rgba(186,151,112,.22)';ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBookEngravings(t) {
    const fade=1-smooth((t-2.00)/.55);if(fade<=0)return;
    const [cx,cy,,f]=project(0,1.98,.30,t);const rx=.47*f,ry=.36*f;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=fade*.78;
    ctx.strokeStyle='rgba(239,190,105,.88)';ctx.lineWidth=1.45;ctx.shadowColor='#dba34f';ctx.shadowBlur=10;
    for(const k of [.18,.31,.47]){ctx.beginPath();ctx.ellipse(cx,cy,rx*k/.47,ry*k/.47,0,0,TAU);ctx.stroke();}
    for(let i=0;i<24;i++){const a=i*TAU/24;const r0=i%3===0?.18:.25,r1=i%3===0?.53:.42;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*rx*r0,cy+Math.sin(a)*ry*r0);ctx.lineTo(cx+Math.cos(a)*rx*r1,cy+Math.sin(a)*ry*r1);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(cx,cy-ry*.13);ctx.lineTo(cx+rx*.10,cy);ctx.lineTo(cx,cy+ry*.13);ctx.lineTo(cx-rx*.10,cy);ctx.closePath();ctx.fillStyle='rgba(255,220,151,.72)';ctx.fill();
    // Tiny engraved corner stars make the leather cover read as an intentional object.
    for(const sx of [-1,1])for(const sy of [-1,1]){const x=cx+sx*rx*2.18,y=cy+sy*ry*2.17;ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+2,y-2);ctx.lineTo(x+6,y);ctx.lineTo(x+2,y+2);ctx.lineTo(x,y+6);ctx.lineTo(x-2,y+2);ctx.lineTo(x-6,y);ctx.lineTo(x-2,y-2);ctx.closePath();ctx.stroke();}
    ctx.restore();
  }
  function drawSparkDrift(t) {
    const active=clamp((t-2.5)/2.8)*.75+clamp((t-8.3)/2.1)*.25;
    if(active<=.001)return;
    sparkInk.clearRect(0,0,W,H);sparkGlow.clearRect(0,0,W,H);
    for(let i=0;i<sparks.length;i++){
      const p=sparks[i],phase=p.phase+t*p.rate;const y=((p.y+t*(.18+p.rate*.19))%6.2);
      const x=p.x+.12*Math.sin(phase*1.35),z=p.z+.12*Math.cos(phase);
      const [sx,sy,,sc]=project(x,y,z,t);if(sy<0||sy>H||sx<0||sx>W)continue;
      const a=active*(.25+.55*(.5+.5*Math.sin(phase*2)));const size=p.s*(.45+sc/260);
      sparkInk.fillStyle=`rgba(238,190,104,${a})`;sparkInk.fillRect(sx,sy,size,size);
      if(i%6===0){sparkGlow.fillStyle=`rgba(255,191,93,${a*.6})`;sparkGlow.fillRect(sx-1,sy-1,size+2,size+2);}
    }
    ctx.save();ctx.globalCompositeOperation='screen';ctx.filter='blur(7px)';ctx.globalAlpha=.82;ctx.drawImage(sparkGlowCanvas,0,0);ctx.filter='none';ctx.globalAlpha=.74;ctx.drawImage(sparkCanvas,0,0);ctx.restore();
  }
  function drawBaseRings(t) {
    const visible=smooth((t-5.1)/1.8);if(visible<=0)return;
    const [cx,cy]=project(0,.52,0,t);ctx.save();ctx.globalCompositeOperation='screen';
    for(let j=0;j<4;j++){ctx.beginPath();ctx.ellipse(cx,cy+j*11,150-j*13,34-j*2,0,0,TAU);ctx.strokeStyle=`rgba(207,163,94,${visible*(.13-j*.021)})`;ctx.lineWidth=1.2;ctx.shadowColor='#d9a95e';ctx.shadowBlur=13;ctx.stroke();}
    ctx.restore();
  }
  function drawGoldenStream(t) {
    const start=smooth((t-8.9)/1.15);if(start<=0)return;
    const glowPts=[];const pts=[];const count=360;
    for(let i=0;i<count;i++){
      const u=i/(count-1);const y=4.45-u*4.0;
      const angle=u*TAU*2.45+t*.52;const rad=.12+.17*Math.sin(u*Math.PI)+.035*Math.sin(u*20+t*2);
      const width=(.045+.17*Math.sin(u*Math.PI))*(.4+.6*start);
      const spread=(Math.sin(u*14.0+t*1.8)*.25+Math.cos(u*37.0+t*.9)*.08)*width;
      const x=Math.cos(angle)*rad+Math.cos(angle+Math.PI/2)*spread;
      const z=Math.sin(angle)*rad*.72+Math.sin(angle+Math.PI/2)*spread;
      const [sx,sy,,sc]=project(x,y,z,t);pts.push([sx,sy]);
      if(i%4===0)glowPts.push([sx,sy,1+Math.sin(i*.13+t*8)*.7]);
    }
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.strokeStyle=`rgba(255,166,60,${.26*start})`;ctx.lineWidth=24;ctx.shadowColor='#ffb640';ctx.shadowBlur=18;ctx.stroke();
    ctx.strokeStyle=`rgba(255,207,117,${.70*start})`;ctx.lineWidth=10;ctx.shadowBlur=8;ctx.stroke();
    ctx.strokeStyle=`rgba(255,239,193,${.92*start})`;ctx.lineWidth=3.2;ctx.shadowBlur=0;ctx.stroke();
    for(const p of glowPts){ctx.fillStyle=`rgba(255,223,151,${.52*start})`;ctx.beginPath();ctx.arc(p[0],p[1],p[2],0,TAU);ctx.fill();}
    ctx.restore();
  }
  function drawLantern(x,y,z,scale,t,alpha=1) {
    const [sx,sy,,sc]=project(x,y,z,t);const s=scale*(.65+sc/250);const flick=.88+.12*Math.sin(t*5+x*10+y*7);
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;
    const halo=ctx.createRadialGradient(sx,sy,0,sx,sy,s*27);halo.addColorStop(0,`rgba(255,159,65,${.30*flick})`);halo.addColorStop(.25,'rgba(246,128,48,.10)');halo.addColorStop(1,'rgba(246,128,48,0)');ctx.fillStyle=halo;ctx.fillRect(sx-s*28,sy-s*28,s*56,s*56);
    ctx.shadowColor='#ff9d40';ctx.shadowBlur=18;ctx.fillStyle=`rgba(255,184,93,${.84*flick})`;
    ctx.beginPath();ctx.moveTo(sx-s*5,sy-s*9);ctx.lineTo(sx+s*5,sy-s*9);ctx.lineTo(sx+s*7,sy+s*7);ctx.lineTo(sx,sy+s*11);ctx.lineTo(sx-s*7,sy+s*7);ctx.closePath();ctx.fill();
    ctx.strokeStyle=`rgba(255,224,155,${.72*flick})`;ctx.lineWidth=Math.max(.6,s*.9);ctx.stroke();
    ctx.fillStyle=`rgba(255,235,180,${.62*flick})`;ctx.fillRect(sx-s*3,sy-s*5,s*6,s*9);
    ctx.strokeStyle=`rgba(135,77,37,${.72*alpha})`;ctx.lineWidth=Math.max(.55,s*.55);ctx.beginPath();ctx.moveTo(sx-s*6,sy-s*2);ctx.lineTo(sx+s*6,sy-s*2);ctx.moveTo(sx-s*5,sy+s*4);ctx.lineTo(sx+s*5,sy+s*4);ctx.stroke();
    ctx.beginPath();ctx.arc(sx,sy-s*10,s*2.2,Math.PI,0);ctx.strokeStyle=`rgba(255,212,146,${.75*flick})`;ctx.stroke();
    ctx.restore();
  }
  function drawLanterns(t) {
    const a=smooth((t-10.25)/1.0);if(a<=0)return;
    for(const p of lanterns){const drift=Math.sin(t*.7+p.phase)*.13;drawLantern(p.x+drift,p.y+Math.sin(t*.48+p.phase)*.15,p.z+Math.cos(t*.55+p.phase)*.10,p.scale,t,a);}
  }
  function drawFinial(t) {
    const a=smooth((t-6.9)/1.2);if(a<=0)return;
    const [x,y]=project(0,5.52,0,t);const pulse=.7+.3*Math.sin(t*3.8);
    ctx.save();ctx.globalCompositeOperation='screen';const g=ctx.createRadialGradient(x,y,0,x,y,60);g.addColorStop(0,`rgba(255,226,166,${.75*a*pulse})`);g.addColorStop(1,'rgba(255,183,92,0)');ctx.fillStyle=g;ctx.fillRect(x-60,y-60,120,120);ctx.fillStyle='#ffe6b7';ctx.beginPath();ctx.arc(x,y,2.8,0,TAU);ctx.fill();ctx.restore();
  }
  function renderFrame(time) {
    const t=clamp(Number(time)||0,0,DURATION);
    drawBackground(t);drawBookUnderlay(t);drawTowerStructure(t);drawParticleModels(t);drawBookEngravings(t);drawSparkDrift(t);drawBaseRings(t);drawGoldenStream(t);drawLanterns(t);drawFinial(t);
    // Soft vignette protects the silhouette and creates a cinematic focal falloff.
    const v=ctx.createRadialGradient(W*.5,H*.48,H*.15,W*.5,H*.48,H*.76);v.addColorStop(.55,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.48)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(timeLabel){const sec=t.toFixed(1).padStart(4,'0');timeLabel.textContent=`00:${sec} / 00:13.6`;}
  }
  window.renderFrame=renderFrame;
  window.setSceneSeed = setSeed;
  window.pauseScene = () => setPlaying(false);
  window.getSceneTime = () => playhead;
  window.playFromBeginning = () => { setPlaying(false); playhead=0; renderFrame(0); setPlaying(true); };
  window.isSceneComplete = () => playhead >= DURATION && !playing;
  window.sceneReady=false;
  function setSeed(value){const n=Number.parseInt(value,10);if(!Number.isFinite(n))return;seed=(n>>>0)||1;buildScene(seed);seedLabel.textContent=String(seed);document.getElementById('seedInput').value=String(seed);renderFrame(playhead);statusLabel.textContent=`Seed ${seed} · deterministic scene rebuilt`;}
  function tick(now){if(!playing)return;if(!lastNow)lastNow=now;const dt=Math.max(0,(now-lastNow)/1000);lastNow=now;playhead=Math.min(DURATION,playhead+dt);renderFrame(playhead);if(playhead>=DURATION){setPlaying(false);statusLabel.textContent='Complete · press Restart to replay';return;}raf=requestAnimationFrame(tick);}
  function setPlaying(v){playing=v;document.getElementById('playPause').textContent=playing?'Pause':'Play';statusLabel.textContent=playing?'Playing · 13.6 second loop':'Paused · use Restart to replay';if(playing){lastNow=0;raf=requestAnimationFrame(tick);}else{cancelAnimationFrame(raf);}}
  document.getElementById('playPause').addEventListener('click',()=>setPlaying(!playing));
  document.getElementById('restart').addEventListener('click',()=>{playhead=0;renderFrame(0);setPlaying(true);});
  document.getElementById('applySeed').addEventListener('click',()=>setSeed(document.getElementById('seedInput').value));
  document.getElementById('seedInput').addEventListener('keydown',e=>{if(e.key==='Enter')setSeed(e.currentTarget.value);});
  document.getElementById('prevSeed').addEventListener('click',()=>setSeed((seed-1)>>>0));
  document.getElementById('nextSeed').addEventListener('click',()=>setSeed((seed+1)>>>0));
  document.getElementById('soundToggle').addEventListener('click',e=>{e.currentTarget.textContent='Sound: export with render.py';e.currentTarget.setAttribute('aria-pressed','true');statusLabel.textContent='Preview is silent · master export includes the procedural soundtrack';});
  buildScene(seed);renderFrame(0);window.sceneReady=true;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){playing=false;document.getElementById('playPause').textContent='Play';statusLabel.textContent='Paused for reduced-motion preference';}
  else setPlaying(true);
})();
