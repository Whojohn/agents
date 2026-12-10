<template>
  <section class="content">
    <h1 class="title">Dashboard</h1>
    <div class="actions">
      <button class="btn primary" type="button">Save</button>
      <button class="btn" type="button">Cancel</button>
      <button class="btn danger" type="button">Delete</button>
    </div>
  </section>
</template>

<style scoped>
.content { padding: 24px; }
.title { font-size: 24px; margin: 0 0 16px; }
.actions { display: flex; gap: 8px; }
.btn { padding: 6px 14px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer; }
.primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.danger { background: #dc2626; border-color: #dc2626; color: #fff; }
</style>
