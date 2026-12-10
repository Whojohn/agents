<!-- Same template as exp3-upgrade/element-plus/src/App.vue except <el-submenu> (Element UI) vs <el-sub-menu> (Element Plus). -->
<template>
  <div>
    <div data-exp-region="topnav">
      <el-menu mode="horizontal" default-active="home">
        <el-menu-item index="home">Home</el-menu-item>
        <el-menu-item index="products">Products</el-menu-item>
        <el-menu-item index="pricing">Pricing</el-menu-item>
        <el-menu-item index="about">About</el-menu-item>
      </el-menu>
    </div>
    <div style="display: flex">
      <div data-exp-region="sidemenu" style="width: 220px">
        <el-menu default-active="dashboard" :default-openeds="['customers']">
          <el-menu-item index="dashboard">Dashboard</el-menu-item>
          <el-menu-item index="orders">Orders</el-menu-item>
          <el-sub-menu index="customers">
            <template #title>Customers</template>
            <el-menu-item index="active">Active</el-menu-item>
            <el-menu-item index="archived">Archived</el-menu-item>
          </el-sub-menu>
          <el-menu-item index="reports">Reports</el-menu-item>
          <el-menu-item index="settings">Settings</el-menu-item>
        </el-menu>
      </div>
      <div data-exp-region="content" style="padding: 24px">
        <el-button type="primary">Save</el-button>
        <el-button>Cancel</el-button>
        <el-button type="danger">Delete</el-button>
      </div>
    </div>
  </div>
</template>
