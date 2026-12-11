<script setup>
import {ref} from 'vue';
const show=ref(true);
const val=ref('a');
const pre=__PRE__;
const tab=ref('a');
</script>
<template>
  <div>
    <button data-probe="toggle" @click="show=!show">toggle</button>
    <template v-if="show">
      <section v-if="pre" data-section="pre"><el-select v-model="val"><el-option label="Apple" value="a"/><el-option label="Banana" value="b"/></el-select></section>
      <section data-section="dropdown"><el-select v-model="val"><el-option label="Apple" value="a"/><el-option label="Banana" value="b"/></el-select></section>
      <section data-section="menu"><el-dropdown trigger="click"><el-button>Open menu</el-button><template #dropdown><el-dropdown-menu><el-dropdown-item>One</el-dropdown-item><el-dropdown-item>Two</el-dropdown-item></el-dropdown-menu></template></el-dropdown></section>
      <section data-section="navmenu"><el-menu mode="horizontal" menu-trigger="click" default-active="1"><el-menu-item index="1">Home</el-menu-item><el-sub-menu index="2"><template #title>More</template><el-menu-item index="2-1">Sub1</el-menu-item><el-menu-item index="2-2">Sub2</el-menu-item></el-sub-menu></el-menu></section>
      <section data-section="tabs"><el-tabs v-model="tab"><el-tab-pane label="A" name="a">PA</el-tab-pane><el-tab-pane label="B" name="b">PB</el-tab-pane></el-tabs></section>
    </template>
  </div>
</template>
