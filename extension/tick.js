// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: a clock for a tab nobody looks at. Chrome slows the clocks of such a tab down to one tick a minute, and not those of a worker. What Mench is, in full: https://mench.com/about
onmessage = e => setTimeout(() => postMessage(e.data.id), e.data.ms);
