/* Gerador de PDF A4 sem bibliotecas: títulos, pares rótulo/valor e tabelas com cabeçalho repetido. */
const Pdf=(()=>{
  const LG='278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
  const larg=(s,t,b)=>{let w=0;for(const c of String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,''))w+=LG[c.charCodeAt(0)-32]||556;return w*t/1000*(b?1.07:1)};
  const txt=s=>String(s??'').normalize('NFC').replace(/[^\x20-\x7e\xa0-\xff]/g,'?').replace(/[\\()]/g,'\\$&');
  const quebra=(s,w,t,b)=>{const L=[];let l='';for(let p of String(s??'').split(/\s+/)){
    while(larg(p,t,b)>w){let k=p.length;while(k>1&&larg(p.slice(0,k),t,b)>w)k--;if(l){L.push(l);l=''}L.push(p.slice(0,k));p=p.slice(k)}
    if(l&&larg(l+' '+p,t,b)>w){L.push(l);l=p}else l=l?l+' '+p:p}L.push(l);return L};
  return class{
    constructor(titulo){this.t=titulo;this.p=[];this.W=595;this.H=842;this.m=42;this.nova()}
    nova(){this.o=[];this.p.push(this.o);this.y=this.H-this.m}
    cabe(h){if(this.y-h<this.m+18){this.nova();return false}return true}
    s(x,y,s,t=9,b=false,dir=false){if(dir)x-=larg(s,t,b);this.o.push(`BT /${b?'B':'R'} ${t} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${txt(s)}) Tj ET`)}
    linha(y,w=.4,c=.7){this.o.push(`${c} G ${w} w ${this.m} ${y.toFixed(2)} m ${this.W-this.m} ${y.toFixed(2)} l S`)}
    h1(s){for(const l of quebra(s,this.W-2*this.m,17,true)){this.y-=20;this.s(this.m,this.y,l,17,true)}this.y-=6}
    h2(s,reserva=60){this.cabe(26+reserva);this.y-=24;this.s(this.m,this.y,s,12,true);this.y-=6}
    texto(s){for(const l of quebra(s,this.W-2*this.m,9.5)){this.cabe(14);this.y-=14;this.s(this.m,this.y,l,9.5)}}
    pares(a){for(const [k,v] of a){const L=quebra(v||'-',330,9.5);this.cabe(L.length*12+4);L.forEach((l,i)=>{this.y-=12;if(!i)this.s(this.m,this.y,k,9.5,true);this.s(this.m+180,this.y,l,9.5)});this.y-=4;this.linha(this.y)}}
    tabela(cab,linhas,pesos,esq=[0]){
      const T=8,tot=pesos.reduce((a,b)=>a+b),U=this.W-2*this.m;let x=this.m;const C=pesos.map(p=>{const w=p/tot*U,r=[x,w];x+=w;return r});
      const cel=(s,i,y,b)=>esq.includes(i)?this.s(C[i][0]+2,y,s,T,b):this.s(C[i][0]+C[i][1]-3,y,s,T,b,true);
      const topo=()=>{const Q=cab.map((c,i)=>quebra(c,C[i][1]-5,T,true)),n=Math.max(...Q.map(q=>q.length));Q.forEach((q,i)=>q.forEach((l,k)=>cel(l,i,this.y-11-(n-q.length+k)*10,true)));this.y-=n*10+6;this.linha(this.y,1,0)};
      topo();for(const l of linhas){const Q=l.map((c,i)=>quebra(c,C[i][1]-5,T)),n=Math.max(...Q.map(q=>q.length)),h=n*10+4;if(!this.cabe(h))topo();
        Q.forEach((q,i)=>q.forEach((s,k)=>cel(s,i,this.y-10-k*10)));this.y-=h;this.linha(this.y)}}
    bytes(){
      const n=this.p.length,O=[];O[1]='<</Type/Catalog/Pages 2 0 R/Lang(pt-BR)>>';O[2]=`<</Type/Pages/Count ${n}/Kids[${this.p.map((_,i)=>`${6+2*i} 0 R`).join(' ')}]>>`;
      O[3]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>';O[4]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>';O[5]=`<</Title(${txt(this.t)})>>`;
      this.p.forEach((o,i)=>{this.o=o;this.s(this.W-this.m,26,`Página ${i+1} de ${n}`,8,false,true);const c=o.join('\n');
        O[6+2*i]=`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.W} ${this.H}]/Resources<</Font<</R 3 0 R/B 4 0 R>>>>/Contents ${7+2*i} 0 R>>`;O[7+2*i]=`<</Length ${c.length}>>\nstream\n${c}\nendstream`});
      let s='%PDF-1.4\n';const pos=[];for(let i=1;i<O.length;i++){pos[i]=s.length;s+=`${i} 0 obj\n${O[i]}\nendobj\n`}
      const x=s.length;s+=`xref\n0 ${O.length}\n0000000000 65535 f \n`+pos.slice(1).map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${O.length}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF`;
      return Uint8Array.from(s,c=>c.charCodeAt(0))}
  }})();
