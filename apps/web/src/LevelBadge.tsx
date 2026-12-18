export function LevelBadge({level}:{level:number}){
 return <span className="building-level-badge" aria-label={`Level ${level}`}>Lv {level}</span>;
}
