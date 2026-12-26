const fs=require('fs'),zlib=require('zlib'),vm=require('vm');
const parts=Array.from({length:12},(_,i)=>'public/classroom_payload.part-'+String(i+1).padStart(2,'0')+'.b64');
let encoded='';
for(const p of parts){if(!fs.existsSync(p))throw new Error('Missing '+p);encoded+=fs.readFileSync(p,'utf8').trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,'base64')).toString('utf8');

function replaceOnce(oldText,newText,label){
  const count=html.split(oldText).length-1;
  if(count!==1)throw new Error(label+': expected exactly one source match, found '+count);
  html=html.replace(oldText,newText);
}
function replaceRange(startText,endText,newText,label){
  const start=html.indexOf(startText),end=html.indexOf(endText,start+startText.length);
  if(start<0||end<0)throw new Error(label+': source range not found');
  html=html.slice(0,start)+newText+'\n'+html.slice(end);
}

// The existing seat platform hid the stair blocks. Shorten it to make a visible aisle flight.
replaceOnce(
  'const tier=addBox(cinemaRoomRoot,bank.width+.24,.4,3.20,bank.centerX,rowHeight-.20,rowZ,cinTierMat,false,true);',
  'const tier=addBox(cinemaRoomRoot,bank.width+.24,.4,2.38,bank.centerX,rowHeight-.20,rowZ,cinTierMat,false,true);',
  'shorten seat platform depth'
);

// High-contrast stair finishes, clearly different from the black floor and risers.
replaceOnce(
  '  state.cinemaSeatGlowMeshes=[];',
  `  state.cinemaSeatGlowMeshes=[];
  const cinemaStairTreadMat=new THREE.MeshStandardMaterial({color:0x737d89,roughness:.82,metalness:.08});
  const cinemaStairRiserMat=new THREE.MeshStandardMaterial({color:0x414a55,roughness:.88,metalness:.04});
  const cinemaStairNosingMat=new THREE.MeshStandardMaterial({color:0xd5e0eb,roughness:.48,metalness:.16,emissive:0x566779,emissiveIntensity:.72});
  const cinemaStairEdgeMat=new THREE.MeshStandardMaterial({color:0x9aa9b8,roughness:.55,metalness:.18,emissive:0x25313d,emissiveIntensity:.35});`,
  'add visible stair materials'
);

// Three visible treads (each about 13.3 cm high) form one 40 cm level transition.
replaceRange(
  '    // Each aisle contains three-step flights. Each tread rises 40cm and three treads form one stacked flight.',
  '    for(const bank of cinemaBanks){',
  `    // Three high-contrast treads per aisle. A complete flight rises 40 cm.
    if(row<9){
      const transition=row+1,stairCenterZ=26.175+transition*3.25;
      const baseHeight=row*.4,stepRise=.4/3,treadDepth=.26,stairWidth=1.48;
      const flightStartZ=stairCenterZ-(treadDepth*3)/2;
      for(const laneX of cinemaStairLaneXs){
        for(let step=0;step<3;step++){
          const topHeight=baseHeight+(step+1)*stepRise;
          const treadZ=flightStartZ+(step+.5)*treadDepth;
          const tread=addBox(cinemaRoomRoot,stairWidth,.14,treadDepth,laneX,topHeight-.07,treadZ,cinemaStairTreadMat,false,true);
          tread.userData.nonCollidingDecoration=true;tread.userData.cinemaStairStep=true;
          tread.userData.stairFlight=transition;tread.userData.stepWithinFlight=step+1;
          tread.userData.stepRise=stepRise;tread.userData.stepTop=topHeight;
          const riser=addBox(cinemaRoomRoot,stairWidth,stepRise,.065,laneX,baseHeight+step*stepRise+stepRise/2,flightStartZ+(step+1)*treadDepth-.032,cinemaStairRiserMat,false,true);
          riser.userData.nonCollidingDecoration=true;riser.userData.cinemaStairRiser=true;riser.userData.stairFlight=transition;
          const nosing=addBox(cinemaRoomRoot,stairWidth+.035,.032,.085,laneX,topHeight-.016,flightStartZ+step*treadDepth+.045,cinemaStairNosingMat,false,false);
          nosing.userData.nonCollidingDecoration=true;nosing.userData.cinemaStairNosing=true;
        }
        for(const side of [-1,1]){
          const edge=addBox(cinemaRoomRoot,.045,.08,.82,laneX+side*(stairWidth/2-.025),baseHeight+.035,stairCenterZ,cinemaStairEdgeMat,false,false);
          edge.userData.nonCollidingDecoration=true;edge.userData.cinemaStairEdge=true;
        }
      }
    }`,
  'replace hidden cinema stair markers'
);

