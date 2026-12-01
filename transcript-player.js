(() => {
  const tracks = JSON.parse(document.getElementById('meeting-audio').textContent);
  const assetBase = new URL('.', document.currentScript.src);
  const panel = document.createElement('section');
  panel.id = 'meeting-player';
  panel.dir = 'ltr';
  panel.setAttribute('aria-label', 'Recording player');
  panel.innerHTML = `<audio preload="metadata"></audio>
    <div class="mp-track"><span class="mp-brand" hidden><img class="mp-symbol" alt="" hidden><img class="mp-logo" alt=""></span>
      <div class="mp-info"><span class="mp-meeting"></span><select aria-label="Choose recording"></select></div></div>
    <div class="mp-buttons"><button data-action="back" aria-label="Rewind 10 seconds" title="Rewind 10 seconds"><span aria-hidden="true">↶</span><b>10</b></button>
    <button data-action="play" aria-label="Play" title="Play"><i></i></button>
    <button data-action="forward" aria-label="Forward 10 seconds" title="Forward 10 seconds"><span aria-hidden="true">↷</span><b>10</b></button>
    <button data-action="stop" aria-label="Stop" title="Stop"><i></i></button></div>
    <div class="mp-timeline"><span class="mp-elapsed">00:00</span><input class="mp-seek" type="range" min="0" max="0" step="0.1" value="0" aria-label="Playback position"><span class="mp-total">00:00</span></div>
    <small role="status"></small>`;
  document.body.append(panel);
  const audio = panel.querySelector('audio');
  const select = panel.querySelector('select');
  const slider = panel.querySelector('input');
  const elapsed = panel.querySelector('.mp-elapsed');
  const total = panel.querySelector('.mp-total');
  const meeting = panel.querySelector('.mp-meeting');
  const message = panel.querySelector('small');
  const play = panel.querySelector('[data-action=play]');
  for (const track of tracks) select.add(new Option(track.title, track.id));
  function format(seconds) {
    const n = Math.floor(seconds || 0);
    return (n >= 3600 ? Math.floor(n / 3600) + ':' : '') +
      String(Math.floor(n / 60) % 60).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  }
  function sync() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    slider.max = duration;
    slider.value = audio.currentTime;
    elapsed.textContent = format(audio.currentTime);
    total.textContent = format(duration);
    slider.setAttribute('aria-valuetext', elapsed.textContent + ' of ' + total.textContent);
    slider.style.setProperty('--played', (duration ? audio.currentTime / duration * 100 : 0) + '%');
    panel.classList.toggle('mp-playing', !audio.paused);
    play.title = audio.paused ? 'Play' : 'Pause';
    play.setAttribute('aria-label', play.title);
  }
  function choose(id) {
    const track = tracks.find(t => t.id === id);
    select.value = id;
    meeting.textContent = track.host;
    const logo = panel.querySelector('.mp-logo');
    const brand = panel.querySelector('.mp-brand');
    const symbol = panel.querySelector('.mp-symbol');
    brand.hidden = !track.logo;
    brand.dataset.host = track.host;
    // The other official lockups already include their symbols.
    const separateSymbol = ['Foodics', 'Unifonic', 'Rimthan'].includes(track.host);
    symbol.hidden = !separateSymbol;
    if (separateSymbol) symbol.src = new URL(track.host === 'Foodics' ? 'logos/Foodics.png' : 'logos/' + track.host + '-symbol.png', assetBase).href;
    else symbol.removeAttribute('src');
    if (track.logo) logo.src = new URL(track.logo, assetBase).href;
    else logo.removeAttribute('src');
    if (audio.getAttribute('src') !== track.url) {
      audio.pause();
      audio.src = track.url;
      message.textContent = '';
      audio.load();
    }
  }
  function start() {
    audio.play().catch(e => {
      if (e.name !== 'AbortError') message.textContent = 'Playback unavailable. Check that the original audio is accessible.';
    });
  }
  select.onchange = () => { choose(select.value); sync(); };
  slider.oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(slider.value); };
  panel.addEventListener('click', e => {
    switch (e.target.closest('button')?.dataset.action) {
      case 'play': if (audio.paused) start(); else audio.pause(); break;
      case 'stop': audio.pause(); audio.currentTime = 0; sync(); break;
      case 'back': audio.currentTime = Math.max(0, audio.currentTime - 10); break;
      case 'forward': if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10); break;
    }
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('button[data-audio-id]');
    if (!button) return;
    choose(button.dataset.audioId);
    audio.currentTime = Number(button.dataset.seconds);
    start();
  });
  for (const event of ['loadedmetadata','durationchange','timeupdate','seeked','play','pause','ended']) audio.addEventListener(event,sync);
  audio.onerror = () => { message.textContent = 'Cannot open the original recording. Check its location in Downloads.'; };
  choose(tracks[0].id);
  sync();
})();
