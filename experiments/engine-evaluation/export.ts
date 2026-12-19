import {writeFileSync} from 'node:fs';
import {portableScene,SEED} from './src/fixture';
const radius=Number(process.argv[2]??3);
const seed=Number(process.argv[3]??SEED);
if(!Number.isSafeInteger(seed)) throw new Error('Seed must be an integer');
writeFileSync(process.argv[4]??new URL('./results/scene.json',import.meta.url),JSON.stringify(portableScene(radius,seed)));
