// Crawljax 5.2.3 (Selenium WebDriver 4.9 + chromedriver 158) runner for the bench.
// Same as library defaults (clickDefaultElements, unlimited states/depth, 1h max runtime) except:
//  - browser provider: ChromeDriver with --headless/--no-sandbox (root) built here instead of WebDriverManager (it would try to download a driver)
//  - login: Admin-Token cookie added to the WebDriver session before crawling
//  - every new state's URL is appended to states.tsv as soon as it is found (so a killed run keeps its data)
import com.crawljax.browser.EmbeddedBrowser;
import com.crawljax.browser.EmbeddedBrowser.BrowserType;
import com.crawljax.browser.WebDriverBackedEmbeddedBrowser;
import com.crawljax.core.CrawljaxRunner;
import com.crawljax.core.CrawlerContext;
import com.crawljax.core.configuration.BrowserConfiguration;
import com.crawljax.core.configuration.CrawljaxConfiguration;
import com.crawljax.core.configuration.CrawljaxConfiguration.CrawljaxConfigurationBuilder;
import com.crawljax.core.plugin.OnNewStatePlugin;
import com.crawljax.core.state.StateVertex;
import com.crawljax.plugins.crawloverview.CrawlOverview;
import com.google.common.collect.ImmutableSortedSet;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.openqa.selenium.Cookie;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;

public class BenchRunner {
  public static void main(String[] a) throws Exception {
    String url = a[0]; File out = new File(a[1]); out.mkdirs();
    PrintWriter states = new PrintWriter(new OutputStreamWriter(new FileOutputStream(new File(out, "states.tsv"), true), StandardCharsets.UTF_8), true);
    CrawljaxConfigurationBuilder b = CrawljaxConfiguration.builderFor(url);
    b.setBrowserConfig(new BrowserConfiguration(BrowserType.CHROME_HEADLESS, 1, () -> {
      ChromeOptions o = new ChromeOptions();
      o.setBinary("/opt/pw-browsers/chromium-1243/chrome-linux64/chrome");
      o.addArguments("--headless", "--no-sandbox", "--remote-allow-origins=*");
      String win = System.getProperty("bench.window", ""); // variant B: e.g. 1360,1020 (default headless window is 800x600 -> app switches to mobile layout)
      if (!win.isEmpty()) o.addArguments("--window-size=" + win);
      ChromeDriver d = new ChromeDriver(o);
      d.get(System.getProperty("bench.cookieUrl", "http://127.0.0.1:9530/vue-element-admin/")); // variant B: a non-SPA page on the same origin
      d.manage().addCookie(new Cookie("Admin-Token", "admin-token", "/"));
      return WebDriverBackedEmbeddedBrowser.withDriver(d, ImmutableSortedSet.of(), 500, 500);
    }));
    b.crawlRules().clickDefaultElements();
    b.setOutputDirectory(out);
    b.addPlugin(new CrawlOverview());
    b.addPlugin((OnNewStatePlugin) (CrawlerContext ctx, StateVertex s) -> states.println(s.getId() + "\t" + s.getName() + "\t" + s.getUrl()));
    new CrawljaxRunner(b.build()).call();
    states.close();
    System.out.println("CRAWL_DONE");
  }
}
