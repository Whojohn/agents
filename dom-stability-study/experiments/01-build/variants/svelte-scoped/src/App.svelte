<script>
  import TopNav from './TopNav.svelte';
  import SideMenu from './SideMenu.svelte';
  import Content from './Content.svelte';
  import Footer from './Footer.svelte';
</script>

<div class="app">
  <TopNav />
  <div class="body">
    <SideMenu />
    <Content />
  </div>
  <Footer />
</div>

<style>
  .app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    font-family: system-ui, sans-serif;
  }
  .body {
    flex: 1;
    display: flex;
  }
</style>
