const PIPS:Record<number,readonly [number,number][]>= {
 1:[[18,18]],2:[[9,9],[27,27]],3:[[9,9],[18,18],[27,27]],
 4:[[9,9],[27,9],[9,27],[27,27]],5:[[9,9],[27,9],[18,18],[9,27],[27,27]],
 6:[[9,8],[27,8],[9,18],[27,18],[9,28],[27,28]]
};
export function DieFace({value}:{value:number|undefined}){
 return <span className="dice-face" aria-label={value===undefined?'Not rolled':String(value)}>
  <svg viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="5"/>
   {value===undefined?null:PIPS[value]?.map(([x,y],index)=><circle key={index} cx={x} cy={y} r="2.5"/>)}
  </svg>
 </span>;
}
