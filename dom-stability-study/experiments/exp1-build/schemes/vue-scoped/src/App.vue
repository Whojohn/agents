<script setup>
import TopNav from './components/TopNav.vue';
import SideMenu from './components/SideMenu.vue';
import PageContent from './components/PageContent.vue';
import AppFooter from './components/AppFooter.vue';
</script>

<!-- App.vue intentionally has NO <style scoped>, so the data-exp-region wrappers (experimenter-owned
     locator hooks) carry no data-v-* attribute and do not leak a parent scope id onto child roots. -->
<template>
  <div>
    <!--BANNER-->
    <div data-exp-region="topnav"><TopNav /></div>
    <div style="display: flex">
      <div data-exp-region="sidemenu"><SideMenu /></div>
      <div data-exp-region="content"><PageContent /></div>
    </div>
    <div data-exp-region="footer"><AppFooter /></div>
  </div>
</template>
