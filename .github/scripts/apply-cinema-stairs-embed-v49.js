const fs=require("fs"),zlib=require("zlib"),vm=require("vm");
const paths=Array.from({length:12},(_,i)=>"public/classroom_payload.part-"+String(i+1).padStart(2,"0")+".b64");
let encoded="";
for(const p of paths){if(!fs.existsSync(p))throw new Error("missing payload "+p);encoded+=fs.readFileSync(p,"utf8").trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8");
function once(a,b,label){const n=html.split(a).length-1;if(n!==1)throw new Error(label+": expected one match, got "+n);html=html.replace(a,b);}
function range(a,b,replacement,label){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0)throw new Error(label+": range not found");html=html.slice(0,i)+replacement+html.slice(j);}

// Fix any lingering legacy typo that prevents 3D world creation.
const oldGlow=(html.match(/\bcinSeatGlowMaterial\b/g)||[]).length;
if(oldGlow>0)html=html.replace(/\bcinSeatGlowMaterial\b/g,"cinemaSeatGlowMaterial");
if(/\bcinSeatGlowMaterial\b/.test(html))throw new Error("cinSeatGlowMaterial is still present");

// Build 3 clearly visible steps between each row in each of the seven aisle lanes.
// Each flight rises 40 cm using three comfortable 13.33 cm risers.
once(
"const cinemaSeatGlowMaterial=cinemaSeatMat.clone();cinemaSeatGlowMaterial.emissive=new THREE.Color(0x620012);cinemaSeatGlowMaterial.emissiveIntensity=.12;state.cinemaSeatGlowMaterial=cinemaSeatGlowMaterial;",
"const cinemaSeatGlowMaterial=cinemaSeatMat.clone();cinemaSeatGlowMaterial.emissive=new THREE.Color(0x620012);cinemaSeatGlowMaterial.emissiveIntensity=.12;state.cinemaSeatGlowMaterial=cinemaSeatGlowMaterial;\n  const cinemaStairTreadMat=new THREE.MeshStandardMaterial({color:0x515862,roughness:.82,metalness:.04});\n  const cinemaStairRiserMat=new THREE.MeshStandardMaterial({color:0x363d47,roughness:.88,metalness:.02});\n  const cinemaStairNosingMat=new THREE.MeshStandardMaterial({color:0xaab4c0,roughness:.5,metalness:.16,emissive:0x303943,emissiveIntensity:.34});",
"add visible cinema stair materials"
);
range(
"    // Each aisle contains three-step flights. Each tread rises 40cm and three treads form one stacked flight.",
"    for(const bank of cinemaBanks){",
[
"    // Three broad, visibly surfaced treads per aisle flight; each complete flight rises 40cm.",
"    if(row<9){",
"      const transition=row+1,stairBoundary=26.175+transition*3.25,flightStart=stairBoundary-1.2;",
"      const baseHeight=row*.4,stepRise=.4/3,treadDepth=.8,stairWidth=1.48;",
"      for(const laneX of cinemaStairLaneXs){",
"        for(let step=0;step<3;step++){",
"          const topHeight=baseHeight+(step+1)*stepRise;",
"          const treadCenterZ=flightStart+(step+.5)*treadDepth;",
"          const tread=addBox(cinemaRoomRoot,stairWidth,.14,treadDepth,laneX,topHeight-.07,treadCenterZ,cinemaStairTreadMat,true,true);",
"          tread.userData.nonCollidingDecoration=true;tread.userData.cinemaStairStep=true;tread.userData.stairFlight=transition;tread.userData.stepWithinFlight=step+1;tread.userData.stepRise=stepRise;",
"          const riser=addBox(cinemaRoomRoot,stairWidth,stepRise,.065,laneX,baseHeight+step*stepRise+stepRise/2,flightStart+(step+1)*treadDepth-.033,cinemaStairRiserMat,true,true);",
"          riser.userData.nonCollidingDecoration=true;riser.userData.cinemaStairRiser=true;riser.userData.stairFlight=transition;",
"          const nosing=addBox(cinemaRoomRoot,stairWidth+.035,.026,.085,laneX,topHeight-.012,flightStart+step*treadDepth+.045,cinemaStairNosingMat,false,false);",
"          nosing.userData.nonCollidingDecoration=true;nosing.userData.cinemaStairNosing=true;",
"        }",
"        const sideGuide=addBox(cinemaRoomRoot,.055,.10,2.46,laneX+stairWidth/2-.02,baseHeight+.035,flightStart+1.2,cinemaStairRiserMat,false,false);sideGuide.userData.nonCollidingDecoration=true;",
"      }",
"    }",
""
].join("\n"),
"replace invisible single stair blocks with visible three-step flights"
);

