const { ipcRenderer } = require('electron');
const { getAllWindows, getWindowChildren } = require('keysender');
const $ = require('jquery');

function toggleSelected(handle) {
  $(`button[disabled]`).removeAttr('disabled');
  $(`#${handle}>button`).attr('disabled', "");
  ipcRenderer.send('set_handle', handle);
}

function addWindow(win) {
  let exists = $(`#${win.handle}`);
  if(exists.length > 0) {
    exists.children('.title').each(function(index) {
      let self = $(this);
      if(self.text() != win.title) {
        self.text(win.title);
      }
    });
  } else {
    let div = $(`<div id='${win.handle}'>`);
    div.append(`<h5 class="title">${win.title}</h5>`);
    div.append(`<button type="button" class="btn btn-primary toggle" onclick="toggleSelected(${win.handle})">Select</button>`)
    $('#listings').append(div);
  }
}

setInterval(() => {
  for(let win of getAllWindows()) {
    addWindow(win);
  }
}, 1000);
