// The menus of Business Model (apps/9884071.js), as Mench lists them: what the code calls each choice, and the handle its entity was born with
// (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the blocks, each with what it asks. The code knows them by where each stands on the canvas (apps/9884071.css); one that somebody places beside them stands under them all
  BusinessModelBlocks: { _: 'tips', partners: 'KeyPartners', activities: 'KeyActivities', resources: 'KeyResources', offer: 'ValuePropositions', relations: 'CustomerRelationships', channels: 'BusinessChannels', segments: 'CustomerSegments', costs: 'CostStructure', revenue: 'RevenueStreams' },
  // how they stand on a wide screen: as the canvas is drawn, or a column each
  CanvasLayouts: { _: 'names tips', canvas: 'CanvasAsACanvas', columns: 'CanvasAsColumns' },
  // what can be done with one intent in a block, beside putting it in another: a place higher or lower, its words, and off the canvas
  CanvasActions: { up: 'CanvasHigher', down: 'CanvasLower', edit: 'CanvasChangeWords', off: 'CanvasTakeOff' }
};
