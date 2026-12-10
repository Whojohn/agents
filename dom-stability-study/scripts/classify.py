"""Classification rules shared by analyze.py (class tokens, ids, tech detection).
All regexes used in the report are defined here; README.md copies them.
"""
import re

# ----------------------------------------------------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------------------------------------------------

def transitions(seg):
    """number of letter<->digit switches inside a segment (e.g. '1v4ccyo' -> 3, 'item12' -> 1)"""
    n = 0
    for a, b in zip(seg, seg[1:]):
        if a.isdigit() != b.isdigit() and (a.isalnum() and b.isalnum()):
            n += 1
    return n


def looks_hash(seg, minlen=5):
    """hash-like segment: >= minlen chars, has a digit and a letter and >= 2 letter/digit switches,
    or mixed case inside (e.g. 'kVtMtA' style styled-components names) with >= 5 chars."""
    if len(seg) < minlen:
        return False
    has_d = any(c.isdigit() for c in seg)
    has_a = any(c.isalpha() for c in seg)
    if has_d and has_a and transitions(seg) >= 2:
        return True
    return False


def mixed_case_random(tok):
    # styled-components v4+ generated class names: 5-8 letters, >=2 upper-case letters not only at the start
    return bool(re.fullmatch(r"[A-Za-z]{5,8}", tok)) and sum(c.isupper() for c in tok[1:]) >= 2 and sum(c.islower() for c in tok) >= 2


# ----------------------------------------------------------------------------------------------------------------
# 1. generated / hashed class tokens
# ----------------------------------------------------------------------------------------------------------------
GEN_RULES = [
    ("css-modules[name_local__hash]", re.compile(r"^[A-Za-z][A-Za-z0-9-]*_[A-Za-z0-9-]+__[A-Za-z0-9_-]{5,8}$")),
    ("css-modules[name__local___hash]", re.compile(r"^[A-Za-z][A-Za-z0-9-]*__[A-Za-z0-9-]+___[A-Za-z0-9_-]{5}$")),
    ("css-modules[name__local--hash]", re.compile(r"^[A-Za-z][A-Za-z0-9-]*__[A-Za-z0-9-]+--[A-Za-z0-9_]{5,8}$")),
    ("css-modules[vite _local_hash_line]", re.compile(r"^_[A-Za-z][A-Za-z0-9-]*_[A-Za-z0-9]{5,6}_\d+$")),
    ("styled-components[sc-]", re.compile(r"^sc-[A-Za-z0-9]{4,}(-\d+)?$")),
    ("css-in-js[css-hash]", re.compile(r"^css-[a-z0-9]{4,10}(-[A-Za-z][\w-]*)?$")),  # emotion / MUI / chakra / antd v5
    ("antd-cssinjs[css-dev-only/css-var]", re.compile(r"^css-(dev-only-do-not-override-[a-z0-9]+|var-[\w-]+)$")),
    ("antd-style[acss-]", re.compile(r"^acss-[a-z0-9]+$")),
    ("jss", re.compile(r"^(jss\d+|(makeStyles|withStyles|styles)-[\w-]+-\d+)$")),
    ("svelte-scoped", re.compile(r"^svelte-[a-z0-9]{4,}$")),
    ("astro-scoped", re.compile(r"^astro-[A-Za-z0-9]{8}$")),
    ("styled-jsx", re.compile(r"^jsx-[0-9a-f]+$")),
    ("next-font", re.compile(r"^__(className|variable)_[a-f0-9]{6}$")),
    ("mantine-v7[m_hash]", re.compile(r"^m_[0-9a-f]{8}$")),
    ("griffel[___]", re.compile(r"^___[a-z0-9]{5,10}(_[a-z0-9]{5,10})?$")),
    ("stylex[x+hash]", re.compile(r"^x[a-z0-9]{5,9}$")),  # needs a digit, checked below
    ("underscore-hash[_xxxx]", re.compile(r"^_[A-Za-z0-9]{5,9}$")),  # needs a digit, checked below
    ("ng-animation[ng-tns-]", re.compile(r"^ng-tns-c\d+-\d+$")),
    ("vue-scoped-class[data-v as class]", re.compile(r"^data-v-[0-9a-f]{8}$")),
]


