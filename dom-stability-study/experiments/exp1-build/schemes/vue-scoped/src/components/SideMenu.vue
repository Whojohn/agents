<template>
  <nav class="menu" aria-label="Side menu">
    <ul class="list">
      <li class="item"><a class="item-link active" href="#dashboard">Dashboard</a></li>
      <li class="item"><a class="item-link" href="#orders">Orders</a></li>
      <li class="item">
        <span class="item-link">Customers</span>
        <ul class="submenu">
          <li class="sub-item"><a class="item-link" href="#active">Active</a></li>
          <li class="sub-item"><a class="item-link" href="#archived">Archived</a></li>
        </ul>
      </li>
      <li class="item"><a class="item-link" href="#reports">Reports</a></li>
      <li class="item"><a class="item-link" href="#settings">Settings</a></li>
    </ul>
  </nav>
</template>

<style scoped>
.menu { width: 200px; background: #f9fafb; border-right: 1px solid #e5e7eb; min-height: 300px; }
.list { list-style: none; margin: 0; padding: 8px 0; }
.item { padding: 0; }
.item-link { display: block; padding: 8px 16px; color: #374151; text-decoration: none; }
.active { background: #e0e7ff; color: #3730a3; }
.submenu { list-style: none; margin: 0; padding-left: 16px; }
.sub-item { font-size: 14px; }
</style>