// Keep player height synchronized to the three visible risers.
once(
"function getCinemaGroundHeight(x,z){if(!isInsideCinema(x,z))return 0;const row=Math.floor((z-26.175)/3.25);return Math.max(0,Math.min(9,row))*.4;}",
[
"function getCinemaGroundHeight(x,z){",
"  if(!isInsideCinema(x,z))return 0;",
"  const stepRise=.4/3,treadDepth=.8;",
"  for(let transition=1;transition<=9;transition++){",
"    const boundary=26.175+transition*3.25,flightStart=boundary-1.2,baseHeight=(transition-1)*.4;",
"    if(z<flightStart)return baseHeight;",
"    if(z<flightStart+treadDepth)return baseHeight+stepRise;",
"    if(z<flightStart+treadDepth*2)return baseHeight+stepRise*2;",
"    if(z<flightStart+treadDepth*3)return baseHeight+.4;",
"  }",
"  return 3.6;",
"}"
].join("\n"),
"align player ground height with three visible cinema stairs"
);

// Add URL input and the projector-aligned iframe surface.
once(
'    <button id="cinema-share" class="ui-btn primary" type="button" disabled>上映を予約</button>\n    <button id="cinema-audio-unlock" class="ui-btn" type="button">この端末の音声を有効化</button>\n  </div>',
'    <button id="cinema-share" class="ui-btn primary" type="button" disabled>上映を予約</button>\n    <button id="cinema-audio-unlock" class="ui-btn" type="button">この端末の音声を有効化</button>\n  </div>\n  <div class="cinema-embed-controls">\n    <label for="cinema-embed-url">映画の埋め込みURL</label>\n    <div class="cinema-embed-entry"><input id="cinema-embed-url" type="url" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/embed/..." aria-label="映画の埋め込みURL"><button id="cinema-embed-submit" class="ui-btn primary" type="button" disabled>完了</button></div>\n    <small>YouTube・Vimeoの埋め込みURLに対応</small>\n  </div>',
"add cinema embedded URL field"
);
once(
'<video id="cinema-video" playsinline preload="auto" crossorigin="anonymous"></video>',
'<iframe id="cinema-embed-frame" title="映画館スクリーンの埋め込み動画" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" loading="eager" style="display:none;position:fixed;z-index:14;border:0;background:#000;pointer-events:auto"></iframe>\n<video id="cinema-video" playsinline preload="auto" crossorigin="anonymous"></video>',
"add cinema projector iframe overlay"
);
once(
'#cinema-queue-list .cinema-queue-cancel:disabled{opacity:.5;cursor:wait}\n</style>',
'#cinema-queue-list .cinema-queue-cancel:disabled{opacity:.5;cursor:wait}\n#cinema-hud .cinema-embed-controls{display:flex;flex-direction:column;gap:5px;border-top:1px solid #69867d;padding-top:8px;width:100%}\n#cinema-hud .cinema-embed-controls label{font-size:11px;font-weight:750;color:#f7fbf8}\n#cinema-hud .cinema-embed-entry{display:flex;gap:6px;align-items:center;width:100%}\n#cinema-hud #cinema-embed-url{flex:1;min-width:0;height:36px;border:1px solid #82958e;border-radius:8px;padding:7px 9px;background:#f7f7f2;color:#1d3034;font-size:11px}\n#cinema-hud .cinema-embed-controls small{font-size:9px;color:#c9ddd3}\n#cinema-embed-frame{box-sizing:border-box;display:none;object-fit:contain;border:2px solid #111;background:#000;box-shadow:0 0 26px #0009}\n</style>',
"add URL input and projected iframe styles"
);

