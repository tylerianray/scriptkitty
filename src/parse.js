const process = require('node:process');
const fs = require('node:fs');
const { constants } = require('node:fs');
const path = require('node:path');
const { log, error } = require('./log.js');
const vm = require('node:vm');
const { Script, HoldScript, ToggleScript, setScriptDirectory } = require('./Script.js');

const SCRIPT_DIR = path.resolve('./scripts');

setScriptDirectory(SCRIPT_DIR);
log(`Script directory updated for scripts '${SCRIPT_DIR}'`);

async function parse(title, src = SCRIPT_DIR) {
  await new Promise((resolve, reject) => {
    log(src)
    let files = fs.readdirSync(src);
    for(let file of files) {
      let filePath = path.resolve(path.join(src, file));
      let stat = fs.statSync(filePath);

      if(!stat.isDirectory()) {
        try {
          let tempCode = fs.readFileSync(filePath).toString();
          let tempContext = {};
          vm.runInNewContext(tempCode, tempContext);

          if(tempContext.action != undefined) {
            let newScript;
            switch(tempContext.action.toLowerCase()) {
              case 'toggle':
                newScript = new ToggleScript(filePath);
                break;
              case 'once':
                newScript = new Script(filePath);
                break;
              case 'hold':
                newScript = new HoldScript(filePath);
                break;
            }
          }

        } catch(e) {
          error(filePath);
          error(e.stack);
          console.error(e);
        }
      } else if(file.toLowerCase().includes(title.toLowerCase())) {
        log(filePath)
        parse(title, filePath);
      }
    }
    resolve();
  });
}

module.exports = {
  parse
}
