// Inverse screen transform → deformed triangle → barycentric UV → texture coverage.
// Invisible margins, mask-only pixels and space between strands pass through to the lab.
(function(scope){
function create(model,alpha,w,h){
 const d=model.drawables,order=model.getRenderOrders()
 const list=d.ids.map((id,i)=>({i,id,order:order[i]})).sort((a,b)=>b.order-a.order)
 const face=d.ids.indexOf('Face_base'),left=d.ids.indexOf('Sclera_R'),right=d.ids.indexOf('Sclera_L')
 function mid(i){
  const v=d.vertexPositions[i];let x=0,y=0
  for(let j=0;j<v.length;j+=2){x+=v[j];y+=v[j+1]}
  return [x*2/v.length,y*2/v.length]
 }
 function texel(i,x,y,mask=false){
  if(d.opacities[i]<.09)return false
  const pts=d.vertexPositions[i],idx=d.indices[i],uv=d.vertexUvs[i]
  let x0=1e3,x1=-1e3,y0=1e3,y1=-1e3
  for(let j=0;j<pts.length;j+=2){let a=pts[j],b=pts[j+1];if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b}
  if(x<x0||x>x1||y<y0||y>y1)return false
  for(let j=0;j<idx.length;j+=3){
    const a=2*idx[j],b=2*idx[j+1],c=2*idx[j+2],dx=x-pts[a],dy=y-pts[a+1]
    const bx=pts[b]-pts[a],by=pts[b+1]-pts[a+1],cx=pts[c]-pts[a],cy=pts[c+1]-pts[a+1],det=bx*cy-by*cx
    if(Math.abs(det)<1e-12)continue
    const u=(dx*cy-dy*cx)/det,v=(bx*dy-by*dx)/det,t=1-u-v
    if(u<-.00001||v<-.00001||t<-.00001)continue
    let tx=Math.floor(w*(t*uv[a]+u*uv[b]+v*uv[c])),ty=Math.floor(h*(1-t*uv[a+1]-u*uv[b+1]-v*uv[c+1]))
    if((alpha[tx+ty*w]||0)*d.opacities[i]<35)return false
    if(!mask&&d.masks[i].length&&!d.masks[i].some(m=>texel(m,x,y,true)))return false
    return true
  }
  return false
 }
 return (x,y)=>{
  const [lx,ly]=mid(left),[rx,ry]=mid(right),dx=rx-lx,dy=ry-ly,k=1/(dx*dx+dy*dy)
  const X=((x-lx)*dx+(y-ly)*dy)*k-.5,Y=((x-lx)*dy-(y-ly)*dx)*k
  for(const q of list){
   if(!texel(q.i,x,y))continue
   const id=q.id,base=id.replace(/_[LR]$/,''),side=/_L$/.test(id)?1:/_R$/.test(id)?-1:X>0?1:-1
   let zone
   if(/^(Thumb|Index|Middle|Ring|Little|Palm|Wrist_skin)$/.test(base))zone='hand'
   else if(/^(Jacket|Tuck|Shirtsleeve|Sleeve|Buckle|Cuff|Wrist_cuff|Arm_seam|Rolled|Rib_light|Coat|Band|Inner_coat|Shoulder_crease|Lower_sheen|Metal_glint|Hem_)/.test(base))zone='sleeve'
   else if(/^(Silk_tail|Silk_flash|Red_knot|Knot|Tie_|Under_|Fastener|Stud|Point)/.test(base))zone='tie'
   else if(/^(Boot|Leather|Outsole|Toe|Shaft|Zip|Outer_flap|Inner_flap|Thigh|Shin|Hose|Knee|Patella)/.test(base))zone='step'
   else if(/^(Crown|Curl|Loose|Wave|Front|Bangs|Temple|Nape|Inner_lock|Light_strand|Cheek_lock|Shoulder_wave|Long_bang|Outer_sweep|Antenna|Fringe|Ribbon|Silk$|Center_|Lateral|Part|Copper|Jaw_wisp|Strand|Tips)/.test(base))zone=Y<-.12?'crown':'hair'
   else if(q.i===face||/^(Brow|Cheek|Dew|Ear|Iris|Lid|Lower_lid|Upper_lid|Grin|Doubt|Hesitate|Sclera|Crease|Pin_light|Gl|Shade|Pupil|Fine_|Arch|Inner_brow|Furrow|Reflect|Wet_|Catch|Prism|Wing|Contact|Closed|Happy|Lash|Socket|Peach|Hatch|Warm|Nose|Dimple|Lip|Oral|Lower_|Upper_|Throat|Tongue|Corner)/.test(base)){
    if(Y<-.38)zone='crown'
    else if(Math.abs(Y)<.24&&Math.abs(X)>.23)zone='eye'
    else if(Math.abs(X)<.25&&Y>.14&&Y<.53)zone='nose'
    else if(Math.abs(X)>.27)zone='cheek'
    else zone='face'
   }else zone='body'
   return {zone,id,side}
  }
  return null
 }
}
function lab(x,y){
 if(x<0||x>=1344||y<0||y>=756)return ''
 if(x>480&&x<604&&y>452&&y<612)return 'phone'
 if(x>129&&x<478&&y>326&&y<577)return 'wave'
 if(x>905&&x<1024&&y>492&&y<603)return 'mug'
 if(x<146&&y>423&&y<536)return 'meter'
 if(x<141&&x>7&&y>138&&y<306)return 'calendar'
 if(((x-1103)/121)**2+((y-396)/131)**2<1||x>1036&&x<1156&&y>=502&&y<596)return 'fan'
 if(x>1182&&y>94&&y<696)return 'leaf'
 if(y<546&&x>=170&&x<1164)return 'window'
 return ''
}
const api={create,lab}
if(typeof module==='object')module.exports=api;else scope.afterPick=api
})(globalThis)
