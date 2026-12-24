// Inline caption tracks also work offline.
(() => {
 const root = document.documentElement;
 const players = [...document.querySelectorAll('.film video')];
 for (const video of players) {
  const film = video.closest('.film');
  const track = video.addTextTrack('captions','English','en');
  for (const phrase of film.querySelectorAll('[data-cue]')) {
   const [start,end] = phrase.dataset.cue.split(' ').map(Number);
   const cue = new VTTCue(start,end,phrase.textContent);
   cue.line = 0;
   track.addCue(cue);
  }
  track.mode = 'disabled';
  video.addEventListener('play', () => {
   for (const other of players) if (other !== video) other.pause();
  });
  film.querySelectorAll('[data-seek]').forEach(button => {
   button.addEventListener('click', () => {
    video.currentTime = Number(button.dataset.seek);
    video.scrollIntoView({block:'center'});
    video.focus({preventScroll:true});
    video.play().catch(() => video.focus());
   });
  });
  // Only Chapter 1 has two versions. Keep the other players untouched on a theme change.
  if (!video.dataset.dark || !video.dataset.light) continue;
  let restore;
  function setSource() {
   const file = root.dataset.theme === 'light' ? video.dataset.light : video.dataset.dark;
   if (video.getAttribute('src') === file) return;
   const resume = restore || {time:video.currentTime, play:!video.paused, rate:video.playbackRate, mode:track.mode};
   video.poster = file.replace(/\.mp4$/,'.jpg');
   video.onloadedmetadata = null;
   if (resume.time || resume.play || resume.rate !== 1) {
    restore = resume;
    video.onloadedmetadata = () => {
     video.currentTime = resume.time;
     video.playbackRate = resume.rate;
     track.mode = resume.mode;
     restore = null;
     if (resume.play) video.play().catch(() => video.focus());
    };
   }
   video.src = file;
   if (restore) video.load();
  }
  setSource();
  new MutationObserver(setSource).observe(root,{attributes:true,attributeFilter:['data-theme']});
 }
})();
