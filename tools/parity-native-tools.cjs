// Framed/current-source versus native parity for all nine shared tools.
require('./parity-round17.cjs').main().catch(e=>{console.error(e);process.exitCode=1});
