const fs=require('fs'),zlib=require('zlib'),vm=require('vm');
const parts=Array.from({length:12},(_,i)=>'public/classroom_payload.part-'+String(i+1).padStart(2,'0')+'.b64');
let encoded='';
for(const p of parts){if(!fs.existsSync(p))throw new Error('Missing '+p);encoded+=fs.readFileSync(p,'utf8').trim();}
let html=zlib.gunzipSync(Buffer.from(encoded,'base64')).toString('utf8');
const duplicate='function isAllowedCinemaMedia(url){\nfunction isAllowedCinemaMedia(url){';
const duplicates=html.split(duplicate).length-1;
if(duplicates!==1)throw new Error('Expected exactly one duplicated function declaration, found '+duplicates);
html=html.replace(duplicate,'function isAllowedCinemaMedia(url){');
if(html.split('function isAllowedCinemaMedia(url){').length-1!==1)throw new Error('Duplicate media validator remains.');
let p=0,n=0,mainParsed=false;
while((p=html.indexOf('<script',p))>=0){
  const tagEnd=html.indexOf('>',p),end=html.indexOf('</script>',tagEnd+1);
  if(tagEnd<0||end<0)throw new Error('Malformed script tag at '+p);
  const attrs=html.slice(p,tagEnd),code=html.slice(tagEnd+1,end);
  n++;
  if(!/\bsrc\s*=/.test(attrs)&&code.trim()){
    new vm.Script(code,{filename:'delivered-inline-script-'+n+'.js'});
    mainParsed=true;
    console.log('DELIVERED_INLINE_SCRIPT_PARSE_OK',n,code.length);
  }
  p=end+9;
}
if(!mainParsed)throw new Error('No application inline script was syntax checked.');
for(const token of ['getCinemaGroundHeight(x,z)','cinemaStairTreadMat','cinemaStairNosingMat','function extractCinemaYoutubeId(raw)','function queueCinemaYoutubeUrl()','id="cinema-embed-url"','id="cinema-embed-submit"','id="cinema-embed-stage"'])
  if(!html.includes(token))throw new Error('Missing feature after syntax fix: '+token);
if(!html.includes('cinemaSeatSerial!==240'))throw new Error('240-seat guard missing.');
const packed=zlib.gzipSync(Buffer.from(html,'utf8'),{level:9,mtime:0}).toString('base64');
const capacities=[10000,...Array(11).fill(8000)];
if(packed.length>capacities.reduce((a,b)=>a+b,0))throw new Error('12-part payload capacity exceeded.');
let offset=0;
for(let i=0;i<parts.length;i++){const chunk=packed.slice(offset,offset+capacities[i]);fs.writeFileSync(parts[i],chunk);offset+=capacities[i];}
const roundtrip=zlib.gunzipSync(Buffer.from(parts.map(p=>fs.readFileSync(p,'utf8').trim()).join(''),'base64')).toString('utf8');
if(roundtrip!==html)throw new Error('12-part gzip roundtrip failed.');
const indexPath='public/index.html';let index=fs.readFileSync(indexPath,'utf8');
index=index.replaceAll('20261226-cinema-visible-stairs-youtube-v51','20261226-cinema-visible-stairs-youtube-v59');
fs.writeFileSync(indexPath,index);
for(const p of ['.github/scripts/fix-cinema-inline-syntax-v59.js','.github/workflows/fix-cinema-inline-syntax-v59.yml'])if(fs.existsSync(p))fs.unlinkSync(p);
console.log('CINEMA_INLINE_SYNTAX_FIXED_V59',JSON.stringify({htmlBytes:Buffer.byteLength(html),packedBytes:packed.length,parts:parts.length,duplicateRemoved:true}));
console.log('STAIR_AND_YOUTUBE_FEATURES_PRESERVED; DELIVERED_SCRIPT_PARSE_OK; GZIP_ROUNDTRIP_OK.');
