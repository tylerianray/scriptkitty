const { lpad, rpad } = require('./pad.js');

function getDate() {
  let date = new Date();
  return `[${rpad((date.getMonth()+1), 2, '0')}-${rpad(date.getDate(), 2, '0')}-${date.getFullYear()} ${rpad(date.getHours(), 2, '0')}:${rpad(date.getMinutes(), 2, '0')}:${rpad(date.getSeconds(), 2, '0')}:${rpad(date.getMilliseconds(), 3, '0')}]`;
}

let logs = [];

function log(message) {
  console.log(getDate() + " [!] " + message);
  logs.unshift(getDate() + " [!] " + message);
  while(logs.length > 50) logs.pop();
}

function error(message) {
  console.error("\x1b[91m" + getDate() + " [!] " + message + '\x1b[0m');
  logs.unshift("\x1b[91m" + getDate() + " [!] " + message + '\x1b[0m');
  while(logs.length > 50) logs.pop();
}

module.exports = {
  log,
  error,
  getLogs(){ return logs; }
}
