// Corner mascot: picks one of 9 images from time of day + device state.
const FILES = {cap:'sleep-cap',gym:'workout',chill:'chill-hoodie',ship:'ship-it',map:'explorer',pillow:'sleep-pillow',chef:'chef',work:'coffee-laptop',music:'headphones'};

// Priority: silent > offline > low battery > idle > headphones > time of day.
// Returns [image, title, line, mode label].
export function pick(s) {
  const h = s.fakeHour ?? s.hour;
  if (s.silent)     return ['cap','Shh…','Silent mode is on','Silent Mode'];
  if (s.offline)    return ['map','Signal lost','Out exploring for Wi-Fi','Offline'];
  if (s.lowBattery) return ['pillow','Low battery','Plug me in and I will rest','Power Saver'];
  if (s.idle)       return ['pillow','Taking a nap','Move the mouse to wake me','Idle'];
  if (s.headphones) return [h >= 21 || h < 5 ? 'chill' : 'music','Music on','Headphones connected','Music Mode'];
  if (h >= 5 && h < 8)   return ['gym','Good Morning!','Warm up with a workout','Workout Mode'];
  if (h >= 8 && h < 12)  return ['work','Good Morning!','Start your day with a coffee','Morning Mode'];
  if (h >= 12 && h < 14) return ['chef','Lunch time','Cooking something good','Lunch Mode'];
  if (h >= 14 && h < 17) return ['work','Good Afternoon!','Keep building, one commit at a time','Focus Mode'];
  if (h >= 17 && h < 19) return ['ship','Ship it!','Time to deploy','Deploy Mode'];
  if (h >= 19 && h < 21) return ['chef','Dinner time','Something is cooking','Dinner Mode'];
  if (h >= 21 && h < 23) return ['chill','Good Evening!','Cozy up and listen to something','Chill Mode'];
  return ['pillow','Good Night!','Sleep well','Night Mode'];
}

export function mountMascot(root, { base = './assets/', images = {}, idleMs = 300000 } = {}) {
  root.classList.add('mc-root');
  root.innerHTML = '<div class="mc"><p class="mc-say"><b></b><span></span></p><div class="mc-art"><img alt=""></div><div class="mc-bar"><b></b><time></time></div></div>';
  const $ = q => root.querySelector(q), img = $('img'), art = $('.mc-art');
  const s = { silent:false, headphones:false, offline:!navigator.onLine, lowBattery:false, idle:false, hour:new Date().getHours(), fakeHour:null };
  let cur = '';

  function render() {
    const [id, title, line, mode] = pick(s);
    $('.mc-say b').textContent = title; $('.mc-say span').textContent = line; $('.mc-bar b').textContent = mode;
    const d = new Date(), h = s.fakeHour ?? d.getHours();
    $('time').textContent = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2,'0')} ${h < 12 ? 'AM' : 'PM'}`;
    if (id !== cur) {
      cur = id; img.src = images[id] ?? `${base}${FILES[id]}.png`;
      art.classList.remove('pop'); void art.offsetWidth; art.classList.add('pop');
    }
  }

  // time of day
  setInterval(() => { s.hour = new Date().getHours(); render(); }, 30000);
  // online / offline
  addEventListener('online', () => { s.offline = false; render(); });
  addEventListener('offline', () => { s.offline = true; render(); });
  // battery (Chromium only)
  navigator.getBattery?.().then(b => {
    const u = () => { s.lowBattery = b.level <= .15 && !b.charging; render(); };
    b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u); u();
  });
  // idle
  let t; const wake = () => { clearTimeout(t); if (s.idle) { s.idle = false; render(); } t = setTimeout(() => { s.idle = true; render(); }, idleMs); };
  ['pointerdown','pointermove','keydown'].forEach(e => addEventListener(e, wake, { passive:true })); wake();
  // headphones: audio output devices changing (labels may be empty without mic permission)
  const md = navigator.mediaDevices; let n0 = null;
  const scan = async () => { try {
    const o = (await md.enumerateDevices()).filter(d => d.kind === 'audiooutput');
    if (n0 === null) n0 = o.length;
    s.headphones =
      o.some((d) => /head|buds|airpods|bluetooth|earphone|earbud|usb audio|wireless/i.test(d.label)) ||
      o.length > n0; render();
  } catch {} };
  md?.addEventListener?.('devicechange', scan); scan();

  render();
  // Silent mode cannot be read by browsers, so wire it to your own toggle: mascot.set({ silent: true })
  return { set(p) { Object.assign(s, p); render(); }, state: s };
}