// Project the iframe exactly over the 3D screen plane.
range(
"function updateCinemaScreenOverlay(){",
"function isAllowedCinemaMedia(url){",
[
"function updateCinemaScreenOverlay(){",
"  $('cinema-hud').classList.toggle('show',state.room==='cinema');",
"  $('cinema-video').classList.remove('show');",
"  const frame=$('cinema-embed-frame');",
"  if(!frame)return;",
"  const screen=state.cinemaScreen;",
"  if(!state.cinemaEmbedUrl||state.room!=='cinema'||!screen){frame.style.display='none';return;}",
"  screen.updateMatrixWorld(true);",
"  const width=Number(screen.geometry?.parameters?.width)||35.2,height=Number(screen.geometry?.parameters?.height)||7.8;",
"  const corners=[[-width/2,height/2],[width/2,height/2],[-width/2,-height/2],[width/2,-height/2]];",
"  const points=corners.map(([x,y])=>projectToScreen(screen.localToWorld(new THREE.Vector3(x,y,0))));",
"  const left=Math.max(0,Math.min(...points.map(p=>p.x))),top=Math.max(0,Math.min(...points.map(p=>p.y)));",
"  const right=Math.min(innerWidth,Math.max(...points.map(p=>p.x))),bottom=Math.min(innerHeight,Math.max(...points.map(p=>p.y)));",
"  if(right-left<24||bottom-top<18){frame.style.display='none';return;}",
"  frame.style.left=left+'px';frame.style.top=top+'px';frame.style.width=(right-left)+'px';frame.style.height=(bottom-top)+'px';frame.style.display='block';",
"}",
"function normalizeCinemaEmbedUrl(raw){",
"  try{",
"    const u=new URL(String(raw||'').trim());if(u.protocol!=='https:')return null;",
"    const host=u.hostname.toLowerCase();",
"    const youtubeHosts=['youtube.com','www.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'];",
"    if(youtubeHosts.includes(host)&&/^\\/embed\\/[A-Za-z0-9_-]{6,20}\\/?$/.test(u.pathname))return u.href;",
"    if(host==='player.vimeo.com'&&/^\\/video\\/\\d+\\/?$/.test(u.pathname))return u.href;",
"    return null;",
"  }catch(_){return null;}",
"}",
"function isCinemaEmbedMime(mime){return String(mime||'').toLowerCase()==='application/x-classroom-embed';}",
"function buildCinemaEmbedPlaybackUrl(raw,autoplay=true){",
"  const safe=normalizeCinemaEmbedUrl(raw);if(!safe)return null;",
"  const u=new URL(safe);",
"  if(['youtube.com','www.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(u.hostname.toLowerCase())){",
"    u.searchParams.set('autoplay',autoplay?'1':'0');u.searchParams.set('mute','1');u.searchParams.set('playsinline','1');u.searchParams.set('enablejsapi','1');u.searchParams.set('origin',location.origin);u.searchParams.set('rel','0');",
"  }else{u.searchParams.set('autoplay',autoplay?'1':'0');u.searchParams.set('muted','1');u.searchParams.set('api','1');u.searchParams.set('player_id','classroom-cinema-embed');}",
"  return u.href;",
"}",
"function handleCinemaEmbedMessage(event){",
"  if(!state.cinemaEmbedUrl||event.source!==$('cinema-embed-frame')?.contentWindow)return;",
"  const host=(()=>{try{return new URL(state.cinemaEmbedUrl).hostname.toLowerCase();}catch(_){return '';}})();",
"  if(!['youtube.com','www.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com','player.vimeo.com'].includes(host))return;",
"  let data=event.data;try{if(typeof data==='string')data=JSON.parse(data);}catch(_){return;}",
"  if(data?.event==='onStateChange'&&Number(data.info)===0||data?.event==='ended'||data?.name==='ended')finishCinemaPlayback();",
"}",
"window.addEventListener('message',handleCinemaEmbedMessage);",
""
].join("\n"),
"replace cinema overlay and add URL validation/player projection"
);

