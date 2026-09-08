const process = require('node:process');
const fs = require('node:fs');
const { constants } = require('node:fs');
const path = require('node:path');
const { log, error } = require('./log.js');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const { GlobalHotkey, sleep, isButtonPressed } = require('keysender');
const { globalShortcut } = require('electron/main');
const { Jimp } = require('jimp');
const overlay = require('../overlay.js');

const SCRIPTS = {};
let SCRIPT_DIR = '';

class Script extends EventEmitter {

  static hardware;
  static virtual;
  static screen;
  static dir;
  #name;
  #key;
  #id;
  #context;
  #code;
  #pathTo;
  #canUpdate = false;

  constructor(file) {
    super();
    try {
      fs.accessSync(file, constants.F_OK)
      try {
        fs.accessSync(file, constants.R_OK)
      } catch(e1) { throw `File missing read access '${path.resolve(file)}'`; }
    } catch(e) { throw `File does not exist '${path.resolve(file)}'`; }

    console.log(file);
    this.#pathTo = file;

    let self = this;
    fs.watch(this.#pathTo, {}, (eventType, eventPath) => {
      if(eventType === 'change') {
        if(self.canUpdate) {
          log(`Reloading '${self.id}'`);
          self.reloadScript(self);
        }
      }
    });

    this.reloadScript();
    log(`Registering new script '${this.name}' @ '${this.key}' (${path.relative(SCRIPT_DIR, this.path)})`);
  }

  registerHotkey() {
    if(this.name.length > 0 && this.key.length > 0) {
      let self = this;
      let action = async function() {
        log(`${self.name} has been activated`);
        console.log(self.path);
        if(self.run != undefined) {
          await self.run();
          self.emit('status', this);
        }
      }

      globalShortcut.register(this.key, action);
    }
  }

  reloadScript() {
    if(this.key != undefined) {
      if(globalShortcut.isRegistered(this.key)) {
        globalShortcut.unregister(this.key);
      }
    }
    this.#canUpdate = false;
    this.#code = fs.readFileSync(this.#pathTo).toString();
    let self = this;
    this.#context = {
      screen: Script.screen,
      keyboard: Script.virtual.keyboard,
      mouse: Script.hardware.mouse,
      hardware: Script.hardware,
      virtual: Script.virtual,
      Jimp: Jimp,
      log: (message) => { log(`[${this.name}] ${message}`); },
      error: (message) => { error(`[${this.name}] ${message}`); },
      setTimeout: setTimeout,
      setInterval: setInterval,
      sleep: sleep,
      require: require,
      name: '',
      key: '',
      action: '',
      getScript: (script) => {
        return SCRIPTS[script];
      }
    };

    vm.runInNewContext(this.#code, this.#context);

    this.setName(this.#context.name);
    this.setKey(this.#context.key);
    this.#id = path.basename(this.path, '.js');

    if(this.#context.run != undefined) {
      this.run = this.#context.run;
      this.run = async function() {
        await this.#context.run();
      }
    }

    if(this.#context.stop != undefined) {
      this.stop = this.#context.stop;
      this.stop = async function() {
        await this.#context.stop();
      }
    }

    console.log(this.stop)

    setTimeout(() => {
      this.#canUpdate = true;
    }, 500);

    if(SCRIPTS[this.id] == undefined) {
      SCRIPTS[this.id] = this;
    }

    this.registerHotkey();
    this.emit('update', this);

    if(this.#context.ready != undefined) {
      this.#context.ready();
    }
  }

  get name() {
    return this.#name;
  }

  get key() {
    return this.#key;
  }

  get path() {
    return this.#pathTo;
  }

  get context() {
    return this.#context;
  }

  get canUpdate() {
    return this.#canUpdate;
  }

  get id() {
    return this.#id;
  }

  setName(name) {
    this.#name = name;
  }

  setKey(key) {
    this.#key = key;
  }

  static get scripts() {
    return SCRIPTS;
  }

  static setHardware(hardware) {
    Script.hardware = hardware;
    for(let id in SCRIPTS) {
      let script = SCRIPTS[id];
      script.context.hardware = Script.hardware;
    }
    log(`Script hardware variable updated`);
  }

  static setVirtual(virtual) {
    Script.virtual = virtual;
    for(let id in SCRIPTS) {
      let script = SCRIPTS[id];
      script.context.virtual = Script.virtual;
    }
    log(`Script virtual variable updated`);
  }

  static setScreen(screen) {
    Script.screen = screen;
    for(let id in SCRIPTS) {
      let script = SCRIPTS[id];
      script.context.screen = Script.screen;
    }
    log(`Script screen variable updated`);
  }

  static unregisterAll() {
    globalShortcut.unregisterAll();
    for(let id in SCRIPTS) {
      delete SCRIPTS[id];
    }
  }

  htmlify() {
    return `[<span class='key'>${this.key.toUpperCase()}</span>] <span class='name'>${this.name}</span>${this.context.info != undefined?`<br><span>${this.context.info}</span>`:''}`;
  }

  unregister() {
    if(this.key != undefined) {
      globalShortcut.unregister(this.key);
    }
    if(this.path != undefined) {
      if(SCRIPTS[this.id] != undefined) {
        delete SCRIPTS[this.id];
      }
    }
  }

}

class HoldScript extends Script {

  #active = false;
  #wasActive = false;

  constructor(file) {
    super(file);
  }

  registerHotkey() {
    if(this.name.length > 0 && this.key.length > 0) {
      let self = this;
      let action = async function() {
        try {
          if(self.run != undefined) {
            await self.run();
            if(!self.active) {
              self.setActive(true);
            }
          }

          if(isButtonPressed('keyboard', self.key)) {
            await action();
          } else {
            self.setActive(false);
          }

          if(!self.active && self.#wasActive) {
            if(self.context.stop != undefined) {
              self.context.stop();
            }
          }
          self.#wasActive = self.active;
        } catch(e) {
          console.error(e);
          self.setActive(false);
        }
      }
      globalShortcut.register(this.key, async function() {
        if(!self.active) {
          action();
        }
      });
    }
  }

  get active() {
    return this.#active;
  }

  setActive(active) {
    this.#active = active;
    this.emit('status', this);
  }

  htmlify() {
    return `[<span class='key ${this.active?'pressed':'unpressed'}'>${this.key.toUpperCase()}</span>] <span class='name'>${this.name}</span>${this.context.info != undefined?`<br><span>${this.context.info}</span>`:''}`;
  }

}

class ToggleScript extends Script {

  #running = false;
  #wasRunning = false;

  constructor(file) {
    super(file);
    this.#run();
  }

  async #run() {
    if(this.#running) {
      if(this.run != undefined) {
        await this.run();
      } else await sleep(35);
    } else await sleep(35);
    this.#run();
  }

  reloadScript(self = undefined) {
    super.reloadScript();
    if(self != undefined) {
      self.setRunning(false);
    }
  }

  registerHotkey() {
    if(this.name.length > 0 && this.key.length > 0) {
      let self = this;
      globalShortcut.register(this.key, async function(){
        self.setRunning(!self.running);
        if(!self.running) {
          if(self.stop != undefined) {
            self.stop();
          }
        }
        log(`${self.name} has been toggled ${self.running?'on':'off'}`);
        self.emit('status', self);
      });
    }
  }

  setRunning(running) {
    this.#running = running;
    this.context.running = this.#running;
    this.emit('status', this);
  }

  get running() {
    return this.#running;
  }

  htmlify() {
    return `[<span class='key ${this.running?'pressed':'unpressed'}'>${this.key.toUpperCase()}</span>] <span class='name'>${this.name}</span>${this.context.info != undefined?`<br><span>${this.context.info}</span>`:''}`;
  }

}

module.exports = {
  Script,
  HoldScript,
  ToggleScript,
  setScriptDirectory(dir){ SCRIPT_DIR = dir; }
}
