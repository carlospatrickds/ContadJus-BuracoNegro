/* Motor de cálculo — reproduz as regras da planilha CONTJEFs "Buraco Negro".
   Datas de competência são 'AAAA-MM'; datas completas são 'AAAA-MM-DD'. */
const Motor=(()=>{
  const n15=x=>+(+x).toPrecision(15);
  const trunc=(x,d)=>{const p=10**d;return Math.trunc(n15(x*p))/p};
  const round=(x,d)=>{const p=10**d,s=x<0?-1:1;return s*Math.floor(n15(Math.abs(x)*p)+.5)/p};
  const add=(ym,k)=>{const [y,m]=ym.split('-').map(Number),t=y*12+m-1+k;return String(Math.floor(t/12)).padStart(4,'0')+'-'+String(t%12+1).padStart(2,'0')};
  const mes=d=>d.slice(0,7);
  const vig=(t,ym)=>{let v=null;for(const [a,b] of t){if(a>ym)break;v=b}return v};

  function tabelas(D,extra=[],original=false){
    const pos=D.pos.map(x=>x.slice()),min=D.minimo.slice(),teto=D.teto.slice();
    if(original)return{...D,pos,min,teto,fim:'2024-12'};
    const i=pos.findIndex(x=>x[0]==='2025-01');if(i>=0)pos.splice(i,1);
    const por={};for(const r of [...D.novos,...extra])por[r[0]]=r;
    for(const k of Object.keys(por).sort()){const [a,f,m,t]=por[k];
      if(f)pos.push([a,f]);min.push([a,m]);teto.push([a,t])}
    const ord=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0;pos.sort(ord);min.sort(ord);teto.sort(ord);
    const u=Object.keys(por).sort().pop()||'2024-12';
    return{...D,pos,min,teto,fim:u<'2024-12'?'2024-12':u.slice(0,4)+'-12'};
  }

  function rmi(e,T,original){
    const dib=mes(e.dib),ini=add(dib,-48),idx=Object.fromEntries(T.idx),ref=idx[add(dib,-1)],linhas=[];
    let soma=0,n=0;
    for(let k=0;k<48;k++){
      const c=add(ini,k),sc=+e.sc[c]||0,teto=vig(T.teto,c);
      /* a planilha só respeita "não aplicar teto" na 1ª linha (referência relativa) */
      const semTeto=original?(k===0?e.tetoSC==='NÃO':k===1&&e.tetoSB==='NÃO'):e.tetoSC==='NÃO';
      const cons=semTeto?sc:Math.min(sc,teto);
      const fator=round(ref/idx[add(c,-1)],c>='1989-02'?4:8);
      /* DIB em jan/1989: índices em cruzados, renda em cruzados novos */
      const corte=dib==='1989-01'?1000:1;
      /* Nestas competências o salário e o teto já estão na moeda nova, mas o índice
         do mês anterior ainda está na antiga: a planilha exige "1000" manual na coluna Div. */
      const mult=!original&&(c==='1989-01'||(c>='1985-11'&&c<='1986-03'))?1000:1;
      const cor=trunc(cons*fator*mult/corte,2);
      if(sc>0)n++;soma+=cor;linhas.push({c,sc,teto,cons,fator:n15(fator*mult),ajuste:mult>1,cor,limitado:cons<sc});
    }
    soma=round(soma,2);
    const div=e.div24==='SIM'?24:n,sb=div?trunc(soma/div,2):0,tetoSB=vig(T.teto,dib),min=vig(T.min,dib);
    const sbt=e.tetoSB==='NÃO'?sb:Math.min(sb,tetoSB);
    const bruta=trunc(sbt*e.coef,2),valor=Math.max(bruta,min);
    return{linhas,soma,n,div,sb,tetoSB,sbt,min,valor,noMinimo:bruta<=min,excede:sb>tetoSB,irt:sb>tetoSB?trunc(sb/tetoSB,4):1};
  }

  function evolucao(rmiVal,dibFull,T,o){
    const dib=mes(dibFull),L=[];let b=rmiVal;
    const lim=(c,b)=>{const t=vig(T.teto,c),m=vig(T.min,c);return{t,m,e:Math.max(o.tetoSB==='NÃO'?b:Math.min(b,t),m)}};
    const push=(c,f,ev)=>{const x=lim(c,b);L.push({c,base:b,teto:x.t,min:x.m,renda:x.e,f,ev})};
    push(dib,null,'DIB');
    for(const [c,regra] of T.pre){
      if(c<=dib)continue;let f=0;
      if(regra[0][0]==='*')f=regra[0][1];
      else for(const [op,m,i] of regra)if(op==='<='?dib<=m:dib===m){f=i;break}
      if(!f)continue;
      if(c==='1994-03'){const urv=dib==='1993-10'?633.3818:dib==='1993-11'?609.6611:f;b=trunc(b/urv,2);push(c,urv,'Conversão em URV')}
      else{const mil=c==='1989-01'||c==='1993-08';b=round(mil?b*f/1000:b*f,2);push(c,f,mil?'Reajuste e corte de três zeros':'Reajuste')}
    }
    if(o.irt>1){b=trunc(b*o.irt,2);push('1994-04',o.irt,'Reaproveitamento do teto')}
    if(o.recebida&&b>vig(T.teto,'1994-03'))b=vig(T.teto,'1994-03');
    for(const [c,f] of T.pos){
      if(f===null){push(c,null,c==='1998-12'?'Novo teto, EC 20/1998':'Novo teto, EC 41/2003');continue}
      if(f===1)continue;
      let fx=f;if(o.original&&o.recebida&&c==='2025-01')fx=1;
      b=trunc(b*fx,2);
      if(o.manter==='NÃO')b=Math.min(b,vig(T.teto,c));
      push(c,fx,'Reajuste');
    }
    return L;
  }
  function calcular(e,D,extra){
    const orig=e.modo==='planilha',T=tabelas(D,extra,orig),R=rmi(e,T,orig);
    const irt=e.dib>='1991-04-05'&&R.excede?R.irt:1;
    const dev=evolucao(R.valor,e.dib,T,{tetoSB:e.tetoSB,manter:e.manter,irt,original:orig});
    const rec=evolucao(e.rmi,e.dib,T,{tetoSB:'SIM',manter:'SIM',irt:1,recebida:true,original:orig});
    return{T,R,dev,rec};
  }
  return{calcular,tabelas,add,vig,trunc,round};
})();
if(typeof module!=='undefined')module.exports=Motor;
