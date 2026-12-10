export type Point={x:number;y:number};
export type PhotoSettings={fit:'cover'|'contain';zoom:number;panX:number;panY:number};
export const PHOTO:PhotoSettings={fit:'contain',zoom:100,panX:0,panY:0};
export const STICKERS=['tree','gift','firecracker','reindeer','santa','snowflake','star','snowman','lantern','heart'] as const;
export type StickerKind=typeof STICKERS[number];
export type TextEffect='auto'|'outline'|'shadow'|'background'|'none';
export type TextRole='to'|'from';
export type StyleName='classic'|'christmas'|'newyear'|'minimal';
export type TextLayer={effect:TextEffect;role?:TextRole;hidden?:boolean;id:string;kind:'text';text:string;font:'hand'|'serif'|'sans';color:string;size:number;rotation:number;x:number;y:number};
export type StickerLayer={id:string;kind:'sticker';sticker:StickerKind;size:number;rotation:number;x:number;y:number};
export type Layer=TextLayer|StickerLayer;
export type Card={version:2;style:StyleName;ratio:number;photo:string;photoSettings:PhotoSettings;background:string;artwork?:boolean;layers:Layer[]};
export const STYLES={classic:{label:'Classic',background:'#faf7ef',color:'#263e35',font:'hand',effect:'auto'},christmas:{label:'Christmas',background:'#fff6e6',color:'#a32632',font:'hand',effect:'auto'},newyear:{label:'New Year',background:'#182235',color:'#efcc75',font:'serif',effect:'auto'},minimal:{label:'Minimal',background:'#ffffff',color:'#202124',font:'sans',effect:'auto'}} as const;
export const STORAGE_KEY='cardcraft.single.v2';
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const num=(n:unknown,defaultValue:number,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,min,max):defaultValue;
export const makeId=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function newText(text='Your message here',id=makeId()):TextLayer{return {id,kind:'text',text,effect:'auto',font:'hand',color:'#263e35',size:4,rotation:0,x:50,y:40};}
export function newSticker(sticker:StickerKind,id=makeId()):StickerLayer{return {id,kind:'sticker',sticker,size:18,rotation:0,x:50,y:55};}
export function fresh():Card{return {version:2,style:'classic',ratio:1.5,photo:'',photoSettings:{...PHOTO},background:'#faf7ef',artwork:true,layers:[{...newText('Wishing you a wonderful\nholiday season!'),x:50,y:50,size:6}]};}
export function dimensions(ratio:number,longEdge=1500){const r=clamp(ratio,0.1,10);return r>=1?{width:longEdge,height:Math.round(longEdge/r)}:{width:Math.round(longEdge*r),height:longEdge};}
export function photoRect(w: number, h: number, iw: number, ih: number, settings: PhotoSettings) {
  const { fit, zoom, panX, panY } = settings;
  const cover = fit === 'cover';
  const base = cover ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const scale = base * clamp(zoom, cover ? 100 : 25, 300) / 100;
  const width = cover ? Math.max(w, iw * scale) : iw * scale;
  const height = cover ? Math.max(h, ih * scale) : ih * scale;
  const x = (w - width) / 2 + w * panX / 100;
  const y = (h - height) / 2 + h * panY / 100;
  return {
    x: cover ? clamp(x, w - width, 0) : x,
    y: cover ? clamp(y, h - height, 0) : y,
    width,
    height,
  };
}
const color=(v:unknown,def:string)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:def;
const photo=(v:unknown)=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,/i.test(v)?v:'';
function photoSettings(v:any):PhotoSettings{return {fit:v?.fit==='cover'?'cover':'contain',zoom:num(v?.zoom,100,25,300),panX:num(v?.panX,0,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER),panY:num(v?.panY,0,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)};}
export function restore(raw:string|null):Card{if(!raw)return fresh();try{const v=JSON.parse(raw);if(!v||typeof v!=='object')return fresh();if(v.version!==2){const c=fresh();delete c.artwork;const back=photo(v.backPhoto);c.photo=back||photo(v.frontPhoto);c.photoSettings=photoSettings(back?v.backSettings:v.frontSettings);const t=[typeof v.recipient==='string'&&v.recipient.trim()?`Dear ${v.recipient},`:'',typeof v.message==='string'?v.message:''].filter(Boolean).join('\n');c.layers=t?[{...newText(t),color:color(v.colour,'#263e35'),font:['hand','serif','sans'].includes(v.font)?v.font:'hand',size:num(v.size,37,10,150)/10,rotation:num(v.rotation,0,-180,180),x:clamp(num(v.x,8,0,100)+24,0,100),y:clamp(num(v.y,10,0,100)+8,0,100)}]:[];return c;}
const seen=new Set<string>();const roles=new Set<TextRole>();const layers:Layer[]=[];for(const l of Array.isArray(v.layers)?v.layers.slice(0,60):[]){if(!l||typeof l!=='object')continue;const id=typeof l.id==='string'&&!seen.has(l.id)?l.id:makeId();seen.add(id);const base={id,x:num(l.x,50,0,100),y:num(l.y,50,0,100),rotation:num(l.rotation,0,-180,180)};if(l.kind==='text'&&typeof l.text==='string'){const role:TextRole|undefined=(l.role==='to'||l.role==='from')&&!roles.has(l.role)?l.role:undefined;if(role)roles.add(role);layers.push({...base,kind:'text',text:l.text.slice(0,role?80:1000),effect:['auto','outline','shadow','background','none'].includes(l.effect)?l.effect:'auto',...(role?{role,...(l.hidden===true?{hidden:true}:{})}:{}),font:['hand','serif','sans'].includes(l.font)?l.font:'hand',color:color(l.color,'#263e35'),size:num(l.size,4,1,20)});}else if(l.kind==='sticker'&&STICKERS.includes(l.sticker))layers.push({...base,kind:'sticker',sticker:l.sticker,size:num(l.size,18,4,80)});}
return {version:2,style:Object.prototype.hasOwnProperty.call(STYLES,v.style)?v.style:'classic',ratio:num(v.ratio,1.5,.1,10),photo:photo(v.photo),photoSettings:photoSettings(v.photoSettings),background:color(v.background,'#faf7ef'),...(typeof v.artwork==='boolean'?{artwork:v.artwork}:{}),layers};}catch{return fresh();}}
export function wrap(text:string,maxWidth:number,measure:(s:string)=>number):string[]{const out:string[]=[];for(const para of text.split('\n')){let line='';for(const token of para.match(/\s+|[^\s]+/gu)??[]){if(measure(line+token)<=maxWidth){line+=token;continue;}if(line.trim())out.push(line.trimEnd());line='';if(!token.trim())continue;for(const ch of Array.from(token)){if(line&&measure(line+ch)>maxWidth){out.push(line);line='';}line+=ch;}}out.push(line.trimEnd());}return out;}
export function localPoint(p:Point,center:Point,rotation:number):Point{const a=rotation*Math.PI/180,dx=p.x-center.x,dy=p.y-center.y;return {x:dx*Math.cos(a)+dy*Math.sin(a),y:-dx*Math.sin(a)+dy*Math.cos(a)};}
export function layerHit(p:Point,center:Point,rotation:number,width:number,height:number,pad=8){const q=localPoint(p,center,rotation);return Math.abs(q.x)<=width/2+pad&&Math.abs(q.y)<=height/2+pad;}
export function boundedPosition(p:Point,w:number,h:number,bw:number,bh:number,rotation:number):Point{const a=rotation*Math.PI/180,ex=(Math.abs(Math.cos(a))*bw+Math.abs(Math.sin(a))*bh)/2,ey=(Math.abs(Math.sin(a))*bw+Math.abs(Math.cos(a))*bh)/2;return {x:clamp(p.x,Math.min(ex,w/2),Math.max(w-ex,w/2))/w*100,y:clamp(p.y,Math.min(ey,h/2),Math.max(h-ey,h/2))/h*100};}

