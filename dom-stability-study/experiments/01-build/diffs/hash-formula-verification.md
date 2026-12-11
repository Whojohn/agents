# Hash formula verification

Recomputed from source files vs. captured in the browser: **45/45 match**.

| variant | mode | build | formula | expected token | match |
|---|---|---|---|---|---|
| react-cssmodules | prod | B0 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_quhrs_1` | yes |
| react-cssmodules | dev | B0 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_quhrs_1` | yes |
| react-cssmodules | prod | B2 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_1srxv_1` | yes |
| react-cssmodules | dev | B2 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_1srxv_1` | yes |
| react-cssmodules | prod | B3 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_1kp80_2` | yes |
| react-cssmodules | dev | B3 | postcss-modules default: _[local]_[stringHash(css file)]_[line] | `_topnav_1kp80_2` | yes |
| react-cssmodules-lightningcss | prod | B0 | lightningcss: [hash(relpath from projectRoot)]_[local] | `BxYKXW_topnav` | yes |
| react-cssmodules-lightningcss | prod | B2 | lightningcss: [hash(relpath from projectRoot)]_[local] | `BxYKXW_topnav` | yes |
| react-cssmodules-lightningcss | prod | B3 | lightningcss: [hash(relpath from projectRoot)]_[local] | `BxYKXW_topnav` | yes |
| react-cssmodules-lightningcss | prod | B0cwd | lightningcss: [hash(relpath from projectRoot)]_[local] | `BxYKXW_topnav` | yes |
| react-cssmodules-lightningcss | prod | B0reloc | lightningcss: [hash(relpath from projectRoot)]_[local] | `BxYKXW_topnav` | yes |
| react-cssmodules-pattern | prod | B0 | generic-names: [name]__[local]___[hash(relpath from cwd=variants/react-cssmodules-pattern + local)] | `TopNav-module__topnav___TXHTd` | yes |
| react-cssmodules-pattern | prod | B2 | generic-names: [name]__[local]___[hash(relpath from cwd=variants/react-cssmodules-pattern + local)] | `TopNav-module__topnav___TXHTd` | yes |
| react-cssmodules-pattern | prod | B3 | generic-names: [name]__[local]___[hash(relpath from cwd=variants/react-cssmodules-pattern + local)] | `TopNav-module__topnav___TXHTd` | yes |
| react-cssmodules-pattern | prod | B0reloc | generic-names: [name]__[local]___[hash(relpath from cwd=variants/react-cssmodules-pattern + local)] | `TopNav-module__topnav___TXHTd` | yes |
| react-cssmodules-pattern | prod | B0cwd | generic-names: [name]__[local]___[hash(relpath from cwd=. + local)] | `TopNav-module__topnav___TT5JS` | yes |
| vue-scoped | prod | B0 | plugin-vue prod: data-v-sha256(relpath + SFC source)[0:8] | `data-v-e91dbdd0` | yes |
| vue-scoped | dev | B0 | plugin-vue dev: data-v-sha256(relpath)[0:8] | `data-v-204343e1` | yes |
| vue-scoped | prod | B2 | plugin-vue prod: data-v-sha256(relpath + SFC source)[0:8] | `data-v-e3f4deb0` | yes |
| vue-scoped | dev | B2 | plugin-vue dev: data-v-sha256(relpath)[0:8] | `data-v-204343e1` | yes |
| vue-scoped | prod | B3 | plugin-vue prod: data-v-sha256(relpath + SFC source)[0:8] | `data-v-1d964c07` | yes |
| vue-scoped | dev | B3 | plugin-vue dev: data-v-sha256(relpath)[0:8] | `data-v-204343e1` | yes |
| react-styled | prod | B0 | styled-components componentId, Header = 1st styled() call | `sc-bdnzsD` | yes |
| react-styled | prod | B3 | styled-components componentId, Header = 2nd styled() call (Badge inserted before) | `sc-gtstiM` | yes |
| react-styled | dev | B0 | styled-components componentId, Header = 1st styled() call | `sc-bdnzsD` | yes |
| react-styled | dev | B3 | styled-components componentId, Header = 2nd styled() call (Badge inserted before) | `sc-gtstiM` | yes |
| react-styled | prod | B0 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `evkUFC` | yes |
| react-styled | dev | B0 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `evkUFC` | yes |
| react-styled | prod | B2 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `hOdahW` | yes |
| react-styled | dev | B2 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `hOdahW` | yes |
| react-styled | prod | B3 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `OhTYL` | yes |
| react-styled | dev | B3 | styled-components generated class = alpha(djb2(componentId-seeded, Header css)) | `OhTYL` | yes |
| react-emotion | prod | B0 | emotion: css-murmur2(Header template string) | `css-cdha0k` | yes |
| react-emotion | dev | B0 | emotion: css-murmur2(Header template string) | `css-cdha0k` | yes |
| react-emotion | prod | B2 | emotion: css-murmur2(Header template string) | `css-lkt015` | yes |
| react-emotion | dev | B2 | emotion: css-murmur2(Header template string) | `css-lkt015` | yes |
| react-emotion | prod | B3 | emotion: css-murmur2(Header template string) | `css-cdha0k` | yes |
| react-emotion | dev | B3 | emotion: css-murmur2(Header template string) | `css-cdha0k` | yes |
| svelte-scoped | prod | B0 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | dev | B0 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | prod | B2 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | dev | B2 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | prod | B3 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | dev | B3 | svelte: svelte-hash(filename rel. to cwd) | `svelte-1x9ejxj` | yes |
| svelte-scoped | prod | B0cwd | svelte: svelte-hash(filename rel. to cwd) with cwd = experiments/01-build | `svelte-1tmtynp` | yes |
