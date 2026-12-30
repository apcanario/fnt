// It asks the page for something when it is made, so it is a function.
export default () => {
  const wide = matchMedia('(min-width: 900px)');
  return {
    key: 'look', slots: { 'bar-start': '<a href="/create/" aria-label="Back">&lt;</a>' }, words: { link: 'copy link', copied: 'copied' }, bar: { dark: '#101418', light: '#f4f6f8' },
    value: (slider, v, text) => slider === 'weight' ? v < 40 ? 'light' : v < 60 ? 'middle' : 'heavy' : text,
    face: (key, word) => ['save', 'making', 'saved'].includes(key) ? `<span>${word}</span><i class="sign" data-of="${key}"></i>` : null,
    start(root) { root.dataset.home = wide.matches ? 'wide' : 'narrow'; }, drawn(root) { root.dataset.drawn = String(+(root.dataset.drawn ?? 0) + 1); },
  };
};
