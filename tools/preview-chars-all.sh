#!/bin/bash
# usage: preview-chars-all.sh port|states|poses|coats|walk ["cat dog"] [extra query]
cd "$(dirname "$0")/.."; v=$1; W=${W:-900}; H=${H:-700}
for s in ${2:-cat dog bunny duck sheep capybara panda}; do echo $s; done | xargs -P 3 -I{} sh -c "node tools/shot.mjs tools/preview-chars.js shots/chars/$v-{}.png --w=$W --h=$H --q='v=$v&s={}&$3' | grep -v 'GL Driver\|bake\|^info'"
