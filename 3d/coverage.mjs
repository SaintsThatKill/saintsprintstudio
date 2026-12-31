// Input is a nonindexed outer wall or top face selection, in upright Y-up coordinates.
// Use the rendered material on these triangles only. Retain the original for Remove.
export function coverage(product,xyz){
 if(!['Lunchables','Lean Bottle','Slushie'].includes(product))return null;
 const lid=product==='Lunchables',lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 if(!xyz.length||xyz.length%9)throw Error('Expected triangle list');
 xyz.forEach((x,i)=>{const a=i%3;lo[a]=Math.min(lo[a],x);hi[a]=Math.max(hi[a],x)});
 const [w,h,d]=hi.map((x,i)=>x-lo[i]),cx=lo[0]+w/2,cz=lo[2]+d/2;
 if(!(w>0&&d>0&&(lid||h>0)))throw Error('Missing bounds');
 const uv=[];
 for(let i=0;i<xyz.length;i+=9){
  const u=[],v=[];
  for(let k=i;k<i+9;k+=3){
   const x=xyz[k],y=xyz[k+1],z=xyz[k+2];
   u.push(lid?(x-lo[0])/w:.5+Math.atan2(x-cx,z-cz)/(2*Math.PI));
   v.push(lid?(hi[2]-z)/d:(y-lo[1])/h);
  }
  const seam=!lid&&Math.max(...u)-Math.min(...u)>.5;
  u.forEach((x,j)=>uv.push(seam&&x<.5?x+1:x,v[j]));
 }
 return {uv,repeatX:!lid,aspect:lid?w/d:Math.PI*(w+d)/2/h};
}
export function cover(ctx,image){
 const {width:w,height:h}=ctx.canvas,scale=Math.max(w/image.width,h/image.height);
 const x=image.width*scale,y=image.height*scale;
 ctx.drawImage(image,(w-x)/2,(h-y)/2,x,y);
}
