/* Every element the game touches, looked up once. */
const $ = id => document.getElementById(id);
const game = $('game'), canvas = $('canvas'), ctx = canvas.getContext('2d');
const well = document.querySelector('.cards .well');
const el = {
  milestone: $('milestone'), nextPi: $('next-pi'), continueRun: $('continue-run'), victory: $('victory'), score: $('score'), best: $('best'), mult: $('mult'), pause: $('pause'), sound: $('sound'), ladder: [...$('ladder').children], toast: $('toast'),
  title: $('title-card'), over: $('over-card'), paused: $('pause-card'), draft: $('draft-card'), wordmark: $('wordmark'), emblem: $('emblem'),
  play: $('play'), again: $('again'), replay: $('replay'), share: $('share'), levels: $('levels'), verdict: $('verdict'),
  review: $('run-card'), runName: $('run-name'), runSum: $('run-sum'), runList: $('run-list'), runPlay: $('run-play'), runBack: $('run-back'), runBuild: $('run-build'), resume: $('resume'), pauseSay: $('pause-say'), pauseLeave: $('pause-leave'), unroll: $('unroll'), endRun: $('end-run'), epitaph: $('epitaph'),
  final: $('final'), finalBest: $('final-best'), finalTime: $('final-time'), ripple: $('ripple'), rippleKey: $('ripple-key'),
  sealCard: $('seal-card'), sealName: $('seal-name'), sealSum: $('seal-sum'), seal: $('seal'), sealSave: $('seal-save'), sealGif: $('seal-gif'), sealShare: $('seal-share'),
  sealLevels: $('seal-levels'), sealBack: $('seal-back'), sealOpen: $('seal-open'), runSeal: $('run-seal'),
  shelfCard: $('shelf-card'), shelfGrid: $('shelf-grid'), shelfBack: $('shelf-back'), shelfOpen: $('shelf-open'),
  sheet: $('sheet'), draftForm: $('draft-form'), draftSay: $('draft-say'), opts: [...$('opts').children],
};

export { game, canvas, ctx, well, el };
