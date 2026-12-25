'use strict';
// A deterministic directory schematic. Labels and paths are data, never markup.
const Metro=(()=>{
const palettes={
  Paper:['#f9f6eb','#182e38','#b9dce4','#d6d2c7','#d8442f','#007861','#204fa3','#e98e05','#954489','#0089a6','#92603b','#667b22'],
  Night:['#101926','#f6ecd9','#203852','#2e3949','#ff705e','#42d5af','#759afa','#ffb92e','#d594e3','#50c5ee','#ef9963','#bbd864'],
  Blueprint:['#093f89','#fffce7','#175395','#315c99','#ffb758','#fffbec','#7bdff1','#fff174','#ffabad','#9affcf','#e6b8ff','#d6f389']
};
const clean=s=>String(s).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'');
const esc=s=>clean(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const shorten=(s,n)=>[...s].length>n?[...s].slice(0,n-1).join('')+'…':s;
function repository(s){
  const match=s.trim().replace(/^https?:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/,'');
  if(!/^[a-z\d-]{1,39}\/[a-z\d_.-]{1,100}$/i.test(match)||/\/\.{1,2}$/.test(match))throw Error('Enter a GitHub URL or owner/repository.');
  return match;
}
function plan(paths){
  if(!paths.length)throw Error('No files found.');
  const dirs=new Map();
  for(const path of [...new Set(paths)].sort()){
    const key=path.includes('/')?path.split('/')[0]:'/';
    if(!dirs.has(key))dirs.set(key,[]);
    dirs.get(key).push(path);
  }
  let groups=[...dirs].map(([name,files])=>({name,files}));
  const order=(a,b)=>b.files.length-a.files.length||(a.name<b.name?-1:1);
  groups.sort(order);
  if(groups.length>8)groups=[...groups.slice(0,7),{name:'Other folders',files:groups.slice(7).flatMap(g=>g.files)}];
  // Pull substantial child folders into their own lines when space allows.
  while(groups.length<8){
    let next=null;
    for(const g of groups){
      if(g.name==='/'||g.files.length<8)continue;
      const subs=new Map();
      for(const f of g.files){
        const sub=f.slice(g.name.length+1).split('/');
        if(sub.length<2)continue;
        if(!subs.has(sub[0]))subs.set(sub[0],[]);
        subs.get(sub[0]).push(f);
      }
      for(const [name,files] of subs)if(files.length>=4&&(!next||files.length>next.files.length))next={g,name:g.name+'/'+name,files};
    }
    if(!next)break;
    const {g,name,files}=next;
    if(g.files.length===files.length){g.name=name;continue}
    const child=new Set(files);g.files=g.files.filter(f=>!child.has(f));groups.push({name,files});
  }
  if(groups.length===1&&groups[0].files.length>6){
    const byExt=new Map();
    for(const f of groups[0].files){
      const ext=f.split('/').pop().split('.').pop();
      if(!byExt.has(ext))byExt.set(ext,[]);
      byExt.get(ext).push(f);
    }
    if(byExt.size>1&&byExt.size<=8)groups=[...byExt].map(([k,files])=>({name:'*.'+k,files}));
  }
  return groups.sort(order).map((g,i)=>{
    const n=Math.min(6,g.files.length);
    // Each station owns one contiguous slice of the sorted directory.
    const stops=Array.from({length:n},(_,j)=>g.files.slice(Math.floor(j*g.files.length/n),Math.floor((j+1)*g.files.length/n)));
    return {...g,id:i,stops};
  });
}
function render(title,groups,theme='Paper',active=-1){
  const [paper,ink,water,grid,...colors]=palettes[theme];
  const count=groups.reduce((s,g)=>s+g.files.length,0);
  const rows=Math.ceil(groups.length/2),height=270+rows*162;
  let text=(x,y,s,size=16,weight=600,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" '+extra+'>'+esc(s)+'</text>';
  let path=(d,c,w,more='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" '+more+'/>';
  let dot=(x,y,r,fill,stroke,w)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 '+height+'" width="1440" height="'+height+'" font-family="Arial,Helvetica,sans-serif" fill="'+ink+'"><title>'+esc(title)+' — RepoMetro</title><defs><pattern id="grid" width="23" height="23" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.15" fill="'+grid+'"/></pattern></defs><rect width="1440" height="100%" fill="'+paper+'"/><rect x="0" y="139" width="1440" height="'+(height-213)+'" fill="url(#grid)"/>';
  let river='M-20 '+(height-147)+' H235 q25 0 48 -23 L473 '+(height-360)+' Q495 '+(height-382)+' 522 '+(height-382)+' H818 Q850 '+(height-382)+' 879 '+(height-411)+' L1118 '+(height-650)+' q27 -27 58 -27 H1460';
  if(rows>=3)out+=path(river,water,36);
  out+=text(48,48,'REPOSITORY TRANSIT AUTHORITY',16,700,'letter-spacing="3"')+text(45,112,shorten(title,36),title.length>21?43:61,800,'letter-spacing="-2"');
  out+=text(1390,52,'SYSTEM MAP',19,700,'text-anchor="end" letter-spacing="3"')+text(1390,106,groups.length+' lines   /   '+count.toLocaleString('en-US')+' files',31,500,'text-anchor="end"');
  out+=path('M48 139H1392 M48 '+(height-74)+'H1392',ink,3);
  const hub=i=>243+i*162;
  if(rows>1)out+=path('M720 '+hub(0)+' V'+hub(rows-1),ink,13);
  groups.forEach((g,i)=>{
    const left=i%2===0,sign=left?-1:1,row=Math.floor(i/2);
    const cx=d=>720+sign*d,y=hub(row),col=colors[i];
    const shift=(row%2===0?1:-1)*(left?1:-1)*45;
    const bend=left?(row%2?348:235):(row%2?235:348);
    out+='<g opacity="'+(active<0||active===i?1:.19)+'">';
    const d='M720 '+y+' H'+cx(bend-22)+' q'+sign*13+' 0 '+sign*22+' '+Math.sign(shift)*9+' l'+sign*27+' '+Math.sign(shift)*27+' q'+sign*9+' '+Math.sign(shift)*9+' '+sign*22+' '+Math.sign(shift)*9+' H'+cx(655);
    out+=path(d,paper,19)+path(d,col,12);
    const positions=[86,185,301,410,503,588];
    g.stops.forEach((files,j)=>{
      const pos=positions[j],x=cx(pos),sy=y+(pos>bend?shift:0),name=files[0].split('/').pop();
      const label=shorten(name,12);
      const turn=shift>0?-1:1;
      const rotation=sign*turn*30;
      const anchor=left?'end':'start';
      out+='<g data-stop="'+i+'-'+j+'" tabindex="0" role="button" aria-label="'+esc(name)+'"><title>'+esc(files[0])+(files.length>1?' and '+(files.length-1)+' more':'')+'</title>';
      out+=dot(x,sy,files.length>1?10:7,paper,ink,3);
      if(files.length>1)out+=dot(x,sy,4,col,'none',0);
      out+=text(0,0,label,17,600,'transform="translate('+(x+sign*3)+' '+(sy+turn*20)+') rotate('+rotation+')" text-anchor="'+anchor+'" textLength="'+Math.min(92,[...label].reduce((w,c)=>w+(/[il._ ]/.test(c)?5:/[A-Zmw]/.test(c)?12:9),0))+'" lengthAdjust="spacingAndGlyphs" stroke="'+paper+'" stroke-width="5" paint-order="stroke" stroke-linejoin="round"')+'</g>';
    });
    out+=dot(cx(655),y+shift,21,col,'none',0)+text(cx(655),y+shift+8,String.fromCharCode(65+i),23,800,'fill="'+(theme==='Paper'&&i!==3?'white':'#101926')+'" text-anchor="middle"');
    out+=text(cx(196),y+Math.sign(shift)*37,shorten(g.name==='/'?'root':g.name,16),19,800,'text-anchor="middle" stroke="'+paper+'" stroke-width="6" paint-order="stroke"')+'</g>';
  });
  for(let i=0;i<rows;i++)out+=dot(720,hub(i),17,paper,ink,6)+dot(720,hub(i),6,ink,'none',0);
  out+=text(48,height-29,'RepoMetro',25,800,'letter-spacing="-1"')+dot(268,height-37,7,paper,ink,3)+text(287,height-31,'File',16)+dot(384,height-37,9,paper,ink,3)+dot(384,height-37,3,ink,'none',0)+text(402,height-31,'File group',16)+text(1392,height-29,'DIRECTORY GUIDE    /    REPOMETRO',15,700,'text-anchor="end" letter-spacing="2"')+'</svg>';
  return out;
}
return {plan,render,repository,palettes};
})();
if(typeof module!=='undefined')module.exports=Metro;
