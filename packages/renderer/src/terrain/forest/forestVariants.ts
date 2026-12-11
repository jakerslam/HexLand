import type {ForestVariant} from './forestComposition';

export interface ForestVariantConfig{treeCount:number;detailCount:number;clusters:readonly (readonly [number,number])[];spread:number;matureWeight:number;mediumWeight:number;pineWeight:number}

export const FOREST_VARIANTS:Record<ForestVariant,ForestVariantConfig>={
 dense:{treeCount:23,detailCount:29,clusters:[[-.46,.4],[-.06,.5],[.4,.38],[-.55,.05],[.02,.04],[.52,-.05],[-.43,-.42],[.43,-.43]],spread:.235,matureWeight:.46,mediumWeight:.35,pineWeight:.28},
 open:{treeCount:14,detailCount:24,clusters:[[-.45,.4],[.35,.48],[-.52,-.12],[.5,-.12],[.36,-.44],[-.35,-.48]],spread:.26,matureWeight:.38,mediumWeight:.38,pineWeight:.24},
 mixed:{treeCount:19,detailCount:31,clusters:[[-.46,.36],[.08,.5],[.49,.2],[-.5,-.2],[.36,-.4],[-.17,-.5]],spread:.25,matureWeight:.43,mediumWeight:.36,pineWeight:.3},
};
