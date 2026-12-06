import {cellarElevation,cellarWalk,inCellarStairs} from "./cellar.mjs";
import {loftFloor,loftLevel,loftWalk} from "./loft.mjs?v=cedar";

export const isInside=(x,z)=>Math.abs(x)<6.36&&Math.abs(z)<5.52;

export function terrain(outside,covered){
  function canMove(x,z,above,px,pz,open,below=false){
    if(below)return cellarWalk(x,z,px,pz,true);
    if(!above&&!cellarWalk(x,z,px,pz,false))return false;
    if((px<outside.shore(pz)+.55&&!outside.onDock(px,pz))||px>82||pz< -93||pz>85)return false;
    if(!open&&Math.abs(px)<1.03&&pz>5.29&&pz<5.98)return false;
    if(isInside(x,z)&&!loftWalk(x,z,px,pz,above))return false;
    if(above)return pz> -2.78&&(px<3.94||pz>-.045);
    return !covered.some(([lx,rx,lz,rz])=>px>lx-.23&&px<rx+.23&&pz>lz-.23&&pz<rz+.23);
  }
  function eye(x,z,above,below=false){
    if(below)return cellarElevation(z,true)+1.64;
    if(outside.onDock(x,z))return 1.82;
    if(isInside(x,z))return loftFloor(x,z,above)+1.64;
    return 1.74+outside.landHeight(x,z);
  }
  function headroom(x,z,above,below=false){
    if(below&&!inCellarStairs(x,z))return -.44;
    if(Math.abs(x)>6.6||Math.abs(z)>5.9)return Infinity;
    if(!above&&x>.93&&x<4.93&&z> -3.98&&z<1.04)return 2.445;
    if(Math.abs(z-5.6)<.42&&Math.abs(x)<1.16)return 2.49;
    return 6.22-.421*Math.abs(x);
  }
  return {canMove,eye,headroom};
}

// A walking route uses the same shoreline, walls and two staircase landings as manual movement.
export function findWalk(start,destination,canMove){
  const [tx,tz]=destination.position;
  const upper=!!destination.upstairs;
  const unit=.22;
  const queue=[];
  const seen=new Map();
  const offsets=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
  function enqueue(i,j,above,parent,cost){
    const key=(i+1024)*4096+(j+1024)*2+Number(above);
    if((seen.get(key)??Infinity)<=cost)return;
    seen.set(key,cost);
    const x=start.x+i*unit,z=start.z+j*unit;
    const viaStairs=above!==upper;
    const distance=viaStairs?Math.hypot(x-4.08,z-(above?.6:4.71))+3.6:Math.hypot(x-tx,z-tz);
    const node={i,j,x,z,above,parent,cost,key,score:cost+distance*1.12};
    let lo=0,hi=queue.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(queue[mid].score>node.score)lo=mid+1;
      else hi=mid;
    }
    queue.splice(lo,0,node);
  }
  enqueue(0,0,start.above,null,0);
  while(queue.length&&seen.size<38000){
    const node=queue.pop();
    if(node.cost>seen.get(node.key))continue;
    const {x,z,above}=node;
    if(above===upper&&Math.hypot(x-tx,z-tz)<unit*.86){
      const points=[[tx,tz]];
      let current=node,dx=0,dz=0;
      while(current.parent){
        const prev=current.parent;
        const vx=current.i-prev.i,vz=current.j-prev.j;
        if(vx!==dx||vz!==dz)points.push([current.x,current.z]);
        dx=vx;dz=vz;current=prev;
      }
      return points.reverse();
    }
    for(const [dx,dz] of offsets){
      const nx=x+dx*unit,nz=z+dz*unit;
      if(!canMove(x,z,above,nx,nz,true))continue;
      if(dx&&dz&&(!canMove(x,z,above,nx,z,true)||!canMove(x,z,above,x,nz,true)))continue;
      enqueue(node.i+dx,node.j+dz,loftLevel(nx,nz,above),node,node.cost+unit*(dx&&dz?Math.SQRT2:1));
    }
  }
  return [];
}

export function jumper(){
  let altitude=0,velocity=0,airborne=false;
  return {
    get airborne(){return airborne;},
    leap(eye){
      if(airborne)return;
      altitude=eye;velocity=4.55;airborne=true;
    },
    update(dt,ground,ceiling){
      if(!airborne)return 0;
      const gravity=12.6;
      altitude+=velocity*dt-.5*gravity*dt*dt;
      velocity-=gravity*dt;
      if(altitude>ceiling){altitude=ceiling;velocity=Math.min(0,velocity);}
      if(altitude<=ground&&velocity<=0){airborne=false;return 0;}
      return Math.max(0,altitude-ground);
    }
  };
}
