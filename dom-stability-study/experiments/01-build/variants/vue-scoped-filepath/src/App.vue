<script setup>
import TopNav from './TopNav.vue';
import SideMenu from './SideMenu.vue';
import Content from './Content.vue';
import Footer from './Footer.vue';
</script>

<template>
  <div class="app">
    <TopNav />
    <div class="body">
      <SideMenu />
      <Content />
    </div>
    <Footer />
  </div>
</template>

<style scoped>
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