// Make collision-free walking height follow the exact positions of the visible treads.
replaceOnce(
  'function getCinemaGroundHeight(x,z){if(!isInsideCinema(x,z))return 0;const row=Math.floor((z-26.175)/3.25);return Math.max(0,Math.min(9,row))*.4;}',
  `function getCinemaStairLaneCenters(){
  const counts=[3,6,3,3,6,3],spacing=.92,gap=1.58;
  const span=counts.reduce((sum,count)=>sum+count*spacing,0)+gap*(counts.length-1);
  const lanes=[];let cursor=-span/2;
  for(let i=0;i<counts.length-1;i++){cursor+=counts[i]*spacing;lanes.push(cursor+gap/2);cursor+=gap;}
  lanes.unshift(-18.5);lanes.push(18.5);return lanes;
}
function getCinemaGroundHeight(x,z){
  if(!isInsideCinema(x,z))return 0;
  const onStairLane=getCinemaStairLaneCenters().some(laneX=>Math.abs(x-laneX)<=.82);
  if(!onStairLane){const row=Math.floor((z-26.175)/3.25);return Math.max(0,Math.min(9,row))*.4;}
  const stepRise=.4/3,treadDepth=.26;
  for(let transition=1;transition<=9;transition++){
    const center=26.175+transition*3.25,start=center-treadDepth*1.5,base=(transition-1)*.4;
    if(z<start)return base;
    if(z<start+treadDepth)return base+stepRise;
    if(z<start+treadDepth*2)return base+stepRise*2;
    if(z<start+treadDepth*3)return base+.4;
  }
  return 3.6;
}`,
  'align cinema movement height with stair treads'
);

// Add a YouTube URL input and "Complete" button to the cinema menu.
replaceOnce(
  '  <div id="cinema-queue-box">',
  `  <div id="cinema-url-controls" class="cinema-url-controls">
    <label for="cinema-embed-url">映画の埋め込みURL（YouTube）</label>
    <div class="cinema-url-entry"><input id="cinema-embed-url" type="url" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/embed/GOaHLXeZ_FI"><button id="cinema-embed-submit" class="ui-btn primary" type="button" disabled>完了</button></div>
    <small>YouTubeの埋め込みURL・動画URL・Google画像検索の元動画リンクを貼り付けできます。</small>
  </div>
  <div id="cinema-queue-box">`,
  'add cinema YouTube URL input'
);

// Add a separate iframe surface that will be positioned over the actual 3D screen.
replaceOnce(
  '<video id="cinema-video" playsinline preload="auto" crossorigin="anonymous"></video>',
  `<div id="cinema-embed-stage" aria-label="プロジェクター上映画面" style="display:none;position:fixed;z-index:16;overflow:hidden;background:#000;pointer-events:auto">
  <iframe id="cinema-embed-player" title="映画館プロジェクター" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" style="width:100%;height:100%;border:0;background:#000" loading="eager"></iframe>
</div>
<video id="cinema-video" playsinline preload="auto" crossorigin="anonymous"></video>`,
  'add projector iframe stage'
);

