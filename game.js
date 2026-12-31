"use strict";

const $ = selector => document.querySelector(selector);
const board = $("#board");
const modal = $("dialog");
const totalSteps = 6;
const icons = {
  audio: ["000010000000","000110000100","001110100010","011110010010","111110010001","111110010001","111110010001","111110010001","011110010010","001110100010","000110000100","000010000000"],
  mute: ["000010000000","000110000000","001110000000","011110010001","111110001010","111110000100","111110000100","111110001010","011110010001","001110000000","000110000000","000010000000"],
  full: ["111110011111","110000000011","110000000011","110000000011","110000000011","000000000000","000000000000","110000000011","110000000011","110000000011","110000000011","111110011111"],
  exit: ["000110011000","000110011000","000110011000","111110011111","111110011111","000000000000","000000000000","111110011111","111110011111","000110011000","000110011000","000110011000"],
  menu: ["000000000000","111111111111","111111111111","000000000000","000000000000","111111111111","111111111111","000000000000","000000000000","111111111111","111111111111","000000000000"],
  play: ["001100000000","001110000000","001111100000","001111110000","001111111100","001111111110","001111111110","001111111100","001111110000","001111100000","001110000000","001100000000"],
  book: ["000000000000","011110011110","100011110001","101001100101","100001100001","101101101101","100001100001","101001100101","100001100001","111101101111","000011110000","000000000000"]
};

function icon(name, color = "#fff4d1") {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = canvas.height = 12;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  icons[name].forEach((row, y) => [...row].forEach((bit, x) => {
    if (bit === "1") ctx.fillRect(x, y, 1, 1);
  }));
  return canvas;
}

function paintLogo() {
  // Each bit represents one square in the title lettering.
  const letters = {
    C: [62,127,99,96,96,96,99,127,62],
    I: [63,63,12,12,12,12,12,63,63],
    P: [126,127,99,99,127,126,96,96,96],
    H: [99,99,99,127,127,99,99,99,99],
    E: [127,127,96,126,126,96,96,127,127],
    R: [126,127,99,99,127,126,108,102,99],
    O: [62,127,99,99,99,99,99,127,62],
    A: [28,62,119,99,99,127,127,99,99],
    S: [63,127,96,124,62,7,3,127,126],
    T: [255,255,24,24,24,24,24,24,24]
  };
  const ctx = $("#logo").getContext("2d");
  function word(text, y, unit, palette) {
    const cells = [];
    const widths = [...text].map(c => c === "I" ? 6 : c === "T" ? 8 : 7);
    const width = (widths.reduce((a,b) => a+b) + text.length - 1) * unit;
    let x = Math.floor((340 - width) / 2);
    [...text].forEach((letter, i) => {
      letters[letter].forEach((row, j) => {
        for (let k = 0; k < widths[i]; k++) {
          const bit = 1 << (widths[i] - k - 1);
          if (row & bit) cells.push([x + k * unit, y + j * unit, j, !(letters[letter][j-1] & bit)]);
        }
      });
      x += (widths[i] + 1) * unit;
    });
    for (const [outline, offset, color] of [[4,7,"#100b31"],[4,0,"#100b31"],[1,5,"#622c58"],[1,3,"#b6524b"]]) {
      ctx.fillStyle = color;
      for (const [cx,cy] of cells) ctx.fillRect(cx-outline,cy-outline+offset,unit+2*outline,unit+2*outline);
    }
    for (const [cx,cy,j,top] of cells) {
      ctx.fillStyle = palette[Math.floor(j/3)];
      ctx.fillRect(cx,cy,unit,unit);
      if (top) {
        ctx.fillStyle = palette[3];
        ctx.fillRect(cx,cy,unit,2);
      }
    }
  }
  word("CIPHER", 5, 6, ["#fff9e4","#fff1ca","#ffdfa6","#ffffff"]);
  word("COAST", 68, 6, ["#ffcf65","#ffa94c","#ff794c","#ffed98"]);
  for (const [x,y,size] of [[17,85,2],[317,104,2],[6,105,1],[330,77,1]]) {
    ctx.fillStyle = "#fff1ac";
    ctx.fillRect(x-size, y-4*size, size*2, size*8);
    ctx.fillRect(x-4*size, y-size, size*8, size*2);
    ctx.fillRect(x-2*size, y-2*size, size*4, size*4);
  }
}

