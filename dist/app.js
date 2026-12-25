'use strict';
const $=id=>document.getElementById(id),say=message=>$('status').textContent=message;
let data,groups,active=-1,selected=null,zoom=1,controller,sequence=0;
function show(next){
  controller?.abort(); sequence++;
  data=next; groups=Metro.plan(data.paths);zoom=1;
  $('source').textContent=data.source;
  $('share').disabled=!data.repo;
  $('repo').value=data.repo||'';
  say('');
  resetLine();
  sync();
}
function sync(){
  const url=new URL(location.href);url.search='';url.hash='';
  if(data.repo&&!data.demo)url.searchParams.set('repo',data.repo);
  if($('style').value!=='Paper')url.searchParams.set('theme',$('style').value);
  if(location.protocol!=='file:')history.replaceState(null,'',url);
}
function resetLine(){
  active=-1;selected=null;$('search').value='';draw();list();
}
function draw(){
  $('art').innerHTML=Metro.render(data.title,groups,$('style').value,active);
  $('art').style.width=zoom*100+'%';
}
function route(i,stop){
  if(!groups[i])return;
  active=i;selected=groups[i].stops[stop]||groups[i].files;$('search').value='';draw();list();
}
function list(){
  const query=$('search').value.trim().toLowerCase(),box=$('list');box.replaceChildren();box.scrollTop=0;
  $('back').hidden=active<0&&!query;
  if(!query&&!selected){
    $('heading').textContent='Line directory';
    groups.forEach((g,i)=>{
      const b=document.createElement('button'); b.className='line';
      b.innerHTML='<b></b><span></span><small></small>';
      b.firstChild.style.background=Metro.palettes.Paper[i+4];
      if(i===3)b.firstChild.style.color='#142b36';
      b.firstChild.textContent=String.fromCharCode(65+i);b.children[1].textContent=g.name==='/'?'root':g.name;
      b.lastChild.textContent=g.files.length;b.title=g.name;b.onclick=()=>route(i);box.append(b);
    });return;
  }
  const files=query?data.paths.filter(path=>path.toLowerCase().includes(query)):selected;
  $('heading').textContent=files.length+' file'+(files.length===1?'':'s');
  let cursor=0;
  function more(){
    const end=Math.min(files.length,cursor+100);
    while(cursor<end){
      const p=files[cursor++],a=document.createElement(data.repo?'a':'span');
      a.textContent=p;a.className='file';
      if(data.repo){
        a.href='https://github.com/'+data.repo+'/blob/'+data.ref+'/'+p.split('/').map(encodeURIComponent).join('/');
        a.target='_blank';a.rel='noopener noreferrer';
      }
      box.append(a);
    }
    if(cursor<files.length){
      const next=document.createElement('button');next.textContent='Show more';next.onclick=()=>{next.remove();more()};box.append(next);
    }
  }
  more();
}
function selectStop(e){
  const stop=e.target.closest('[data-stop]');if(!stop)return;
  const [line,j]=stop.dataset.stop.split('-').map(Number);route(line,j);
}
$('art').onclick=selectStop;
$('art').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectStop(e)}};
$('search').oninput=()=>{if(active!==-1){active=-1;selected=null;draw()}list()};
$('back').onclick=resetLine;
$('style').onchange=()=>{draw();sync()};
function scale(n){zoom=Math.max(1,Math.min(5,n));$('art').style.width=zoom*100+'%'}
$('plus').onclick=()=>scale(zoom+.5);$('minus').onclick=()=>scale(zoom-.5);$('fit').onclick=()=>scale(1);
const demo=()=>show({title:'pallets/flask',repo:'pallets/flask',ref:'3.1.2',paths:flaskFiles,demo:true,source:'Flask 3.1.2 · source distribution'});
$('reset').onclick=demo;
$('folder').onclick=()=>$('local').click();
$('local').onchange=()=>{
  const files=Array.from($('local').files);if(!files.length)return;
  const title=files[0].webkitRelativePath.split('/')[0];
  const paths=files.map(f=>f.webkitRelativePath.split('/').slice(1).join('/')).filter(p=>p&&!/(^|\/)(\.git|node_modules|__pycache__|\.venv)(\/|$)/.test(p));
  if(!paths.length)return say('No files outside ignored folders.');
  show({title,paths,source:'Local folder · check paths before sharing'});$('local').value='';
};
async function loadRepo(input){
  const seq=++sequence;controller?.abort();controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),20000);
  try{
    const repo=Metro.repository(input);say('Reading public file paths from GitHub…');
    const r=await fetch('https://api.github.com/repos/'+repo+'/git/trees/HEAD?recursive=1',{signal:controller.signal,credentials:'omit'});
    if(!r.ok)throw Error(r.status===404?'Check that the repo is public and has a commit.':r.status===403||r.status===429?'GitHub request limit reached. Use Open folder instead.':'GitHub returned '+r.status+'. Try a local folder.');
    const body=await r.json();if(seq!==sequence)return;
    if(body.truncated)throw Error('GitHub truncated this tree. Open the folder locally to map all files.');
    const paths=body.tree.filter(f=>f.type==='blob').map(f=>f.path);
    if(!paths.length)throw Error('No files to display.');
    show({title:repo,repo,paths,ref:'HEAD',source:repo+' · tree '+body.sha.slice(0,8)});
  }catch(e){if(seq===sequence)say(e.name==='AbortError'?'GitHub timed out. Try a local folder.':e instanceof TypeError?'GitHub is unreachable. Open a local folder or try again.':e.message)}
  finally{clearTimeout(timer)}
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();loadRepo($('repo').value)};
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);say('Copied the map link.')}catch{say(location.href)}};
function save(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function poster(){return new Blob([Metro.render(data.title,groups,$('style').value)],{type:'image/svg+xml;charset=utf-8'})}
$('svg').onclick=()=>save(poster(),'repometro.svg');
$('png').onclick=async()=>{
  const image=new Image(),url=URL.createObjectURL(poster());
  try{
    image.src=url;await image.decode();
    const c=document.createElement('canvas');c.width=image.width*3;c.height=image.height*3;
    c.getContext('2d').drawImage(image,0,0,c.width,c.height);
    c.toBlob(blob=>blob?save(blob,'repometro.png'):say('Try exporting SVG instead.'));
  }catch{say('PNG unavailable. Try exporting SVG instead.')}finally{URL.revokeObjectURL(url)}
};
$('guide').onclick=()=>document.querySelector('dialog').showModal();
$('close').onclick=()=>document.querySelector('dialog').close();
const params=new URLSearchParams(location.search);
if(Object.hasOwn(Metro.palettes,params.get('theme')))$('style').value=params.get('theme');
demo();
if(params.get('repo'))loadRepo(params.get('repo'));
