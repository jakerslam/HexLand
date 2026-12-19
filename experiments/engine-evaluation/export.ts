import {writeFileSync} from 'node:fs';
import {portableScene} from './src/fixture';
const radius=Number(process.argv[2]??3);
writeFileSync(new URL('./results/scene.json',import.meta.url),JSON.stringify(portableScene(radius)));
