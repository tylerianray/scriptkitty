const { ipcRenderer } = require('electron');
const $ = require('jquery');

ipcRenderer.on('execute', (event, ...code) => {
  for(let script of code) {
    eval(script);
  }
});

ipcRenderer.on('update', (event, file, display) => {
  let exists = $(`#${file}`);
  if(exists.length > 0) {
    exists.empty();
    exists.append($.parseHTML(display));
  } else {
    let li = $(`<li id='${file}'>`);
    li.append($.parseHTML(display));
    $('#scripts').append(li);
  }
});
