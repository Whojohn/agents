<script setup>
// Element Plus components without manually supplied ids (no ID_INJECTION_KEY provided).
// ?extra=1 inserts one extra id-using component (another el-tabs) BEFORE the measured components.
import { ref } from 'vue';
const extra = new URLSearchParams(location.search).has('extra');
const tab = ref('overview');
const tabX = ref('a');
const showTabs = ref(true); // toggled twice by the capture to simulate a remount (route change)
</script>

<template>
  <div>
    <button type="button" data-exp-toggle @click="showTabs = !showTabs">Toggle tabs</button>
    <div v-if="extra" data-exp-region="extra">
      <el-tabs v-model="tabX">
        <el-tab-pane label="Inserted A" name="a">A</el-tab-pane>
        <el-tab-pane label="Inserted B" name="b">B</el-tab-pane>
      </el-tabs>
    </div>
    <div data-exp-region="main">
      <el-dropdown trigger="click">
        <el-button type="primary">Actions</el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>Edit</el-dropdown-item>
            <el-dropdown-item>Duplicate</el-dropdown-item>
            <el-dropdown-item>Archive</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-menu default-active="1" style="width: 220px">
        <el-menu-item index="1">Dashboard</el-menu-item>
        <el-menu-item index="2">Orders</el-menu-item>
        <el-sub-menu index="3">
          <template #title>Customers</template>
          <el-menu-item index="3-1">Active</el-menu-item>
          <el-menu-item index="3-2">Archived</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="4">Reports</el-menu-item>
        <el-menu-item index="5">Settings</el-menu-item>
      </el-menu>
      <el-tabs v-if="showTabs" v-model="tab">
        <el-tab-pane label="Overview" name="overview">Overview content</el-tab-pane>
        <el-tab-pane label="Details" name="details">Details content</el-tab-pane>
        <el-tab-pane label="History" name="history">History content</el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>