replaceOnce(
  '#cinema-queue-list .cinema-queue-cancel:disabled{opacity:.5;cursor:wait}\n</style>',
  `#cinema-queue-list .cinema-queue-cancel:disabled{opacity:.5;cursor:wait}
#cinema-hud .cinema-url-controls{display:flex;flex-direction:column;gap:5px;width:100%;border-top:1px solid #69867d;padding-top:8px}
#cinema-hud .cinema-url-controls label{font-size:11px;font-weight:750;color:#fff}
#cinema-hud .cinema-url-entry{display:flex;gap:6px;align-items:center;width:100%}
#cinema-hud #cinema-embed-url{flex:1;min-width:0;height:36px;padding:7px 9px;border:1px solid #82958e;border-radius:8px;background:#f7f7f2;color:#1d3034;font-size:11px}
#cinema-hud .cinema-url-controls small{font-size:9px;color:#c9ddd3;line-height:1.45}
#cinema-embed-stage{box-sizing:border-box;background:#000;box-shadow:0 0 22px #000a;outline:1px solid #1c2229}`,
  'style cinema URL field and iframe'
);

// Replace the screen overlay before inserting the YouTube helper functions.
replaceRange(
  'function updateCinemaScreenOverlay(){',
  'function isAllowedCinemaMedia(url){',
  `function updateCinemaScreenOverlay(){
  $('cinema-hud').classList.toggle('show',state.room==='cinema');
  $('cinema-video').classList.remove('show');
  const stage=$('cinema-embed-stage');if(!stage)return;
  if(!state.cinemaEmbedUrl||state.room!=='cinema'||!state.cinemaScreen){stage.style.display='none';return;}
  const screen=state.cinemaScreen;screen.updateMatrixWorld(true);
  const width=Number(screen.geometry?.parameters?.width)||36;
  const height=Number(screen.geometry?.parameters?.height)||8;
  const corners=[[-width/2,height/2],[width/2,height/2],[-width/2,-height/2],[width/2,-height/2]];
  const points=corners.map(([x,y])=>projectToScreen(screen.localToWorld(new THREE.Vector3(x,y,0))));
  const left=Math.max(0,Math.min(...points.map(p=>p.x))),top=Math.max(0,Math.min(...points.map(p=>p.y)));
  const right=Math.min(innerWidth,Math.max(...points.map(p=>p.x))),bottom=Math.min(innerHeight,Math.max(...points.map(p=>p.y)));
  if(right-left<24||bottom-top<18){stage.style.display='none';return;}
  stage.style.left=left+'px';stage.style.top=top+'px';
  stage.style.width=(right-left)+'px';stage.style.height=(bottom-top)+'px';stage.style.display='block';
}
function extractCinemaYoutubeId(raw){
  try{
    let u=new URL(String(raw||'').trim());
    if((u.hostname==='google.com'||u.hostname==='www.google.com')&&u.pathname==='/imgres'){
      const target=u.searchParams.get('imgrefurl')||u.searchParams.get('url')||'';
      if(!target)return null;u=new URL(target);
    }
    const host=u.hostname.toLowerCase();let id='';
    if(host==='youtu.be')id=u.pathname.split('/').filter(Boolean)[0]||'';
    else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
      if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
      else {const m=u.pathname.match(/^\\/(?:embed|shorts|live)\\/([A-Za-z0-9_-]{11})\\/?$/);if(m)id=m[1];}
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
  }catch(_){return null;}
}
function buildCinemaYoutubeEmbedUrl(videoId,autoplay=true){
  if(!/^[A-Za-z0-9_-]{11}$/.test(String(videoId||'')))return null;
  const u=new URL('https://www.youtube-nocookie.com/embed/'+videoId);
  u.searchParams.set('autoplay',autoplay?'1':'0');u.searchParams.set('mute','1');
  u.searchParams.set('playsinline','1');u.searchParams.set('enablejsapi','1');
  u.searchParams.set('origin',location.origin);u.searchParams.set('rel','0');return u.href;
}
function loadCinemaYoutubeApi(){
  if(window.YT&&window.YT.Player)return Promise.resolve();
  if(state.cinemaYoutubeApiPromise)return state.cinemaYoutubeApiPromise;
  state.cinemaYoutubeApiPromise=new Promise((resolve,reject)=>{
    const previous=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=()=>{try{if(typeof previous==='function')previous();}catch(_){}resolve();};
    const script=document.createElement('script');script.id='classroom-youtube-iframe-api';
    script.src='https://www.youtube.com/iframe_api';script.async=true;
    script.onerror=()=>reject(new Error('YouTubeプレイヤーAPIを読み込めませんでした。'));
    document.head.appendChild(script);
  });
  return state.cinemaYoutubeApiPromise;
}
async function attachCinemaYoutubePlayer(autoplay){
  const target=$('cinema-embed-player');if(!target)return;
  try{
    await loadCinemaYoutubeApi();
    if(!$('cinema-embed-player'))return;
    state.cinemaYoutubePlayer=new YT.Player('cinema-embed-player',{
      events:{
        onReady:event=>{
          try{event.target.mute();if(state.cinemaAudioUnlocked)event.target.unMute();
            if(autoplay)event.target.playVideo();else event.target.pauseVideo();}catch(_){}
        },
        onStateChange:event=>{
          if(event.data===0)finishCinemaPlayback();
          if(event.data===1)state.cinemaDesiredPlaying=true;
          if(event.data===2)state.cinemaDesiredPlaying=false;
        }
      }
    });
  }catch(error){console.warn('YouTube iframe API',error);toast('動画は表示できますが、自動で次の予約へ進む連携を開始できませんでした。');}
}
function destroyCinemaYoutubePlayer(){try{state.cinemaYoutubePlayer?.destroy?.();}catch(_){}state.cinemaYoutubePlayer=null;}
function isAllowedCinemaMedia(url){`,
  'project iframe on screen and add YouTube helpers'
);