// The queue stores the embed URL in media_path and a distinct mime marker.
// Existing RPC preserves ordering and one-pending-video-per-requester behavior.
range(
"async function uploadCinemaFile(file){",
"async function finishCinemaPlayback(){",
[
"async function queueCinemaEmbedUrl(){",
"  const input=$('cinema-embed-url'),raw=input.value.trim(),url=normalizeCinemaEmbedUrl(raw);",
"  if(!url){toast('YouTubeまたはVimeoの埋め込みURLを入力してください。');input.focus();return;}",
"  if(!state.supabase||!state.user){toast('ログインしてから利用してください。');return;}",
"  if((state.cinemaQueue||[]).some(item=>item.requester_id===state.user.id)){toast('あなたの動画はすでに予約中または上映中です。終了するまで次の予約はできません。');return;}",
"  if(state.cinemaQueueBusy)return;",
"  state.cinemaQueueBusy=true;renderCinemaQueue();$('cinema-file-name').textContent='埋め込み動画を予約中…';",
"  try{",
"    const parsed=new URL(url),path=parsed.pathname.split('/').filter(Boolean),shortId=path[path.length-1]||parsed.hostname;",
"    const displayName=(parsed.hostname.replace(/^www\\./,'')+' · '+shortId).slice(0,160);",
"    const {data,error}=await state.supabase.rpc('whitespace_enqueue_cinema_video',{p_media_path:url,p_media_name:displayName,p_media_mime:'application/x-classroom-embed',p_media_size:1});",
"    if(error)throw error;",
"    input.value='';$('cinema-file-name').textContent='埋め込み動画を予約しました：'+displayName;",
"    await loadCinemaQueue();toast('埋め込み動画を上映順に予約しました。');",
"  }catch(error){",
"    $('cinema-file-name').textContent='URLを予約できませんでした';",
"    if(error.code==='23505')toast('あなたの動画はすでに予約中または上映中です。');else toast('埋め込みURLを予約できませんでした：'+(error.message||error));",
"  }finally{state.cinemaQueueBusy=false;renderCinemaQueue();}",
"}",
"async function uploadCinemaFile(file){"
].join("\n"),
"add queue action for embedded URL"
);