def gen_rule(tok, siblings=()):
    for name, rx in GEN_RULES:
        if rx.match(tok):
            if name in ("stylex[x+hash]", "underscore-hash[_xxxx]") and not any(c.isdigit() for c in tok):
                continue
            if name.startswith("css-modules") and not _hashy_tail(tok):
                continue
            return name
    if mixed_case_random(tok) and any(s.startswith("sc-") for s in siblings):
        return "styled-components[generated]"
    # generic hash: any '-'/'_' separated segment that looks like a hash, or long hex
    segs = re.split(r"[-_]", tok)
    if re.fullmatch(r"[A-Za-z0-9_-]+", tok) and any(looks_hash(s) for s in segs):
        return "generic-hash-segment"
    if re.search(r"[0-9a-f]{10,}", tok) and re.search(r"\d", tok) and re.search(r"[a-f]", tok):
        return "generic-hex"
    return None


def _hashy_tail(tok):
    tail = re.split(r"__|--|_", tok)[-1]
    return bool(re.search(r"\d", tail) or re.search(r"[a-z][A-Z]|[A-Z][a-z]*[A-Z]", tail) or re.search(r"[_-]", tail))


# ----------------------------------------------------------------------------------------------------------------
# 2. component-library / framework prefixes
# ----------------------------------------------------------------------------------------------------------------
LIB_ALWAYS = [  # long or distinctive prefixes, applied on every site
    ("antd", re.compile(r"^(ant-|anticon)")),
    ("element", re.compile(r"^el-[a-z]")),
    ("mui", re.compile(r"^(Mui[A-Z]|mui-[a-z])")),
    ("chakra", re.compile(r"^chakra-")),
    ("arco", re.compile(r"^arco-")),
    ("vant", re.compile(r"^van-")),
    ("layui", re.compile(r"^layui-")),
    ("mantine", re.compile(r"^mantine-")),
    ("angular-material", re.compile(r"^(mat-|mdc-|cdk-)")),
    ("iview", re.compile(r"^ivu-")),
    ("blueprint", re.compile(r"^bp[3-6]-")),
    ("fluent", re.compile(r"^(fui-|ms-[A-Z])")),
    ("spectrum", re.compile(r"^spectrum-")),
    ("nebular", re.compile(r"^nb-")),
    ("ionic", re.compile(r"^ion-")),
    ("semantic-ui", re.compile(r"^ui$")),
    ("icons", re.compile(r"^(fa|fas|far|fab|fal|fad|fa-[\w-]+|bi|bi-[\w-]+|glyphicon(-[\w-]+)?|material-icons[\w-]*|material-symbols-[\w-]+|iconfont|icon-font)$")),
    ("framework-state", re.compile(r"^(ng-(star-inserted|untouched|touched|pristine|dirty|valid|invalid|pending|submitted|trigger[\w-]*|animating|hide|show|scope|isolate-scope|binding|not-empty|empty|enter|leave)|router-link(-exact)?-active|nuxt-link(-exact)?-active|active-class|v-enter[\w-]*|v-leave[\w-]*|ember-view|hydrated)$")),
]
LIB_CONDITIONAL = {  # applied only when the library is detected on the site
    "vuetify": re.compile(r"^v-[a-z]"),
    "naive-ui": re.compile(r"^n-[a-z]"),
    "prime": re.compile(r"^p-[a-z]"),
    "quasar": re.compile(r"^q-[a-z]"),
    "tdesign": re.compile(r"^t-[a-z]"),
    "bootstrap": re.compile(r"^(navbar(-[\w-]+)?|nav|nav-(link|item|tabs|pills|fill|justified|underline)|dropdown(-[\w-]+)?|dropup|dropend|dropstart|btn|btn-[\w-]+|card(-[\w-]+)?|container(-fluid|-sm|-md|-lg|-xl|-xxl)?|row|row-cols-[\w-]+|col|col-[\w-]+|form-[\w-]+|input-group(-[\w-]+)?|modal(-[\w-]+)?|badge|alert(-[\w-]+)?|list-group(-[\w-]+)?|breadcrumb(-item)?|carousel(-[\w-]+)?|collapse|collapsing|show|offcanvas(-[\w-]+)?|table(-[\w-]+)?|pagination|page-item|page-link|accordion(-[\w-]+)?|toast(-[\w-]+)?|tooltip(-[\w-]+)?|popover(-[\w-]+)?|spinner-[\w-]+|visually-hidden(-focusable)?|sr-only(-focusable)?|navbar-brand|jumbotron|media(-body)?|caret|divider|lead|small|display-\d|h\d|fade|close|btn-close|figure(-[\w-]+)?|img-fluid|img-thumbnail|stretched-link|clearfix|ratio(-[\w-]+)?)$"),
}