export function applyStyle(card:Card,style:StyleName):Card{const preset=STYLES[style];return {...card,style,artwork:true,background:preset.background,layers:card.layers.map(l=>l.kind==='text'?{...l,font:preset.font,color:preset.color,effect:preset.effect}:l)};}
export function styledText(card:Card,text?:string):TextLayer{const p=STYLES[card.style];return {...newText(text),font:p.font,color:p.color,effect:p.effect};}
export function roleValue(card:Card,role:TextRole):string{const l=card.layers.find(l=>l.kind==='text'&&l.role===role);return l?.kind==='text'?l.text:'';}
export function setRole(card:Card,role:TextRole,text:string):Card{const existing=card.layers.find(l=>l.kind==='text'&&l.role===role);const value=text.slice(0,80);if(existing)return {...card,layers:card.layers.map(l=>l.id===existing.id&&l.kind==='text'?{...l,text:value}:l)};if(!value.trim()||card.layers.length>=60)return card;return {...card,layers:[...card.layers,{...styledText(card,value),role,size:3.5,x:role==='to'?24:77,y:role==='to'?8:90}]};}
export function roleShown(card:Card,role:TextRole):boolean{const l=card.layers.find(l=>l.kind==='text'&&l.role===role);return l?.kind==='text'?!l.hidden:true;}
export function setRoleShown(card:Card,role:TextRole,shown:boolean):Card{return {...card,layers:card.layers.map(l=>{if(l.kind!=='text'||l.role!==role)return l;const next={...l};if(shown)delete next.hidden;else next.hidden=true;return next;})};}
// To / From identify editor fields only, not printed labels.
export function displayText(l:TextLayer):string{return l.role&&l.hidden?'':l.text.trim()?l.text:'';}
export function visible(l:Layer):boolean{return l.kind==='sticker'||!!displayText(l);}
export function effectiveEffect(l:TextLayer,hasPhoto:boolean):Exclude<TextEffect,'auto'>{return l.effect==='auto'?(hasPhoto?'outline':'none'):l.effect;}
export function contrastInk(hex:string):string{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#151515':'#ffffff';}
