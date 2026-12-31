import data from './surfaces.mjs'
export function surface(name, gap=0.15){
 const lid=name==='Lunchables'
 if(!lid&&!Object.hasOwn(data,name)) throw Error('Unknown product')
 const [x,y,low,high,rows]=lid?[154.586,-468.4,0,84,[]]:data[name]
 const cols=lid?1:128, count=lid?1:48
 const position=[],uv=[],index=[]
 for(let j=0;j<=count;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/count,k=j*(cols+1)+i
  if(lid)position.push(x+(u-.5)*84,y+(v-.5)*84,5.4+gap)
  else{
   const t=2*Math.PI*((i%cols)/cols-.5),r=rows[j][i%cols]+gap
   position.push(x+r*Math.sin(t),y-r*Math.cos(t),low+v*(high-low))
  }
  uv.push(u,v)
  if(i<cols&&j<count)index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
 }
 return {position,uv,index,width:lid?84:2*Math.PI*rows[24].reduce((a,b)=>a+b,0)/cols,height:high-low}
}
export function makeLabel(THREE,parent,name,stlToLocal){
 const {position,uv,index,width,height}=surface(name)
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(position,3))
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 if(stlToLocal)g.applyMatrix4(stlToLocal)
 g.computeVertexNormals()
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=Math.round(2048*height/width)
 const ctx=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas)
 map.colorSpace=THREE.SRGBColorSpace
 const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
 const mesh=new THREE.Mesh(g,material)
 mesh.raycast=()=>{}
 parent.add(mesh)
 function update(image,{x=.5,y=.5,scale=1,degrees=0,fit='contain'}={}){
  const {width:w,height:h}=canvas
  ctx.clearRect(0,0,w,h)
  if(image){
   const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height
   const s=(fit==='cover'?Math.max:Math.min)(w/iw,h/ih)*scale
   ctx.save();ctx.translate(w*x,h*y);ctx.rotate(degrees*Math.PI/180)
   ctx.drawImage(image,-iw*s/2,-ih*s/2,iw*s,ih*s);ctx.restore()
  }
  map.needsUpdate=true
 }
 return {mesh,update,dispose(){parent.remove(mesh);map.dispose();material.dispose();g.dispose()}}
}