# ----------------------------------------------------------------------------------------------------------------
# 3. atomic / utility classes (Tailwind, UnoCSS, Bootstrap utilities, Panda)
# ----------------------------------------------------------------------------------------------------------------
TW_EXACT = set("""flex grid block inline inline-block inline-flex inline-grid hidden contents table table-row table-cell flow-root
relative absolute fixed sticky static truncate italic not-italic uppercase lowercase capitalize normal-case underline overline
line-through no-underline antialiased subpixel-antialiased sr-only not-sr-only visible invisible collapse isolate grow shrink
grow-0 shrink-0 transform transform-gpu transition transition-all transition-colors transition-opacity transition-transform
transition-none border rounded shadow outline outline-none ring blur filter resize select-none select-all select-text
pointer-events-none pointer-events-auto cursor-pointer whitespace-nowrap whitespace-normal whitespace-pre break-words break-all
flex-1 flex-auto flex-none flex-initial flex-wrap flex-nowrap flex-col flex-row flex-col-reverse flex-row-reverse
container mx-auto my-auto ml-auto mr-auto w-full h-full w-screen h-screen min-h-screen min-w-0 overflow-hidden
overflow-auto overflow-x-auto overflow-y-auto items-center items-start items-end justify-center justify-between
justify-start justify-end text-center text-left text-right font-bold font-medium font-semibold font-normal font-light
tabular-nums ordinal slashed-zero lining-nums proportional-nums diagonal-fractions shadow-none rounded-full
backdrop-blur peer group invert grayscale sepia space-y-0 prose clearfix d-none d-flex d-block d-inline-block
text-truncate text-nowrap text-wrap text-break visually-hidden align-middle align-top align-bottom align-baseline
float-start float-end float-left float-right float-none mw-100 mh-100 vw-100 vh-100 shadow-sm shadow-lg""".split())
TW_PREFIX = (r"(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|w|h|min-w|min-h|max-w|max-h|size|gap|gap-x|gap-y|space-x|space-y|"
             r"inset|inset-x|inset-y|top|right|bottom|left|start|end|z|order|col|col-span|col-start|col-end|row|row-span|row-start|"
             r"row-end|grid-cols|grid-rows|grid-flow|auto-cols|auto-rows|basis|flex|grow|shrink|text|font|leading|tracking|bg|from|via|to|"
             r"border|border-[trblxyse]|rounded|rounded-[trblse]{1,2}|shadow|opacity|ring|ring-offset|outline|outline-offset|fill|stroke|"
             r"items|justify|justify-items|justify-self|content|self|place-content|place-items|place-self|overflow|overflow-x|overflow-y|"
             r"overscroll|whitespace|break|object|aspect|decoration|underline-offset|list|indent|align|columns|divide|divide-x|divide-y|"
             r"accent|caret|scroll|scroll-m[trblxy]?|scroll-p[trblxy]?|snap|touch|select|will-change|cursor|pointer-events|transition|"
             r"duration|ease|delay|animate|scale|scale-x|scale-y|rotate|translate-x|translate-y|skew-x|skew-y|origin|blur|brightness|"
             r"contrast|drop-shadow|grayscale|hue-rotate|invert|saturate|sepia|backdrop-[a-z-]+|line-clamp|bg-gradient-to|bg-linear-to|"
             r"inset-ring|text-shadow|mask|perspective|transform|backface|sr|line|font-feature|isolation|mix-blend|bg-blend|box|float|clear|"
             r"table|caption|border-spacing|stroke-w|outline-w|stack|"
             # bootstrap utilities
             r"d|d-sm|d-md|d-lg|d-xl|d-xxl|d-print|fw|fs|lh|g|gx|gy|align-items|align-self|align-content|justify-content|flex-sm|flex-md|"
             r"flex-lg|flex-xl|position|text-bg|link|vh|vw|mw|mh|opacity|order-sm|order-md|order-lg|"
             r"m[trblxyse]?-(?:sm|md|lg|xl|xxl)|p[trblxyse]?-(?:sm|md|lg|xl|xxl)|text-(?:sm|md|lg|xl|xxl)|float-(?:sm|md|lg|xl))")
