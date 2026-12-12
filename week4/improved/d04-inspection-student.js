(() => {
  'use strict';
  const viewer = window.InspectionViewer;
  if (!viewer) return;
  const {canvas, model, controls, hidden} = viewer;
  const host = document.querySelector('#student-ui');
  host.innerHTML = `
    <div class="status" aria-live="polite"><small id="progress"></small><strong id="current"></strong><p id="task"></p></div>
    <label for="point-select">관찰 지점</label><select id="point-select"></select>
    <div class="actions"><button class="btn" id="previous" type="button">이전</button><button class="btn" id="next" type="button">다음</button></div>
    <div class="section"><h2>구조물 표시</h2><div class="visibility-list" id="visibility-list"></div><p id="visibility-status" aria-live="polite"></p><button class="btn" id="restore" type="button">숨긴 구조물 모두 복원</button></div>`;
  const select = host.querySelector('#point-select');
  const current = host.querySelector('#current');
  const progress = host.querySelector('#progress');
  const task = host.querySelector('#task');
  const viewLabel = document.querySelector('#view-label');
  const guides = document.querySelector('#comparison-guides');
  const visited = new Set();
  let selected = -1;
  const option = document.createElement('option');
  option.value = '-1'; option.textContent = '전체 보기'; select.appendChild(option);
  model.tasks.forEach((point,index) => {
    const item = document.createElement('option');
    item.value = String(index); item.textContent = `${point.id} · ${point.name}`; select.appendChild(item);
  });
  const groups = [
    {label:'옥상과 태양광 패널',match:id=>id.startsWith('roof-')||id.startsWith('solar-')||id==='annex-roof'},
    {label:'1층 바닥',match:id=>id==='floor-0'},
    {label:'2층 바닥',match:id=>id==='floor-1'||id==='bridge'},
    {label:'3층 바닥',match:id=>id==='floor-2'},
    {label:'뒤쪽 벽',match:id=>id.startsWith('back-')||id==='annex-back'},
    {label:'실내 칸막이',match:id=>id.startsWith('partition-')},
    {label:'난간',match:id=>id.startsWith('rail-')||id.startsWith('bridge-rail-')},
    {label:'기둥과 보',match:id=>id.startsWith('column-')||id.startsWith('beam-')||id.startsWith('annex-pillar-')},
  ];
  const list = host.querySelector('#visibility-list');
  const visibilityStatus = host.querySelector('#visibility-status');
  const inputs = groups.map(group=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox'; input.checked=true;
    label.append(input,document.createTextNode(group.label)); list.appendChild(label);
    input.addEventListener('change',()=>{
      model.boxes.filter(part=>group.match(part.id)).forEach(part=>input.checked?hidden.delete(part.id):hidden.add(part.id));
      updateVisibility();
    });
    return input;
  });
  function updateVisibility(){
    const names=groups.filter((group,index)=>!inputs[index].checked).map(group=>group.label);
    visibilityStatus.textContent=names.length?`숨김 ${names.length}개: ${names.join(', ')}`:'모든 구조물 표시 중';
  }
  host.querySelector('#restore').addEventListener('click',()=>{hidden.clear();inputs.forEach(input=>input.checked=true);updateVisibility();});
  updateVisibility();
  function fitDistance(point){
    const aspect=Math.max(.1,canvas.clientWidth/Math.max(1,canvas.clientHeight));
    const halfHeight=Math.max(point.size[1]*1.6,point.size[0]*1.15/aspect,.32);
    return Math.max(halfHeight/Math.tan(controls.state.fov*Math.PI/360),.65);
  }
  function setPoint(index){
    selected=index;
    select.value=String(index);
    viewer.render=null;
    guides.replaceChildren();
    controls.state.locked=false;
    if(index<0){
      controls.home(); viewer.viewInfo='전체 보기 · 원근'; viewLabel.textContent=viewer.viewInfo;
      current.textContent='전체 보기'; task.textContent='관찰할 지점을 선택하세요.';
    }else{
      const point=model.tasks[index];
      visited.add(point.id);
      current.textContent=`${point.id} · ${point.name}`; task.textContent=point.task;
      if(index<model.poi.length){
        const roof=point.id==='P4';
        controls.setView(point.position,roof?Math.max(2.2,fitDistance(point)):fitDistance(point),point.yaw,roof?.9:Math.max(.25,point.size[0]*.5),roof?-.30:0,roof?.01:.02);
        viewer.viewInfo=`${point.id} · 명판 원근`; viewLabel.textContent=viewer.viewInfo;
      }else{
        const side=point.id==='O2';
        const members=point.members.map(id=>model.boxes.find(box=>box.id===id));
        const target=[...point.position];
        if(side){
          target[0]=(members[0].position[0]+members[1].position[0])/2;
          target[1]=(members[0].position[1]+members[1].position[1])/2;
          target[2]=(members[0].position[2]+members[1].position[2])/2;
        }
        const distance=side?16-target[0]:25;
        controls.setView(target,distance,side?Math.PI/2:0); controls.state.locked=true;
        viewer.viewInfo=`${point.id} · ${side?'오른쪽 측면':'전면'} 직교`; viewLabel.textContent=viewer.viewInfo;
        const lines=(side?members:[members[0]]).map((member,index)=>{
          const line=document.createElement('div');line.className=`guide ${side?'vertical':'horizontal'}`;
          const label=document.createElement('span');label.textContent=side?`${index?'B':'A'} 앞쪽`:'패널 상단';
          line.appendChild(label);guides.appendChild(line);return line;
        });
        viewer.render=()=>{
          const aspect=canvas.width/canvas.height;
          const halfHeight=Math.max(2.6,2.4/aspect);
          const eye=side?[16,target[1],target[2]]:[target[0],target[1],target[2]+25];
          if(side)members.forEach((member,index)=>{
            const front=member.position[2]+member.size[2]/2;
            lines[index].style.left=`${50+50*(target[2]-front)/(halfHeight*aspect)}%`;
          });
          else lines[0].style.top=`${50-50*(members[0].position[1]+members[0].size[1]/2-target[1])/halfHeight}%`;
          viewLabel.textContent=`${viewer.viewInfo} · 회전 잠금 · ${side?'가로 -z':'가로 +x'} / 세로 +y · ${(2*halfHeight/canvas.clientHeight).toFixed(3)} m/px`;
          viewer.drawView({eye,target,up:[0,1,0],orthographic:true,halfHeight,near:.02,far:side?7.5:180});
        };
      }
    }
    progress.textContent=`${index<0?'전체':`${index+1} / ${model.tasks.length}`} · 방문 ${visited.size} / ${model.tasks.length}`;
    host.querySelector('#previous').disabled=index===0;
    host.querySelector('#next').disabled=index===model.tasks.length-1;
  }
  select.addEventListener('change',()=>setPoint(Number(select.value)));
  host.querySelector('#previous').addEventListener('click',()=>setPoint(selected<0?model.tasks.length-1:Math.max(0,selected-1)));
  host.querySelector('#next').addEventListener('click',()=>setPoint(Math.min(model.tasks.length-1,selected+1)));
  document.querySelector('#home').addEventListener('click',()=>setPoint(-1));
  canvas.addEventListener('keydown',event=>{if(event.key==='Home')setPoint(-1);});
  new ResizeObserver(()=>{
    if(selected>=0 && selected<model.poi.length){
      controls.state.distance=Math.max(controls.state.distance,fitDistance(model.poi[selected]));
    }
  }).observe(canvas);
  setPoint(-1);
})();
