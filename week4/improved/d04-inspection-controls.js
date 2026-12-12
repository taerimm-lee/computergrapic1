/* 가상 구(arcball)에 포인터를 투영하는 기본 트랙볼.
   회전 상태는 쿼터니언이며 카메라의 eye/up을 함께 회전합니다. */
window.InspectionControls = function(canvas) {
  const normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
  const mul=(a,b)=>[
    a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
    a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
    a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
    a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  const rotate=(q,v)=>mul(mul(q,[...v,0]),[-q[0],-q[1],-q[2],q[3]]).slice(0,3);
  const state={target:[3,3,0],distance:30,rotation:[0,0,0,1],fov:45,near:.02,actions:0,minDistance:.8,locked:false};
  function home(){state.target=[3,3,0];state.distance=30;state.rotation=normalize(mul([0,Math.sin(.3),0,Math.cos(.3)],[Math.sin(-.22),0,0,Math.cos(.22)]));state.fov=45;state.near=.02;state.minDistance=.8;state.locked=false;}
  function setView(target,distance,yaw=0,minDistance=.2,pitch=0,near=.02){state.target=[...target];state.distance=distance;state.rotation=normalize(mul([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],[Math.sin(pitch/2),0,0,Math.cos(pitch/2)]));state.near=near;state.minDistance=minDistance;state.locked=false;}
  home();
  const obstacles=window.InspectionModel.boxes.filter(part=>/^(floor-|back-|roof-left|roof-right|roof-walkway|annex-floor|annex-back|annex-roof|partition-|column-|beam-)/.test(part.id));
  function safeFraction(start,delta,boxes=obstacles,margin=.06){
    let limit=1;
    for(const box of boxes){
      const hidden=window.InspectionViewer?.hidden;
      if(hidden&&(hidden.has(box.id)||hidden.has(box.group)))continue;
      const min=box.position.map((value,index)=>value-box.size[index]/2-margin);
      const max=box.position.map((value,index)=>value+box.size[index]/2+margin);
      if(start.every((value,index)=>value>min[index]&&value<max[index]))continue;
      let enter=0,exit=1;
      for(let axis=0;axis<3;axis++){
        if(Math.abs(delta[axis])<1e-9){if(start[axis]<min[axis]||start[axis]>max[axis]){enter=2;break;}continue;}
        const first=(min[axis]-start[axis])/delta[axis],second=(max[axis]-start[axis])/delta[axis];
        enter=Math.max(enter,Math.min(first,second));exit=Math.min(exit,Math.max(first,second));
      }
      if(enter<=exit&&enter<=1&&exit>=0)limit=Math.min(limit,Math.max(0,enter-0.001));
    }
    return limit;
  }
  function move(delta){
    const fraction=safeFraction(camera().eye,delta);
    state.target=state.target.map((value,index)=>value+delta[index]*fraction);
  }
  function cursorPoint(event){
    const rect=canvas.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return [...state.target];
    const x=2*(event.clientX-rect.left)/rect.width-1;
    const y=1-2*(event.clientY-rect.top)/rect.height;
    const tangent=Math.tan(state.fov*Math.PI/360);
    const direction=normalize(rotate(state.rotation,[x*tangent*rect.width/rect.height,y*tangent,-1]));
    const eye=camera().eye;
    let nearest=Infinity;
    for(const box of window.InspectionModel.boxes){
      const hidden=window.InspectionViewer?.hidden;
      if(hidden&&(hidden.has(box.id)||hidden.has(box.group)))continue;
      let enter=0,exit=Infinity;
      for(let axis=0;axis<3;axis++){
        const min=box.position[axis]-box.size[axis]/2,max=box.position[axis]+box.size[axis]/2;
        if(Math.abs(direction[axis])<1e-9){if(eye[axis]<min||eye[axis]>max){enter=Infinity;break;}continue;}
        const first=(min-eye[axis])/direction[axis],second=(max-eye[axis])/direction[axis];
        enter=Math.max(enter,Math.min(first,second));exit=Math.min(exit,Math.max(first,second));
      }
      if(enter<=exit&&exit>state.near)nearest=Math.min(nearest,enter>state.near?enter:exit);
    }
    if(!Number.isFinite(nearest)){
      const forward=rotate(state.rotation,[0,0,-1]);
      nearest=state.distance/Math.max(.01,forward.reduce((sum,value,index)=>sum+value*direction[index],0));
    }
    return eye.map((value,index)=>value+direction[index]*nearest);
  }
  function zoomAt(event){
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1);
    const distance=Math.max(state.minDistance,Math.min(100,state.distance*Math.exp(delta*.001)));
    const factor=distance/state.distance;
    const eye=camera().eye;
    const anchor=delta<0?cursorPoint(event):state.target;
    const movement=eye.map((value,index)=>(anchor[index]-value)*(1-factor));
    const fraction=safeFraction(eye,movement,window.InspectionModel.boxes,.2);
    const applied=1+(factor-1)*fraction;
    state.target=state.target.map((value,index)=>anchor[index]+(value-anchor[index])*applied);
    state.distance*=applied;
  }
  let drag=null;
  canvas.style.touchAction='none';
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(state.locked)return;
    if(drag || ![0,2].includes(e.button))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2};
    state.actions++;canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;
    if(drag.pan){
      const r=canvas.getBoundingClientRect(),unit=2*state.distance*Math.tan(state.fov*Math.PI/360)/Math.max(1,r.height);
      const right=rotate(state.rotation,[1,0,0]),horizontal=Math.hypot(right[0],right[2]);
      if(horizontal>1e-6)move([-dx*unit*right[0]/horizontal,dy*unit,-dx*unit*right[2]/horizontal]);
    }else{
      const yaw=-dx*.003,pitch=-dy*.003;
      const yawRotation=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];
      const pitchRotation=[Math.sin(pitch/2),0,0,Math.cos(pitch/2)];
      const next=normalize(mul(mul(yawRotation,state.rotation),pitchRotation));
      const start=camera().eye,offset=rotate(next,[0,0,state.distance]);
      const delta=state.target.map((value,index)=>value+offset[index]-start[index]);
      if(safeFraction(start,delta)>=1)state.rotation=next;
    }
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(state.locked)return;zoomAt(e);state.actions++;},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key))return;e.preventDefault();state.actions++;
    if(e.key==='Home'){home();return;}
    if(state.locked)return;
    if(e.key==='+')state.distance=Math.max(state.minDistance,state.distance/1.12);
    else if(e.key==='-')state.distance=Math.min(100,state.distance*1.12);
    else {
      const step=Math.max(.08,state.distance*.04);
      if(e.key==='ArrowUp'||e.key==='ArrowDown')move([0,e.key==='ArrowUp'?step:-step,0]);
      else {
        const right=rotate(state.rotation,[1,0,0]);
        const horizontal=Math.hypot(right[0],right[2]);
        if(horizontal>1e-6){const direction=e.key==='ArrowRight'?step:-step;move([direction*right[0]/horizontal,0,direction*right[2]/horizontal]);}
      }
    }
  });
  function camera(){const offset=rotate(state.rotation,[0,0,state.distance]);return {eye:state.target.map((v,i)=>v+offset[i]),target:[...state.target],up:rotate(state.rotation,[0,1,0]),near:state.near};}
  return {state,home,camera,setView};
};