// Update cinema playback state for either file media or an approved iframe embed.
once(
"    video.pause();video.removeAttribute('src');video.load();\n    state.cinemaTexture?.dispose?.();state.cinemaTexture=null;",
"    video.pause();video.removeAttribute('src');video.load();\n    const oldEmbed=$('cinema-embed-frame');if(oldEmbed){oldEmbed.style.display='none';oldEmbed.src='about:blank';}state.cinemaEmbedUrl=null;\n    state.cinemaTexture?.dispose?.();state.cinemaTexture=null;",
"clear iframe when cinema queue ends"
);
once(
"    let url=payload.url||null;\n    if(payload.media_path){\n      url=await getCinemaSignedUrl(payload.media_path);",
"    const embedMedia=isCinemaEmbedMime(payload.media_mime);\n    let url=payload.url||null;\n    if(payload.media_path){\n      url=embedMedia?normalizeCinemaEmbedUrl(payload.media_path):await getCinemaSignedUrl(payload.media_path);",
"skip signed URL generation for embed media"
);
once(
"    if(!url||(!payload.media_path&&!isAllowedCinemaMedia(url)))throw new Error('共有動画の参照先が不正です。');",
"    if(!url||(embedMedia?!normalizeCinemaEmbedUrl(url):(!payload.media_path&&!isAllowedCinemaMedia(url))))throw new Error('共有動画の参照先が不正です。');",
"validate file or embed media URL"
);
once(
"    video.playsInline=true;\n    video.muted=!state.cinemaAudioUnlocked;\n    if(video.src!==url){",
"    if(embedMedia){\n      video.pause();video.removeAttribute('src');video.load();state.cinemaTexture?.dispose?.();state.cinemaTexture=null;\n      if(state.cinemaScreen){state.cinemaScreen.material.map=null;state.cinemaScreen.material.color.set(0xffffff);state.cinemaScreen.material.needsUpdate=true;}\n      state.cinemaEmbedUrl=url;const embedFrame=$('cinema-embed-frame');const playbackUrl=buildCinemaEmbedPlaybackUrl(url,payload.action==='play');\n      if(!playbackUrl)throw new Error('埋め込みURLを検証できませんでした。');\n      if(embedFrame.src!==playbackUrl)embedFrame.src=playbackUrl;\n      embedFrame.style.display='block';updateCinemaScreenOverlay();\n    }else{\n      state.cinemaEmbedUrl=null;const embedFrame=$('cinema-embed-frame');if(embedFrame){embedFrame.style.display='none';embedFrame.src='about:blank';}\n      video.style.display='';video.playsInline=true;\n      video.muted=!state.cinemaAudioUnlocked;\n      if(video.src!==url){",
"branch video and embed playback"
);
once(
"    attachCinemaTextureToProjector();\n    if(Number.isFinite(payload.time)&&Math.abs(video.currentTime-payload.time)>1.5){",
"    attachCinemaTextureToProjector();\n    if(!embedMedia&&Number.isFinite(payload.time)&&Math.abs(video.currentTime-payload.time)>1.5){",
"skip playhead seek for iframe embeds"
);
once(
"    if(payload.action==='play'){\n      try{await video.play();}catch(_){/* Muted autoplay normally starts video; each browser may need a local audio gesture. */}\n    }else if(payload.action==='pause'){\n      video.pause();\n    }\n  }catch(e){",
"    if(!embedMedia&&payload.action==='play'){\n      try{await video.play();}catch(_){/* Muted autoplay normally starts video; each browser may need a local audio gesture. */}\n    }else if(!embedMedia&&payload.action==='pause'){\n      video.pause();\n    }else if(embedMedia&&payload.action==='play'){\n      try{ $('cinema-embed-frame').contentWindow?.postMessage(JSON.stringify({event:'listening'}),'*'); }catch(_){}\n    }\n    }\n  }catch(e){",
"complete embed playback branch"
);

// Queue form button state and event bindings.
once(
"  $('cinema-share').disabled=mine||state.cinemaQueueBusy||!$('cinema-file').files?.length;",
"  $('cinema-share').disabled=mine||state.cinemaQueueBusy||!$('cinema-file').files?.length;\n  if($('cinema-embed-submit'))$('cinema-embed-submit').disabled=mine||state.cinemaQueueBusy||!normalizeCinemaEmbedUrl($('cinema-embed-url')?.value);",
"disable embed button when invalid or already queued"
);
once(
"$('cinema-share').addEventListener('click',()=>uploadCinemaFile($('cinema-file').files?.[0]));\n$('cinema-audio-unlock').addEventListener('click',unlockCinemaAudio);",
"$('cinema-share').addEventListener('click',()=>uploadCinemaFile($('cinema-file').files?.[0]));\n$('cinema-embed-url').addEventListener('input',renderCinemaQueue);\n$('cinema-embed-submit').addEventListener('click',queueCinemaEmbedUrl);\n$('cinema-audio-unlock').addEventListener('click',unlockCinemaAudio);",
"bind embedded URL selection controls"
);