// Replace the cinema sync handler; file uploads retain their existing signed-URL path.
replaceRange(
  'async function applyCinemaVideoState(payload,broadcast=false){',
  'async function loadCinemaState(){',
  `async function applyCinemaVideoState(payload,broadcast=false){
  state.applyingCinemaSync=true;
  const video=$('cinema-video'),stage=$('cinema-embed-stage');
  const clear=()=>{
    destroyCinemaYoutubePlayer();state.cinemaEmbedUrl=null;stage.style.display='none';stage.replaceChildren();
    video.pause();video.removeAttribute('src');video.load();video.dataset.queueId='';
    state.cinemaTexture?.dispose?.();state.cinemaTexture=null;
    if(state.cinemaScreen){state.cinemaScreen.material.map=null;if(state.cinemaScreen.material.color)state.cinemaScreen.material.color.set(0x101827);state.cinemaScreen.material.needsUpdate=true;}
    state.cinemaMediaPath=null;state.cinemaMediaName=null;state.cinemaMediaMime=null;
    state.cinemaControllerId=null;state.cinemaVideoQueueId=null;
  };
  if(!payload||payload.clear||(!payload.media_path&&!payload.url)){
    state.cinemaDesiredPlaying=false;clear();setTimeout(()=>{state.applyingCinemaSync=false;},250);return;
  }
  try{
    const youtubeMedia=String(payload.media_mime||'').toLowerCase()==='video/youtube';
    let url=payload.url||null;
    if(payload.media_path){
      if(youtubeMedia){
        const match=String(payload.media_path).match(/\\/youtube\\/([A-Za-z0-9_-]{11})$/);
        if(!match)throw new Error('YouTube動画IDの保存形式が不正です。');
        url=buildCinemaYoutubeEmbedUrl(match[1],payload.action==='play');
        state.cinemaMediaPath=payload.media_path;state.cinemaMediaName=payload.media_name||'YouTube動画';
        state.cinemaMediaMime='video/youtube';
      }else{
        url=await getCinemaSignedUrl(payload.media_path);
        state.cinemaMediaPath=payload.media_path;state.cinemaMediaName=payload.media_name||state.cinemaMediaName;
        state.cinemaMediaMime=payload.media_mime||state.cinemaMediaMime;
      }
    }
    if(!url||(youtubeMedia?!/^https:\\/\\/www\\.youtube-nocookie\\.com\\/embed\\/[A-Za-z0-9_-]{11}/.test(url):(!payload.media_path&&!isAllowedCinemaMedia(url))))
      throw new Error('共有動画の参照先が不正です。');
    state.cinemaControllerId=payload.controller_id||null;
    state.cinemaVideoQueueId=payload.queue_item_id||null;video.dataset.queueId=state.cinemaVideoQueueId||'';
    state.cinemaDesiredPlaying=payload.action==='play';
    if(youtubeMedia){
      video.pause();video.removeAttribute('src');video.load();state.cinemaTexture?.dispose?.();state.cinemaTexture=null;
      if(state.cinemaScreen){state.cinemaScreen.material.map=null;if(state.cinemaScreen.material.color)state.cinemaScreen.material.color.set(0xffffff);state.cinemaScreen.material.needsUpdate=true;}
      destroyCinemaYoutubePlayer();state.cinemaEmbedUrl=url;
      const id=url.match(/\\/embed\\/([A-Za-z0-9_-]{11})/)[1];
      const iframe=document.createElement('iframe');iframe.id='cinema-embed-player';
      iframe.title='YouTube映画館上映';iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.style.cssText='width:100%;height:100%;border:0;background:#000';
      iframe.src=buildCinemaYoutubeEmbedUrl(id,payload.action==='play');
      stage.replaceChildren(iframe);stage.style.display='block';updateCinemaScreenOverlay();
      attachCinemaYoutubePlayer(payload.action==='play');
    }else{
      destroyCinemaYoutubePlayer();state.cinemaEmbedUrl=null;stage.style.display='none';stage.replaceChildren();
      video.playsInline=true;video.muted=!state.cinemaAudioUnlocked;
      if(video.src!==url){
        video.src=url;video.load();state.cinemaTexture?.dispose?.();state.cinemaTexture=new THREE.VideoTexture(video);
        state.cinemaTexture.colorSpace=THREE.SRGBColorSpace;state.cinemaTexture.minFilter=THREE.LinearFilter;
        state.cinemaTexture.magFilter=THREE.LinearFilter;state.cinemaTexture.generateMipmaps=false;
      }
      attachCinemaTextureToProjector();
      if(Number.isFinite(payload.time)&&Math.abs(video.currentTime-payload.time)>1.5){try{video.currentTime=payload.time;}catch(_){}}
      if(payload.action==='play'){try{await video.play();}catch(_){/* Browser may require a local audio gesture. */}}
      else if(payload.action==='pause')video.pause();
    }
  }catch(error){toast('共有動画を読み込めませんでした：'+(error.message||''));}
  setTimeout(()=>{state.applyingCinemaSync=false;},450);
}
`,
  'replace cinema playback state handler'
);

