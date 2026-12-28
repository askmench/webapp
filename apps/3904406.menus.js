// App 3904406 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how a run of a loop stands, which are the filters of its views too. The three last are no filter: one that waits for its writer's yes, one under way, and one that was cut off
  LoopViewKinds: { _: 'names', '': 'LoopViewsAll', said: 'LoopViewsSaid', found: 'LoopViewsFound', trouble: 'LoopViewsTrouble', none: 'LoopViewsNone', waits: 'LoopViewsWaits', open: 'LoopViewsUnderWay', cut: 'LoopViewsCutOff' },
  // the four kinds of line of a loop (3904406.lines.js). Under Do stand the works a loop can do
  LoopLines: { _: 'tips', when: 'LoopLinesWhen', if: 'LoopLinesOnlyIf', do: 'LoopLinesDo', ask: 'LoopLinesAskFirst' },
  // what a loop can ask of a measure that is yes or no, each as its line says it
  LoopYesOrNo: { _: 'names', '= 1': 'YesOrNoYes', '= 0': 'YesOrNoNo', '>= 0': 'LoopYesOrNoEitherWay' }
};