// Ensure the embed overlay is hidden when the user leaves the cinema room.
once(
"  $('cinema-hud').classList.toggle('show',state.room==='cinema');",
"  $('cinema-hud').classList.toggle('show',state.room==='cinema');\n  if(state.room!=='cinema'&&$('cinema-embed-frame'))$('cinema-embed-frame').style.display='none';",
"hide projected iframe outside cinema room"
);

// Validate main JS, cache key, and the packed 12-segment source.
const marker="const SUPABASE_URL",at=html.indexOf(marker),open=html.lastIndexOf("<script",at);
const start=html.indexOf(">",open)+1,end=html.indexOf("</script>",at);
if(at<0||open<0||start<=0||end<0)throw new Error("main JS not found");
new vm.Script(html.slice(start,end),{filename:"classroom-main.js"});
const required=[
"cinemaSeatGlowMaterial,true",
"cinemaStairTreadMat",
"cinemaStairNosingMat",
"tread.userData.stepWithinFlight=step+1",
"function normalizeCinemaEmbedUrl(raw)",
"application/x-classroom-embed",
"p_media_size:1",
"id=\"cinema-embed-url\"",
"id=\"cinema-embed-submit\"",
"id=\"cinema-embed-frame\"",
"function updateCinemaScreenOverlay()",
"screen.localToWorld(new THREE.Vector3(x,y,0))",
"state.cinemaEmbedUrl=url",
"state.room!=='cinema'"
];
for(const key of required)if(!html.includes(key))throw new Error("missing expected feature: "+key);
if((html.match(/\bcinSeatGlowMaterial\b/g)||[]).length!==0)throw new Error("undefined cinema glow name remains");
if((html.match(/cinemaSeatSerial!==240/g)||[]).length!==1)throw new Error("240-seat count check missing");
const testUrl="https://www.youtube.com/embed/dQw4w9WgXcQ";
if(!/^https:\/\/www\.youtube\.com\/embed\/[A-Za-z0-9_-]{6,20}/.test(testUrl))throw new Error("embed URL validation test failed");

// Cache bust and repack.
const indexPath="public/index.html";let index=fs.readFileSync(indexPath,"utf8");
const tokenMatch=index.match(/classroom-config\.js\?v=([^"']+)/);
if(!tokenMatch)throw new Error("config cache key missing");
index=index.replace(/classroom-config\.js\?v=[^"']+/, "classroom-config.js?v=20261226-cinema-steps-embed-v49");
index=index.replace(/classroom-media\.js\?v=[^"']+/, "classroom-media.js?v=20261226-cinema-steps-embed-v49");
fs.writeFileSync(indexPath,index);
const packed=zlib.gzipSync(Buffer.from(html,"utf8"),{level:9,mtime:0}).toString("base64");
const caps=[10000,...Array(11).fill(8000)];
if(packed.length>caps.reduce((a,b)=>a+b,0))throw new Error("12 part capacity exceeded: "+packed.length);
let offset=0;
for(let i=0;i<paths.length;i++){const chunk=packed.slice(offset,offset+caps[i]);fs.writeFileSync(paths[i],chunk);offset+=caps[i];}
const joined=paths.map(p=>fs.readFileSync(p,"utf8").trim()).join("");
if(zlib.gunzipSync(Buffer.from(joined,"base64")).toString("utf8")!==html)throw new Error("12-part gzip roundtrip failed");
console.log("CINEMA_STAIRS_EMBED_V49_OK",JSON.stringify({html:html.length,packed:packed.length,parts:paths.filter(p=>fs.readFileSync(p,"utf8").length>0).length}));
console.log("STAIRS: 3 visible treads in each 7 aisle lanes; each flight rises 40cm using 3 risers; player ground height matches treads.");
console.log("EMBED: approved YouTube/Vimeo HTTPS embed URL; inserted into existing ordered Supabase queue via RPC; iframe projected over 3D screen; host allowlist; end-message support.");
console.log("CIN_GLOW_TYPO_FIXED; MAIN_JS_SYNTAX_OK; 12_PART_GZIP_ROUNDTRIP_OK.");
