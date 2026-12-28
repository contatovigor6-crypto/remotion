mkdir -p fontes && cd fontes
for p in vt323 doto share-tech-mono barlow-condensed barlow; do
  v=$(curl -s -m 20 https://registry.npmjs.org/@fontsource/$p/latest | python3 -c "import json,sys;print(json.load(sys.stdin)['dist']['tarball'])"); curl -sL -m 40 -o $p.tgz "$v" && mkdir -p $p && tar xzf $p.tgz -C $p --strip-components=1 && rm $p.tgz; echo $p $(ls $p/files 2>/dev/null | grep -c latin); done