_KW = ("px|auto|full|screen|min|max|fit|none|xs|sm|md|lg|xl|[2-9]xl|base|prose|svh|lvh|dvh|dvw|svw|lvw|"
       "center|start|end|between|around|evenly|stretch|baseline|left|right|top|bottom|hidden|visible|scroll|clip|nowrap|wrap|"
       "normal|bold|semibold|medium|light|thin|extralight|extrabold|black|italic|cover|contain|fill|pointer|default|not-allowed|"
       "all|colors|opacity|transform|shadow|in|out|in-out|linear|row|col|column|reverse|grow|shrink|x|y|t|b|l|r|s|e|tl|tr|bl|br|"
       "inner|outline|dashed|dotted|solid|double|sans|serif|mono|tight|snug|relaxed|loose|wide|wider|widest|tighter|words|"
       "keep|balance|pretty|ellipsis|square|video|inside|outside|disc|decimal|spin|ping|pulse|bounce|dense|first|last|current|"
       "smooth|mandatory|proximity|both|underline|ltr|rtl|relative|absolute|fixed|sticky|static|block|flex|grid|inline|"
       "inline-block|inline-flex|table|decoration|noreferrer|lowercase|uppercase|capitalize|break|anywhere|nowrap|pre|pre-line|"
       "pre-wrap|break-spaces|transparent|inherit|current|black|white|lead|muted|primary|secondary|tertiary|accent|foreground|"
       "background|border|input|ring|card|popover|destructive|success|warning|danger|info|dark|light|body|emphasis|subtle|"
       "slate|gray|grey|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|"
       "fuchsia|pink|rose|brand|gradient|to|via|from|contents|nums|ordinal|always|avoid|page|clip-text|repeat|no-repeat|"
       "fixed|local|origin|padding|content|box|text|span|flow|dense|cols|rows|delay|duration|ease|offset|opacity|translate|"
       "rotate|scale|skew|blur|sr|only|ring|outline|divide|space|placeholder|selection|marker|file|backdrop|top|"
       "sidebar-foreground|sidebar-accent|sidebar-border|sidebar-ring|sidebar-primary|alt|half|third|quarter")
