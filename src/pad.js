function rpad(input, length = 10, char = ' ') {
  input = input + "";
  if(input.length > length) input = input.substring(input.length-length);
  else {
    while(input.length < length) {
      input = char + input;
    }
  }
  return input;
}

function lpad(input, length = 10, char = ' ') {
  input = input + "";
  if(input.length > length) input = input.substring(0, length);
  else if(input.length < length){
    while(input.length < length) {
      input = input + char;
    }
  }
  return input;
}

module.exports = {
  rpad,
  lpad
}
