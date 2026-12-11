# category, package, origin(user|agent), reason/note
C = []
def add(cat, pkgs, origin, note=""):
    for p in pkgs: C.append((cat, p, origin, note))
add("A", "react vue @angular/core svelte preact solid-js lit jquery next nuxt astro @sveltejs/kit alpinejs htmx.org".split(), "user")
add("A", ["@remix-run/react","react-router","gatsby","@builder.io/qwik","ember-source","@analogjs/platform","vite","@tanstack/react-start","@solidjs/start","@11ty/eleventy","@docusaurus/core","vitepress","@vue/compat","react-native","@stencil/core","knockout","backbone","inferno","mithril","@redwoodjs/core","@lynx-js/react","@vitejs/plugin-react","@react-router/dev"],"agent","")
add("B", "tailwindcss sass less styled-components @emotion/react bootstrap unocss @vanilla-extract/css @pandacss/dev styled-jsx".split(), "user")
add("B", ["@stylexjs/stylex","bulma","@linaria/core","postcss","windicss","daisyui","sass-embedded","stylus","@emotion/styled","@emotion/css","@mui/styled-engine","goober","@stitches/react","@pigment-css/react","foundation-sites","@tailwindcss/postcss","node-sass","aphrodite","jss","tachyons","@compiled/react","twin.macro","styled-system","@chakra-ui/styled-system","open-props","pure","@unocss/core","@tailwindcss/cli"],"agent","")
add("C", "@mui/material antd element-plus element-ui vuetify @chakra-ui/react @radix-ui/react-dialog @headlessui/react ant-design-vue naive-ui primevue primereact quasar react-bootstrap @mantine/core @arco-design/web-react tdesign-vue-next vant @heroui/react layui".split(), "user")
add("C", ["@angular/material","primeng","ng-zorro-antd","@ng-bootstrap/ng-bootstrap","@fluentui/react-components","@fluentui/react","@blueprintjs/core","semantic-ui-react","@ionic/core","@ionic/react","@carbon/react","@douyinfe/semi-ui","@arco-design/web-vue","bootstrap-vue","daisyui","flowbite","shadcn","@nextui-org/react","react-aria-components","@base-ui-components/react","@base-ui/react","reka-ui","@mui/joy","radix-ui","@radix-ui/themes","@ant-design/pro-components","@mui/base","@chakra-ui/vue-next","@ark-ui/react","@ariakit/react","@kobalte/core","@nuxt/ui","@headlessui/vue","bootstrap-vue-next","@shadcn/ui","@mantine/hooks","@tdesign/components","tdesign-react","tdesign-mobile-vue","@nutui/nutui","@varlet/ui","view-design","iview","element-react","grommet","evergreen-ui","rsuite","@patternfly/react-core","@salt-ds/core","@adobe/react-spectrum","@vkontakte/vkui","@lobehub/ui","@ionic/vue","@cloudscape-design/components","@react-spectrum/button","@spectrum-web-components/button","@shoelace-style/shoelace","@awesome.me/webawesome","@material/web","@mui/icons-material","@ant-design/icons","@ant-design/cssinjs","antd-mobile","@mui/lab","@mui/x-data-grid","@primevue/core","@primeuix/themes","@nuxt/ui-pro","@vuepress/core","buefy","@oruga-ui/oruga-next","@chakra-ui/react-vue","@element-plus/icons-vue","@fluentui/web-components","@lion/ui","@heroui/react-rsc"],"agent","")
add("C", ["vuestic-ui","flowbite-vue","@taiga-ui/core","flyonui","shadcn-vue","shadcn-svelte","@tabler/core","@coreui/react","@coreui/coreui","@material-tailwind/react","@tremor/react","@elastic/eui","baseui","@primer/react","@primer/css","tamagui","semantic-ui-css","semantic-ui","materialize-css","@picocss/pico","@skeletonlabs/skeleton","mdb-ui-kit","@mui/system","mint-ui","@ant-design/pro-layout","@fluentui/react-northstar","@material-ui/core","react-native-web","@nuxt/ui-pro","@mui/base"], "agent", "")
# dedupe, keep first (user preferred)
seen=set(); out=[]
for c in C:
    k=(c[0],c[1])
    if k in seen: continue
    seen.add(k); out.append(c)
CANDS=out
