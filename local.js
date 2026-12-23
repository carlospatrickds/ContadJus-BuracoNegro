/* Uso fora do Claude: guarda os cálculos no navegador e baixa arquivos direto. */
if(!window.claude){
  const K='rbn-banco',le=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch{return{}}},grava=b=>localStorage.setItem(K,JSON.stringify(b));
  const doc=p=>({set:async v=>{const b=le();b[p]=v;grava(b)},delete:async()=>{const b=le();delete b[p];grava(b)},onSnapshot:f=>{const v=le()[p];f({exists:!!v,data:()=>v})}});
  const collection=c=>({onSnapshot:f=>f({docs:Object.entries(le()).filter(([p])=>p.startsWith(c+'/')).map(([p,v])=>({id:p.slice(c.length+1),data:()=>v}))})});
  const save=async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
  window.claude={use:async n=>n==='db'?{doc,collection}:n==='downloads'?{save}:null};
}
