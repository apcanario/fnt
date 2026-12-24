// The app starts here. The page has no control yet: the letters come first (backlog/, slice 0).
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn
