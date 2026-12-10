const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<nav><a href="#a">Home</a><a href="#b">Docs</a></nav><main id=m><button>Save</button><button>Load</button></main>`);
  const s1 = await p.ariaSnapshot({ mode: 'ai' });
  const s1b = await p.ariaSnapshot({ mode: 'ai' });
  // re-create main content with identical markup
  await p.evaluate(() => { document.getElementById('m').innerHTML = '<button>Save</button><button>Load</button>'; });
  const s2 = await p.ariaSnapshot({ mode: 'ai' });
  // insert one element before nav
  await p.evaluate(() => { document.body.insertAdjacentHTML('afterbegin', '<button>Banner</button>'); });
  const s3 = await p.ariaSnapshot({ mode: 'ai' });
  const p2 = await b.newPage(); await p2.setContent(`<button>Banner</button><nav><a href="#a">Home</a><a href="#b">Docs</a></nav><main id=m><button>Save</button><button>Load</button></main>`);
  const s4 = await p2.ariaSnapshot({ mode: 'ai' });
  console.log('--s1\n'+s1+'\n--s1 again\n'+s1b+'\n--after re-create main\n'+s2+'\n--after insert banner\n'+s3+'\n--fresh page with banner\n'+s4);
  await b.close();
})();
