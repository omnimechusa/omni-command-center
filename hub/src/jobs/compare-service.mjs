import {buildServiceIndex} from './service-index.mjs';
import {validateServiceIndex} from './contracts.mjs';
let input='';for await(const chunk of process.stdin)input+=chunk;
process.stdout.write(JSON.stringify(validateServiceIndex(buildServiceIndex(JSON.parse(input)))));
