import Vue from 'vue'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
Vue.use(ElementUI)
new Vue({
  el: '#mount',
  data: { tab: 'a' },
  template: `
  <div id="app-root">
    <el-menu mode="horizontal" default-active="home">
      <el-menu-item index="home">Home</el-menu-item>
      <el-submenu index="products">
        <template slot="title">Products</template>
        <el-menu-item index="phones">Phones</el-menu-item>
        <el-menu-item index="laptops">Laptops</el-menu-item>
      </el-submenu>
      <el-menu-item index="docs">Docs</el-menu-item>
      <el-menu-item index="about">About</el-menu-item>
    </el-menu>
    <div style="display:flex">
      <el-menu default-active="dashboard" style="width:240px">
        <el-menu-item index="dashboard"><i class="el-icon-s-home"></i><span slot="title">Dashboard</span></el-menu-item>
        <el-submenu index="team">
          <template slot="title"><span>Team</span></template>
          <el-menu-item index="members">Members</el-menu-item>
          <el-menu-item index="roles">Roles</el-menu-item>
        </el-submenu>
        <el-menu-item index="settings"><span slot="title">Settings</span></el-menu-item>
      </el-menu>
      <div style="padding:16px">
        <div>
          <el-button type="primary">Primary</el-button>
          <el-button>Default</el-button>
          <el-button icon="el-icon-search">Search</el-button>
        </div>
        <el-tabs v-model="tab">
          <el-tab-pane label="Tab A" name="a">Content A</el-tab-pane>
          <el-tab-pane label="Tab B" name="b">Content B</el-tab-pane>
          <el-tab-pane label="Tab C" name="c">Content C</el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </div>`,
})
