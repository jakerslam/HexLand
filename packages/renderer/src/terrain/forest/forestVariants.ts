import type {ForestVariant} from './forestComposition';
export interface ForestVariantConfig{detailCount:number}
export const FOREST_VARIANTS:Record<ForestVariant,ForestVariantConfig>={
 dense:{detailCount:29},open:{detailCount:24},mixed:{detailCount:31},'old-growth':{detailCount:32},regenerating:{detailCount:27}
};
