/** Strip build metadata for the compact menu label only. */
export function menuVersionLabel(version:string):string{
 return version.split('+',1)[0]!.replace(/^v(?=\d)/,'');
}