_NUM = r"-?\d+(\.\d+)?(/\d+)?%?"
TW_VALUE = r"(?:(?:" + _NUM + r"|" + _KW + r"|\[[^\]]+\]|\([^)]+\))(?:-(?:" + _NUM + r"|" + _KW + r"|\[[^\]]+\]))*)(?:/(?:\d+|\[[^\]]+\]))?"
VARIANT = r"((?:[a-z0-9-]+|\[[^\]]+\]|group-[\w-]+|peer-[\w-]+|data-\[[^\]]+\]|aria-[\w-]+|@[\w-]+|\*|max-[\w-]+|min-[\w-]+|not-[\w-]+|has-\[[^\]]+\]|supports-\[[^\]]+\]):)*"
ATOMIC_RX = re.compile(r"^!?" + VARIANT + r"!?-?(" + TW_PREFIX + r"-" + TW_VALUE + r"|" + "|".join(re.escape(x) for x in sorted(TW_EXACT, key=len, reverse=True)) + r"|\[[a-z-]+:[^\]]+\])!?$")
PANDA_RX = re.compile(r"^((?:[a-z0-9]+|\[[^\]]+\]):)*(d|p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|w|h|minW|maxW|minH|maxH|bg|c|fs|fw|gap|ai|jc|flex|flexDir|pos|rounded|bdr|shadow|ta|z|ov|lh|ls|bd|bdw|bdc|op|cursor|inset|top|left|right|bottom|display|color|fontSize|fontWeight|textStyle|colorPalette|alignItems|justifyContent|flexDirection|flexWrap|transition|bgColor|borderColor|borderWidth|borderRadius|lineHeight|letterSpacing|whiteSpace|textDecoration|objectFit|gridTemplateColumns|gridColumn|ring|outline|zIndex|focusRing|layerStyle|truncate|srOnly|hideFrom|hideBelow)_[^\s]+$")
UNO_ICON_RX = re.compile(r"^i-[a-z0-9]+[-:][\w-]+$")


def is_atomic(tok):
    if tok.startswith("data-v-"):
        return False
    return bool(ATOMIC_RX.match(tok) or PANDA_RX.match(tok) or UNO_ICON_RX.match(tok))


def classify_class(tok, siblings, libs_detected):
    """-> (category, rule). categories: generated | library | atomic | semantic"""
    g = gen_rule(tok, siblings)
    if g:
        return "generated", g
    for name, rx in LIB_ALWAYS:
        if rx.match(tok):
            return "library", name
    for lib, rx in LIB_CONDITIONAL.items():
        if lib in libs_detected and rx.match(tok):
            return "library", lib
    if is_atomic(tok):
        return "atomic", "atomic"
    return "semantic", "other"


# ----------------------------------------------------------------------------------------------------------------
# 4. ids
# ----------------------------------------------------------------------------------------------------------------
ID_AUTO_RULES = [
    ("radix", re.compile(r"^radix-")),
    ("headlessui", re.compile(r"^headlessui-")),
    ("react-aria", re.compile(r"^react-aria\d*-")),
    ("mui-n", re.compile(r"^mui-[\w-]*\d+")),
    ("rc-n", re.compile(r"^rc[_-].*\d")),
    ("el-id", re.compile(r"^el-id-\d+-\d+$|^el-[\w-]*-\d{3,}$")),
    ("ember-n", re.compile(r"^ember\d+$")),
    ("react-useId", re.compile(r"(:[rR][0-9a-zA-Z]*:|«[rR][0-9a-zA-Z]*»|_[rR]_[0-9a-zA-Z]+_)")),
    ("angular-material-n", re.compile(r"^(mat|cdk|mdc)-[\w-]*\d+$")),
    ("vuetify-n", re.compile(r"^(input|menu|v-[\w-]+)-v?-?\d+(-\d+)?$")),
    ("uuid", re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")),
    ("4+digits", re.compile(r"\d{4,}")),
    ("long-hex", re.compile(r"(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{10,}")),
]
ID_COUNTER_RX = re.compile(r"[-_:.]\d{1,3}$|^[a-z]+\d{1,3}$")


def classify_id(v):
    """-> (category, rule): auto | counter | semantic | empty"""
    if v is None or v.strip() == "":
        return "empty", ""
    for name, rx in ID_AUTO_RULES:
        if rx.search(v):
            return "auto", name
    segs = re.split(r"[-_:.]", v)
    if any(looks_hash(s) for s in segs):
        return "auto", "hash-segment"
    if ID_COUNTER_RX.search(v):
        return "counter", "ends-with-small-number"
    return "semantic", ""
