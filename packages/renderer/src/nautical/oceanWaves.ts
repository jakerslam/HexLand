/** Analytic miniature-scale waves shared by water color motion and vessel buoyancy. */
export function sampleOceanWave(x:number,y:number,timeSeconds:number,windDirection:number){
 const dx=Math.cos(windDirection),dy=Math.sin(windDirection),crossX=-dy,crossY=dx;
 const long= Math.sin((x*dx+y*dy)*1.7-timeSeconds*.72)*.012;
 const cross=Math.sin((x*crossX+y*crossY)*2.35-timeSeconds*.48+1.1)*.006;
 const chop=Math.sin((x*dx+y*dy)*3.4-timeSeconds*1.05+.6)*.003;
 const height=long+cross+chop;
 const slopeX=dx*(Math.cos((x*dx+y*dy)*1.7-timeSeconds*.72)*.020+Math.cos((x*dx+y*dy)*3.4-timeSeconds*1.05+.6)*.010)+crossX*Math.cos((x*crossX+y*crossY)*2.35-timeSeconds*.48+1.1)*.014;
 const slopeY=dy*(Math.cos((x*dx+y*dy)*1.7-timeSeconds*.72)*.020+Math.cos((x*dx+y*dy)*3.4-timeSeconds*1.05+.6)*.010)+crossY*Math.cos((x*crossX+y*crossY)*2.35-timeSeconds*.48+1.1)*.014;
 return{height,slopeX,slopeY};
}
