// shots.js — deterministic staging for screenshots. ?shot=start|turning|settled|breath
// sets the session's progress, angle, dim and breath phase directly and renders
// one calm frame, so each screenshot is a real render of the app at that moment.
// The cover (start) shows the bright opening with the piece mid-turn; turning
// shows it half-dimmed and nearly aligned; settled shows deep dusk with the
// piece home; breath shows the breathing ring and its cue.

export function isShotMode() {
  return new URLSearchParams(location.search).has('shot');
}

export function applyShot({ session, puzzle, breathing, dimming, sound, hide, show, titleEl, hintEl, goodnightEl }) {
  const shot = new URLSearchParams(location.search).get('shot');
  const breathEl = document.getElementById('breath');
  // Screenshots are staged, not played: hide the overlays instantly, with no
  // 1.6 s fade, so no ghost of the title screen leaks into the frame.
  const hideInstantly = (el) => {
    hide(el);
    el.style.transition = 'none';
    el.style.opacity = '0';
  };
  hideInstantly(titleEl);
  hideInstantly(hintEl);
  hideInstantly(goodnightEl);
  if (breathEl) {
    breathEl.classList.add('hidden');
    breathEl.style.transition = 'none';
    breathEl.style.opacity = '0';
  }

  if (shot === 'start') {
    // Bright opening, the piece about a third of the way home.
    session.state = 'turning';
    puzzle.placeAt(-1.35);
    puzzle.state.targetAngle = -1.35;
    session.progress = 0.36;
    dimming.update(session.progress, 5);
  } else if (shot === 'turning') {
    // Half-dimmed, the crescent nearly aligned with its socket.
    session.state = 'turning';
    puzzle.placeAt(-0.28);
    puzzle.state.targetAngle = -0.28;
    session.progress = 0.87;
    dimming.update(session.progress, 5);
  } else if (shot === 'settled') {
    // Deep dusk, the piece home in the socket.
    session.state = 'breathing';
    session.progress = 1;
    puzzle.placeAt(0);
    puzzle.state.z = 0.28;
    puzzle.update(0, 0);
    dimming.update(1, 5);
  } else if (shot === 'breath') {
    // The breathing cue, mid in-breath, ring wide and glowing.
    session.state = 'breathing';
    session.progress = 1;
    puzzle.placeAt(0);
    puzzle.state.z = 0.28;
    puzzle.update(0, 0);
    dimming.update(1, 5);
    breathing.stage('in', 0.75);
    if (breathEl) {
      breathEl.textContent = 'breathe in…';
      breathEl.classList.remove('hidden');
      breathEl.style.transition = 'none';
      breathEl.style.opacity = '1';
    }
  } else {
    session.state = 'turning';
    puzzle.placeAt(-1.35);
    puzzle.state.targetAngle = -1.35;
    session.progress = 0.36;
    dimming.update(session.progress, 5);
  }
  // Shots are silent renders: no audio context is ever created here.
  void sound;
  void show;
}
