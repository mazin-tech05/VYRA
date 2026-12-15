/* Landing page: hero slideshow, the "Our work" stage (three sample homes x
   four live demos), the launch pack made live in the browser, and the chat form. */
(function () {
  'use strict';
  const MZ = window.MZ;
  const { $, $$, esc } = MZ;
  const D = MZ.data;

  // ---------- hero: drone clips, crossfaded one into the next ----------
  function initHero() {
    const vids = $$('#heroMedia video');
    if (!vids.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vids[0].removeAttribute('autoplay'); vids[0].pause(); return; }
    let i = 0;
    const load = (v) => { if (v.dataset.src) { v.preload = 'auto'; v.src = v.dataset.src; v.removeAttribute('data-src'); v.load(); } };
    const play = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    vids.forEach((v, k) => {
      // start the next clip about 1.4s before this one ends, so they overlap in the fade
      v.addEventListener('timeupdate', () => {
        if (k !== i || !v.duration || v.currentTime < v.duration - 1.4 || vids.length < 2) return;
        const next = vids[(i + 1) % vids.length];
        load(next); next.currentTime = 0; play(next);
        next.classList.add('on'); v.classList.remove('on');
        i = (i + 1) % vids.length;
      });
      v.addEventListener('ended', () => { if (vids.length < 2) { v.currentTime = 0; play(v); } });
    });
    play(vids[0]);
    // fetch the second clip once the first is playing
    vids[0].addEventListener('playing', () => vids[1] && load(vids[1]), { once: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) vids[i].pause(); else play(vids[i]); });
  }

  // Virtual staging is finished but shown as "Coming soon" for now. All of its code
  // is still here. Add ?staging to the page address to use it, or set this to true
  // (and restore the page wording) to launch it.
  const STAGING_LIVE = new URLSearchParams(location.search).has('staging');
  // The launch pack is also built but shown as "Coming soon". ?launch turns it on.
  const LAUNCH_LIVE = new URLSearchParams(location.search).has('launch');

  // ---------- "See the difference" ----------
  const views = {
    tour: {
      title: 'Walk through it before the open home',
      lede: 'Buyers explore every room in 3D on their phone or laptop, and jump straight to the kitchen, the terrace or the main bedroom.',
      note: () => ''
    },
    photo: {
      title: 'Photos finished, every edit labelled',
      lede: 'From our latest job: a pile of timber, a dirt pile and a bin were tidied out of the backyard, and the light and colour were finished. Drag the handle to compare.',
      note: () => 'Backyard at 105 Simpson Road, Ranui, shown with the agent’s and vendors’ permission. Tidied items are temporary things only, never permanent features, and edited images are labelled.'
    },
    plan: {
      title: 'A floor plan buyers can click, and a 3D model',
      lede: 'From our latest job. Tap a room to see its size, switch floors, and watch the whole house turn in 3D.',
      note: () => '105 Simpson Road, Ranui. Plan traced from the 3D scan; room sizes from the listing and council records, approximate.'
    },
    staging: {
      title: 'Furnish it, right inside the 3D tour',
      lede: 'Pick a room, then add real furniture from our public-domain catalogue. Drag pieces across the floor, turn them, and flick back to the room as it is.',
      note: () => 'Every piece is a public-domain (CC0) 3D model from Poly Haven, shown at its real size. Staged views are always labelled.'
    },
    privacy: {
      title: 'Personal things stay personal',
      lede: 'Before anything goes public we blur family photos, faces, mail and number plates. Your vendors will notice.',
      note: () => 'Lounge at 3/2 Chilton Place, Mellons Bay: the family photo was blurred before the tour went live. The unblurred original is never published.'
    }
  };
  // The two real listings we captured. Newest first.
  const SIMPSON = {
    id: 'simpson',
    short: '105 Simpson Road',
    sub: 'Real listing · Ranui',
    title: '105 Simpson Road, Ranui',
    poster: 'preview/105-simpson-road/cover.jpg',
    thumb: 'preview/105-simpson-road/cover-t.jpg',
    tour: 'preview/105-simpson-road/tour.html',
    v: '1797217377',
    page: 'preview/105-simpson-road/',
    start: '#p18-h505',
    note: 'A real listing we captured: 105 Simpson Road, Ranui, shown with the agent’s and vendors’ permission. Temporary items were digitally tidied away.',
    facts: ['Real listing · Harcourts Henderson Heights', 'Two levels · double garage', 'Flexible ground-floor living', '60 viewpoints, both floors'],
    rooms: [
      ['Front entrance', '#p18-h505'], ['Lounge', '#p46-h56'], ['Kitchen', '#p33-h611'], ['Main bedroom', '#p55-h191'],
      ['Upstairs deck', '#p42-h36'], ['Downstairs lounge', '#p3-h323']
    ]
  };
  const CHILTON = {
    id: 'chilton',
    short: '3/2 Chilton Place',
    sub: 'Sold · Mellons Bay',
    title: '3/2 Chilton Place, Mellons Bay',
    poster: 'preview/chilton-place/cover.jpg',
    thumb: 'preview/chilton-place/cover-t.jpg',
    tour: 'preview/chilton-place/tour.html',
    page: 'preview/chilton-place/',
    start: '#p0-h469',
    facts: ['Real listing · Harcourts Howick', '3 bedrooms · 2 bathrooms', 'Home + separate downstairs living', '60 viewpoints, both floors'],
    rooms: [
      ['Street', '#p0-h469'], ['Courtyard', '#p29-h541'], ['Lounge', '#p56-h113'], ['Kitchen', '#p43-h375'],
      ['Bedroom 1', '#p51-h590'], ['Downstairs', '#p13-h419'], ['Lower deck', '#p23-h367']
    ]
  };
  CHILTON.v = '1797043542';
  CHILTON.note = 'A real listing we captured: 3/2 Chilton Place, Mellons Bay, shown with the agent’s and vendors’ permission. Personal photos are blurred.';
  const LISTINGS = [SIMPSON, CHILTON];
  let FEATURED = LISTINGS[0];
  let featured = true;
  let view = 'tour';
  const cache = {};               // per home + view: rendered canvases and change logs
  if (!STAGING_LIVE) {
    views.staging.lede = 'Real 3D furniture placed inside the walkthrough, so buyers can walk around the sofa and flick back to the room as it is.';
    views.staging.note = () => 'Virtual staging is coming soon. Staged views will always be labelled.';
  }
  let tour = { frame: null, ready: false, poll: null };
  let picker = null;

  function initHomePick() {
    const host = $('#homePick');
    host.innerHTML = `
      ${LISTINGS.map((L, i) => `<button type="button" role="radio" aria-checked="${i === 0}" data-home="${L.id}">
        <span class="hp-th" style="background-image:url('${L.thumb}')"></span>
        <span class="hp-tx"><b>${esc(L.short)}</b><small>${esc(L.sub)}</small></span>
      </button>`).join('')}`;
    $$('button', host).forEach((b) => b.addEventListener('click', () => setHome(b.dataset.home)));
  }

  function setHome(id) {
    const real = LISTINGS.find((L) => L.id === id);
    if (!real || FEATURED.id === id) return;
    FEATURED = real;
    $$('#homePick button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.home === id)));
    stopTour();
    if (view !== 'tour' && picker) picker.select('tour'); else showView('tour');
  }

  function showView(v) {
    view = v;
    $$('#stage > .view').forEach((el) => el.classList.toggle('on', el.dataset.view === v));
    const meta = views[v];
    $('#work-title').textContent = meta.title;
    $('#work-lede').textContent = meta.lede;
    $('#work-note').textContent = v === 'tour' ? FEATURED.note : meta.note();
    $('#tourRoomsHome').hidden = v !== 'tour';
    const vid = $('#rplanVideo'); if (vid && v !== 'plan') vid.pause();
    if (v === 'tour') renderTourPoster();
    if (v === 'photo') renderPhoto();
    if (v === 'plan') renderPlan();
    if (v === 'privacy') renderPrivacy();
  }

  function side(html) { $('#stageSide').innerHTML = html; }
  function changeList(title, rows, foot) {
    side(`<h4>${esc(title)}</h4><ul class="chg">${rows.map((r) => `<li><span>${esc(r.k)}</span><b>${esc(r.v)}</b>${r.d ? `<small>${esc(r.d)}</small>` : ''}</li>`).join('')}</ul>${foot ? `<p class="small muted mt1">${foot}</p>` : ''}`);
  }

  // ---- 3D tour, embedded ----
  function renderTourPoster() {
    {
      $('#tourPosterImg').src = FEATURED.poster;
      $('#tourRoomsHome').innerHTML = FEATURED.rooms.map(([n, h]) => `<button type="button" data-spot="${h}">${esc(n)}</button>`).join('');
      $$('#tourRoomsHome button').forEach((b) => b.addEventListener('click', () => jumpFeatured(b.dataset.spot)));
      side(`<h4>${esc(FEATURED.title)}</h4><p class="small muted">Real listing · captured by VYRA</p>
        <ul class="chg">${FEATURED.facts.map((f) => `<li><b>${esc(f)}</b></li>`).join('')}</ul>
        <h5 class="mt1">Jump to a spot</h5>
        <div class="side-spots">${FEATURED.rooms.map(([n, h]) => `<button type="button" data-spot="${h}"><span>${esc(n)}</span></button>`).join('')}</div>
        <div class="btn-row mt1"><a class="btn btn-gold btn-sm" href="${FEATURED.page}">See the full listing page</a></div>`);
      $$('#stageSide [data-spot]').forEach((b) => b.addEventListener('click', () => jumpFeatured(b.dataset.spot)));
      return;
    }
    $('#tourPosterImg').src = home.tour.poster;
    const rooms = home.plan.rooms.filter((r) => r.cam);
    $('#tourRoomsHome').innerHTML = rooms.map((r) => `<button type="button" data-room="${r.id}">${esc(r.short || r.name)}</button>`).join('');
    $$('#tourRoomsHome button').forEach((b) => b.addEventListener('click', () => jump(b.dataset.room)));
    const facts = [home.beds && `${home.beds} bedrooms`, home.living && `${home.living} living area${home.living > 1 ? 's' : ''}`, `${home.floor} m² ${home.floorNote}`].filter(Boolean);
    side(`<h4>${esc(home.title)}</h4><p class="small muted">${esc(home.suburb)} · licensed sample scan</p>
      <ul class="chg">${facts.map((f) => `<li><b>${esc(f)}</b></li>`).join('')}</ul>
      <h5 class="mt1">Jump to a room</h5>
      <div class="side-rooms">${rooms.map((r) => `<button type="button" data-room="${r.id}"><img src="${r.thumb}" alt="" loading="lazy"><span>${esc(r.name)}</span></button>`).join('')}</div>`);
    $$('#stageSide [data-room]').forEach((b) => b.addEventListener('click', () => jump(b.dataset.room)));
  }

  function viewer() {
    try { const w = tour.frame && tour.frame.contentWindow; return w && typeof w.setCameraState === 'function' ? w : null; } catch (e) { return null; }
  }
  function jumpFeatured(hash) {
    if (view !== 'tour') picker.select('tour');
    const frame = $('#tourFrameHome');
    const m = /^#p(\d+)-h(\d+)$/.exec(hash || '');
    let w = null;
    try { w = frame.dataset.home === FEATURED.id && frame.contentWindow && frame.contentWindow.__tour; } catch (e) { w = null; }
    if (w && m) { try { w.setMode('walk', { n: +m[1], yaw: +m[2] / 100, fadeIn: true }); } catch (e) { console.warn(e); } }
    else startFeatured(hash);
    $$('#tourRoomsHome button, #stageSide [data-spot]').forEach((b) => b.classList.toggle('on', b.dataset.spot === hash));
  }
  function startFeatured(hash) {
    const frame = $('#tourFrameHome');
    tour.frame = frame;
    clearInterval(tour.poll);
    frame.dataset.home = FEATURED.id;
    frame.onload = () => { $('#tourLoadingHome').hidden = true; tour.ready = true; };
    frame.src = FEATURED.tour + '?v=' + FEATURED.v + (hash || FEATURED.start);
    frame.hidden = false;
    $('#tourStart').hidden = true;
    $('#tourPosterImg').hidden = true;
    $('#tourLoadingHome').hidden = false;
    try { MZ.analytics.track(FEATURED.id, 'tour-open'); } catch (e) { /* ignore */ }
  }
  function startTour(roomId) {
    startFeatured(); return;
    const frame = $('#tourFrameHome');
    tour.frame = frame;
    if (!frame.src || frame.dataset.home !== home.id) {
      tour.ready = false;
      frame.dataset.home = home.id;
      frame.src = home.tour.src;
    }
    frame.hidden = false;
    $('#tourStart').hidden = true;
    $('#tourPosterImg').hidden = true;
    if (!tour.ready) $('#tourLoadingHome').hidden = false;
    clearInterval(tour.poll);
    let tries = 0;
    tour.poll = setInterval(() => {
      const w = viewer();
      if (w) {
        clearInterval(tour.poll);
        tour.ready = true;
        $('#tourLoadingHome').hidden = true;
        jump(roomId || (home.tour.start || null));
      } else if (++tries > 600) clearInterval(tour.poll);
    }, 200);
    MZ.analytics.track(home.id, 'tour-open');
  }
  function stopTour() {
    clearInterval(tour.poll);
    const frame = $('#tourFrameHome');
    if (frame) { frame.onload = null; frame.hidden = true; frame.removeAttribute('src'); frame.dataset.home = ''; }
    tour.ready = false;
    $('#tourStart').hidden = false;
    $('#tourPosterImg').hidden = false;
    $('#tourLoadingHome').hidden = true;
  }
  function jump(id) {
    if (!id) return;
    if (view !== 'tour') picker.select('tour');
    if (!tour.ready) { startTour(id); return; }
    const r = home.plan.rooms.find((x) => x.id === id);
    const w = viewer();
    if (!r || !r.cam || !w) return;
    try { w.setCameraState({ position: r.cam.position.slice(), angles: r.cam.angles.slice(), distance: 1, fov: 75, mode: 'walk' }); } catch (e) { console.warn(e); }
    $$('#tourRoomsHome button, #stageSide [data-room]').forEach((b) => b.classList.toggle('on', b.dataset.room === id));
    try { tour.frame.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  // ---- virtual staging: CC0 furniture placed inside the 3D scan ----
  const stg = { frame: null, ready: false, poll: null, cat: null, catName: null, items: [], selected: null, shown: true, busy: {}, room: null, erase: false, removed: 0, working: false };
  const stageApi = () => { try { return stg.frame && stg.frame.contentWindow && stg.frame.contentWindow.vyraStage; } catch (e) { return null; } };
  async function catalogue() {
    if (!stg.cat) {
      const res = await fetch('assets/staging/catalogue.json');
      stg.cat = (await res.json()).items;
      stg.catName = stg.cat[0].cat;
    }
    return stg.cat;
  }
  function stageRooms() {
    const rooms = home.plan.rooms.filter((r) => r.cam);
    $('#tourRoomsHome').innerHTML = rooms.map((r) => `<button type="button" data-room="${r.id}">${esc(r.short || r.name)}</button>`).join('');
    $$('#tourRoomsHome button').forEach((b) => b.addEventListener('click', () => stageJump(b.dataset.room)));
  }
  async function renderStaging() {
    $('#stagePosterImg').src = home.tour.poster;
    if (!STAGING_LIVE) {
      side('<h4>Coming soon</h4><p class="small muted">We are finishing virtual staging inside the 3D tour. Ask us about early access.</p><div class="btn-row mt1"><a class="btn btn-gold btn-sm" href="#quote">Ask about early access</a></div>');
      return;
    }
    stageRooms();
    side('<p class="small muted">Loading the catalogue…</p>');
    const cat = await catalogue();
    if (view !== 'staging') return;
    const cats = [...new Set(cat.map((i) => i.cat))];
    const list = cat.filter((i) => i.cat === stg.catName);
    const roomName = (home.plan.rooms.find((r) => r.id === stg.room) || {}).name || 'this room';
    side(`<h4>The room as scanned</h4>
      <p class="small muted">Take out the furniture that was there, then stage it your way.</p>
      <div class="stg-erase">
        <button type="button" class="btn btn-gold btn-xs" id="stgEmpty" ${stg.working ? 'disabled' : ''}>${stg.working ? 'Clearing…' : `Remove all furniture from the ${esc(roomName.toLowerCase())}`}</button>
        <button type="button" class="btn btn-xs ${stg.erase ? 'btn-gold' : 'btn-ghost'}" id="stgErase" aria-pressed="${stg.erase}">${stg.erase ? 'Done removing' : 'Tap to remove'}</button>
        ${stg.removed ? '<button type="button" class="btn btn-ghost btn-xs" id="stgRestore">Put it all back</button>' : ''}
      </div>
      <button type="button" class="btn btn-gold btn-sm stg-shoot" id="stgShoot" ${stg.shooting ? 'disabled' : ''}>${stg.shooting ? `Taking photo ${stg.shooting} of 4…` : '📷 Take 4 photos of this room'}</button>
      <h4 class="mt1">Public-domain furniture</h4><p class="small muted">${cat.length} public-domain 3D models. ${stg.ready ? 'Tap one to place it in the room.' : 'Start staging, then tap a piece.'}</p>
      <div class="stg-cats" role="tablist">${cats.map((c) => `<button type="button" role="tab" aria-selected="${c === stg.catName}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="stg-grid">${list.map((i) => `<button type="button" data-add="${i.id}" ${stg.busy[i.id] ? 'aria-busy="true"' : ''}><img src="assets/staging/thumbs/${i.id}.png" alt="" loading="lazy"><span>${esc(i.name)}</span><small>${i.size[0]} m wide</small></button>`).join('')}</div>
      <h5 class="mt1">In the room${stg.items.length ? ` (${stg.items.length})` : ''}</h5>
      ${stg.items.length ? `<ul class="stg-placed">${stg.items.map((it) => `<li class="${it.uid === stg.selected ? 'on' : ''}"><button type="button" data-pick="${it.uid}">${esc(it.name)}</button><button type="button" class="x" data-del="${it.uid}" aria-label="Remove ${esc(it.name)}">×</button></li>`).join('')}</ul>
      <button type="button" class="btn btn-ghost btn-xs mt1" id="stgClear">Clear the room</button>` : '<p class="small muted">Nothing yet.</p>'}`);
    $$('#stageSide [data-cat]').forEach((b) => b.addEventListener('click', () => { stg.catName = b.dataset.cat; renderStaging(); }));
    $$('#stageSide [data-add]').forEach((b) => b.addEventListener('click', () => stageAdd(b.dataset.add)));
    $$('#stageSide [data-pick]').forEach((b) => b.addEventListener('click', () => { const a = stageApi(); if (a) a.select(b.dataset.pick); }));
    $$('#stageSide [data-del]').forEach((b) => b.addEventListener('click', () => { const a = stageApi(); if (a) a.remove(b.dataset.del); }));
    const clr = $('#stgClear'); if (clr) clr.addEventListener('click', () => { const a = stageApi(); if (a) a.clear(); });
    const roomsData = () => home.plan.rooms.map((r) => ({ id: r.id, poly: r.poly, cam: r.cam }));
    $('#stgEmpty').addEventListener('click', async () => {
      if (!stg.ready) { startStaging(); return; }
      const a = stageApi(); if (!a) return;
      stg.working = true; renderStaging();
      try { await a.emptyRoom(roomsData(), stg.room); } finally { stg.working = false; renderStaging(); }
    });
    $('#stgErase').addEventListener('click', () => {
      if (!stg.ready) { startStaging(); return; }
      const a = stageApi(); if (a) a.setEraseMode(!stg.erase, roomsData());
    });
    $('#stgShoot').addEventListener('click', () => takePhotos());
    const rs = $('#stgRestore'); if (rs) rs.addEventListener('click', () => { const a = stageApi(); if (a) a.restoreAll(); });
  }
  function startStaging() {
    if (!STAGING_LIVE) return;
    const frame = $('#stageFrame');
    stg.frame = frame;
    if (!frame.src || frame.dataset.home !== home.id) {
      stg.ready = false;
      frame.dataset.home = home.id;
      frame.src = home.tour.src + '&stage';
    }
    frame.hidden = false;
    $('#stageStart').hidden = true;
    $('#stagePosterImg').hidden = true;
    if (!stg.ready) $('#stageLoading').hidden = false;
    clearInterval(stg.poll);
    let tries = 0;
    stg.poll = setInterval(() => {
      let w = null; try { w = frame.contentWindow; } catch (e) { /* ignore */ }
      if (w && w.vyraStage && typeof w.setCameraState === 'function') {
        clearInterval(stg.poll);
        stg.ready = true;
        $('#stageLoading').hidden = true;
        $('#stageHud').hidden = false;
        stageJump(home.tour.start || null);
        renderStaging();
      } else if (++tries > 600) clearInterval(stg.poll);
    }, 200);
  }
  function stopStaging() {
    clearInterval(stg.poll);
    const frame = $('#stageFrame');
    if (frame) { frame.hidden = true; frame.removeAttribute('src'); frame.dataset.home = ''; }
    Object.assign(stg, { ready: false, items: [], selected: null, shown: true, busy: {}, room: null, erase: false, removed: 0, working: false, shooting: 0 });
    $('#stageStart').hidden = false;
    $('#stagePosterImg').hidden = false;
    $('#stageLoading').hidden = true;
    $('#stageHud').hidden = true;
  }
  function stageJump(id) {
    if (!id) return;
    if (!stg.ready) { startStaging(); return; }
    const r = home.plan.rooms.find((x) => x.id === id);
    if (!r || !r.cam) return;
    stg.room = id;
    if (view === 'staging') renderStaging();
    try { stg.frame.contentWindow.setCameraState({ position: r.cam.position.slice(), angles: r.cam.angles.slice(), distance: 1, fov: 75, mode: 'walk' }); } catch (e) { console.warn(e); }
    $$('#tourRoomsHome button').forEach((b) => b.classList.toggle('on', b.dataset.room === id));
  }
  async function stageAdd(id) {
    if (!stg.ready) { startStaging(); return; }
    const item = (await catalogue()).find((i) => i.id === id);
    const a = stageApi();
    if (!item || !a) return;
    if (!stg.shown) a.setShown(true);
    a.add({ id: item.id, name: item.name, url: new URL(`assets/staging/models/${item.id}.glb`, location.href).href });
  }
  // ---- four stills of the staged room, labelled, ready to save ----
  function labelShot(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const u = Math.max(1, c.width / 1200);
        const pad = 14 * u, fs = 15 * u;
        g.font = `700 ${fs}px Satoshi, "Helvetica Neue", Arial, sans-serif`;
        const tag = 'VIRTUALLY STAGED · CONCEPT';
        const w = g.measureText(tag).width + pad * 2, h = fs + pad * 1.2;
        g.fillStyle = 'rgba(9, 9, 10, .72)';
        g.beginPath(); g.roundRect(pad, c.height - pad - h, w, h, h / 2); g.fill();
        g.fillStyle = '#e8d09a'; g.textBaseline = 'middle'; g.fillText(tag, pad * 2, c.height - pad - h / 2);
        g.font = `700 ${fs * 1.1}px Satoshi, "Helvetica Neue", Arial, sans-serif`;
        g.textAlign = 'right'; g.fillStyle = 'rgba(246, 239, 223, .9)';
        g.fillText('VYRA', c.width - pad * 1.5, c.height - pad - h / 2);
        resolve(c.toDataURL('image/jpeg', .92));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
  }
  async function takePhotos() {
    if (!stg.ready) { startStaging(); MZ.toast('Loading the room. Press the button again once it appears.'); return; }
    const a = stageApi(); if (!a || stg.shooting) return;
    const raw = await a.photos();
    if (!raw.length) { MZ.toast('The photos could not be taken. Try again.'); return; }
    const shots = await Promise.all(raw.map(labelShot));
    const room = ((home.plan.rooms.find((r) => r.id === stg.room) || {}).name || 'room').toLowerCase().replace(/\s+/g, '-');
    const names = shots.map((_, i) => `vyra-${home.id}-${room}-staged-${i + 1}.jpg`);
    const m = MZ.openModal(`<h3>Your staged ${esc(room.replace(/-/g, ' '))}</h3>
      <p class="small muted">Four angles, each labelled as a staged concept. Save the ones you like.</p>
      <div class="shots">${shots.map((src, i) => `<figure><img src="${src}" alt="Staged view ${i + 1}"><figcaption><span>View ${i + 1}</span><a class="btn btn-ghost btn-xs" href="${src}" download="${names[i]}">Save</a></figcaption></figure>`).join('')}</div>
      <div class="btn-row"><button type="button" class="btn btn-gold" id="shotsAll">Save all ${shots.length}</button></div>`, { className: 'shots-modal', label: 'Staged photos' });
    $('#shotsAll', m.el).addEventListener('click', async () => {
      for (let i = 0; i < shots.length; i++) { MZ.download(shots[i], names[i]); await new Promise((r) => setTimeout(r, 350)); }
    });
    MZ.analytics.track(home.id, 'staging-photos');
  }

  function initStaging() {
    if (!STAGING_LIVE) {
      const start = $('#stageStart');
      start.disabled = true;
      start.style.cursor = 'default';
      start.setAttribute('aria-label', 'Virtual staging is coming soon');
      start.querySelector('.badge').textContent = 'Coming soon';
      start.querySelector('.tour-play').hidden = true;
      start.querySelector('.tourdemo-cta').textContent = 'Virtual staging is coming soon';
      const sb = $('#picker [data-view="staging"]'); if (sb) sb.hidden = true;
      return;
    }
    $('#stageStart').addEventListener('click', () => startStaging());
    $$('#stageHud [data-act]').forEach((b) => b.addEventListener('click', () => {
      const a = stageApi(); if (!a) return;
      const act = b.dataset.act;
      if (act === 'left') a.rotate(15);
      else if (act === 'right') a.rotate(-15);
      else if (act === 'del') a.remove();
      else if (act === 'asis') a.setShown(false);
      else if (act === 'staged') a.setShown(true);
      else if (act === 'shoot') takePhotos();
      else if (act === 'empty') { const e = $('#stgEmpty'); if (e) e.click(); }
    }));
    window.addEventListener('message', (e) => {
      const m = e.data;
      if (!m || m.source !== 'vyra-stage' || e.origin !== location.origin) return;
      if (m.type === 'items') {
        stg.items = m.items; stg.selected = m.selected; stg.shown = m.shown; stg.erase = !!m.eraseMode; stg.removed = m.removed || 0;
        $('#stageHint').hidden = !stg.erase;
        $$('#stageHud .stg-toggle button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.act === 'staged') === stg.shown)));
        $('#stageTools').hidden = !stg.selected;
        $('#stageLabel').hidden = !(stg.shown && (stg.items.length || stg.removed));
        if (view === 'staging') renderStaging();
      } else if (m.type === 'busy') {
        stg.busy[m.id] = m.busy;
        const b = $(`#stageSide [data-add="${m.id}"]`); if (b) b.toggleAttribute('aria-busy', m.busy);
      } else if (m.type === 'working') {
        $('#stageShootingText').textContent = 'Clearing the room…';
        $('#stageShooting').hidden = !m.on;
      } else if (m.type === 'shoot') {
        stg.shooting = m.done ? 0 : m.step;
        const b = $('#stgShoot'); if (b) { b.disabled = !!stg.shooting; b.textContent = stg.shooting ? `Taking photo ${stg.shooting} of 4…` : '📷 Take 4 photos of this room'; }
        $('#stageShootingText').textContent = stg.shooting ? `Taking photo ${stg.shooting} of 4…` : '';
        $('#stageShooting').hidden = !stg.shooting;
      } else if (m.type === 'error' || m.type === 'hint') MZ.toast(m.message);
    });
  }

  // ---- photo finishing ----
  const PHOTO = { before: 'assets/img/real/wood-before.jpg', after: 'assets/img/real/wood-after.jpg' };
  let photoReady = null;
  async function renderPhoto() {
    $('#photoBefore').src = PHOTO.before;
    if (!photoReady) photoReady = MZ.photo.loadImage(PHOTO.after);
    try {
      const img = await photoReady;
      if (view !== 'photo') return;
      const out = $('#photoAfter');
      out.width = img.naturalWidth; out.height = img.naturalHeight;
      out.getContext('2d').drawImage(img, 0, 0);
      const cmp = MZ.initCompare($('#photoCompare'));
      if (cmp && cmp.replay) cmp.replay();
      changeList('What changed', [
        { k: 'Pile of timber', v: 'tidied away', d: 'Temporary item by the house' },
        { k: 'Dirt pile', v: 'tidied away', d: 'Garden work in progress' },
        { k: 'Wheelie bin', v: 'tidied away' },
        { k: 'Light and colour', v: 'finished', d: 'Natural, true-to-life tones' },
        { k: 'Permanent features', v: 'untouched', d: 'Fence, deck, lawn and house as they are' }
      ], 'Backyard, 105 Simpson Road, Ranui · edited images are always labelled.');
    } catch (e) { console.warn(e); }
  }

  // ---- floor plan ----
  const PLAN = window.VYRA_PLAN;
  let planLevel = 0, planRoom = null;
  const fmtSize = (a) => a.size ? `${a.size[0].toFixed(1)} × ${a.size[1].toFixed(1)} m` : '';
  const shortName = (n) => n.replace('Kitchenette / laundry', 'Kitchenette').replace('Walk-in wardrobe', 'Wardrobe').replace(/^Bedroom /, 'Bed ').replace('Bathroom', 'Bath').replace('Main bedroom', 'Main bed').replace('Family room', 'Family');
  function drawPlan() {
    const L = PLAN.levels[planLevel];
    $('#realPlan .rplan-tabs').innerHTML = PLAN.levels.map((x, i) => `<button type="button" aria-pressed="${i === planLevel}" data-lv="${i}">${esc(x.title)}</button>`).join('');
    $$('#realPlan .rplan-tabs button').forEach((b) => b.addEventListener('click', () => { planLevel = +b.dataset.lv; planRoom = null; drawPlan(); planSide(); }));
    const pct = (v, t) => (v / t * 100).toFixed(3) + '%';
    $('#rplanBox').innerHTML = `<div class="rplan-fit" style="aspect-ratio:${L.w} / ${L.h}">
      <img src="${L.img}" alt="${esc(L.title)} plan of ${esc(PLAN.home)}">
      ${L.areas.map((a, i) => a.rects.map((r) => `<button type="button" class="rp-hit${planRoom === i ? ' on' : ''}" data-room="${i}" aria-label="${esc(a.name)}" style="left:${pct(r[0], L.w)};top:${pct(r[1], L.h)};width:${pct(r[2] - r[0], L.w)};height:${pct(r[3] - r[1], L.h)}"></button>`).join('')).join('')}
      ${L.areas.filter((a) => !['Hallway', 'Landing', 'Stairs'].includes(a.name)).map((a) => { const i = L.areas.indexOf(a); const r = a.rects[0]; const small = (r[2] - r[0]) < 90 || (r[3] - r[1]) < 60; return `<span class="rp-lab${a.out ? ' out' : ''}${small ? ' sm' : ''}${planRoom === i ? ' on' : ''}" style="left:${pct(a.cx, L.w)};top:${pct(a.cy, L.h)};max-width:${pct(Math.max(70, r[2] - r[0] + 10), L.w)}"><b>${esc((r[2] - r[0]) < 130 ? shortName(a.name) : a.name)}</b>${a.size && !small ? `<small>${fmtSize(a)}</small>` : ''}</span>`; }).join('')}
    </div>`;
    $$('#rplanBox .rp-hit').forEach((b) => b.addEventListener('click', () => { planRoom = +b.dataset.room; drawPlan(); planSide(); }));
    fitPlan();
  }
  function fitPlan() {
    const box = $('#rplanBox'), fit = box && box.querySelector('.rplan-fit');
    if (!fit || !box.clientWidth) return;
    const L = PLAN.levels[planLevel];
    const k = Math.min(box.clientWidth / L.w, box.clientHeight / L.h);
    fit.style.width = Math.floor(L.w * k) + 'px'; fit.style.height = Math.floor(L.h * k) + 'px';
    fit.style.setProperty('--k', k.toFixed(3));
  }
  if ('ResizeObserver' in window) new ResizeObserver(fitPlan).observe(document.getElementById('rplanBox') || document.body);
  function planSide() {
    const L = PLAN.levels[planLevel];
    const rooms = L.areas.map((a, i) => [a, i]).filter(([a]) => a.size);
    side(`<h4>${esc(L.title)}</h4><p class="small muted">${esc(PLAN.home)} · tap a room</p><ul class="chg rooms">${rooms.map(([a, i]) =>
      `<li><button type="button" data-plan-room="${i}" class="${planRoom === i ? 'on' : ''}"><span>${esc(a.name)}</span><b>${fmtSize(a)}</b></button></li>`).join('')}</ul>
      <div class="btn-row mt1"><a class="btn btn-gold btn-sm" href="preview/105-simpson-road/#plans">See the full listing page</a></div>`);
    $$('#stageSide [data-plan-room]').forEach((b) => b.addEventListener('click', () => { planRoom = +b.dataset.planRoom; drawPlan(); planSide(); }));
  }
  function renderPlan() {
    drawPlan(); planSide();
    const v = $('#rplanVideo');
    if (v) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
  }

  // ---- privacy check ----
  // Family photos on the hall wall of sample home 2, as fractions of the photo. The faces
  // are already blurred in the source image, so they can never be un-blurred on the page.
  // The photo is already blurred at the source, so the original can never be shown on the page.
  const PRIVACY = {
    src: 'assets/img/real/privacy-chilton.jpg',
    marks: [
      { x: 0.33, y: 0.10, w: 0.33, h: 0.34, kind: 'Family photo' }
    ]
  };
  const pv = { src: null, boxes: PRIVACY.marks.slice(), blur: true, wired: false };
  function fitPrivacy() {
    const wrap = $('#pvWrap'), st = $('#pvStage');
    if (!pv.src || !wrap.clientWidth) return;
    const r = pv.src.width / pv.src.height;
    let w = wrap.clientWidth, h = w / r;
    if (h > wrap.clientHeight) { h = wrap.clientHeight; w = h * r; }
    st.style.width = w + 'px'; st.style.height = h + 'px';
  }
  function placeBox(el, b) { Object.assign(el.style, { left: b.x * 100 + '%', top: b.y * 100 + '%', width: b.w * 100 + '%', height: b.h * 100 + '%' }); }
  function wirePrivacy() {
    if (pv.wired) return;
    pv.wired = true;
    const st = $('#pvStage');
    let drag = null;
    const rel = (e) => { const r = st.getBoundingClientRect(); return { x: MZ.clamp((e.clientX - r.left) / r.width, 0, 1), y: MZ.clamp((e.clientY - r.top) / r.height, 0, 1) }; };
    st.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.pbox button')) return;
      try { st.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      const p = rel(e);
      drag = { x0: p.x, y0: p.y, el: document.createElement('div') };
      drag.el.className = 'pbox';
      st.appendChild(drag.el);
      placeBox(drag.el, { x: p.x, y: p.y, w: 0, h: 0 });
    });
    st.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const p = rel(e);
      placeBox(drag.el, { x: Math.min(drag.x0, p.x), y: Math.min(drag.y0, p.y), w: Math.abs(p.x - drag.x0), h: Math.abs(p.y - drag.y0) });
    });
    st.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const p = rel(e);
      const b = { x: Math.min(drag.x0, p.x), y: Math.min(drag.y0, p.y), w: Math.abs(p.x - drag.x0), h: Math.abs(p.y - drag.y0), kind: 'Marked by you' };
      drag.el.remove(); drag = null;
      if (b.w > 0.015 && b.h > 0.015) { pv.boxes.push(b); paintPrivacy(); }
    });
    st.addEventListener('pointercancel', () => { if (drag) { drag.el.remove(); drag = null; } });
    if ('ResizeObserver' in window) new ResizeObserver(fitPrivacy).observe($('#pvWrap'));
  }
  async function renderPrivacy() {
    wirePrivacy();
    if (!pv.src) {
      try { pv.src = MZ.photo.toCanvas(await MZ.photo.loadImage(PRIVACY.src), 1600); } catch (e) { console.warn(e); return; }
    }
    if (view !== 'privacy') return;
    fitPrivacy();
    paintPrivacy();
  }
  function paintPrivacy() {
    const c = $('#pvCanvas');
    c.width = pv.src.width; c.height = pv.src.height;
    c.getContext('2d').drawImage(pv.src, 0, 0);
    pv.boxes.forEach((b) => MZ.photo.blurRect(c, { x: b.x * c.width, y: b.y * c.height, w: b.w * c.width, h: b.h * c.height }));
    $$('#pvStage .pbox').forEach((el) => el.remove());
    pv.boxes.forEach((b, i) => {
      const el = document.createElement('div');
      el.className = 'pbox';
      el.innerHTML = `<button type="button" aria-label="Remove the ${esc(b.kind.toLowerCase())} box">✕</button>`;
      placeBox(el, b);
      $('button', el).addEventListener('click', (e) => { e.stopPropagation(); pv.boxes.splice(i, 1); paintPrivacy(); });
      $('#pvStage').appendChild(el);
    });
    side(`<h4>Blurred before publishing</h4><p class="small muted">Lounge, 3/2 Chilton Place</p>
      <ul class="chg">${pv.boxes.length ? pv.boxes.map((b) => `<li><span>${esc(b.kind)}</span><b>blurred</b></li>`).join('') : '<li><span>Nothing marked</span><b>—</b></li>'}</ul>
      <p class="small dim mt1">Drag across the photo to blur anything else. The unblurred original never leaves our computer.</p>
      <button class="btn btn-ghost btn-sm mt1" type="button" id="pvReset">Reset the example</button>`);
    $('#pvReset').addEventListener('click', () => { pv.boxes = PRIVACY.marks.slice(); pv.blur = true; paintPrivacy(); });
  }

  // ---------- launch pack: made live from the selected home ----------
  const launch = { shown: false, run: 0 };
  function initLaunch() {
    if (!LAUNCH_LIVE) return;
    const sec = $('#launch');
    if (!sec) return;
    const go = () => { if (!launch.shown) { launch.shown = true; renderLaunch(); } };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '400px 0px' });
      io.observe(sec);
    } else go();
  }
  async function renderLaunch() {
    const run = ++launch.run;
    const L = null; if (!L) return;
    const photos = L.photos.map((p) => p.src);
    const copy = MZ.mk.copy(L);
    const url = MZ.mk.listingUrl(L);
    const lh = $('#launchHome'); if (lh) lh.textContent = L.short.toLowerCase();
    $('#launchGrid').innerHTML = `
      <div class="mk-card reveal-in"><div class="mk-prev" id="lpSq"><span class="spinner"></span></div><div class="mk-body"><h3>Square post</h3><p>1080 × 1080 for Instagram and Facebook feeds.</p><div class="row"><button class="btn btn-gold btn-xs" type="button" id="lpSqDl" disabled>Download</button></div></div></div>
      <div class="mk-card reveal-in"><div class="mk-prev" id="lpSt"><span class="spinner"></span></div><div class="mk-body"><h3>Story</h3><p>1080 × 1920 with a QR code to the listing.</p><div class="row"><button class="btn btn-gold btn-xs" type="button" id="lpStDl" disabled>Download</button></div></div></div>
      <div class="mk-card reveal-in"><div class="mk-prev" id="lpVid"><button class="btn btn-pill btn-sm" type="button" id="lpVidGo">▶ Make the video</button></div><div class="mk-body"><h3>Listing video</h3><p>About 15 seconds, vertical, with captions. Recorded live in your browser.</p><div class="row"><button class="btn btn-gold btn-xs" type="button" id="lpVidDl" hidden>Download</button><span class="muted small" id="lpVidNote"></span></div></div></div>
      <div class="mk-card reveal-in"><div class="mk-prev"><div class="bro-mini"><div style="background-image:url('${esc(photos[0])}')"></div><i></i><i></i><i></i><i></i><i></i><b></b></div></div><div class="mk-body"><h3>Printable brochure</h3><p>A4, with photos, room sizes and a QR code. Save it as a PDF from the print window.</p><div class="row"><button class="btn btn-gold btn-xs" type="button" id="lpBro">Open brochure</button></div></div></div>
      <div class="mk-card reveal-in"><div class="mk-prev" id="lpQr"><span class="spinner"></span></div><div class="mk-body"><h3>QR code</h3><p>For window cards, signboards and flyers. Scan it to open the example listing.</p><div class="row"><button class="btn btn-gold btn-xs" type="button" id="lpQrDl" disabled>Download</button></div></div></div>
      <div class="mk-card reveal-in mk-copy"><div class="mk-body"><h3>Listing copy</h3><p>Ready to paste into the portals and your socials.</p>
        ${[['Portal headline', copy.portalTitle], ['Instagram caption', copy.instagram], ['Text to your buyer list', copy.sms]].map(([k, v], i) => `<div class="mt1"><div class="row between" style="margin-bottom:.35rem"><b class="small">${esc(k)}</b><button class="btn btn-ghost btn-xs" type="button" data-copy="${i}">Copy</button></div><div class="copybox">${esc(v)}</div></div>`).join('')}
      </div></div>`;
    requestAnimationFrame(() => $$('#launchGrid .reveal-in').forEach((el, i) => setTimeout(() => el.classList.add('in'), i * 90)));
    const copies = [copy.portalTitle, copy.instagram, copy.sms];
    $$('#launchGrid [data-copy]').forEach((b) => b.addEventListener('click', () => MZ.copy(copies[Number(b.dataset.copy)], 'Copy')));

    const imgs = await Promise.all(photos.slice(0, 5).map((p) => MZ.photo.loadImage(p).catch(() => null))).then((a) => a.filter(Boolean));
    if (run !== launch.run || !imgs.length) return;
    let qr = null;
    try { qr = await MZ.mk.qr(url, 360); } catch (e) { $('#lpQr').innerHTML = '<p class="muted small">The QR code could not load. Check your connection.</p>'; }
    if (run !== launch.run) return;
    if (qr) {
      const qc = MZ.photo.clone(qr); qc.style.maxHeight = '180px'; qc.style.imageRendering = 'pixelated';
      $('#lpQr').innerHTML = ''; $('#lpQr').appendChild(qc);
      $('#lpQrDl').disabled = false;
      $('#lpQrDl').addEventListener('click', async () => MZ.download(await MZ.photo.toBlob(qr, 'image/png'), 'listing-qr.png'));
    }
    const sq = await MZ.mk.square(L, imgs[0]);
    if (run !== launch.run) return;
    $('#lpSq').innerHTML = ''; $('#lpSq').appendChild(sq);
    $('#lpSqDl').disabled = false;
    $('#lpSqDl').addEventListener('click', async () => MZ.download(await MZ.photo.toBlob(sq, 'image/png'), 'post-square.png'));
    const st = await MZ.mk.story(L, imgs[1] || imgs[0], qr);
    if (run !== launch.run) return;
    $('#lpSt').innerHTML = ''; $('#lpSt').appendChild(st);
    $('#lpStDl').disabled = false;
    $('#lpStDl').addEventListener('click', async () => MZ.download(await MZ.photo.toBlob(st, 'image/png'), 'post-story.png'));

    $('#lpVidGo').addEventListener('click', async () => {
      if (!MZ.mk.videoSupported()) { $('#lpVidNote').textContent = 'This browser cannot record video. Try Chrome, Edge, Firefox or Safari 17+.'; return; }
      const box = $('#lpVid');
      box.innerHTML = '<div style="width:70%"><div class="hbar" style="grid-template-columns:1fr"><span class="tr"><i id="lpVidBar" style="width:0;transition:none"></i></span></div><p class="muted small mt1" style="text-align:center">Recording… keep this tab open</p></div>';
      try {
        const res = await MZ.mk.video(L, imgs, (p) => { const bar = $('#lpVidBar'); if (bar) bar.style.width = Math.round(p * 100) + '%'; });
        const v = document.createElement('video');
        v.src = URL.createObjectURL(res.blob); v.controls = true; v.loop = true; v.muted = true; v.playsInline = true; v.autoplay = true;
        box.innerHTML = ''; box.appendChild(v);
        $('#lpVidDl').hidden = false;
        $('#lpVidDl').onclick = () => MZ.download(res.blob, 'listing-video.' + res.ext);
      } catch (e) {
        box.innerHTML = '<p class="muted small">Recording failed in this browser.</p>';
        console.warn(e);
      }
    });
    $('#lpBro').addEventListener('click', () => {
      const abs = (p) => new URL(p, location.href).href;
      const html = MZ.mk.brochureHtml(L, qr ? qr.toDataURL('image/png') : null, photos.map(abs), abs('assets/brand-mark.svg'));
      const w = window.open('', '_blank');
      if (!w) { MZ.download(new Blob([html], { type: 'text/html' }), 'brochure.html'); MZ.toast('Pop-up blocked, so the brochure was downloaded instead'); return; }
      w.document.open(); w.document.write(html); w.document.close();
    });
  }

  // Service links (menu, services grid) open the matching demo tab.
  function initViewLinks() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-show-view]');
      if (!a || !picker || a.dataset.showView === 'staging') return;
      e.preventDefault();
      picker.select(a.dataset.showView);
      document.getElementById('work').scrollIntoView({ behavior: 'smooth' });
    });
    const v = new URLSearchParams(location.search).get('view');
    if (v && views[v] && v !== 'staging') picker.select(v);
  }

  function initStage() {
    initHomePick();
    $('#tourStart').addEventListener('click', () => startTour());
    initStaging();
    picker = MZ.initPicker($('#picker'), (v) => showView(v));
    showView('tour');
    initViewLinks();
    // warm up the photo demos when the browser is idle
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(() => { [PHOTO.before, PHOTO.after, CHILTON.poster].forEach((src) => { const i = new Image(); i.src = src; }); });
  }

  // ---------- quote form ----------
  const tickItems = [
    ['3D walkthrough', 'Every room, on any phone'],
    ['Photo finishing', 'Light and colour, labelled'],
    ['Day to dusk', 'Coming soon'],
    ['Floor plan', 'Clickable, with room sizes'],
    ['Privacy check', 'Personal items blurred'],
    ['Virtual renovation', 'Coming soon'],
    ['Virtual staging', 'Coming soon'],
    ['Listing page', 'Coming soon'],
    ['Launch pack', 'Coming soon'],
    ['Viewing bookings', 'Coming soon'],
    ['Short-stay host', 'Airbnb or holiday home']
  ];
  function initQuote() {
    const form = $('#quoteForm');
    if (!form) return;
    // Anything marked "Coming soon" is shown but can't be ticked yet.
    $('#ticks').innerHTML = tickItems.map(([v, s], i) => {
      const soon = /coming soon/i.test(s);
      return `
      <label class="tile${soon ? ' soon' : ''}"${soon ? ' aria-disabled="true" title="Coming soon"' : ''}><input type="checkbox" class="tick" value="${v}" id="tk${i}"${soon ? ' disabled' : ''}><span class="tbox"><span class="tchk"></span><b>${v}</b><small>${s}</small></span></label>`;
    }).join('');
    const ticks = $$('.tick', form).filter((t) => !t.disabled);
    const sum = $('#tsum');
    const sync = () => {
      const on = ticks.filter((t) => t.checked).map((t) => t.value);
      sum.innerHTML = on.length ? `<b>${on.length} ticked:</b> ${MZ.esc(on.join(', '))}` : 'Nothing ticked yet.';
      return on;
    };
    ticks.forEach((t) => t.addEventListener('change', sync));
    // "Ask for early access" style buttons tick their item on the way to the form
    $$('[data-tick]').forEach((a) => a.addEventListener('click', () => {
      const t = ticks.find((x) => x.value === a.dataset.tick);
      if (t && !t.checked) { t.checked = true; sync(); }
    }));

    const name = $('#qName'), email = $('#qEmail'), phone = $('#qPhone');
    const box = $('#qMsgBox'), btn = $('#qSubmit');
    const showErr = (input, on) => {
      input.setAttribute('aria-invalid', String(on));
      const err = input.parentElement.querySelector('.field-error');
      if (err) err.hidden = !on;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const on = sync();
      const nm = name.value.trim(), em = email.value.trim(), ph = phone.value.trim();
      const nameBad = !nm;
      const contactBad = !(MZ.EMAIL_RE.test(em) || MZ.isPhone(ph));
      showErr(name, nameBad);
      showErr(email, contactBad);
      if (nameBad) { name.focus(); return; }
      if (contactBad) { (em ? email : phone).focus(); return; }
      if (form.elements._honey.value) { box.hidden = false; box.className = 'formmsg ok'; box.textContent = 'Thanks, that has come through.'; return; }

      const when = new Date().toLocaleString('en-NZ', { timeZone: 'Pacific/Auckland', dateStyle: 'medium', timeStyle: 'short' });
      const agency = $('#qAgency').value.trim();
      // Keys become the row labels in the email, in this order.
      const fields = {
        _subject: 'New VYRA quote request: ' + nm + (agency ? ' (' + agency + ')' : ''),
        'Name': nm,
        'Agency / business': agency || '-',
        'Phone': ph || '-',
        'Email': em || '-',
        'Interested in': on.length ? on.join(', ') : 'Nothing ticked',
        'Number of properties': $('#qListings').value || '-',
        'Location of property': $('#qArea').value.trim() || '-',
        'Message': $('#qMsg').value.trim() || '-',
        'Sent': when + ' (NZ time)'
      };
      if (MZ.EMAIL_RE.test(em)) fields._replyto = em;
      const original = btn.textContent;
      btn.textContent = 'Sending…'; btn.disabled = true;
      const res = await MZ.send(fields);
      btn.textContent = original; btn.disabled = false;
      if (res.ok) {
        box.hidden = false; box.className = 'formmsg ok';
        box.textContent = 'Thanks ' + nm.split(' ')[0] + ', your quote request has been sent. Mazin will be in touch within one working day.';
        form.reset(); sync();
      } else {
        MZ.fallback(box);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHero();
    initStage();
    initLaunch();
    initQuote();
  });
})();