// The existing Supabase RPC explicitly supports video/youtube and user-id/youtube/{id}.
replaceOnce(
  'async function uploadCinemaFile(file){',
  `async function queueCinemaYoutubeUrl(){
  const input=$('cinema-embed-url'),videoId=extractCinemaYoutubeId(input.value);
  if(!videoId){toast('YouTubeの埋め込みURLまたは動画URLを入力してください。');input.focus();return;}
  if(!state.supabase||!state.user){toast('ログインしてから利用してください。');return;}
  if((state.cinemaQueue||[]).some(item=>item.requester_id===state.user.id)){
    toast('あなたの動画はすでに予約中または上映中です。終了するまで次の予約はできません。');return;
  }
  if(state.cinemaQueueBusy)return;
  state.cinemaQueueBusy=true;renderCinemaQueue();$('cinema-file-name').textContent='YouTube動画を予約中…';
  try{
    const path=state.user.id+'/youtube/'+videoId,name='YouTube · '+videoId;
    const {data,error}=await state.supabase.rpc('whitespace_enqueue_cinema_video',{
      p_media_path:path,p_media_name:name,p_media_mime:'video/youtube',p_media_size:1
    });
    if(error)throw error;
    input.value='';$('cinema-file-name').textContent='予約しました：'+name;
    await loadCinemaQueue();toast('YouTube動画を上映順に予約しました。');
  }catch(error){
    $('cinema-file-name').textContent='URLを予約できませんでした';
    if(error.code==='23505')toast('あなたの動画はすでに予約中または上映中です。');
    else toast('YouTube動画を予約できませんでした：'+(error.message||error));
  }finally{state.cinemaQueueBusy=false;renderCinemaQueue();}
}
async function uploadCinemaFile(file){`,
  'add YouTube reservation RPC call'
);

