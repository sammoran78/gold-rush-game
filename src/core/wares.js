// Clothes and extras from the general store. Prices are made up for play.
// `slot` is what it replaces, and `look` changes how you are drawn.
export const WARES = {
  boots: { name: 'Stout boots', price: 60, slot: 'feet', note: 'Run a little faster', look: { boots: '#2b1a14' } },
  bandana: { name: 'Bandana for your dog', price: 18, slot: 'dog', note: 'A very smart dog', look: {} },
  blue: { name: 'Blue shirt', price: 24, slot: 'shirt', look: { shirt: '#2f6f9f' } },
  green: { name: 'Green shirt', price: 24, slot: 'shirt', look: { shirt: '#3f8a55' } },
  cabbage: { name: 'Cabbage-tree hat', price: 36, slot: 'hat', note: 'Wide and pale, woven from palm leaves', look: { hat: '#e6cf94' } },
  top: { name: 'Top hat', price: 120, slot: 'hat', note: 'For a digger who’s struck it rich', look: { hat: '#2b2430', tall: true } },
};
