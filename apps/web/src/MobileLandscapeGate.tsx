import type {ReactNode} from 'react';

/** Keep the game in the native viewport so touch coordinates and fullscreen agree. */
export function MobileLandscapeGate({children}:{children:ReactNode}){
 return <>{children}</>;
}
