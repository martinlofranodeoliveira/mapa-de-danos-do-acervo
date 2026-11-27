import { simulate } from './engine.js';

const $ = id => document.getElementById(id);
const types = { abrasao: 'Abrasão', fissura: 'Fissura', mancha: 'Mancha', perda: 'Perda', outro: 'Outro' };
const levels = ['','Baixa','Média','Alta'];
const summaryNames = { added:'Adicionadas', updated:'Alteradas', removed:'Retiradas', unchanged:'Mantidas' };
const imageHash = 'a5f7ac02ca4a9449927aadc65ad779c6d896d3d4c2e4f5893802f069fe4f2da3';
const defaultImage = new URL('../assets/estudo-ceramico.webp', import.meta.url).href;
const sampleURL = new URL('../examples/cenario.json', import.meta.url);
let nativeSize = false;
let project, selected = null, view = 'after', imageReady = true, localURL = null, drawing = false, pointer = null, fileRequest = 0;

function announce(text) { $('status').textContent = text; }
function core(p) { return {schemaVersion:1,width:p.photo.width,height:p.photo.height,before:p.before,after:p.after}; }
function historyIndex(){return view.startsWith('history-')?Number(view.slice(8)):-1;}
function rows() { const k=historyIndex();return k<0?project[view]:project.history[k]; }
function currentMark() { return rows().find(row => row.id === selected); }
function exact(value, keys) { return value && typeof value==='object' && !Array.isArray(value) && Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k)); }
function checkPhoto(value) {
  if(!exact(value,['sha256','width','height']) || typeof value.sha256!=='string' || !/^[0-9a-f]{64}$/.test(value.sha256) || value.sha256.length!==64 || ![value.width,value.height].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=20000) || value.width*value.height>16000000) throw new Error('Foto fora dos limites.');
}
function validate(p) {
  if(!exact(p,['format','title','photo','before','after','history']) || p.format!=='acervo-v1' || typeof p.title!=='string' || !p.title.trim() || p.title.length>120 || /[\x00-\x1f\x7f]/.test(p.title) || !Array.isArray(p.history) || p.history.length>20) throw new Error('Projeto incompatível.');
  checkPhoto(p.photo); simulate(core(p));
  for(const marks of p.history) simulate({...core(p),before:[],after:marks});
  return p;
}
function element(tag, text, cls) { const el=document.createElement(tag); if(text!==undefined)el.textContent=text; if(cls)el.className=cls; return el; }
function addCell(tr,tag,value){tr.append(element(tag,value));}
function styleRect(el,r) {
  for(const [field,dim,val] of [['left','width',r.x],['top','height',r.y],['width','width',r.w],['height','height',r.h]]) el.style[field]=(100*val/project.photo[dim])+'%';
}
function showScale() {
  $('canvas').classList.toggle('native-size', nativeSize && imageReady);
  $('native-size').disabled = !imageReady;
  $('native-size').setAttribute('aria-pressed', String(nativeSize && imageReady));
  $('surface').style.setProperty('--natural-width', project.photo.width + 'px');
}
$('native-size').onclick = () => {
  nativeSize = !nativeSize;
  showScale();
  announce(nativeSize ? 'Fotografia em tamanho real.' : 'Fotografia ajustada à prancha.');
};