function shuffled(values) {
  const result = [...values];
  for (let i = result.length-1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i+1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let i = 2; i*i <= n; i++) if (n % i === 0) return false;
  return true;
}

function gcd(a,b) {
  while (b) [a,b] = [b, a % b];
  return a;
}

// All parameters are small classroom examples. Reduce after every product.
function modPow(base, power, modulus) {
  let value = 1;
  while (power > 0) {
    if (power % 2) value = value * base % modulus;
    base = base * base % modulus;
    power = Math.floor(power / 2);
  }
  return value;
}

function newRun() {
  const primes = shuffled([5,7,11,13]).slice(0,3);
  const others = shuffled([6,8,9,10,12,14,15,16,21,25]).slice(0,3);
  return {
    step: 0, score: 0, faults: 0, hinted: false, solved: false,
    tiles: shuffled([...primes,...others]), picked: [], lane: 1
  };
}

function setPrimes(run) {
  [run.p, run.q] = run.picked;
  run.n = run.p * run.q;
  run.phi = (run.p-1) * (run.q-1);
  const valid = [3,5,7,11].filter(e => gcd(e,run.phi) === 1);
  const invalid = [2,3,4,5,6,8,9,10,12,15,18].filter(e => gcd(e,run.phi) > 1);
  run.e = shuffled(valid)[0];
  run.channels = shuffled([run.e, ...shuffled(invalid).slice(0,3)]);
}

function setTuner(run) {
  const numbers = Array.from({length: run.phi - 1}, (_,i) => i+1);
  run.d = numbers.find(d => d * run.e % run.phi === 1);
  const other = shuffled(numbers.filter(d => d !== run.d)).slice(0,6);
  run.dial = [...other,run.d].sort((a,b) => a-b);
  run.cursor = run.dial[0] === run.d ? 6 : 0;
}

function setMessage(run) {
  const candidates = Array.from({length: 24}, (_,i) => i+2);
  const codes = candidates.filter(m => modPow(m,run.e,run.n) !== m);
  run.gates = shuffled(codes).slice(0,3);
  run.destination = Math.floor(Math.random()*3);
  run.message = run.gates[run.destination];
  run.cipher = modPow(run.message,run.e,run.n);
  run.path = [1];
}

function setReceiver(run) {
  run.powers = [];
  run.active = [];
  for (let exponent = 1; exponent <= run.d; exponent *= 2) {
    run.powers.push({exponent, residue: modPow(run.cipher, exponent, run.n)});
  }
}