// Audio unlock now controls the YouTube player as well as local video files.
replaceOnce(
  "  const video=$('cinema-video');\n  video.muted=false;",
  "  const video=$('cinema-video');\n  if(state.cinemaYoutubePlayer){try{state.cinemaYoutubePlayer.unMute();state.cinemaYoutubePlayer.setVolume(100);if(state.cinemaDesiredPlaying)state.cinemaYoutubePlayer.playVideo();toast('この端末での映画館の音声を有効にしました。');return;}catch(_){}}\n  video.muted=false;",
  'unlock YouTube player audio'
);

replaceOnce(
  "  $('cinema-share').disabled=mine||state.cinemaQueueBusy||!$('cinema-file').files?.length;",
  "  $('cinema-share').disabled=mine||state.cinemaQueueBusy||!$('cinema-file').files?.length;\n  if($('cinema-embed-submit'))$('cinema-embed-submit').disabled=mine||state.cinemaQueueBusy||!extractCinemaYoutubeId($('cinema-embed-url')?.value);",
  'update YouTube button enabled state'
);
replaceOnce(
  "$('cinema-share').addEventListener('click',()=>uploadCinemaFile($('cinema-file').files?.[0]));",
  "$('cinema-share').addEventListener('click',()=>uploadCinemaFile($('cinema-file').files?.[0]));\n$('cinema-embed-url').addEventListener('input',renderCinemaQueue);\n$('cinema-embed-submit').addEventListener('click',queueCinemaYoutubeUrl);",
  'bind YouTube URL button'
);

// Playhead sync supports YouTube, preserving the existing owner-only permission check.
replaceRange(
  'function syncCinemaPlayhead(){',
  'async function enableDeveloperMode',
  `function syncCinemaPlayhead(){
  const video=$('cinema-video'),youtube=state.cinemaYoutubePlayer;
  const queueId=video.dataset.queueId||state.cinemaVideoQueueId;
  if(!queueId||state.cinemaControllerId!==state.user?.id||Date.now()-state.lastCinemaSyncAt<5000)return;
  let playing=false,time=0;
  if(youtube){try{playing=youtube.getPlayerState()===1;time=Number(youtube.getCurrentTime())||0;}catch(_){return;}}
  else{if(!video.src||video.paused)return;playing=true;time=video.currentTime;}
  if(!playing)return;
  state.lastCinemaSyncAt=Date.now();
  const payload={queue_item_id:queueId,media_path:state.cinemaMediaPath,media_name:state.cinemaMediaName,
    media_mime:state.cinemaMediaMime,time,action:'play',controller_id:state.user.id,updated_at:new Date().toISOString()};
  if(state.worldChannel)state.worldChannel.send({type:'broadcast',event:'cinema_video',payload});
  state.supabase.rpc('whitespace_update_cinema_playhead',{
    p_queue_id:queueId,p_playhead_seconds:Math.min(86399,Math.max(0,time))
  }).then(({error})=>{if(error)console.warn('cinema playhead',error);});
}
`,
  'sync YouTube and file playback positions'
);