function render() {
  showScale();
  const list=rows(), k=historyIndex(), input=core(project);
  const result=simulate(k<0?input:{...input,before:project.history[k-1]??[],after:list});
  if(!list.some(row=>row.id===selected)) selected=list[0]?.id ?? null;
  const editing=view==='after', mark=currentMark(), sample=project.photo.sha256===imageHash;
  $('object-title').textContent=project.title; $('file-label').textContent=sample?'Prancha original de demonstração':'Fotografia local · arquivo privado'; $('source-kind').textContent=sample?'Coleção didática':'Ficha do acervo';
  $('old').setAttribute('aria-pressed',String(view==='before')); $('current').setAttribute('aria-pressed',String(editing));$('snapshot').textContent=k>=0?`Vistoria ${k+1}`:editing?'Atual':'Anterior';
  $('history-label').hidden=!project.history.length; const menu=element('option','Escolher uma vistoria');menu.value='';$('history').replaceChildren(menu);project.history.forEach((_,i)=>{const entry=element('option',`Vistoria ${i+1}`);entry.value='history-'+i;$('history').append(entry);});$('history').value=k<0?'':view;
  $('count').textContent=String(list.length);$('coverage').textContent=(100*(view==='before'?result.beforePixels:result.afterPixels)/result.imagePixels).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
  $('dimensions').textContent=`${project.photo.width} × ${project.photo.height} px`; $('surface').style.setProperty('--ratio',String(project.photo.width/project.photo.height));
  $('canvas').classList.toggle('missing',!imageReady);$('surface').classList.toggle('drawing',drawing);$('draw').setAttribute('aria-pressed',String(drawing));
  $('draw').textContent=drawing?'Cancelar desenho':'Desenhar área';$('draw').disabled=!editing||!imageReady||list.length>=80;$('add').disabled=!editing||list.length>=80;
  $('list').replaceChildren();$('overlay').replaceChildren();$('empty-list').hidden=Boolean(list.length);
  for(const row of list) {
    const active=row.id===selected, button=element('button',undefined,'record');button.type='button';button.setAttribute('aria-pressed',String(active));
    const description=element('span');description.append(element('strong',types[row.kind]),element('small',`Intensidade ${levels[row.level].toLowerCase()}`));button.append(element('span',row.id,'tag'),description);
    button.onclick=()=>select(row.id,'list');$('list').append(button);
    const box=element('button',undefined,'box'+(active?' selected':''));box.classList.toggle('near-top', row.y / project.photo.height < .09);box.type='button';box.setAttribute('aria-label',`${row.id} · ${types[row.kind]}`);box.setAttribute('aria-pressed',String(active));box.append(element('b',row.id));box.onclick=()=>select(row.id,'overlay'); styleRect(box,row);$('overlay').append(box);
  }
  $('selection').textContent=mark?`${mark.id} · ${editing?'vistoria atual':'vistoria anterior'}`:'Nenhuma área selecionada';
  for(const key of ['kind','level','x','y','w','h','note']) { $(key).disabled=!mark||!editing; $(key).value=mark?String(mark[key]):''; }
  $('apply').disabled=$('remove').disabled=!mark||!editing;$('next').disabled=project.history.length>=20;
  const dl=element('dl');for(const [key,title] of Object.entries(summaryNames)){const line=element('div');line.append(element('dt',title),element('dd',result[key].join(', ')||'—'));dl.append(line);} $('differences').replaceChildren(dl);
  const table=element('table'), top=element('tr');for(const h of ['Marcação','Tipo','Intensidade','Área [x, y, l, a] px','Observação'])addCell(top,'th',h);table.append(top);
  for(const row of list){const tr=element('tr');for(const s of [row.id,types[row.kind],levels[row.level],[row.x,row.y,row.w,row.h].join(', '),row.note])addCell(tr,'td',s);table.append(tr);} $('print-table').replaceChildren(element('h2',$('snapshot').textContent),table);
  $('print').disabled=!imageReady;
}
function select(id, target) { selected=id;render(); const node=Array.from($(target).querySelectorAll('button')).find(button=>button.getAttribute('aria-pressed')==='true');node?.focus({preventScroll:true}); }
function stopDrawing(){pointer=null;drawing=false;$('drag-box').hidden=true;}
function setView(name){view=name;stopDrawing();render();}
function addMark(r) {
  if(view!=='after'||rows().length>=80)return;
  const occupied=new Set([...project.before,...project.after,...project.history.flat()].map(a=>a.id));let n=1;while(occupied.has('M'+String(n).padStart(2,'0')))n++;
  const row={id:'M'+String(n).padStart(2,'0'),...r,kind:'outro',level:1,note:''};const next={...project,after:[...project.after,row]};simulate(core(next));project=next;selected=row.id;stopDrawing();render();$('kind').focus();announce('Nova marcação criada.');
}
function point(event){const box=$('surface').getBoundingClientRect();return {x:Math.max(0,Math.min(project.photo.width,Math.round((event.clientX-box.left)*project.photo.width/box.width))),y:Math.max(0,Math.min(project.photo.height,Math.round((event.clientY-box.top)*project.photo.height/box.height)))};}
function region(a,b){return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};}
$('surface').onpointerdown=e=>{if(!drawing||pointer||e.button!==0)return;pointer={start:point(e),id:e.pointerId};$('surface').setPointerCapture(e.pointerId);e.preventDefault();};
$('surface').onpointermove=e=>{if(!pointer||e.pointerId!==pointer.id)return;styleRect($('drag-box'),region(pointer.start,point(e)));$('drag-box').hidden=false;};
$('surface').onpointerup=e=>{if(!pointer||e.pointerId!==pointer.id)return;const r=region(pointer.start,point(e));pointer=null;$('drag-box').hidden=true;if(!r.w||!r.h){announce('Arraste para marcar uma área com largura e altura.');return;}addMark(r);};
$('surface').onpointercancel=()=>{pointer=null;$('drag-box').hidden=true;};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawing){stopDrawing();render();$('draw').focus();}});
$('draw').onclick=()=>{if(drawing)stopDrawing();else drawing=true;render();announce(drawing?'Arraste sobre a imagem para criar a marcação.':'Desenho cancelado.');};
$('add').onclick=()=>addMark({x:0,y:0,w:Math.max(1,Math.round(project.photo.width/8)),h:Math.max(1,Math.round(project.photo.height/8))});
$('history').onchange=e=>{if(e.target.value)setView(e.target.value);};
$('old').onclick=()=>setView('before');$('current').onclick=()=>setView('after');
$('detail-form').onsubmit=e=>{e.preventDefault();const mark=currentMark();if(!mark||view!=='after')return;const values={...mark,kind:$('kind').value,level:Number($('level').value),note:$('note').value};for(const k of ['x','y','w','h'])values[k]=$(k).valueAsNumber;const next={...project,after:rows().map(r=>r.id===mark.id?values:r)};try{simulate(core(next));project=next;render();announce('Marcação atualizada.');}catch{announce('Confira os valores e mantenha o retângulo dentro da fotografia.');}};
$('remove').onclick=()=>{if(view!=='after'||!selected)return;project.after=rows().filter(r=>r.id!==selected);render();announce('Marcação retirada da vistoria atual.');};
$('next').onclick=()=>{if(project.history.length>=20)return;if(!confirm('Guardar a vistoria anterior no histórico e iniciar uma nova a partir da atual?'))return;project.history.push(structuredClone(project.before));project.before=structuredClone(project.after);setView('after');announce('Nova vistoria iniciada. Os registros anteriores estão no projeto JSON.');};
function download(blob,name){const url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('save').onclick=()=>{download(new Blob([JSON.stringify(project,null,2)+'\n'],{type:'application/json'}),'vistoria-do-acervo.json');announce('Projeto exportado com as anotações e o histórico.');};
$('print').onclick=()=>window.print();$('photo').onclick=()=>$('photo-file').click();$('load').onclick=()=>$('project-file').click();
function revoke(){if(localURL!==null){URL.revokeObjectURL(localURL);localURL=null;}}
window.addEventListener('pagehide',e=>{if(!e.persisted)revoke();});
function rasterDimensions(bytes){
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length>32&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&d.getUint32(8)===13&&d.getUint32(12)===0x49484452)return [d.getUint32(16),d.getUint32(20)];
  if(bytes.length<10||d.getUint16(0)!==0xffd8)throw new Error('Formato não aceito');
  let offset=2;
  while(offset+4<bytes.length){if(bytes[offset++]!==0xff)break;while(bytes[offset]===0xff)offset++;const mark=bytes[offset++];if(mark===0xd9||mark===0xda)break;if(mark===0x01||mark>=0xd0&&mark<=0xd7)continue;if(offset+2>=bytes.length)break;const len=d.getUint16(offset);if(len<2||offset+len>bytes.length)break;if([0xc0,0xc1,0xc2].includes(mark)&&len>=8)return [d.getUint16(offset+5),d.getUint16(offset+3)];offset+=len;}throw new Error('Fotografia inválida.');
}
$('photo-file').onchange=async event=>{
  const file=event.target.files[0];event.target.value='';if(!file)return;const ticket=++fileRequest;let nextURL=null;
  try{if(file.size>10000000)throw new Error();const bytes=new Uint8Array(await file.arrayBuffer());const [w,h]=rasterDimensions(bytes);
    checkPhoto({sha256:'0'.repeat(64),width:w,height:h});const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(ticket!==fileRequest)return;if(!imageReady&&digest!==project.photo.sha256){announce('A impressão digital desta imagem difere da fotografia do projeto.');return;}
    nextURL=URL.createObjectURL(file);const img=new Image();img.src=nextURL;await img.decode();const photo={sha256:digest,width:img.naturalWidth,height:img.naturalHeight};checkPhoto(photo);
    if(ticket!==fileRequest)return;
    if(!imageReady&&(photo.width!==project.photo.width||photo.height!==project.photo.height)){announce('As dimensões não correspondem ao projeto.');return;}
    if(digest!==project.photo.sha256){if((project.before.length||project.after.length||project.history.length)&&project.photo.sha256!==imageHash&&!confirm('Abrir outra peça? Salve o JSON atual para conservar a vistoria.'))return;
      const title=file.name.replace(/\.[^.]+$/,'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,120)||'Peça sem título';project={format:'acervo-v1',title,photo,before:[],after:[],history:[]};}
    revoke();localURL=nextURL;nextURL=null;$('image').src=localURL;$('image').alt=`Fotografia local de ${project.title}`;imageReady=true;setView('after');announce('Fotografia aberta no dispositivo.');
  }catch{if(ticket===fileRequest)announce('Escolha um JPEG ou PNG de até 10 MB e 16 megapixels.');}finally{if(nextURL)URL.revokeObjectURL(nextURL);}
};
$('project-file').onchange=async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;const ticket=++fileRequest;try{if(file.size>4000000)throw new Error();const next=validate(JSON.parse(await file.text()));if(ticket!==fileRequest)return;const same=imageReady&&next.photo.sha256===project.photo.sha256&&next.photo.width===project.photo.width&&next.photo.height===project.photo.height;const sample=next.photo.sha256===imageHash&&next.photo.width===840&&next.photo.height===560;if(!same){revoke();if(sample){$('image').src=defaultImage;$('image').alt='Prancha original com fragmento cerâmico azul';}else $('image').removeAttribute('src');}project=next;imageReady=same||sample;selected=null;setView('after');announce(imageReady?'Projeto aberto.':'Projeto aberto. Escolha a fotografia original para posicionar as marcações.');}catch{if(ticket===fileRequest)announce('O projeto JSON não passou pela verificação.');}};
try{const res=await fetch(sampleURL);if(!res.ok)throw new Error();project=validate(await res.json());render();}catch{announce('O estudo não pôde ser aberto. Verifique os arquivos da aplicação.');document.querySelectorAll('button').forEach(b=>b.disabled=true);}