let game;
let soundOn = true;
let audio;
function beep(freq = 430, duration = .055) {
  if (!soundOn || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = freq;
    volume.gain.setValueAtTime(.035, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch { soundOn = false; updateSound(); }
}

function updateSound() {
  $("#sound").replaceChildren(icon(soundOn ? "audio" : "mute"));
  $("#sound").setAttribute("aria-pressed", String(soundOn));
}

function button(label, callback, style = "tile") {
  const el = document.createElement("button");
  el.className = style;
  el.textContent = label;
  el.onclick = callback;
  return el;
}

function message(text, type = "") {
  $("#feedback").className = type;
  $("#feedback").textContent = text;
}

function setActions(text, action) {
  const confirm = button(text, action, "primary");
  $("#actions").replaceChildren(button("Hint", showHint, "link"), confirm);
  return confirm;
}

function markSelected(el, selected) {
  el.setAttribute("aria-pressed", String(selected));
}

function wrong(text) {
  game.faults++;
  message(text, "bad");
  beep(128,.18);
}

function updateScore() {
  $("#points").textContent = game.score + " PTS";
}

function solve(explanation) {
  if (game.solved) return;
  game.solved = true;
  const reward = Math.max(40, 100 - 15 * game.faults - (game.hinted ? 10 : 0));
  game.score += reward;
  updateScore();
  $(".progress .active")?.classList.replace("active","complete");
  board.querySelectorAll("button").forEach(el => el.disabled = true);
  message("+" + reward + "  " + explanation, "good");
  beep(880,.24);
  const next = button(game.step === 5 ? "Voyage report" : "Continue  →", () => {
    game.step++;
    game.faults = 0;
    game.hinted = false;
    game.solved = false;
    render();
  }, "primary");
  $("#actions").replaceChildren(next);
  next.focus({preventScroll: true});
}

function primeBoard() {
  const g = game;
  $("#brief").textContent = "The boat needs a safe route home. Pick two distinct primes to build its RSA key pair.";
  board.innerHTML = '<div class="grid"></div><div class="readout"></div>';
  const confirm = setActions("Build key", () => {
    const composite = g.picked.find(n => !isPrime(n));
    if (composite) {
      const factor = Array.from({length: composite-2}, (_,i) => i+2).find(i => composite % i === 0);
      wrong(composite + " = " + factor + " × " + composite/factor + ". Swap out that composite number.");
      return;
    }
    setPrimes(g);
    solve("Two primes locked in. The modulus is " + g.n + " and the totient is " + g.phi + ".");
  });
  function update() {
    const [p,q] = g.picked;
    $(".readout").innerHTML = "n = " + (p || "?") + " × " + (q || "?") + " = " + (q ? p*q : "?") +
      "<small>φ(n) = (p − 1) × (q − 1) = " + (q ? (p-1)*(q-1) : "?") + "</small>";
    confirm.disabled = g.picked.length !== 2;
    board.querySelectorAll("button").forEach((el,i) => markSelected(el, g.picked.includes(g.tiles[i])));
  }
  for (const n of g.tiles) {
    $(".grid").append(button(n, () => {
      if (g.picked.includes(n)) g.picked = g.picked.filter(v => v !== n);
      else {
        if (g.picked.length === 2) g.picked.shift();
        g.picked.push(n);
      }
      message("Tap a selected number to release it.");
      update();
    }));
  }
  update();
  message("A prime has exactly two positive divisors, 1 and itself.");
}

function channelBoard() {
  const g = game;
  $("#brief").textContent = "Pick the public exponent e. It must share only the factor 1 with φ(n).";
  board.innerHTML = `<div class="readout">n = ${g.n} &nbsp; φ(n) = ${g.phi}<small>Choose 1 &lt; e &lt; ${g.phi} with gcd(e, ${g.phi}) = 1</small></div><div class="grid four"></div>`;
  let selected;
  const confirm = setActions("Set exponent", () => {
    const divisor = gcd(selected,g.phi);
    if (divisor !== 1) {
      wrong(selected + " and " + g.phi + " are both divisible by " + divisor + ". Try a different channel.");
      return;
    }
    setTuner(g);
    solve("Public key ready. The lighthouse will receive (n, e) = (" + g.n + ", " + g.e + ").");
  });
  confirm.disabled = true;
  for (const value of g.channels) {
    const tile = button(value, () => {
      selected = value;
      confirm.disabled = false;
      board.querySelectorAll("button").forEach(el => markSelected(el, el === tile));
      message("Test whether " + value + " and " + g.phi + " are coprime.");
    });
    markSelected(tile,false);
    $(".grid").append(tile);
  }
  message("gcd means greatest common divisor.");
}

function tunerBoard() {
  const g = game;
  $("#brief").textContent = "Tune the private exponent d until e × d leaves remainder 1 when divided by φ(n).";
  board.innerHTML = '<div class="tune"><div class="readout"></div></div><div class="readout" id="remainder"></div>';
  const tune = delta => {
    g.cursor = (g.cursor + delta + g.dial.length) % g.dial.length;
    const value = g.dial[g.cursor];
    const product = value * g.e;
    const remainder = product % g.phi;
    $(".tune .readout").innerHTML = "d = " + value + '<div class="ticks">' +
      g.dial.map((_,i) => i === g.cursor ? '<i class="tuned"></i>' : '<i></i>').join("") + "</div>";
    $("#remainder").innerHTML = `${g.e} × ${value} mod ${g.phi} = ${remainder}<small>${product} = ${Math.floor(product/g.phi)} × ${g.phi} + ${remainder}</small>`;
    message(remainder === 1 ? "Signal locked. Keep d aboard the boat." : "Use the arrows to find the setting with remainder 1.");
  };
  addArrows($(".tune"), tune);
  tune(0);
  setActions("Send public key", () => {
    if (g.dial[g.cursor] !== g.d) return wrong("The receiver needs remainder 1. Adjust the dial.");
    setMessage(g);
    solve("The boat keeps d = " + g.d + " private. Only n and e go over the radio.");
  });
}

function encryptionMoves(exponent, message) {
  // Start at exponent 1. For each next binary digit, double and add the bit.
  return [...exponent.toString(2).slice(1)].flatMap(bit =>
    bit === "1" ? ["Square", "× " + message] : ["Square"]);
}

function senderBoard() {
  const g = game;
  const budget = encryptionMoves(g.e, g.message).length;
  $("#brief").textContent = "At the lighthouse, encrypt gate " + g.message + " for the boat. Reach exponent " + g.e + " in " + budget + " moves or fewer.";
  board.innerHTML = `<div class="target">Target &nbsp; c = ${g.message}<sup>${g.e}</sup> mod ${g.n}</div>
    <div class="readout"></div><div class="grid two"></div>`;
  const square = button("Square", () => apply(true));
  const multiply = button("× " + g.message, () => apply(false));
  square.innerHTML += '<span class="label">Double exponent</span>';
  multiply.innerHTML += '<span class="label">Add 1 to exponent</span>';
  $(".grid").append(square,multiply);
  const transmit = setActions("Transmit", () => {
    setReceiver(g);
    solve("Ciphertext " + g.cipher + " sent. Switch to the boat to read the signal.");
  });
  const undo = button("Undo", () => { g.path.pop(); update(); }, "link");
  $("#actions").insertBefore(undo,transmit);
  function apply(squaring) {
    const exponent = g.path.at(-1);
    g.path.push(squaring ? 2*exponent : exponent+1);
    update();
  }
  function update() {
    const exponent = g.path.at(-1);
    const value = modPow(g.message,exponent,g.n);
    $(".readout").innerHTML = `<span class="power">${g.message}<sup>${exponent}</sup> mod ${g.n} = ${value}</span><small>Exponent path &nbsp; ${g.path.join(" → ")}</small>`;
    undo.disabled = g.path.length === 1;
    const remaining = budget - (g.path.length - 1);
    square.disabled = 2*exponent > g.e || remaining === 0;
    multiply.disabled = exponent >= g.e || remaining === 0;
    transmit.disabled = exponent !== g.e;
    if (exponent === g.e) message("Signal ready. Send c = " + value + " to the boat.", "good");
    else if (!remaining) message("Out of moves. Undo and try doubling a different exponent.", "bad");
    else message("Moves left — " + remaining + ". The radio reduces each result modulo " + g.n + ".");
  }
  update();
}

function receiverBoard() {
  const g = game;
  $("#brief").textContent = "Select powers that add up to the boat’s private exponent d. The radio multiplies their residues modulo n to recover the gate.";
  board.innerHTML = `<div class="target">Received c = ${g.cipher} &nbsp; · &nbsp; d = ${g.d} &nbsp; · &nbsp; n = ${g.n}</div>
    <div class="grid powers"></div><div class="readout"></div>`;
  function sum() { return g.active.reduce((a,b) => a+b,0); }
  function update() {
    const exponent = sum();
    const product = g.powers.filter(p => g.active.includes(p.exponent)).reduce((result,p) => result*p.residue % g.n,1);
    $(".readout").innerHTML = `Exponent &nbsp; ${exponent} / ${g.d}<small>${g.cipher}<sup>${exponent}</sup> mod ${g.n} = ${product}</small>`;
    message(exponent === g.d ? "Ready to read the gate number." : "Each tile shows its exponent above and its residue below.");
  }
  for (const {exponent, residue} of g.powers) {
    const tile = button("+" + exponent, () => {
      if (g.active.includes(exponent)) g.active = g.active.filter(n => n !== exponent);
      else g.active.push(exponent);
      markSelected(tile,g.active.includes(exponent));
      update();
    });
    tile.innerHTML += '<span class="label">→ ' + residue + '</span>';
    markSelected(tile,false);
    $(".grid").append(tile);
  }
  setActions("Decrypt", () => {
    if (sum() !== g.d) return wrong("Your exponent is " + sum() + ". Adjust it by " + (g.d - sum()) + " to match d.");
    g.decoded = modPow(g.cipher,g.d,g.n);
    solve("The boat recovered gate " + g.decoded + ". Steer for that marker.");
  });
  update();
}

function addArrows(container, change) {
  const left = button("◀", () => change(-1));
  const right = button("▶", () => change(1));
  left.id = "left";
  right.id = "right";
  left.setAttribute("aria-label","Move left");
  right.setAttribute("aria-label","Move right");
  container.prepend(left);
  container.append(right);
}

let sailingFrame;
let pilot;
function harborBoard() {
  const g = game;
  $("#brief").textContent = "Dodge three reefs, then line up with gate " + g.decoded + ". Steer with ← and → or tap a lane.";
  board.innerHTML = `<canvas id="ocean" width="318" height="130" aria-label="Harbor approach with three lanes"></canvas>
    <div class="tune"><div class="readout">Gate ${g.decoded}</div></div>`;
  const canvas = $("#ocean");
  const ctx = canvas.getContext("2d");
  const lanes = [61,159,257];
  const scale = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? .7 : 1;
  const boat = [
    "......r......",".....rrr.....","....rwwwr....","...rwwwwwr...",
    "..rwwwwwwwr..","..rwwgggwwr..","..rwgggggwr..","..rwyyyyywr..",
    "..rwkkkkkwr..","..rwwwwwwwr..","..rwrrrrrwr..","..rrwwwwwrr..",
    "...rrrrrrr...","...kkkkkkk..."
  ];
  const rock = [
    ".....kkk....","...kklllk...","..klldddlk..",".klddddddk..",
    ".kdddkdddk..","kddkkdkdddk.","kkkkkkkkkkk.","..bb.....bb."
  ];
  const colors = {k:"#100e35",w:"#fff4d1",r:"#fb675d",g:"#53519a",y:"#ffcf69",d:"#4b4273",l:"#9086a9",b:"#6ce3eb"};
  const reefs = [1,shuffled([0,2])[0],shuffled([0,1,2])[0]];
  let row = 0;
  let progress = 0;
  let running = false;
  let finished = false;
  let last;
  let flash = 0;
  function sprite(pattern,x,y) {
    pattern.forEach((line,i) => [...line].forEach((cell,j) => {
      if (cell !== ".") {
        ctx.fillStyle = colors[cell];
        ctx.fillRect(x - pattern[0].length + 2*j, y + 2*i, 2, 2);
      }
    }));
  }
  function paint() {
    ctx.fillStyle = flash > 0 ? "#742e58" : "#133675";
    ctx.fillRect(0,0,318,130);
    for (let i=0; i<70; i++) {
      ctx.fillStyle = i%4 === 0 ? "#346ab1" : "#214b8b";
      ctx.fillRect((i*79)%318, Math.floor((i*37 + progress*95)%130), i%8+3, 2);
    }
    ctx.fillStyle = "#4881a9";
    for (const x of [110,208]) {
      for (let y=0; y<130; y+=11) ctx.fillRect(x, y, 1, 5);
    }
    for (const x of [2,304]) {
      ctx.fillStyle = "#252055";
      ctx.fillRect(x,0,12,130);
      for (let y=0; y<130; y+=20) {
        ctx.fillStyle = "#eb7769";
        ctx.fillRect(x+2,y,8,11);
      }
    }
    if (row < reefs.length) {
      sprite(rock,lanes[reefs[row]],Math.round(6 + 92*progress));
    } else {
      ctx.font = "bold 15px monospace";
      ctx.textAlign = "center";
      g.gates.forEach((gate,i) => {
        ctx.fillStyle = finished && g.lane === i ? "#a5ffdd" : "#ffda80";
        ctx.fillRect(lanes[i]-23,5,46,23);
        ctx.fillStyle = "#171038";
        ctx.fillText(gate,lanes[i],22);
      });
    }
    const x = lanes[g.lane];
    const y = finished ? 30 : 94;
    ctx.fillStyle = "#80d9ee";
    ctx.fillRect(x-8,y+30,4,5);
    ctx.fillRect(x+4,y+30,4,5);
    sprite(boat,x,y);
  }
  function steer(direction) {
    if (finished) return;
    g.lane = Math.max(0, Math.min(2, g.lane + direction));
    paint();
  }
  addArrows($(".tune"),steer);
  canvas.onclick = event => {
    const lane = Math.floor(3*event.offsetX/canvas.clientWidth);
    steer(lane - g.lane);
    beep();
  };
  function tick(time) {
    if (game !== g || !running) return;
    if (!modal.open && !document.hidden && last !== undefined) {
      const elapsed = Math.min(75,time-last);
      progress += elapsed * scale / 2350;
      flash = Math.max(0,flash-elapsed);
      if (progress >= 1) {
        if (g.lane === reefs[row]) {
          wrong("Reef hit! The boat is afloat. Watch the next lane.");
          flash = 280;
        } else {
          message("Reef " + (row+1) + " cleared.", "good");
        }
        row++;
        progress = 0;
        if (row === reefs.length) {
          running = false;
          flash = 0;
          confirm.textContent = "Dock";
          message("Line up with gate " + g.decoded + ", then dock.");
        }
      }
    }
    last = time;
    paint();
    if (running) sailingFrame = requestAnimationFrame(tick);
  }
  const confirm = setActions("Set sail", () => {
    if (row < reefs.length) {
      running = !running;
      confirm.textContent = running ? "Pause" : "Resume";
      last = undefined;
      cancelAnimationFrame(sailingFrame);
      if (running) {
        message("Keep clear of the rocks!");
        sailingFrame = requestAnimationFrame(tick);
      } else message("Paused. Resume when ready.");
      return;
    }
    if (g.gates[g.lane] !== g.decoded) return wrong("That gate is closed. Steer to " + g.decoded + ".");
    finished = true;
    paint();
    solve("Docked at gate " + g.decoded + ". The crew is safe!");
  });
  pilot = {
    pause() {
      if (running) {
        running = false;
        cancelAnimationFrame(sailingFrame);
        confirm.textContent = "Resume";
        message("Paused. Resume when ready.");
      }
    }
  };
  paint();
  message("The boat starts in the center. Steer clear of the first rock before setting sail.");
}

function report() {
  const g = game;
  const stars = g.score >= 570 ? "★★★" : g.score >= 480 ? "★★☆" : "★☆☆";
  $("#brief").textContent = "The crew made it through gate " + g.decoded + ". Both radios agree on the route.";
  board.innerHTML = `<div class="readout"><span class="power">${stars} &nbsp; ${g.score} / 600</span></div>
    <div class="ledger">
      <div>Primes and modulus <b>${g.p} × ${g.q} = ${g.n}</b></div>
      <div>Private key check <b>${g.e} × ${g.d} mod ${g.phi} = 1</b></div>
      <div>Lighthouse encrypts <b>${g.message}<sup>${g.e}</sup> mod ${g.n} = ${g.cipher}</b></div>
      <div>Boat decrypts <b>${g.cipher}<sup>${g.d}</sup> mod ${g.n} = ${g.decoded}</b></div>
    </div>`;
  message("The lighthouse used the boat’s public key. Only the boat needed the private exponent.");
  $("#actions").replaceChildren(button("RSA explained", showLesson, "link"),button("Play again",startGame,"primary"));
}

const steps = [
  ["Boat","Pick two primes",primeBoard],
  ["Boat","Find a clear channel",channelBoard],
  ["Boat","Tune the private key",tunerBoard],
  ["Lighthouse","Encrypt the route",senderBoard],
  ["Boat","Read the signal",receiverBoard],
  ["Boat","Bring the crew home",harborBoard],
  ["Cipher Coast","Safe in harbor",report]
];

function render() {
  cancelAnimationFrame(sailingFrame);
  pilot = null;
  const [station,heading,draw] = steps[game.step];
  $("#heading").textContent = heading;
  $("#station").textContent = station + (game.step < totalSteps ? "  /  " + (game.step+1) + " of " + totalSteps : "");
  updateScore();
  $(".progress").innerHTML = Array.from({length: totalSteps}, (_,i) =>
    '<span class="' + (i < game.step ? "complete" : i === game.step ? "active" : "") + '"></span>').join("");
  draw();
  window.scrollTo(0,0);
  $("#heading").focus({preventScroll:true});
}

function showDialog(title,html,actions) {
  $("#dialogTitle").textContent = title;
  $("#dialogBody").innerHTML = html;
  const controls = document.createElement("div");
  controls.className = "row";
  controls.append(...actions);
  $("#dialogBody").append(controls);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}

function showHint() {
  const g = game;
  const hints = [
    () => "Try " + g.tiles.filter(isPrime).slice(0,2).join(" and ") + ". Each is divisible only by 1 and itself.",
    () => "Choose " + g.e + ". The greatest common divisor of " + g.e + " and " + g.phi + " is 1.",
    () => "Tune to " + g.d + ". Multiplying it by " + g.e + " gives " + (g.d*g.e) + ", exactly 1 more than a multiple of " + g.phi + ".",
    () => {
      const moves = encryptionMoves(g.e, g.message);
      return "Undo back to exponent 1, then use " + moves.join(" → ") + ". Squaring doubles the exponent. Multiplying by the gate number adds one.";
    },
    () => "Select only these powers to make " + g.d + " — " + g.powers.filter(p => (g.d & p.exponent) !== 0).map(p => p.exponent).join(" + ") + ". Each exponent contributes a factor to the product.",
    () => "Use the lane arrows to dodge the rocks. After the third reef, choose the " + ["left","middle","right"][g.destination] + " lane for gate " + g.decoded + "."
  ];
  g.hinted = true;
  showDialog("Radio hint","<p>" + hints[g.step]() + "</p><p>Using a hint costs 10 points once per stage.</p>",[button("Got it",() => modal.close(),"primary")]);
}

function showLesson() {
  showDialog("How RSA works",`
    <p>The boat picks two distinct primes <b>p, q</b>. Their product <b>n = pq</b> sets the range for messages, from 0 through n − 1.</p>
    <p>Compute <b>φ(n) = (p − 1)(q − 1)</b>. Choose e coprime to φ(n). The private exponent d satisfies <b>ed mod φ(n) = 1</b>.</p>
    <p>The boat shares <b>(n, e)</b>. The lighthouse sends <b>c = m<sup>e</sup> mod n</b>. The boat uses d to read <b>m = c<sup>d</sup> mod n</b>.</p>
    <p>Why does the message come back? The round trip raises m to ed. This exponent is 1 plus a multiple of both p − 1 and q − 1. By Fermat’s little theorem it returns m modulo each prime, including the trivial zero case. That fixes the result modulo pq.</p>
    <p>This game uses tiny primes and textbook RSA for learning. Real RSA encryption uses large keys and randomized padding such as OAEP.</p>`,
    [button("Back",game && game.step < totalSteps ? menu : () => modal.close(),"primary")]);
}

function instructions() {
  showDialog("How to play",`
    <p>You operate both ends of a radio link. A boat needs the number of the safe harbor gate.</p>
    <ol>
      <li><b>Aboard the boat</b>, pick two primes and tune the RSA keys. Share the public key with the lighthouse.</li>
      <li><b>At the lighthouse</b>, use the public key to encrypt the gate number.</li>
      <li><b>Back on the boat</b>, decrypt the reply, dodge three reefs, and steer into the matching gate.</li>
    </ol>
    <p>Earn up to 100 points per stage. Each incorrect submission or reef hit costs 15. A hint costs 10 once per stage. Each stage awards at least 40.</p>
    <p>Use the on-screen controls or the keyboard. Tab moves focus, Enter selects, ← and → steer or tune, and Esc opens the menu.</p>`,
    [button("RSA explained",showLesson,"link"),button(game && game.step < totalSteps ? "Start new game" : "Start game",startGame,"primary")]);
}

function menu() {
  showDialog("Game menu",'<div class="choices"></div>',[]);
  $("#dialogBody .choices").append(
    button("Resume",() => modal.close(),"primary"),
    button("RSA explained",showLesson,"secondary"),
    button("Return to title",titleScreen,"secondary")
  );
}

function titleScreen() {
  modal.close();
  cancelAnimationFrame(sailingFrame);
  $("#console").hidden = $("#menu").hidden = true;
  $("#titleScreen").hidden = false;
  const resumable = game && game.step < totalSteps;
  $("#start").replaceChildren(icon("play","#24183e"),resumable ? "Resume game" : "Start game");
  $("#start").onclick = resumable ? resume : startGame;
  $("#guide").replaceChildren(icon("book"),"How to play");
  window.scrollTo(0,0);
}

function resume() {
  $("#titleScreen").hidden = true;
  $("#console").hidden = $("#menu").hidden = false;
  if (pilot) pilot.pause();
  $("#heading").focus({preventScroll:true});
}

function startGame() {
  modal.close();
  game = newRun();
  render();
  resume();
}

$("#sound").onclick = () => { soundOn = !soundOn; updateSound(); };
$("#guide").onclick = instructions;
$("#menu").onclick = menu;
$("#menu").append(icon("menu"));
$(".close").onclick = () => modal.close();
$("#full").hidden = !document.fullscreenEnabled;
$("#full").append(icon("full"));
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $("#full").hidden = true; }
};
document.addEventListener("fullscreenchange", () => {
  const active = Boolean(document.fullscreenElement);
  $("#full").replaceChildren(icon(active ? "exit" : "full"));
  $("#full").setAttribute("aria-label",active ? "Exit full screen" : "Full screen");
});
document.addEventListener("click", event => {
  if (event.target.closest("button")) beep();
}, true);
document.addEventListener("keydown", event => {
  if (modal.open || !$("#titleScreen").hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    menu();
  }
  if (!game.solved && ["ArrowLeft","ArrowRight"].includes(event.key)) {
    const target = $(event.key === "ArrowLeft" ? "#left" : "#right");
    if (target) { event.preventDefault(); target.click(); }
  }
});
for (let i=0; i<36; i++) {
  const star = document.createElement("i");
  star.style.left = Math.random()*100 + "%";
  star.style.top = Math.random()*40 + "%";
  star.style.animationDelay = -Math.random()*3 + "s";
  $("#sparkles").append(star);
}
paintLogo();
updateSound();
titleScreen();
