/** Shared world-target interaction. Rules remain in the command dispatcher. */
export type WorldTargetKind='node'|'connection'|'tile';
export interface WorldActionDescriptor<Command> {
 id:string;
 targetKind:WorldTargetKind;
 confirmation:'immediate'|'required';
 commandForTarget:(id:string)=>Command|undefined;
}
export function resolveWorldAction<Command>(
 action:WorldActionDescriptor<Command>|undefined,kind:WorldTargetKind,id:string
):Command|undefined {
 if(!action||action.confirmation!=='immediate'||action.targetKind!==kind||!id)return undefined;
 return action.commandForTarget(id);
}
