"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {countOffers} from "./count";

export function OfferBadge({count}:{count:number}) {
  if (!count) return null;
  const label = count === 1 ? "1 ofrecimiento sin ver" : `${count} ofrecimientos sin ver`;
  return <span title={label} aria-label={label} className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">{count>99?"99+":count}</span>;
}

export function OffersLink({clubId}:{clubId:string}) {
  const [count,setCount]=useState(0);
  useEffect(()=>{
    let version=0;
    async function refresh(){
      if(document.hidden) return;
      const current=++version;
      try {
        const value=await countOffers(clubId);
        if(current===version && value!==null) setCount(value);
      } catch { /* Keep the last confirmed count until the next poll. */ }
    }
    function sync(event:Event){
      const data=(event as CustomEvent).detail;
      if(data.clubId===clubId){version++;setCount(data.count);}
    }
    void refresh();
    const timer=setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("clubsmart:offers",sync);
    return ()=>{
      version++;
      clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("clubsmart:offers",sync);
    };
  },[clubId]);
  return <Link prefetch={false} href="/panel/profes" className="flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700">
    Profes <OfferBadge count={count}/>
  </Link>;
}
