export function discount(base:number, mode:string, raw:string){
  const cents=Math.round(base*100);
  const value=Number(raw);
  if(!/^\d+(\.\d{1,2})?$/.test(raw)||!Number.isSafeInteger(cents)||cents<2||value<=0)return null;
  const final=mode==="percent"?Math.round(cents*(10000-Math.round(value*100))/10000):
    mode==="final"?Math.round(value*100):0;
  if(!Number.isSafeInteger(final)||final<1||final>=cents)return null;
  return {price:final/100,saved:(cents-final)/100,percent:Math.round((cents-final)*10000/cents)/100};
}
