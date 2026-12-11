import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { Search, HomeFilled } from '@element-plus/icons-vue'
import { ref } from 'vue'
const App = {
  components: { Search, HomeFilled },
  setup() { return { tab: ref('a') } },
  template: `
  <div id="app-root">
    <el-menu mode="horizontal" default-active="home">
      <el-menu-item index="home">Home</el-menu-item>
      <el-sub-menu index="products">
        <template #title>Products</template>
        <el-menu-item index="phones">Phones</el-menu-item>
        <el-menu-item index="laptops">Laptops</el-menu-item>
      </el-sub-menu>
      <el-menu-item index="docs">Docs</el-menu-item>
      <el-menu-item index="about">About</el-menu-item>
    </el-menu>
    <div style="display:flex">
      <el-menu default-active="dashboard" style="width:240px">
        <el-menu-item index="dashboard"><el-icon><HomeFilled /></el-icon><span>Dashboard</span></el-menu-item>
        <el-sub-menu index="team">
          <template #title><span>Team</span></template>
          <el-menu-item index="members">Members</el-menu-item>
          <el-menu-item index="roles">Roles</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="settings"><span>Settings</span></el-menu-item>
      </el-menu>
      <div style="padding:16px">
        <div>
          <el-button type="primary">Primary</el-button>
          <el-button>Default</el-button>
          <el-button :icon="Search">Search</el-button>
        </div>
        <el-tabs v-model="tab">
          <el-tab-pane label="Tab A" name="a">Content A</el-tab-pane>
          <el-tab-pane label="Tab B" name="b">Content B</el-tab-pane>
          <el-tab-pane label="Tab C" name="c">Content C</el-tab-pane>
        </el-tabs>
      </div>
    </div>
  </div>`,
}
const app = createApp(App)
app.use(ElementPlus)
app.component('Search', Search)
app.mount('#root')
