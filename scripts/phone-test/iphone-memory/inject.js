// Evaluated by the recorder in the resting page (/phone-test, a fresh process). It loads the game inside that same page,
// so the recorder follows without a change of process, and under the address of a light text page, so that a reload after
// a crash is harmless. The placeholder below is replaced by a regular expression literal or null: a worker script whose file name
// matches is never started, which shows what it holds. window.__w lists the workers the game asked for.
(() => {
  const DROP = __DROP__;
  const boot = () => {
    const Real = window.Worker;
    window.__w = [];
    window.Worker = function (url, options) {
      const name = String(url).split('/').pop().split('?')[0], drop = !!window.__drop && window.__drop.test(name);
      window.__w.push(name + (drop ? ' DROPPED' : ''));
      if (!drop) return new Real(url, options);
      const nothing = new EventTarget();
      nothing.postMessage = () => {};
      nothing.terminate = () => {};
      return nothing;
    };
    window.Worker.prototype = Real.prototype;
  };
  history.replaceState(null, '', '/robots.txt?ride=free&travel=car&at=52.37437,4.88373,180');
  fetch('/ride').then(r => r.text()).then(html => {
    document.open();
    document.write(html.replace(/<head[^>]*>/i, head => `${head}<script>window.__drop=${DROP};(${boot})()</script>`));
    document.close();
  });
})();
