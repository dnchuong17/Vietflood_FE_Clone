"use client";

import { useEffect, useRef, useState } from 'react';
import { PhoneDemo, initialDemo, type Screen } from './phone-demo';
import styles from './phone-artwork.module.css';

type Device = ReturnType<typeof import('./phone-model').createPhone>;

export function PhoneArtwork() {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const device = useRef<Device>(undefined);
  const angle = useRef(-.26);
  const gesture = useRef<{id:number; x:number; start:number; moved:boolean} | null>(null);
  const suppress = useRef(false);
  const [sample,setSample] = useState(initialDemo);
  function update(patch: Partial<typeof initialDemo>) {
    setSample(current=>({...current,...patch}));
  }
  const [screen,setScreen] = useState<Screen>('welcome');
  const [expanded,setExpanded] = useState(false);
  const [back,setBack] = useState(false);
  function rotate(value:number) {
    angle.current=value;
    stage.current!.style.setProperty('--yaw',`${value}rad`);
    device.current?.rotate(value);
    setBack(Math.cos(value)<0);
  }
  function show(next:Screen) {
    rotate(0);
    if (next === 'welcome') setSample(initialDemo);
    setScreen(next);
    const dialog=modal.current!;
    if (!dialog.open && stage.current!.clientHeight < 590) { setExpanded(true); dialog.showModal(); }
  }
  useEffect(() => {
    const mount=host.current!;
    let visible=false, disposed=false, loading=false;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    async function update() {
      if (disposed) return;
      if (media.matches) {
        device.current?.dispose(); device.current=undefined;
        return;
      }
      if (!visible || document.hidden) return device.current?.pause();
      if (device.current) return device.current.resume();
      if (loading) return;
      loading=true;
      try {
        const {createPhone}=await import('./phone-model');
        if (disposed || media.matches || !visible || document.hidden) return;
        const phone=createPhone(mount);
        device.current=phone;
        phone?.rotate(angle.current);
        phone?.resume();
      } catch (error) { console.warn('Using static phone frame',error); }
      finally { loading=false; }
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; void update();});
    observer.observe(mount);
    media.addEventListener('change',update);
    document.addEventListener('visibilitychange',update);
    return () => {
      disposed=true;
      observer.disconnect();
      media.removeEventListener('change',update);
      document.removeEventListener('visibilitychange',update);
      device.current?.dispose(); device.current=undefined;
    };
  },[]);
  return <div className={styles.viewer} role="group" aria-label="Điện thoại VietFlood">
    <div className={styles.stage} ref={stage} data-side={back?'back':'front'}
      onPointerDown={e=>{
        if (!e.isPrimary || e.button!==0) return;
        suppress.current=false;
        gesture.current={id:e.pointerId,x:e.clientX,start:angle.current,moved:false};
      }}
      onPointerMove={e=>{
        const g=gesture.current;
        if (!g || g.id!==e.pointerId) return;
        const dx=e.clientX-g.x;
        if (!g.moved && Math.abs(dx)<7) return;
        if (!g.moved) e.currentTarget.setPointerCapture(e.pointerId);
        g.moved=true;
        suppress.current=true;
        rotate(g.start+dx*Math.PI/Math.min(320,e.currentTarget.clientWidth*.62));
      }}
      onPointerUp={()=>{gesture.current=null;}}
      onPointerCancel={()=>{gesture.current=null;}}
      onClickCapture={e=>{
        if (suppress.current && e.detail) { e.stopPropagation(); suppress.current=false; }
      }}>
      <div ref={host} className={styles.hardware} data-phone-artwork="" aria-hidden="true" />
      <div className={styles.frame} aria-hidden="true"><i/><i/><i/></div>
      <div className={styles.screen} inert={back || expanded} aria-hidden={back || expanded}>
        <PhoneDemo screen={screen} show={show} sample={sample} update={update}/>
      </div>
    </div>
    <div className={styles.tools} onKeyDown={e=>{
      if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
        e.preventDefault();
        rotate(angle.current+(e.key==='ArrowLeft'?-1:1)*Math.PI/6);
      }
    }}>
      <button onClick={()=>rotate(back?0:Math.PI)}>{back?'Mặt trước':'Mặt sau'}</button>
      <button onClick={()=>{rotate(0);setExpanded(true);modal.current!.showModal();}}>Dùng thử</button>
      <button onClick={()=>{rotate(-.26);setScreen('welcome');setSample(initialDemo);}}>Đặt lại</button>
    </div>
    <dialog ref={modal} onClose={()=>setExpanded(false)} aria-label="Dùng thử VietFlood" className={styles.dialog}>
      <button className={styles.close} onClick={()=>modal.current!.close()}>Đóng ×</button>
      <div className={styles.large}>{expanded && <PhoneDemo screen={screen} show={show} sample={sample} update={update}/>}</div>
    </dialog>
  </div>;
}