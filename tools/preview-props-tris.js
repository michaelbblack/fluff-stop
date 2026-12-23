import { Builder } from '../src/props-kit.js';
import { ITEM_KEYS, itemGeometry } from '../src/props-items.js';
import * as P from '../src/props.js';
const o = Builder.prototype.add;
const by = {};
Builder.prototype.add = function (g, c, x) {
  const r = o.call(this, g, c, x);
  if (!Array.isArray(x && x.m)) {
    const st =
      new Error().stack
        .split('\n')
        .map(l => (l.match(/at (?:Object\.)?(\w[\w:]*)/) || [])[1])
        .find(n =>
          /^(cushion|herbBed|flowerBed|mortarStand|sideTable|weaveBench|sunMat|clothesline|photoCamera)$/.test(n),
        ) || 'other';
    by[st] = (by[st] || 0) + this.parts.at(-1).index.count / 3;
  }
  return r;
};
import('three').then(T => {
  P.createProps(new T.Scene(), { quality: 1 });
  console.log(JSON.stringify(by));
  console.log(
    ITEM_KEYS.map(k => k + ' ' + itemGeometry({ kind: k.split(':')[0], type: k.split(':')[1] }).index.count / 3).join(
      ', ',
    ),
  );
  window.__ready = true;
});