// Cache-bust both script payload and media adapter.
const indexPath='public/index.html';
let index=fs.readFileSync(indexPath,'utf8');
if(!index.includes('classroom_payload.part-'))throw new Error('Payload loader missing.');
index=index.replace(/classroom-config\.js\?v=[^"']+/,'classroom-config.js?v=20261226-cinema-visible-stairs-youtube-v50');
index=index.replace(/classroom-media\.js\?v=[^"']+/,'classroom-media.js?v=20261226-cinema-visible-stairs-youtube-v50');
fs.writeFileSync(indexPath,index);

// Parse the inline main JavaScript.
const marker='const SUPABASE_URL',at=html.indexOf(marker),open=html.lastIndexOf('<script',at);
const scriptStart=html.indexOf('>',open)+1,scriptEnd=html.indexOf('</script>',at);
if(at<0||open<0||scriptStart<=0||scriptEnd<0)throw new Error('Main inline JS block not found.');
new vm.Script(html.slice(scriptStart,scriptEnd),{filename:'classroom-main.js'});

// Functional URL tests include the exact Google Images URL submitted in the chat.
function parseYoutube(raw){
  let u=new URL(raw);
  if((u.hostname==='google.com'||u.hostname==='www.google.com')&&u.pathname==='/imgres'){
    const target=u.searchParams.get('imgrefurl')||u.searchParams.get('url')||'';if(!target)return null;u=new URL(target);
  }
  const host=u.hostname.toLowerCase();let id='';
  if(host==='youtu.be')id=u.pathname.split('/').filter(Boolean)[0]||'';
  else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
    if(u.pathname==='/watch')id=u.searchParams.get('v')||'';
    else{const m=u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/);if(m)id=m[1];}
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
}
const tests=[
 'https://www.youtube.com/embed/GOaHLXeZ_FI',
 'https://www.youtube.com/watch?v=GOaHLXeZ_FI',
 'https://youtu.be/GOaHLXeZ_FI',
 'https://www.google.com/imgres?q=test&imgrefurl=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DGOaHLXeZ_FI&imgurl=https%3A%2F%2Fi.ytimg.com%2Fvi%2FGOaHLXeZ_FI%2Fmaxresdefault.jpg'
];
for(const url of tests)if(parseYoutube(url)!=='GOaHLXeZ_FI')throw new Error('YouTube URL parsing failed: '+url);
if(parseYoutube('https://example.com/not-a-video'))throw new Error('Unexpected non-YouTube URL acceptance.');

const required=[
 'const cinemaStairTreadMat=','const cinemaStairRiserMat=','cinemaStairNosingMat',
 'stepRise=.4/3,treadDepth=.26','getCinemaStairLaneCenters()',
 "state.user.id+'/youtube/'+videoId",'video/youtube',
 'id="cinema-embed-url"','id="cinema-embed-submit"','id="cinema-embed-stage"',
 'function extractCinemaYoutubeId(raw)','function attachCinemaYoutubePlayer(autoplay)',
 'function syncCinemaPlayhead()'
];
for(const token of required)if(!html.includes(token))throw new Error('Required feature missing: '+token);
if(!html.includes('cinemaSeatSerial!==240'))throw new Error('240-seat guard missing.');

// Gzip/base64 the HTML into its existing 12-part delivery format and verify the roundtrip.
const packed=zlib.gzipSync(Buffer.from(html,'utf8'),{level:9,mtime:0}).toString('base64');
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error('12-part capacity exceeded: '+packed.length);
let offset=0;
for(let i=0;i<parts.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(parts[i],chunk);offset+=capacities[i];}
const joined=parts.map(p=>fs.readFileSync(p,'utf8').trim()).join('');
if(zlib.gunzipSync(Buffer.from(joined,'base64')).toString('utf8')!==html)throw new Error('Gzip payload roundtrip failed.');

// Delete the abandoned v49 patch helper after applying the corrected v50 payload.
for(const p of ['.github/scripts/apply-cinema-stairs-embed-v49.js','.github/scripts/apply-cinema-stairs-embed-v50.js','.github/workflows/apply-cinema-stairs-embed-v50.yml'])if(fs.existsSync(p))fs.unlinkSync(p);

console.log('CLASSROOM_CINEMA_V50_OK',JSON.stringify({htmlBytes:Buffer.byteLength(html),packedBase64Bytes:packed.length,nonemptyParts:parts.filter(p=>fs.statSync(p).size>0).length}));
console.log('VISIBLE_STAIRS: three bright tread/riser steps per aisle flight; 40 cm row transition; seats platforms shortened so steps are not hidden; walking height mirrors treads.');
console.log('YOUTUBE: YouTube embed/watch/share and Google imgres URLs parse to video ID; queue uses existing secure video/youtube RPC; projected iframe plays over 3D cinema screen; IFrame API advances queue at end.');
console.log('MAIN_JS_SYNTAX_OK; GOOGLE_IMAGE_URL_PARSE_TESTS_OK; 12_PART_GZIP_ROUNDTRIP_OK.');
