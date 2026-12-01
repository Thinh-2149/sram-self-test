function bist() {
  const passes=['Write 00','Read 00','Write FF','Read FF'];
  const init=(address=5,bit=2,stuck=-1)=>({address,bit,stuck,mem:Array(16).fill(0),pass:0,addr:0,ticks:0,fail:null});
  function tick(s) {
    if(s.pass===4 || s.fail) return;
    const expected=s.pass<2?0:255; s.ticks++;
    const mask=1<<s.bit;
    const physical=(v)=>s.addr!==s.address || s.stuck<0 ? v : s.stuck ? v|mask : v&~mask;
    if(s.pass%2===0) s.mem[s.addr]=physical(expected);
    else {
      const got=physical(s.mem[s.addr]);
      if(got!==expected) {s.fail={addr:s.addr,expected,got};return;}
    }
    if(++s.addr===16) {s.addr=0;s.pass++;}
  }
  return {init,tick,passes};
}
const m=bist();
const repeat=(n,fn)=>{for(let i=0;i<n;i++) fn(i);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
const bin=(n,w)=>n.toString(2).padStart(w,'0');

function runScenario(which){let s=m.init(),pass=false,actual='';const ticks=n=>repeat(n,()=>m.tick(s));
    s=m.init(which===2?15:5,which===2?7:2,[-1,0,1][which]);ticks(64);
    pass=which===0?s.pass===4&&!s.fail:equal(s.fail,which===1?{addr:5,expected:255,got:251}:{addr:15,expected:0,got:128});
    actual=s.fail?'Cell '+hex(s.fail.addr)+' · expected '+hex(s.fail.expected)+' · read '+hex(s.fail.got):'64 accesses · all cells passed';
return {s,pass,actual};}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,kind='',disabled=false)=>'<button data-act="'+esc(action)+'" class="'+kind+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const num=(label,key,value,min,max)=>'<label class="field">'+label+'<input type="number" data-field="'+key+'" min="'+min+'" max="'+max+'" step="1" value="'+value+'"></label>';
const select=(label,key,values,current)=>'<label class="field">'+label+'<select data-field="'+key+'">'+values.map(([v,l])=>'<option value="'+v+'" '+(String(v)===String(current)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
const group=(...parts)=>'<div class="group">'+parts.join('')+'</div>';
const hint=t=>'<p class="hint">'+esc(t)+'</p>';
const tags=a=>'<div class="tags">'+a.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>';
const svg=(w,h,label,body,cls='svgplot')=>'<svg class="'+cls+'" role="img" aria-label="'+esc(label)+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
const line=(x,y,a,b,col='var(--accent)',sw=2,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+col+'" stroke-width="'+sw+'" '+extra+'/>';
const dot=(x,y,r,col)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'"/>';
const label=(x,y,t,size=12,col='var(--dark)')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Consolas,monospace" font-size="'+size+'" fill="'+col+'">'+esc(t)+'</text>';
const pathline=(pts,color,width=3)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" points="'+pts.join(' ')+'"/>';
const kicker=t=>`<span class="eyebrow">${esc(t)}</span>`;
const metric=(k,v)=>`<div class="metric"><small>${esc(k)}</small><output>${esc(v)}</output></div>`;
const btns=(...a)=>`<div class="buttons">${a.join('')}</div>`;
const note=t=>`<p class="note">${esc(t)}</p>`;
const fmt=(n)=>String(n).padStart(2,'0');
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const info=(tag,title,description)=>`<div class="copy">${kicker(tag)}<h1>${title}</h1>${note(description)}</div>`;
const gridLines=(w,h,nx,ny,color)=>seq(nx+1,i=>line(w*i/nx,0,w*i/nx,h,color,1))+seq(ny+1,i=>line(0,h*i/ny,w,h*i/ny,color,1));
function bistPage(s,m){
 const array=s.mem.map((v,i)=>`<button class="die-cell ${i===s.address?'target':''} ${s.fail?.addr===i?'fault':''}" data-act="cell:${i}" aria-label="Select memory address ${hex(i)}"${i===s.address?' aria-pressed="true"':''}><small>@${hex(i)}</small><strong>${hex(v)}</strong></button>`).join('');
 const passes=m.passes.map((p,i)=>`<li class="${i===s.pass?'running':i<s.pass?'done':''}"><span>${fmt(i+1)}</span>${p}</li>`).join('');
 return `<div class="chip-stage"><div class="chip-title">${kicker('Built-in self-test')}<h1>Silicon inspection</h1><p>Select a memory cell and a stuck bit. The controller stops at the first mismatch.</p></div><div class="chip-station"><div class="test-probe"><h2>Fault probe</h2>${metric('Target','0x'+hex(s.address))}${select('Fault type','stuck',[[-1,'Healthy'],[0,'Stuck at 0'],[1,'Stuck at 1']],s.stuck)}${num('Bit index','bit',s.bit,0,7)}</div><div class="chip-package"><div class="die"><div class="die-mark"><b>SRAM</b><span>16 × 8</span></div><div class="die-array">${array}</div></div></div><div class="test-probe pass-probe"><h2>Test sequence</h2><ol>${passes}</ol></div></div><div class="chip-foot"><div class="probe-report">${kicker('Probe readout')}<strong>${s.fail?`Fault @${hex(s.fail.addr)} · expected ${hex(s.fail.expected)}, read ${hex(s.fail.got)}`:s.pass===4?'All 64 accesses passed':`${s.ticks} accesses · next @${hex(s.addr)}`}</strong></div>${btns(btn('Step access','step','',s.pass===4||!!s.fail),btn('Run self-test','finish','primary',s.pass===4||!!s.fail))}</div></div>`;
}
const $=id=>document.getElementById(id);
const cases=[["Healthy array","Four passes, 64 accesses"],["Stuck low","Bit 2 at 05 reads FB instead of FF"],["Last cell stuck high","Bit 7 at 0F reads 80 instead of 00"]];
let u={s:m.init(),chosen:-1,result:'',pulses:0,word:0};


function clearResult(){u.chosen=-1;u.result='';}
function draw(){
  $('lab').innerHTML=bistPage(u.s,m,u);
  $('result').textContent=u.result;
  $('cases').innerHTML=cases.map(([name,goal],i)=>'<button class="case" data-case="'+i+'"><b>'+esc(name)+'</b><span>'+esc(goal)+'</span></button>').join('');
}
$('reset').onclick=()=>{u.s=m.init();u.pulses=0;u.word=0;clearResult();draw();};
$('cases').onclick=e=>{const b=e.target.closest('[data-case]');if(!b)return;
  const id=+b.dataset.case, r=runScenario(id);u.s=r.s;u.pulses=0;u.word=u.s.prev??0;u.chosen=id;
  u.result=(r.pass?'Passed':'Failed')+' · '+r.actual;draw();$('testpop').hidePopover();$('testmenu').focus();};
$('all').onclick=()=>{$('dlgTitle').textContent='All 10 demos';$('dlgBody').innerHTML="<nav class=\"catalog\"><a href=\"https://thinh-2149.github.io/matrix-keypad-scanner/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/matrix-keypad-scanner/preview.jpg\" alt=\"\"><span>Matrix Keypad Scanner</span></a><a href=\"https://thinh-2149.github.io/quadrature-decoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/quadrature-decoder/preview.jpg\" alt=\"\"><span>Quadrature Dial Decoder</span></a><a href=\"https://thinh-2149.github.io/four-lane-sorter/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/four-lane-sorter/preview.jpg\" alt=\"\"><span>Four-Lane Sorting Network</span></a><a href=\"https://thinh-2149.github.io/integer-square-root/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/integer-square-root/preview.jpg\" alt=\"\"><span>Integer Square Root</span></a><a href=\"https://thinh-2149.github.io/run-length-encoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/run-length-encoder/preview.jpg\" alt=\"\"><span>Run-Length Stream Encoder</span></a><a href=\"https://thinh-2149.github.io/dds-wave-generator/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/dds-wave-generator/preview.jpg\" alt=\"\"><span>Digital Waveform Synthesizer</span></a><a href=\"https://thinh-2149.github.io/sram-self-test/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/sram-self-test/preview.jpg\" alt=\"\"><span>SRAM Self-Test Controller</span></a><a href=\"https://thinh-2149.github.io/interrupt-controller/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/interrupt-controller/preview.jpg\" alt=\"\"><span>Priority Interrupt Controller</span></a><a href=\"https://thinh-2149.github.io/byte-copy-dma/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/byte-copy-dma/preview.jpg\" alt=\"\"><span>Byte-Copy DMA Engine</span></a><a href=\"https://thinh-2149.github.io/triggered-logic-analyzer/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/triggered-logic-analyzer/preview.jpg\" alt=\"\"><span>Triggered Logic Analyzer</span></a></nav>";$('dialog').showModal();};
$('close').onclick=()=>$('dialog').close();
$('prev').onclick=()=>location.assign('https://thinh-2149.github.io/dds-wave-generator/');
$('next').onclick=()=>location.assign('https://thinh-2149.github.io/interrupt-controller/');
function act(action){const s=u.s,[what,arg]=action.split(':');clearResult();
if(what==='cell')u.s=m.init(+arg,s.bit,s.stuck);else repeat(what==='finish'?64:1,()=>m.tick(s));
  draw();
}
function change(key,value){const s=u.s;clearResult();
u.s=m.init(s.address,key==='bit'?value:s.bit,key==='stuck'?value:s.stuck);
  draw();
}
$('lab').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;act(a);if(e.detail===0)$('lab').querySelector('[data-act="'+CSS.escape(a)+'"]')?.focus({preventScroll:true});};

$('lab').onchange=e=>{
  const t=e.target;if(!t.dataset.field)return;
  const v=t.tagName==='INPUT'?Math.max(+t.min,Math.min(+t.max,Math.trunc(Number(t.value)||0))):Number(t.value);
  change(t.dataset.field,v);
};


draw();
const samplePanel=document.querySelector('.record');
let recording;
function showSamples(){
    if(!recording)return;
    const first=document.querySelector('#first-cycle');
    const offset=Math.min(recording.rows.length-1,Math.max(0,Math.floor(Number(first.value)||1)-1));
    first.value=offset+1;
    const rows=recording.rows.slice(offset,offset+16);
    document.querySelector('#recorded').innerHTML='<table><thead><tr>'+recording.signals.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    document.querySelector('#trace-status').textContent=`Icarus Verilog · cycles ${offset+1}–${offset+rows.length} of ${recording.rows.length}. Port values are hexadecimal.`;
}
samplePanel.addEventListener('toggle',async()=>{
    if(!samplePanel.open || recording)return;
    try{
        const revision=document.querySelector('meta[name="revision"]').content;
        const response=await fetch('samples.json?v='+encodeURIComponent(revision));
        if(!response.ok)throw Error('HTTP '+response.status);
        const data=await response.json();
        if(data.revision!==revision || !data.rows.length)throw Error('Trace revision unavailable');
        recording=data;
        document.querySelector('#first-cycle').max=recording.rows.length;
        showSamples();
    }catch(error){document.querySelector('#trace-status').textContent='Trace unavailable. Close and reopen to retry.';}
});
document.querySelector('#first-cycle').addEventListener('change',showSamples);
